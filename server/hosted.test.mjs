import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { request as httpRequest } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { createApp } from "./app.mjs";
import { openPostgresStore } from "./store-postgres.mjs";
import { hostedRequestGuard } from "./security.mjs";
import {
  COOKIE_NAME,
  SESSION_AGE,
  hashPassword,
  publicUser,
  tokenHash,
  validToken,
} from "./auth.mjs";
import { hostedApp, restorePath } from "../api/index.mjs";

const ORIGIN = "https://scamlens.example.com";
const HOST = new URL(ORIGIN).host;
const account = {
  name: "Ada Lovelace",
  email: "hosted@example.test",
  password: "a-correct-horse-314",
};

/* The same awaitable contract openPostgresStore() implements, held in memory so the
   hosted wiring can be proven without a database. It keeps the rules that matter: a
   scrypt hash never leaves the store, a session token is a 43-character base64url
   value stored only as its sha256, and an account keeps at most five live sessions. */
function memoryStore({ secureCookies = false } = {}) {
  const users = new Map();
  const sessions = new Map();
  const expire = () => {
    const now = Date.now();
    for (const [hash, session] of sessions)
      if (session.expiresAt <= now) sessions.delete(hash);
  };
  return {
    async findByEmail(email) {
      return users.get(email.toLowerCase()) ?? null;
    },
    async register({ name, email, password }) {
      if (users.has(email.toLowerCase()))
        throw Object.assign(new Error("duplicate key value"), { code: "23505" });
      const user = { id: randomUUID(), name, email };
      users.set(email.toLowerCase(), {
        ...user,
        password_hash: await hashPassword(password),
        created_at: Date.now(),
      });
      return user;
    },
    publicUser,
    async currentUser(req) {
      const token = req.cookies?.[COOKIE_NAME];
      if (!validToken(token)) return null;
      expire();
      const session = sessions.get(tokenHash(token));
      if (!session || session.expiresAt <= Date.now()) return null;
      return publicUser(users.get(session.userEmail));
    },
    async startSession(req, res, user) {
      const now = Date.now();
      const token = randomBytes(32).toString("base64url");
      expire();
      const previous = req.cookies?.[COOKIE_NAME];
      if (validToken(previous)) sessions.delete(tokenHash(previous));
      const live = [...sessions.entries()]
        .filter(([, session]) => session.userEmail === user.email)
        .sort((a, b) => b[1].createdAt - a[1].createdAt);
      for (const [hash] of live.slice(4)) sessions.delete(hash);
      sessions.set(tokenHash(token), {
        userEmail: user.email,
        expiresAt: now + SESSION_AGE,
        createdAt: now,
      });
      res.cookie(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "strict",
        secure: secureCookies,
        path: "/",
        maxAge: SESSION_AGE,
      });
    },
    async logout(req, res) {
      const token = req.cookies?.[COOKIE_NAME];
      if (validToken(token)) sessions.delete(tokenHash(token));
      res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        sameSite: "strict",
        secure: secureCookies,
        path: "/",
      });
    },
    async close() {},
  };
}

async function hosted(t, options = {}) {
  const app = createApp({
    store: memoryStore({ secureCookies: true }),
    guard: hostedRequestGuard({ origin: ORIGIN }),
    keyOf: (req) => req.socket.remoteAddress,
    apiKey: "",
    fetchImpl: () => {
      throw new Error("A test must never reach a real provider");
    },
    ...options,
  });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  t.after(async () => {
    server.closeAllConnections();
    const closed = once(server, "close");
    server.close();
    await closed;
    app.locals.close();
  });
  async function send(
    path,
    {
      method = "GET",
      body,
      host = HOST,
      headers = {},
      cookie,
    } = {},
  ) {
    const payload = body === undefined ? null : JSON.stringify(body);
    const response = await new Promise((resolve, reject) => {
      const req = httpRequest(
        {
          host: "127.0.0.1",
          port,
          path,
          method,
          headers: {
            host,
            ...(payload === null
              ? {}
              : {
                  "Content-Type": "application/json",
                  "Content-Length": Buffer.byteLength(payload),
                }),
            ...(cookie ? { Cookie: cookie } : {}),
            ...headers,
          },
        },
        (res) => {
          const chunks = [];
          res.on("data", (chunk) => chunks.push(chunk));
          res.on("end", () =>
            resolve({ res, text: Buffer.concat(chunks).toString("utf8") }),
          );
        },
      );
      req.on("error", reject);
      if (payload !== null) req.write(payload);
      req.end();
    });
    const setCookie = response.res.headers["set-cookie"]?.[0];
    return {
      status: response.res.statusCode,
      body: response.text ? JSON.parse(response.text) : null,
      headers: response.res.headers,
      cookie: setCookie ? setCookie.split(";")[0] : undefined,
      setCookie,
    };
  }
  async function signIn() {
    const registered = await send("/api/auth/register", {
      method: "POST",
      body: account,
    });
    return registered.cookie;
  }
  return { send, signIn, port };
}

test("a hosted register hands back a secure, HttpOnly, strict-session cookie", async (t) => {
  const { send } = await hosted(t);
  const registered = await send("/api/auth/register", {
    method: "POST",
    body: account,
  });
  assert.equal(registered.status, 201);
  assert.equal(registered.body.user.name, account.name);
  assert.equal(registered.body.user.email, account.email);
  assert.equal(registered.body.user.password_hash, undefined);
  assert.equal(typeof registered.body.user.id, "string");
  assert.match(registered.setCookie, /HttpOnly/);
  assert.match(registered.setCookie, /Secure/);
  assert.match(registered.setCookie, /SameSite=Strict/);
  const [token] = registered.cookie.split("=").slice(1);
  assert.ok(validToken(token), "the session token must satisfy the shared shape");
  const again = await send("/api/auth/register", {
    method: "POST",
    body: account,
  });
  assert.equal(again.status, 409);
  assert.equal(again.body.code, "EMAIL_EXISTS");
});

test("the published host signs in, reads itself and is signed out again", async (t) => {
  const { send, signIn } = await hosted(t);
  const cookie = await signIn();
  const me = await send("/api/auth/me", { cookie });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, account.email);
  assert.equal(me.body.user.password_hash, undefined);
  const logged = await send("/api/auth/logout", {
    method: "POST",
    body: {},
    cookie,
  });
  assert.equal(logged.status, 200);
  const after = await send("/api/auth/me", { cookie: logged.cookie });
  assert.equal(after.body.user, null);
});

test("analysis stays behind the session on a hosted request", async (t) => {
  const { send, signIn } = await hosted(t);
  const anonymous = await send("/api/analyze", {
    method: "POST",
    body: { text: "Send your OTP", consent: true },
  });
  assert.equal(anonymous.status, 401);
  assert.equal(anonymous.body.code, "AUTH_REQUIRED");
  const cookie = await signIn();
  const checked = await send("/api/analyze", {
    method: "POST",
    body: { text: "Send your OTP", consent: true },
    cookie,
  });
  assert.equal(checked.status, 200);
  assert.ok(checked.body.signals.length > 0);
});

test("a request for another host never reaches a route", async (t) => {
  const { send } = await hosted(t);
  const stolen = await send("/api/status", { host: "attacker.example" });
  assert.equal(stolen.status, 403);
  assert.equal(stolen.body.code, "HOST_REJECTED");
});

test("a foreign Origin is refused and no cross-origin grant is echoed", async (t) => {
  const { send, signIn } = await hosted(t);
  const cookie = await signIn();
  const forged = await send("/api/analyze", {
    method: "POST",
    body: { text: "Send your OTP", consent: true },
    headers: { Origin: "https://evil.example" },
    cookie,
  });
  assert.equal(forged.status, 403);
  assert.equal(forged.body.code, "ORIGIN_REJECTED");
  assert.equal(forged.headers["access-control-allow-origin"], undefined);
});

test("a cross-site navigation without an Origin is refused", async (t) => {
  const { send } = await hosted(t);
  const dragged = await send("/api/auth/me", {
    headers: { "Sec-Fetch-Site": "cross-site" },
  });
  assert.equal(dragged.status, 403);
  assert.equal(dragged.body.code, "ORIGIN_REJECTED");
  const referred = await send("/api/auth/me", {
    headers: { Referer: "https://evil.example/page" },
  });
  assert.equal(referred.status, 403);
  assert.equal(referred.body.code, "ORIGIN_REJECTED");
});

test("preflight is refused because a hosted ScamLens is same-origin only", async (t) => {
  const { send } = await hosted(t);
  const options = await send("/api/analyze", {
    method: "OPTIONS",
    headers: { Origin: ORIGIN, "Access-Control-Request-Method": "POST" },
  });
  assert.equal(options.status, 405);
  assert.equal(options.body.code, "METHOD_REJECTED");
});

test("a sixth login retires the oldest session and keeps the newest five", async (t) => {
  const { send } = await hosted(t);
  const cookies = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (attempt === 0) {
      const registered = await send("/api/auth/register", {
        method: "POST",
        body: account,
      });
      assert.equal(registered.status, 201);
      cookies.push(registered.cookie);
      continue;
    }
    const loggedIn = await send("/api/auth/login", {
      method: "POST",
      body: { email: account.email, password: account.password },
      cookie: cookies.at(-1),
    });
    assert.equal(loggedIn.status, 200);
    cookies.push(loggedIn.cookie);
  }
  const oldest = await send("/api/auth/me", { cookie: cookies[0] });
  assert.equal(oldest.body.user, null);
  const newest = await send("/api/auth/me", { cookie: cookies.at(-1) });
  assert.equal(newest.body.user.email, account.email);
});

test("the rewrite handoff restores only paths that start at api/", () => {
  const moved = { url: "/api?path=api/analyze&consent=1" };
  restorePath(moved);
  assert.equal(moved.url, "/api/analyze?consent=1");
  const plain = { url: "/api/auth/me" };
  restorePath(plain);
  assert.equal(plain.url, "/api/auth/me");
  for (const url of [
    "/api",
    "/api?path=",
    "/api?path=env",
    "/api?path=../etc",
    "/api?path=index.html",
  ]) {
    const kept = { url };
    restorePath(kept);
    assert.equal(kept.url, url);
  }
  const unrelated = { url: "/api/status?path=api/nope" };
  restorePath(unrelated);
  assert.equal(unrelated.url, "/api/status?path=api/nope");
});

test("the hosted entry fails closed without a database URL and an origin", async () => {
  await assert.rejects(() => hostedApp({}), /DATABASE_URL is required/);
  await assert.rejects(
    () => hostedApp({ DATABASE_URL: "postgres://user@host/db" }),
    /PUBLIC_ORIGIN is required/,
  );
});

/* The hosted database is a cold-start problem as much as a schema problem, and the
   first production deployment proved it: a slow handshake made the driver reject a
   promise nobody was holding, which ended the whole function. openPostgresStore()
   takes its client as an option so that behaviour is testable without a server. */
function fakeClient(outcomes, calls) {
  const take = () => {
    const outcome = outcomes.shift() ?? {};
    calls.queries += 1;
    if (outcome.error) return Promise.reject(outcome.error);
    return Promise.resolve(outcome.rows ?? []);
  };
  const sql = Object.assign(() => take(), {
    unsafe: () => take(),
    begin: (work) => take().then(() => work(sql)),
    end: () => Promise.resolve(),
  });
  return () => {
    calls.sql = sql;
    return sql;
  };
}

const cold = (message = "write CONNECT_TIMEOUT db.example:5432") =>
  Object.assign(new Error(message), { code: "CONNECT_TIMEOUT" });

test("a cold bootstrap is retried inside the request instead of floating away", async (t) => {
  const stray = [];
  const watch = (error) => stray.push(error);
  process.on("unhandledRejection", watch);
  t.after(() => process.off("unhandledRejection", watch));
  const calls = { queries: 0 };
  const store = openPostgresStore("postgres://user@db/app", {
    client: fakeClient(
      [{ error: cold() }, {}, { rows: [{ id: "u1", name: "Ada", email: "a@x.test" }] }],
      calls,
    ),
  });
  const user = await store.findByEmail("a@x.test");
  process.off("unhandledRejection", watch);
  assert.deepEqual(stray, [], "a rejected bootstrap must never go unhandled");
  assert.equal(user.email, "a@x.test");
  assert.equal(calls.queries, 3, "schema, schema retry, select");
});

test("a transient connection error costs one retry, not the request", async () => {
  const calls = { queries: 0 };
  const store = openPostgresStore("postgres://user@db/app", {
    client: fakeClient(
      [{}, { error: cold() }, { rows: [{ id: "u1", name: "Ada", email: "a@x.test" }] }],
      calls,
    ),
  });
  assert.equal((await store.findByEmail("a@x.test")).id, "u1");
  assert.equal(calls.queries, 3);
});

test("a real database error is reported, not quietly retried", async () => {
  const calls = { queries: 0 };
  const store = openPostgresStore("postgres://user@db/app", {
    client: fakeClient(
      [{}, { error: Object.assign(new Error("syntax error at or near SELCT"), { code: "42601" }) }],
      calls,
    ),
  });
  await assert.rejects(
    () => store.findByEmail("a@x.test"),
    /syntax error at or near/,
  );
  assert.equal(calls.queries, 2, "only the schema and the failed query");
});

test("a session write survives a cold connection by retrying its transaction", async () => {
  const calls = { queries: 0 };
  const store = openPostgresStore("postgres://user@db/app", {
    client: fakeClient([{}, { error: cold() }], calls),
  });
  const cookies = {};
  await store.startSession(
    { cookies: {} },
    {
      cookie: (name, value) => {
        cookies[name] = value;
      },
      clearCookie: () => {},
    },
    { id: "u1", name: "Ada", email: "a@x.test" },
  );
  assert.ok(validToken(cookies[COOKIE_NAME]), "a usable session cookie is set");
});

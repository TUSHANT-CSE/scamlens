import postgres from "postgres";
import { randomBytes } from "node:crypto";
import {
  COOKIE_NAME,
  SESSION_AGE,
  cookieOptions,
  hashPassword,
  publicUser,
  tokenHash,
  validToken,
} from "./auth.mjs";

/* The hosted twin of openAuthStore(). Same tables, same column types, same
   seven-day session rule and the same five-concurrent-sessions cap, so a
   local file and a deployed database are interchangeable to the rest of the
   app. It differs in two deliberate ways: every method is awaitable, because
   a networked database cannot answer synchronously, and the schema is created
   on first use rather than by a migration step nobody would run. */
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id text PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    created_at bigint NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at bigint NOT NULL,
    created_at bigint NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
`;

export function openPostgresStore(
  connectionString,
  { secureCookies = false, client = postgres } = {},
) {
  const sql = client(connectionString, {
    max: 3,
    idle_timeout: 20,
    // A serverless cold start also has to wake the database, and a first
    // handshake from another region can outlast the driver's 10s default.
    connect_timeout: 20,
    prepare: false,
    onnotice: () => {},
  });
  const applySchema = () => sql.unsafe(SCHEMA);
  /* A rejected promise nobody is holding yet becomes an unhandled rejection,
     which ends the whole function and turns one slow request into a failed
     one. The bootstrap therefore resolves to its error instead of rejecting,
     and the next request retries it where the failure can be answered. */
  let schema = applySchema().then(() => null, (error) => error);
  async function ready() {
    const failure = await schema;
    if (!failure) return;
    schema = applySchema().then(() => null, (error) => error);
    const again = await schema;
    if (again) throw again;
  }
  const TRANSIENT =
    /CONNECT_TIMEOUT|CONNECTION_REFUSED|connection is closed|ECONNRESET|ECONNREFUSED|ETIMEDOUT|socket hang up/i;
  // One retry, because the failure mode is a cold connection, not a bad query.
  async function attempt(run) {
    try {
      return await run();
    } catch (error) {
      if (!TRANSIENT.test(error?.message ?? "")) throw error;
      return run();
    }
  }
  const expire = () =>
    attempt(() => sql`DELETE FROM sessions WHERE expires_at <= ${Date.now()}`);

  return {
    async findByEmail(email) {
      await ready();
      return attempt(
        async () => (await sql`SELECT * FROM users WHERE email = ${email}`)[0],
      );
    },
    async register({ name, email, password }) {
      await ready();
      const hash = await hashPassword(password);
      const user = { id: crypto.randomUUID(), name, email };
      await attempt(() => sql`INSERT INTO users (id, name, email, password_hash, created_at)
        VALUES (${user.id}, ${name}, ${email}, ${hash}, ${Date.now()})`);
      return user;
    },
    publicUser,
    async currentUser(req) {
      const token = req.cookies?.[COOKIE_NAME];
      if (!validToken(token)) return null;
      await ready();
      await expire();
      return attempt(async () => {
        const [row] =
          await sql`SELECT users.id, users.name, users.email FROM sessions
          JOIN users ON users.id = sessions.user_id
          WHERE sessions.token_hash = ${tokenHash(token)}
            AND sessions.expires_at > ${Date.now()}`;
        return publicUser(row);
      });
    },
    async startSession(req, res, user) {
      await ready();
      const now = Date.now();
      const token = randomBytes(32).toString("base64url");
      const hash = tokenHash(token);
      const previous = req.cookies?.[COOKIE_NAME];
      await attempt(() =>
        sql.begin(async (tx) => {
          await tx`DELETE FROM sessions WHERE expires_at <= ${now}`;
          if (validToken(previous))
            await tx`DELETE FROM sessions WHERE token_hash = ${tokenHash(previous)}`;
          // At most five concurrent sessions per account, newest kept.
          await tx`DELETE FROM sessions WHERE user_id = ${user.id}
            AND token_hash NOT IN (
              SELECT token_hash FROM sessions WHERE user_id = ${user.id}
              ORDER BY created_at DESC, token_hash LIMIT 4
            )`;
          await tx`INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
            VALUES (${hash}, ${user.id}, ${now + SESSION_AGE}, ${now})`;
        }),
      );
      res.cookie(COOKIE_NAME, token, {
        ...cookieOptions(secureCookies),
        maxAge: SESSION_AGE,
      });
    },
    async logout(req, res) {
      await ready();
      const token = req.cookies?.[COOKIE_NAME];
      if (validToken(token))
        await attempt(
          () => sql`DELETE FROM sessions WHERE token_hash = ${tokenHash(token)}`,
        );
      res.clearCookie(COOKIE_NAME, cookieOptions(secureCookies));
    },
    async close() {
      await sql.end({ timeout: 2 });
    },
  };
}

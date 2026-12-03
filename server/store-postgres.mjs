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

export function openPostgresStore(connectionString, { secureCookies = false } = {}) {
  const sql = postgres(connectionString, {
    max: 3,
    idle_timeout: 10,
    connect_timeout: 10,
    prepare: false,
    onnotice: () => {},
  });
  const ready = sql.unsafe(SCHEMA).then(() => true);
  const expire = () =>
    sql`DELETE FROM sessions WHERE expires_at <= ${Date.now()}`;

  return {
    async findByEmail(email) {
      await ready;
      const [row] = await sql`SELECT * FROM users WHERE email = ${email}`;
      return row;
    },
    async register({ name, email, password }) {
      await ready;
      const hash = await hashPassword(password);
      const user = { id: crypto.randomUUID(), name, email };
      await sql`INSERT INTO users (id, name, email, password_hash, created_at)
        VALUES (${user.id}, ${name}, ${email}, ${hash}, ${Date.now()})`;
      return user;
    },
    publicUser,
    async currentUser(req) {
      const token = req.cookies?.[COOKIE_NAME];
      if (!validToken(token)) return null;
      await ready;
      await expire();
      const [row] =
        await sql`SELECT users.id, users.name, users.email FROM sessions
          JOIN users ON users.id = sessions.user_id
          WHERE sessions.token_hash = ${tokenHash(token)}
            AND sessions.expires_at > ${Date.now()}`;
      return publicUser(row);
    },
    async startSession(req, res, user) {
      await ready;
      const now = Date.now();
      const token = randomBytes(32).toString("base64url");
      const hash = tokenHash(token);
      const previous = req.cookies?.[COOKIE_NAME];
      await sql.begin(async (tx) => {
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
      });
      res.cookie(COOKIE_NAME, token, {
        ...cookieOptions(secureCookies),
        maxAge: SESSION_AGE,
      });
    },
    async logout(req, res) {
      await ready;
      const token = req.cookies?.[COOKIE_NAME];
      if (validToken(token))
        await sql`DELETE FROM sessions WHERE token_hash = ${tokenHash(token)}`;
      res.clearCookie(COOKIE_NAME, cookieOptions(secureCookies));
    },
    async close() {
      await sql.end({ timeout: 2 });
    },
  };
}

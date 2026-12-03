import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createRequire } from "node:module";
import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

/* Loaded only when the file store is actually opened, so a hosted deployment
   running on Postgres never imports node:sqlite into its serverless bundle. */
const requireDatabase = createRequire(import.meta.url);

const scrypt = promisify(scryptCallback);
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const SESSION_AGE = 7 * 24 * 60 * 60 * 1000;
export const COOKIE_NAME = "scamlens_session";
/* Shared by both stores: the file store and the hosted Postgres store must
   agree on what a session token looks like and what a client may be told. */
export const tokenHash = (token) =>
  createHash("sha256").update(token).digest("hex");
export const validToken = (token) =>
  typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
export const publicUser = (row) =>
  row ? { id: row.id, name: row.name, email: row.email } : null;
export const cookieOptions = (secure) => ({
  httpOnly: true,
  sameSite: "strict",
  secure,
  path: "/",
});
// Used only to give unknown-user login attempts the same expensive KDF operation.
const DUMMY_HASH = `scrypt$16384$8$1$${Buffer.alloc(16).toString("hex")}$${Buffer.alloc(64).toString("hex")}`;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, 64, SCRYPT);
  return `scrypt$16384$8$1$${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(password, encoded = DUMMY_HASH) {
  if (
    typeof encoded !== "string" ||
    !/^scrypt\$16384\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(encoded)
  )
    return false;
  const parts = encoded.split("$");
  const key = await scrypt(password, parts[4], 64, SCRYPT);
  return timingSafeEqual(key, Buffer.from(parts[5], "hex"));
}

export function openAuthStore(dbPath, { secureCookies = false } = {}) {
  const { DatabaseSync } = requireDatabase("node:sqlite");
  if (dbPath !== ":memory:")
    mkdirSync(dirname(dbPath), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
  `);
  if (dbPath !== ":memory:") db.exec("PRAGMA journal_mode = WAL;");

  const expire = () =>
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
  let closed = false;

  return {
    findByEmail(email) {
      return db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    },
    async register({ name, email, password }) {
      const hash = await hashPassword(password);
      const user = { id: randomUUID(), name, email };
      db.prepare(
        "INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
      ).run(user.id, name, email, hash, Date.now());
      return user;
    },
    publicUser,
    currentUser(req) {
      const token = req.cookies?.[COOKIE_NAME];
      if (!validToken(token)) return null;
      expire();
      const row = db
        .prepare(
          `SELECT users.id, users.name, users.email FROM sessions
        JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
        )
        .get(tokenHash(token), Date.now());
      return publicUser(row);
    },
    startSession(req, res, user) {
      const now = Date.now();
      const token = randomBytes(32).toString("base64url");
      db.exec("BEGIN IMMEDIATE");
      try {
        expire();
        const old = req.cookies?.[COOKIE_NAME];
        if (validToken(old))
          db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(
            tokenHash(old),
          );
        // At most five concurrent sessions per local account.
        db.prepare(
          `DELETE FROM sessions WHERE user_id = ? AND token_hash NOT IN (
          SELECT token_hash FROM sessions WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 4
        )`,
        ).run(user.id, user.id);
        db.prepare(
          "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
        ).run(tokenHash(token), user.id, now + SESSION_AGE, now);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
      res.cookie(COOKIE_NAME, token, {
        ...cookieOptions(secureCookies),
        maxAge: SESSION_AGE,
      });
    },
    logout(req, res) {
      const token = req.cookies?.[COOKIE_NAME];
      if (validToken(token))
        db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(
          tokenHash(token),
        );
      res.clearCookie(COOKIE_NAME, cookieOptions(secureCookies));
    },
    close() {
      if (!closed) {
        db.close();
        closed = true;
      }
    },
  };
}

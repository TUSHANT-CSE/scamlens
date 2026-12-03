import { createApp } from "../server/app.mjs";
import { hostedRequestGuard } from "../server/security.mjs";

/* Hosted entry point. `server/index.mjs` is still the local tool and stays bound to
   127.0.0.1; this file is what a serverless platform invokes per request, so it opens
   no port and listens on nothing. The store is the Postgres twin of the sqlite file,
   because a function instance has no durable filesystem to keep accounts in.

   The app is built once per warm instance and it fails closed: without a database URL
   and an explicit published origin it refuses to build rather than guessing an open
   posture. A hosted deployment therefore has no silent fallback to local behaviour. */
let built = null;

export async function hostedApp(env = process.env) {
  if (built) return built;
  const databaseUrl = (env.DATABASE_URL ?? "").trim();
  const publicOrigin = (env.PUBLIC_ORIGIN ?? "").trim();
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for a hosted deployment.");
  if (!publicOrigin)
    throw new Error("PUBLIC_ORIGIN is required for a hosted deployment.");
  const { openPostgresStore } = await import("../server/store-postgres.mjs");
  built = createApp({
    store: openPostgresStore(databaseUrl, { secureCookies: true }),
    guard: hostedRequestGuard({ origin: publicOrigin }),
    keyOf: (req) => req.ip ?? req.socket.remoteAddress,
    trustProxy: true,
  });
  return built;
}

/* vercel.json rewrites /api/* onto this function and passes the real path as ?path=,
   because a rewrite destination is what the app sees as req.url. When the platform
   delivers the sub-path directly instead, nothing needs restoring. Only a path that
   still starts at api/ is trusted, so a hand-made ?path= cannot address anything else. */
export function restorePath(req) {
  const [pathname, search = ""] = req.url.split("?");
  if (pathname !== "/api") return;
  const params = new URLSearchParams(search);
  const via = params.get("path");
  if (!via || !/^api(\/|$)/.test(via)) return;
  params.delete("path");
  const tail = params.toString();
  req.url = tail ? `/${via}?${tail}` : `/${via}`;
}

export default async function invoke(req, res) {
  restorePath(req);
  const app = await hostedApp();
  return app(req, res);
}

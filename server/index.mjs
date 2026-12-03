import dotenv from "dotenv";
import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.mjs";
import { localRequestGuard } from "./security.mjs";

// Configuration is local only. No environment value can change the bind address or AI endpoint.
dotenv.config({
  path: fileURLToPath(new URL("../.env", import.meta.url)),
  quiet: true,
});
const port = Number(process.env.PORT || 4318);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error("PORT must be an integer between 1024 and 65535.");
}
const app = createApp();
const web = express();
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
web.disable("x-powered-by");
web.use((req, res, next) =>
  req.path === "/api" || req.path.startsWith("/api/")
    ? app(req, res, next)
    : next(),
);
web.use(localRequestGuard);
web.use((req, res, next) => {
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
  );
  next();
});
web.use(express.static(dist, { dotfiles: "deny" }));
web.get("/{*path}", (req, res) => {
  if (!existsSync(`${dist}/index.html`))
    return res
      .status(503)
      .type("text")
      .send(
        "Run npm run build first, or use npm run dev for the development preview.",
      );
  res.sendFile(`${dist}/index.html`);
});
web.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  res
    .status(error.status || 500)
    .json({ error: "The local web server could not serve this request." });
});
const server = web.listen(port, "127.0.0.1", () => {
  console.info(`ScamLens listening locally at http://127.0.0.1:${port}`);
});
server.requestTimeout = 30000;
server.headersTimeout = 15000;
server.keepAliveTimeout = 5000;
server.maxRequestsPerSocket = 100;
server.on("error", () => {
  console.error(
    "The local API could not start. Check whether its port and data directory are available.",
  );
  app.locals.close();
  process.exitCode = 1;
});
let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  server.close(() => {
    app.locals.close();
    process.exitCode = 0;
  });
  setTimeout(() => {
    server.closeAllConnections();
    app.locals.close();
    process.exit(0);
  }, 30000).unref();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

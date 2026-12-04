import express from "express";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "node:url";
import { openAuthStore, verifyPassword } from "./auth.mjs";
import { analyzeLocal, localChat } from "./analysis.mjs";
import {
  analyzeInput,
  authInput,
  chatInput,
  HttpError,
  objectBody,
  voiceInput,
} from "./validation.mjs";
import { createProvider } from "./provider.mjs";
import { localRequestGuard, WindowLimiter } from "./security.mjs";

export function createApp({
  dbPath = fileURLToPath(new URL("../data/scamlens.sqlite", import.meta.url)),
  apiKey = process.env.OPENAI_API_KEY ?? "",
  fetchImpl = globalThis.fetch,
  /* Every default below is the local tool exactly as it has always behaved. The
     hosted entry (api/index.mjs) substitutes three things: the durable store, the
     guard that decides which requests are allowed in, and the rate-limit keys,
     which must follow a real client address instead of the proxy's socket. */
  store = openAuthStore(dbPath),
  guard = localRequestGuard,
  keyOf = (req) => req.socket.remoteAddress,
  trustProxy = false,
} = {}) {
  const key = typeof apiKey === "string" ? apiKey.trim() : "";
  const configuredModel = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  const model = /^[A-Za-z0-9_.:-]{1,100}$/.test(configuredModel)
    ? configuredModel
    : "gpt-4o-mini";
  const provider = key
    ? createProvider({ apiKey: key, model, fetchImpl })
    : null;
  const app = express();
  app.disable("x-powered-by");
  // Local mode refuses to believe any forwarding header; hosted mode sits behind one
  // proxy the platform owns, which is the only case where req.ip means anything.
  app.set("trust proxy", trustProxy);
  app.set("json escape", true);
  app.locals.close = () => store.close();

  const authLimit = new WindowLimiter({
    limit: 12,
    windowMs: 15 * 60 * 1000,
  }).middleware({ keyOf });
  const analysisLimit = new WindowLimiter({
    limit: 60,
    windowMs: 60 * 1000,
  }).middleware({ keyOf });
  const aiLimit = new WindowLimiter({
    limit: 20,
    windowMs: 60 * 1000,
  }).middleware({ keyOf });
  let activeAI = 0;
  let activeAuth = 0;

  app.use(guard);
  app.use(cookieParser());
  app.post(["/api/analyze", "/api/chat", "/api/voice"], async (req, res, next) => {
    if (!(await store.currentUser(req)))
      return next(new HttpError(401, "Sign in to continue.", "AUTH_REQUIRED"));
    next();
  });
  app.use(["/api/auth/register", "/api/auth/login"], authLimit);
  app.use(["/api/analyze", "/api/chat", "/api/voice"], analysisLimit);
  app.use((req, res, next) => {
    const hasBody =
      Number(req.get("Content-Length") || 0) > 0 ||
      req.get("Transfer-Encoding");
    if (hasBody && !req.is("application/json"))
      return next(
        new HttpError(
          415,
          "Send the request using application/json.",
          "JSON_REQUIRED",
        ),
      );
    next();
  });
  app.use(express.json({ limit: "8mb", strict: true, inflate: false }));

  function aiConsent(req, res, next) {
    if (!provider) return next();
    if (req.body?.consent !== true) {
      return next(
        new HttpError(
          400,
          "Explicit consent is required: send consent: true to share this request and any supplied context, history, or image with OpenAI.",
          "CONSENT_REQUIRED",
        ),
      );
    }
    aiLimit(req, res, next);
  }

  async function useProvider(fn) {
    if (activeAI >= 4)
      throw new HttpError(
        429,
        "The local AI request queue is busy. Please try again shortly.",
        "RATE_LIMITED",
      );
    activeAI += 1;
    try {
      return await fn();
    } finally {
      activeAI -= 1;
    }
  }

  async function useAuth(fn) {
    if (activeAuth >= 4)
      throw new HttpError(
        429,
        "Too many authentication requests are in progress.",
        "RATE_LIMITED",
      );
    activeAuth += 1;
    try {
      return await fn();
    } finally {
      activeAuth -= 1;
    }
  }

  app.get("/api/status", (req, res) => {
    res.json({
      aiConfigured: Boolean(provider),
      model,
      mode: provider ? "live" : "local",
    });
  });

  app.get("/api/auth/me", async (req, res) =>
    res.json({ user: await store.currentUser(req) }),
  );

  app.post("/api/auth/register", async (req, res) => {
    const input = authInput(req.body, true);
    if (await store.findByEmail(input.email))
      throw new HttpError(
        409,
        "An account with that email already exists.",
        "EMAIL_EXISTS",
      );
    let user;
    try {
      user = await useAuth(() => store.register(input));
    } catch (error) {
      // 2067 is sqlite's UNIQUE constraint, 23505 is Postgres' unique_violation.
      if (
        error.errcode === 2067 ||
        error.code === "23505" ||
        error.message === "UNIQUE constraint failed: users.email"
      ) {
        throw new HttpError(
          409,
          "An account with that email already exists.",
          "EMAIL_EXISTS",
        );
      }
      throw error;
    }
    await store.startSession(req, res, user);
    res.status(201).json({ user });
  });

  app.post("/api/auth/login", async (req, res) => {
    const input = authInput(req.body);
    const row = await store.findByEmail(input.email);
    const valid = await useAuth(() =>
      verifyPassword(input.password, row?.password_hash),
    );
    if (!valid || !row)
      throw new HttpError(
        401,
        "Email or password is incorrect.",
        "INVALID_CREDENTIALS",
      );
    const user = store.publicUser(row);
    await store.startSession(req, res, user);
    res.json({ user });
  });

  app.post("/api/auth/logout", async (req, res) => {
    if (req.body !== undefined) objectBody(req.body, []);
    await store.logout(req, res);
    res.json({ ok: true });
  });

  app.post("/api/analyze", aiConsent, async (req, res) => {
    const input = analyzeInput(req.body);
    if (input.image && !provider) {
      throw new HttpError(
        503,
        "Image analysis needs a configured AI provider and your consent. Please paste or type the message text instead; local mode cannot read images.",
        "IMAGE_AI_REQUIRED",
      );
    }
    const result = provider
      ? await useProvider(() => provider.analyze(input))
      : analyzeLocal(input.text);
    res.json(result);
  });

  app.post("/api/chat", aiConsent, async (req, res) => {
    const input = chatInput(req.body);
    const result = provider
      ? await useProvider(() => provider.chat(input))
      : localChat(input);
    res.json(result);
  });

  app.post("/api/voice", aiConsent, async (req, res) => {
    const input = voiceInput(req.body);
    if (!provider)
      throw new HttpError(
        503,
        "Read-aloud is unavailable without a configured AI provider.",
        "VOICE_AI_REQUIRED",
      );
    const audio = await useProvider(() => provider.voice(input));
    res.type("audio/mpeg").send(audio);
  });

  app.use((req, res, next) =>
    next(new HttpError(404, "API route not found.", "NOT_FOUND")),
  );
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === "entity.too.large")
      return res.status(413).json({
        error: "The JSON request must not exceed 8 MB.",
        code: "BODY_TOO_LARGE",
      });
    if (error.type === "entity.parse.failed")
      return res.status(400).json({
        error: "The request contains invalid JSON.",
        code: "INVALID_JSON",
      });
    if (
      error.type === "encoding.unsupported" ||
      error.type === "charset.unsupported"
    )
      return res
        .status(415)
        .json({ error: "Use uncompressed UTF-8 JSON.", code: "JSON_REQUIRED" });
    if (error instanceof HttpError)
      return res
        .status(error.status)
        .json({ error: error.message, code: error.code });
    // Do not log request bodies, images, credentials, provider responses, or exception details.
    res.status(500).json({
      error: "The service could not complete this request. Try again in a moment.",
      code: "INTERNAL_ERROR",
    });
  });

  return app;
}

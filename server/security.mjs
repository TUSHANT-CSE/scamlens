import { HttpError } from "./validation.mjs";

const LOOPBACK_ADDRESSES = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

const SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

export function localRequestGuard(req, res, next) {
  res.set(SECURITY_HEADERS);
  // Do not trust forwarding headers. This application is for a local machine, not deployment.
  if (!LOOPBACK_ADDRESSES.has(req.socket.remoteAddress)) {
    return next(
      new HttpError(
        403,
        "This API accepts only local connections.",
        "LOCAL_ONLY",
      ),
    );
  }
  const port = req.socket.localPort;
  const allowedHosts = new Set([
    `127.0.0.1:${port}`,
    `localhost:${port}`,
    "127.0.0.1:5173",
    "localhost:5173",
  ]);
  if (!allowedHosts.has(req.headers.host))
    return next(
      new HttpError(403, "Unrecognized local host.", "HOST_REJECTED"),
    );
  const allowedOrigins = new Set(
    [...allowedHosts].map((host) => `http://${host}`),
  );
  const origin = req.get("Origin");
  if (origin && !allowedOrigins.has(origin))
    return next(
      new HttpError(
        403,
        "Cross-origin requests are not allowed.",
        "ORIGIN_REJECTED",
      ),
    );
  if (!origin && req.get("Sec-Fetch-Site") === "cross-site")
    return next(
      new HttpError(
        403,
        "Cross-site requests are not allowed.",
        "ORIGIN_REJECTED",
      ),
    );
  if (!origin && req.get("Referer")) {
    try {
      if (!allowedOrigins.has(new URL(req.get("Referer")).origin))
        throw new Error();
    } catch {
      return next(
        new HttpError(
          403,
          "Cross-origin requests are not allowed.",
          "ORIGIN_REJECTED",
        ),
      );
    }
  }
  if (origin) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Access-Control-Allow-Credentials", "true");
    res.vary("Origin");
  }
  if (req.method === "OPTIONS") {
    if (
      !origin ||
      !["GET", "POST"].includes(req.get("Access-Control-Request-Method"))
    ) {
      return next(
        new HttpError(
          403,
          "This preflight request is not allowed.",
          "ORIGIN_REJECTED",
        ),
      );
    }
    const headers = (req.get("Access-Control-Request-Headers") ?? "")
      .toLowerCase()
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
    if (headers.some((header) => header !== "content-type"))
      return next(new HttpError(403, "Unsupported request headers."));
    res.set("Access-Control-Allow-Methods", "GET, POST");
    res.set("Access-Control-Allow-Headers", "Content-Type");
    return res.sendStatus(204);
  }
  next();
}

/* The local guard above refuses anything that is not this machine, which is the
   right posture for a personal tool but cannot survive a public host. This is
   the deployment variant: the loopback and port rules are replaced by an exact
   origin allow-list, so a request must arrive at the one published host and,
   if it carries an Origin or Referer, it must come from that same site. The
   client is served from the same origin, so nothing legitimate ever needs a
   cross-origin grant, and none is given here. */
export function hostedRequestGuard({ origin }) {
  const allowed = new URL(origin);
  if (allowed.protocol !== "https:")
    throw new TypeError("A hosted deployment must publish an https origin.");
  const allowedHost = allowed.host;
  const allowedOrigin = allowed.origin;
  return function guard(req, res, next) {
    res.set(SECURITY_HEADERS);
    if (req.headers.host !== allowedHost)
      return next(
        new HttpError(403, "Unrecognized host.", "HOST_REJECTED"),
      );
    const origin = req.get("Origin");
    if (origin && origin !== allowedOrigin)
      return next(
        new HttpError(
          403,
          "Cross-origin requests are not allowed.",
          "ORIGIN_REJECTED",
        ),
      );
    if (!origin && req.get("Sec-Fetch-Site") === "cross-site")
      return next(
        new HttpError(
          403,
          "Cross-site requests are not allowed.",
          "ORIGIN_REJECTED",
        ),
      );
    if (!origin && req.get("Referer")) {
      try {
        if (new URL(req.get("Referer")).origin !== allowedOrigin) throw new Error();
      } catch {
        return next(
          new HttpError(
            403,
            "Cross-origin requests are not allowed.",
            "ORIGIN_REJECTED",
          ),
        );
      }
    }
    if (req.method === "OPTIONS")
      return next(
        new HttpError(
          405,
          "This site makes same-origin requests only.",
          "METHOD_REJECTED",
        ),
      );
    next();
  };
}

export class WindowLimiter {
  constructor({ limit, windowMs, capacity = 1000 }) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.capacity = capacity;
    this.entries = new Map();
  }

  consume(key, now = Date.now()) {
    for (const [entryKey, entry] of this.entries) {
      if (entry.until <= now) this.entries.delete(entryKey);
    }
    let entry = this.entries.get(key);
    if (!entry) {
      // Do not evict active keys, which would let a caller reset a limit by flooding new keys.
      if (this.entries.size >= this.capacity)
        return { allowed: false, retryAfter: Math.ceil(this.windowMs / 1000) };
      entry = { count: 0, until: now + this.windowMs };
      this.entries.set(key, entry);
    }
    const allowed = entry.count < this.limit;
    if (allowed) entry.count += 1;
    return {
      allowed,
      retryAfter: Math.max(1, Math.ceil((entry.until - now) / 1000)),
    };
  }

  middleware({ keyOf = (req) => req.socket.remoteAddress } = {}) {
    return (req, res, next) => {
      const result = this.consume(keyOf(req));
      if (!result.allowed) {
        res.set("Retry-After", String(result.retryAfter));
        return next(
          new HttpError(
            429,
            "Too many requests. Please pause and try again later.",
            "RATE_LIMITED",
          ),
        );
      }
      next();
    };
  }
}

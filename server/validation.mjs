export class HttpError extends Error {
  constructor(status, message, code = "INVALID_REQUEST") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function objectBody(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "Send a JSON object.");
  }
  if (Object.keys(value).some((key) => !allowed.includes(key))) {
    throw new HttpError(400, "The request contains unsupported fields.");
  }
  return value;
}

export function stringValue(
  value,
  field,
  max,
  { empty = false, trim = true } = {},
) {
  if (
    typeof value !== "string" ||
    value.length > max ||
    (!empty && !value.trim())
  ) {
    throw new HttpError(
      400,
      `${field} must be ${empty ? "a" : "a non-empty"} string of at most ${max} characters.`,
    );
  }
  return trim ? value.trim() : value;
}

export function sanitizeName(value) {
  return value
    .normalize("NFKC")
    .replace(/[^\p{L}\p{M} '\-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}

export function authInput(body, register = false) {
  objectBody(
    body,
    register ? ["name", "email", "password"] : ["email", "password"],
  );
  const email = stringValue(body.email, "email", 254).toLowerCase();
  if (!/^[^\s@\u0000-\u001f]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(email)) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  const password = stringValue(body.password, "password", 128, { trim: false });
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 256) {
    throw new HttpError(
      400,
      "Use a password of 8–128 characters (at most 256 UTF-8 bytes).",
    );
  }
  const name = register
    ? sanitizeName(stringValue(body.name, "name", 80))
    : undefined;
  if (register && !name)
    throw new HttpError(400, "Enter a name containing letters.");
  return { email, password, name };
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export function validateImage(value) {
  if (typeof value !== "string")
    throw new HttpError(
      400,
      "image must be a PNG, JPEG, or WebP base64 data URL.",
    );
  if (value.length > 4 * Math.ceil(MAX_IMAGE_BYTES / 3) + 40) {
    throw new HttpError(
      413,
      "Images must be no larger than 5 MB when decoded.",
      "IMAGE_TOO_LARGE",
    );
  }
  // Canonical base64 only: Buffer.from alone silently accepts malformed input.
  const match =
    /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0)
    throw new HttpError(400, "Use a valid PNG, JPEG, or WebP base64 data URL.");
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > MAX_IMAGE_BYTES)
    throw new HttpError(
      413,
      "Images must be no larger than 5 MB when decoded.",
      "IMAGE_TOO_LARGE",
    );
  if (!bytes.length || bytes.toString("base64") !== match[2])
    throw new HttpError(400, "The image encoding is invalid.");
  const png =
    bytes.length >= 24 &&
    bytes
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    bytes.subarray(12, 16).toString("ascii") === "IHDR";
  const jpeg =
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff &&
    bytes[bytes.length - 2] === 0xff &&
    bytes[bytes.length - 1] === 0xd9;
  const webp =
    bytes.length >= 20 &&
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP" &&
    ["VP8 ", "VP8L", "VP8X"].includes(
      bytes.subarray(12, 16).toString("ascii"),
    ) &&
    bytes.readUInt32LE(4) === bytes.length - 8;
  if (!{ png, jpeg, webp }[match[1]])
    throw new HttpError(
      400,
      "Image contents do not match the declared PNG, JPEG, or WebP type.",
    );
  return value;
}

function consentInput(value) {
  if (value !== undefined && typeof value !== "boolean")
    throw new HttpError(400, "consent must be a boolean.");
  return value === true;
}

export function analyzeInput(body) {
  objectBody(body, ["text", "image", "consent"]);
  const text = stringValue(body.text, "text", 10000, {
    empty: true,
    trim: false,
  });
  const image =
    body.image === undefined ? undefined : validateImage(body.image);
  if (!text.trim() && !image)
    throw new HttpError(400, "Paste some message text or attach an image.");
  return { text, image, consent: consentInput(body.consent) };
}

export function voiceInput(body) {
  objectBody(body, ["text", "consent", "pace"]);
  const text = stringValue(body.text, "text", 1800, { trim: false });
  if (body.consent !== true)
    throw new HttpError(
      400,
      "Explicit consent is required: send consent: true to share this text with OpenAI for read-aloud.",
      "CONSENT_REQUIRED",
    );
  if (
    body.pace !== undefined &&
    body.pace !== "natural" &&
    body.pace !== "slow"
  )
    throw new HttpError(
      400,
      'pace must be "slow" or "natural".',
      "INVALID_REQUEST",
    );
  return { text, pace: body.pace ?? "natural" };
}

export function chatInput(body) {
  objectBody(body, [
    "message",
    "name",
    "context",
    "history",
    "consent",
    "topic",
  ]);
  const message = stringValue(body.message, "message", 10000);
  const topic =
    body.topic === undefined
      ? ""
      : stringValue(body.topic, "topic", 64, { empty: true });
  if (topic && !/^[a-z0-9][a-z0-9-]{0,63}$/.test(topic))
    throw new HttpError(400, "topic must be a short lower-case identifier.");
  const name =
    body.name === undefined
      ? ""
      : sanitizeName(stringValue(body.name, "name", 80, { empty: true }));
  const context =
    body.context === undefined
      ? ""
      : stringValue(body.context, "context", 10000, { empty: true });
  if (
    body.history !== undefined &&
    (!Array.isArray(body.history) || body.history.length > 12)
  ) {
    throw new HttpError(
      400,
      "history must be an array containing at most 12 messages.",
    );
  }
  const history = (body.history ?? []).map((item) => {
    objectBody(item, ["role", "content"]);
    if (!["user", "assistant"].includes(item.role))
      throw new HttpError(400, "history roles must be user or assistant.");
    return {
      role: item.role,
      content: stringValue(item.content, "history content", 2000),
    };
  });
  if (
    message.length +
      context.length +
      history.reduce((total, item) => total + item.content.length, 0) >
    20000
  ) {
    throw new HttpError(
      400,
      "The combined chat input must not exceed 20,000 characters.",
    );
  }
  return {
    message,
    name,
    context,
    history,
    topic,
    consent: consentInput(body.consent),
  };
}

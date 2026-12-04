import { randomUUID } from "node:crypto";
import {
  FEATURED_TOPICS,
  detectLanguage,
  matchGuide,
} from "./local-guides.mjs";

export const SAFETY_LIMITATIONS = [
  "This is a pattern-based assessment, not proof of fraud or a guarantee of safety.",
  "No links were opened, no link reputation was scanned, and no sender or organization was independently verified.",
];

const urgency =
  /\b(?:urgent|immediately|right now|act now|last (?:chance|warning)|within \d+ (?:minutes?|hours?)|today only|expires? (?:today|soon)|account (?:will be |is )?(?:suspended|closed|blocked))\b/i;
const payment =
  /\b(?:pay(?:ment)?|transfer|wire|send (?:money|funds)|gift cards?|bitcoin|crypto(?:currency)?|deposits?|fees?|upi|gpay|phonepe|paytm|bhim|neft|imps|rtgs|bank account|account (?:number|details)|(?:rs|inr)\.?\s*\d+)\b|₹\s*\d+/i;
const secrets =
  /\b(?:OTP|PIN|one[- ]time (?:password|code)|verification code|security code|password|passcode|recovery phrase|seed phrase)\b/i;
const secretRequest =
  /\b(?:send|share|tell|provide|give|reply|confirm|enter|read (?:out|back)|disclose)\b[^.!?\n]{0,85}\b(?:OTP|PIN|one[- ]time (?:password|code)|verification code|security code|password|passcode|recovery phrase|seed phrase)\b|\b(?:OTP|PIN|verification code|password|seed phrase)\b[^.!?\n]{0,35}\b(?:required|needed|send|share)\b/i;
const remote =
  /\b(?:install|download|open|launch|use)\b[^.!?\n]{0,70}\b(?:AnyDesk|TeamViewer|RustDesk|Quick Assist|remote (?:access|desktop|support))\b|\b(?:allow|give|grant|enable)\b[^.!?\n]{0,40}\b(?:remote access|control of (?:your |the )?(?:computer|device))\b/i;
const reward =
  /\b(?:won|winner|prize|lottery|reward|jackpot|giveaway|free (?:gift|money))\b/i;
const authority =
  /\b(?:police|IRS|HMRC|tax (?:office|department|authority)|government|court|FBI|customs|bank|officer)\b/i;
const threat =
  /\b(?:arrest(?:ed)?|warrant|prosecut(?:e|ion)|legal action|jail|deport(?:ed|ation)?|freeze|frozen|seiz(?:e|ed|ure))\b/i;

// A modest negation check prevents common educational warnings being called requests.
// These rules cannot resolve all language/context and intentionally expose that limitation.
function positiveMatch(text, pattern) {
  const flags = pattern.flags.includes("g")
    ? pattern.flags
    : `${pattern.flags}g`;
  for (const match of text.matchAll(new RegExp(pattern.source, flags))) {
    const before = text
      .slice(Math.max(0, match.index - 55), match.index)
      .split(/[.!?;\n]/)
      .at(-1);
    if (
      /\b(?:never|do not|don't|dont|avoid|not to|no need to)\b[^,]{0,45}$/i.test(
        before,
      )
    )
      continue;
    if (
      /\bno\s+(?:(?:upfront|registration|processing)\s+)?(?:fees?\s+(?:or|and)\s+)?(?:(?:upfront|registration|processing)\s+)?$/i.test(
        before,
      )
    )
      continue;
    return { text: match[0], index: match.index };
  }
  return null;
}

function evidence(text, matches) {
  const valid = matches.filter(Boolean);
  const start = Math.min(...valid.map((match) => match.index));
  const end = Math.max(
    ...valid.map((match) => match.index + match.text.length),
  );
  // Always a literal quotation, not invented or synthesized content.
  return text.slice(start, Math.min(end, start + 400));
}

export function analyzeLocal(text) {
  const signals = [];
  let high = false;
  const add = (title, detail, matches, serious = false) => {
    signals.push({ title, detail, evidence: evidence(text, matches) });
    high ||= serious;
  };
  const rushed = positiveMatch(text, urgency);
  const money = positiveMatch(text, payment);
  const code = positiveMatch(text, secretRequest);
  const control = positiveMatch(text, remote);
  const prize = positiveMatch(text, reward);
  const official = positiveMatch(text, authority);
  const intimidation = positiveMatch(text, threat);

  if (rushed && money)
    add(
      "Pressure to pay quickly",
      "Urgency paired with payment language is a common pressure tactic. Pause and verify through a contact you already trust.",
      [rushed, money],
      true,
    );
  if (code)
    add(
      "Request for a private code or credential",
      "A request to share or enter a security credential deserves particular caution. Do not give someone your OTP, PIN, password, or recovery phrase.",
      [code],
      true,
    );
  if (control)
    add(
      "Remote access request",
      "Remote-control software can let another person access accounts and files. Do not grant access to an unsolicited contact.",
      [control],
      true,
    );
  const job = positiveMatch(
    text,
    /\b(?:job|work[- ]from[- ]home|employment|recruitment)\b/i,
  );
  const upfront = positiveMatch(
    text,
    /\b(?:registration fee|processing fee|upfront fees?|refundable (?:fee|deposit)|deposit to start)\b/i,
  );
  if (job && money && upfront)
    add(
      "Job offer tied to an upfront payment",
      "Being asked to pay a registration or processing fee to secure work is a common advance-fee pattern. Verify the employer independently before paying.",
      [job, money, upfront],
      true,
    );
  if (prize && money)
    add(
      "Reward tied to a payment",
      "A supposed prize coupled with a fee or payment is a common advance-fee pattern. A reward claim is not proof that anything was won.",
      [prize, money],
      true,
    );
  if (official && intimidation)
    add(
      "Authority and threats",
      "An authority claim paired with arrest, legal, or account-seizure threats may be impersonation. Contact the organization independently.",
      [official, intimidation],
      true,
    );
  if (!high && rushed)
    add(
      "Urgency language",
      "Pressure can discourage careful checking, although urgency alone does not establish fraud.",
      [rushed],
    );
  if (
    !high &&
    money &&
    /\b(?:gift cards?|bitcoin|crypto(?:currency)?|wire)\b/i.test(money.text)
  ) {
    add(
      "Hard-to-reverse payment method",
      "Gift cards, cryptocurrency, and wire transfers can be difficult to recover. Verify who is asking before paying.",
      [money],
    );
  }

  for (const match of text.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi)) {
    const raw = match[0].replace(/[.,;!?)\]]+$/, "");
    let reason;
    try {
      const url = new URL(raw.startsWith("www.") ? `https://${raw}` : raw);
      const host = url.hostname.toLowerCase();
      if (url.username || url.password)
        reason =
          "The URL contains a username section, which can hide the actual destination.";
      else if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) || host.startsWith("["))
        reason =
          "The URL uses a numeric network address rather than a recognizable domain.";
      else if (host.split(".").some((part) => part.startsWith("xn--")))
        reason =
          "The URL uses an encoded international domain. Similar-looking letters can obscure the intended destination.";
      else if (
        [
          "bit.ly",
          "tinyurl.com",
          "t.co",
          "is.gd",
          "cutt.ly",
          "rb.gy",
          "shorturl.at",
        ].includes(host)
      )
        reason = "This shortened URL conceals its final destination.";
      else if (
        host.split(".").length > 4 ||
        /\.(?:zip|mov|click|top|xyz)$/.test(host)
      )
        reason =
          "The URL has an unusual domain structure or suffix. That alone does not establish fraud.";
      else if (url.protocol === "http:")
        reason =
          "This URL uses unencrypted HTTP. HTTPS also would not prove the site is genuine.";
    } catch {
      reason = "The URL could not be parsed normally.";
    }
    if (reason) {
      add(
        "Unusual link format",
        `${reason} Only the written URL was inspected; its reputation and contents were not checked.`,
        [{ text: raw, index: match.index }],
      );
      if (signals.length >= 10) break;
    }
  }

  const level = high ? "high" : signals.length ? "caution" : "unknown";
  return {
    id: randomUUID(),
    source: "local",
    level,
    title: high
      ? "Strong warning signs — pause before acting"
      : signals.length
        ? "Worth a closer look"
        : "Not enough evidence to judge",
    summary: high
      ? "The supplied text contains patterns commonly used in scams. This does not prove fraud, but do not act on the request until you independently verify it."
      : signals.length
        ? "Some wording or link features deserve caution. These clues alone cannot establish whether the message is genuine."
        : "No specific warning pattern was found by the local rules. That does not mean the message is safe or legitimate.",
    signals,
    nextSteps: [
      "Pause. Do not click supplied links, send money, or share codes while you are unsure.",
      "Contact the organization using its official app or a number you already know, not contact details in the message.",
      "If you already paid or shared credentials, contact your bank or account provider promptly through a trusted channel.",
    ],
    limitations: [
      ...SAFETY_LIMITATIONS,
      "Local rules may miss new scams, implied requests, context, and languages other than English. No image was examined.",
    ],
    createdAt: new Date().toISOString(),
  };
}

const LOCAL_HEAD = {
  en: "I’m in local mode: this is a deterministic safety guide, not a live AI conversation.",
  hi: "मैं लोकल मोड में हूँ: यह तय नियमों पर आधारित सुरक्षा मार्गदर्शन है, जीवित AI बातचीत नहीं।",
};
const LOCAL_CLOSE = {
  en: "I cannot verify senders, scan link reputation, or guarantee safety.",
  hi: "मैं भेजने वाले की पहचान, लिंक की प्रतिष्ठा या पूरी सुरक्षा की गारंटी नहीं दे सकती।",
};

export function localChat({ message, name, context, topic }) {
  const guide = matchGuide({
    message,
    context,
    topic,
    language: detectLanguage(`${message}\n${context}`),
  });
  const language = guide.language;
  const greeting =
    language === "hi"
      ? name
        ? `नमस्ते ${name}, मैं Miso हूँ, आपकी scam-मदद बिल्ली।`
        : "नमस्ते, मैं Miso हूँ, आपकी scam-मदद बिल्ली।"
      : name
        ? `Hi ${name}, I’m Miso, your scam-help cat.`
        : "Hi, I’m Miso, your scam-help cat.";
  const steps = guide.steps.map((step) => `• ${step}`).join("\n");
  // Rotating the suggested follow-ups by the matched topic keeps replies
  // deterministic while stopping every answer from offering the same three.
  // A rolling hash spreads topic ids over the rotation far better than a sum.
  const seed = [...guide.topicId].reduce(
    (total, char) => (total * 31 + char.charCodeAt(0)) >>> 0,
    7,
  );
  const start = seed % Math.max(FEATURED_TOPICS.length, 1);
  const suggestions = [
    ...FEATURED_TOPICS.slice(start),
    ...FEATURED_TOPICS.slice(0, start),
  ]
    .filter((topic) => topic.id !== guide.topicId)
    .slice(0, 3)
    .map((topic) => ({ id: topic.id, label: topic.label[language] }));
  return {
    reply: `${greeting} ${LOCAL_HEAD[language]}\n\n${guide.reply}\n\n${steps}\n\n${LOCAL_CLOSE[language]}`,
    source: "local",
    topicId: guide.topicId,
    language,
    suggestions,
  };
}

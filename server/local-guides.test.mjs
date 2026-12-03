import test from "node:test";
import assert from "node:assert/strict";
import {
  FEATURED_TOPICS,
  GUIDE_TOPICS,
  detectLanguage,
  matchGuide,
} from "./local-guides.mjs";

// The offline library is the product when no provider is configured, so its
// shape, tone and boundaries are treated as contracts rather than style.
test("the offline library holds at least 100 distinct guides", () => {
  assert.ok(GUIDE_TOPICS.length >= 100, `only ${GUIDE_TOPICS.length} topics`);
  const ids = GUIDE_TOPICS.map((topic) => topic.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)));
});

test("every guide answers in both languages with matched steps", () => {
  for (const topic of GUIDE_TOPICS) {
    for (const field of ["label", "reply", "steps"]) {
      assert.ok(topic[field]?.en, `${topic.id} missing ${field}.en`);
      assert.ok(topic[field]?.hi, `${topic.id} missing ${field}.hi`);
    }
    assert.match(topic.label.hi, /[\u0900-\u097F]/u, `${topic.id} label`);
    assert.match(topic.reply.hi, /[\u0900-\u097F]/u, `${topic.id} reply`);
    assert.equal(
      topic.steps.hi.length,
      topic.steps.en.length,
      `${topic.id} step count`,
    );
    assert.equal(topic.steps.en.length, 3, `${topic.id} should give 3 steps`);
    assert.ok(topic.reply.en.length <= 1400, `${topic.id} reply too long`);
    assert.ok(Array.isArray(topic.patterns), `${topic.id} patterns`);
    for (const pattern of topic.patterns)
      assert.ok(pattern instanceof RegExp, `${topic.id} pattern type`);
  }
});

test("guides stay advice, never a verdict, and name no invented contacts", () => {
  const verdict =
    /\b(?:this is a scam|it is a scam|definitely fake|is fake|guaranteed safe|100% safe|totally legitimate)\b/i;
  for (const topic of GUIDE_TOPICS) {
    for (const text of [
      topic.reply.en,
      topic.reply.hi,
      ...topic.steps.en,
      ...topic.steps.hi,
    ]) {
      assert.ok(!verdict.test(text), `${topic.id} claims a verdict`);
      // 1930 is the only helpline the guides may name; long digit runs would be
      // invented numbers copied from a real complaint.
      assert.ok(!/\d{7,}/.test(text), `${topic.id} contains a long number`);
      for (const url of text.match(/https?:\/\/\S+|[\w-]+\.gov\.in/gu) ?? [])
        assert.equal(url, "cybercrime.gov.in", `${topic.id} names ${url}`);
    }
  }
});

test("recognised wording routes to the matching guide", () => {
  const cases = [
    ["please share the OTP sent to your number", "otp-request"],
    ["I got an OTP on my phone that I never asked for", "unexpected-otp"],
    ["he said install anydesk to fix my net banking", null],
    ["I received money in my account by mistake, what now", null],
    ["", "general-pause"],
  ];
  for (const [message, expected] of cases) {
    const guide = matchGuide({ message, context: "" });
    assert.ok(guide.reply.length > 40, `empty reply for "${message}"`);
    assert.equal(guide.steps.length, 3);
    if (expected) assert.equal(guide.topicId, expected, `for "${message}"`);
  }
});

test("an explicit topic id wins over wording similarity", () => {
  const guide = matchGuide({
    message: "Gift card payment",
    context: "",
    topic: "upi-pin-receive",
  });
  assert.equal(guide.topicId, "upi-pin-receive");
  assert.equal(guide.steps.length, 3);
  // Unknown ids fall back to normal matching rather than failing.
  assert.equal(
    matchGuide({
      message: "someone asked for my otp",
      context: "",
      topic: "no",
    }).topicId,
    "otp-request",
  );
});

test("unrelated conversation still gets the general pause guide", () => {
  const guide = matchGuide({
    message: "What a lovely morning, the tea is perfect today.",
    context: "",
  });
  assert.equal(guide.topicId, "general-pause");
  assert.match(guide.reply, /Pause before you reply, pay, or click/u);
});

test("Hindi wording is answered in Hindi", () => {
  assert.equal(detectLanguage("मुझे UPI PIN माँगने का फोन आया"), "hi");
  assert.equal(detectLanguage("someone asked for my PIN"), "en");
  assert.equal(detectLanguage(undefined), "en");
  const guide = matchGuide({
    message: "बैंक से KYC अपडेट के लिए UPI PIN माँगा गया",
    language: "hi",
  });
  assert.equal(guide.language, "hi");
  assert.match(guide.reply, /[\u0900-\u097F]/u);
  assert.match(guide.steps.join(" "), /[\u0900-\u097F]/u);
});

test("matching is deterministic and never invents a topic", () => {
  const message = "a caller asked me to enter my UPI PIN to receive money";
  const first = matchGuide({ message, context: "" });
  assert.deepEqual(first, matchGuide({ message, context: "" }));
  assert.ok(GUIDE_TOPICS.some((topic) => topic.id === first.topicId));
});

test("quoted refusals are not read as requests for secrets", () => {
  const guide = matchGuide({
    message:
      "I told him I never share my OTP with anyone, so nothing happened.",
    context: "",
  });
  assert.notEqual(guide.topicId, "unexpected-otp");
});

test("featured topics are real guides with bilingual labels", () => {
  assert.ok(FEATURED_TOPICS.length >= 8);
  const ids = new Set(GUIDE_TOPICS.map((topic) => topic.id));
  for (const topic of FEATURED_TOPICS) {
    assert.ok(ids.has(topic.id), `${topic.id} is not a guide`);
    assert.ok(topic.label.en.length > 3);
    assert.match(topic.label.hi, /[\u0900-\u097F]/u);
  }
  assert.equal(
    new Set(FEATURED_TOPICS.map((topic) => topic.id)).size,
    FEATURED_TOPICS.length,
  );
});

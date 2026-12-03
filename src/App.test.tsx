import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { samples, type Report } from "./lib";

const report: Report = {
  id: "test-check-1",
  source: "local",
  level: "high",
  title: "Pause before sharing a code",
  summary: "This wording asks for a private OTP.",
  signals: [
    {
      title: "Private code request",
      detail: "Do not share a code with a caller.",
      evidence: "share the OTP",
    },
  ],
  nextSteps: ["Contact your bank independently."],
  limitations: ["This is not a guarantee of safety."],
  createdAt: "2026-12-03T10:00:00.000Z",
};
let live = false;
let calls: { path: string; body: any }[] = [];
let session: null | { id: string; name: string; email: string } = null;
let providerFailure = false;
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });

beforeEach(() => {
  live = false;
  calls = [];
  session = null;
  providerFailure = false;
  localStorage.setItem("scamlens-pause", "true");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, options?: RequestInit) => {
      const body = options?.body ? JSON.parse(String(options.body)) : undefined;
      calls.push({ path: url, body });
      if (url.endsWith("/status"))
        return json({
          aiConfigured: live,
          model: "test-model",
          mode: live ? "live" : "local",
        });
      if (url.endsWith("/auth/me")) return json({ user: session });
      if (url.endsWith("/auth/register")) {
        session = { id: "test-user", name: body.name, email: body.email };
        return json({ user: session }, 201);
      }
      if (url.endsWith("/auth/login")) {
        if (Object.hasOwn(body, "name"))
          return json({ error: "Unexpected name field." }, 400);
        session = { id: "test-user", name: "Avery", email: body.email };
        return json({ user: session });
      }
      if (url.endsWith("/auth/logout")) {
        session = null;
        return json({ ok: true });
      }
      if (url.endsWith("/analyze"))
        return providerFailure
          ? json(
              {
                error:
                  "The AI provider is unavailable. No live assessment was completed.",
              },
              502,
            )
          : json({ ...report, source: live ? "ai" : "local" });
      if (url.endsWith("/chat"))
        return json({
          reply: `Hi ${body.name || "friend"}, keep your OTP private. This is local guidance.`,
          source: "local",
          topicId: "unexpected-otp",
          language: "en",
          suggestions: [
            { id: "upi-pin-receive", label: "UPI PIN to receive money" },
            { id: "loan-approval-fee", label: "Loan fee before release" },
            { id: "gift-card-payment", label: "Gift card payment" },
          ],
        });
      return json({ error: "Unexpected endpoint." }, 404);
    }),
  );
});

async function boot(authenticated = true) {
  const actor = userEvent.setup();
  if (authenticated)
    session = { id: "test-user", name: "Avery", email: "avery@example.test" };
  render(<App />);
  if (authenticated)
    await screen.findByRole("button", {
      name: live ? /AI companion connected/ : /Local guide mode/,
    });
  else await screen.findByRole("heading", { name: "Your calm starts here." });
  return actor;
}
async function openScanner(actor: ReturnType<typeof userEvent.setup>) {
  await actor.click(screen.getByRole("button", { name: "A “bank” text" }));
  await screen.findByRole("textbox", { name: "Message to check" });
}

describe("ScamLens integrated screens", () => {
  it("labels local mode honestly and never claims the AI is connected", async () => {
    await boot();
    expect(
      screen.getByRole("heading", {
        name: "A little pause. A clearer picture.",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /AI companion connected/ }),
    ).toBeNull();
    expect(calls.filter((call) => call.body)).toHaveLength(0);
  });
  it("opens with a login gate that cannot be dismissed to bypass authentication", async () => {
    const actor = await boot(false);
    expect(
      screen.queryByRole("navigation", { name: "Main navigation" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Guest" })).toBeNull();
    await actor.keyboard("{Escape}");
    expect(
      screen.getByRole("heading", { name: "Your calm starts here." }),
    ).toBeTruthy();
    expect(
      calls.some(
        (call) => call.path.endsWith("/analyze") || call.path.endsWith("/chat"),
      ),
    ).toBe(false);
  });
  it("creates an account before showing the personalized sanctuary", async () => {
    const actor = await boot(false);
    await actor.click(screen.getByRole("button", { name: "Create account" }));
    await actor.type(
      screen.getByRole("textbox", { name: "What should Miso call you?" }),
      "Avery",
    );
    await actor.type(
      screen.getByRole("textbox", { name: "Email address" }),
      "avery@example.test",
    );
    await actor.type(
      screen.getByLabelText("Password", { exact: true }),
      "example-only-test-password",
    );
    await actor.click(
      screen.getByRole("button", { name: "Create my sanctuary" }),
    );
    await screen.findByRole("navigation", { name: "Main navigation" });
    await actor.click(screen.getByRole("button", { name: "Meet Miso" }));
    expect(screen.getByText(/Hey Avery! I’m Miso/)).toBeTruthy();
    expect(calls.some((call) => call.path.endsWith("/auth/register"))).toBe(
      true,
    );
  });
  it("switches to night mode from the login gate cord and remembers it", async () => {
    const actor = await boot(false);
    await actor.click(
      screen.getByRole("button", { name: "Switch to dark mode" }),
    );
    expect(document.documentElement.dataset.theme).toBe("night");
    expect(localStorage.getItem("scamlens-theme")).toContain("night");
    await actor.click(
      screen.getByRole("button", { name: "Switch to light mode" }),
    );
    expect(document.documentElement.dataset.theme).toBe("day");
  });
  it("opens the voice orb view from the status island without sending anything", async () => {
    const actor = await boot();
    await actor.click(screen.getByRole("button", { name: /^Open Miso —/ }));
    expect(
      screen
        .getByRole("button", { name: "Talk out loud" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "Enable spoken replies" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      (
        screen.getByRole("checkbox", {
          name: /Allow browser speech recognition/,
        }) as HTMLInputElement
      ).checked,
    ).toBe(false);
    expect(calls.some((call) => call.path.endsWith("/chat"))).toBe(false);
    expect(calls.some((call) => call.path.endsWith("/voice"))).toBe(false);
  });
  it("returns to the login gate when the session expires", async () => {
    const actor = await boot();
    session = null;
    vi.mocked(fetch).mockImplementationOnce(async () =>
      json({ error: "Sign in to continue." }, 401),
    );
    await openScanner(actor);
    await actor.click(
      screen.getByRole("button", { name: "Check this message" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Your calm starts here." }),
    ).toBeTruthy();
    expect(screen.queryByRole("heading", { name: report.title })).toBeNull();
  });
  it("submits the login contract without the registration-only name field", async () => {
    const actor = await boot(false);
    await actor.type(
      screen.getByRole("textbox", { name: "Email address" }),
      "avery@example.test",
    );
    await actor.type(
      screen.getByLabelText("Password", { exact: true }),
      "example-only-test-password",
    );
    await actor.click(
      screen.getByRole("button", { name: "Step into your sanctuary" }),
    );
    await screen.findByRole("button", { name: "Open profile for Avery" });
    expect(calls.find((call) => call.path.endsWith("/login"))?.body).toEqual({
      email: "avery@example.test",
      password: "example-only-test-password",
    });
  });
  it("analyzes a sample without saving it automatically", async () => {
    const actor = await boot();
    await openScanner(actor);
    expect(
      (
        screen.getByRole("textbox", {
          name: "Message to check",
        }) as HTMLTextAreaElement
      ).value,
    ).toBe(samples[0].text);
    await actor.click(
      screen.getByRole("button", { name: "Check this message" }),
    );
    await screen.findByRole("heading", { name: report.title });
    expect(localStorage.getItem("scamlens-saved-account-test-user")).toBeNull();
    expect(screen.getByText("share the OTP")).toBeTruthy();
    expect(
      calls.find((call) => call.path.endsWith("/analyze"))?.body.consent,
    ).toBe(false);
  });
  it("saves only on request and does not duplicate a check", async () => {
    const actor = await boot();
    await openScanner(actor);
    await actor.click(
      screen.getByRole("button", { name: "Check this message" }),
    );
    await screen.findByRole("heading", { name: report.title });
    await actor.click(screen.getByRole("button", { name: "Save check" }));
    await actor.click(screen.getByRole("button", { name: "Save check" }));
    expect(
      JSON.parse(
        localStorage.getItem("scamlens-saved-account-test-user") || "[]",
      ),
    ).toHaveLength(1);
    await actor.click(screen.getByRole("button", { name: /Saved checks/ }));
    await screen.findByRole("heading", { name: "Clarity worth keeping." });
    await actor.click(
      screen.getByRole("button", { name: /Remove saved check/ }),
    );
    expect(
      await screen.findByRole("heading", { name: "Nothing tucked away. Yet." }),
    ).toBeTruthy();
  });
  it("requires consent before sending a live analysis", async () => {
    live = true;
    const actor = await boot();
    await openScanner(actor);
    const button = screen.getByRole("button", {
      name: "Check this message",
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    await actor.click(
      screen.getByRole("checkbox", { name: /I agree to send/ }),
    );
    expect(button.disabled).toBe(false);
    await actor.click(button);
    await screen.findByRole("heading", { name: report.title });
    expect(
      calls.find((call) => call.path.endsWith("/analyze"))?.body.consent,
    ).toBe(true);
  });
  it("reports provider errors without a fabricated assessment", async () => {
    live = true;
    providerFailure = true;
    const actor = await boot();
    await openScanner(actor);
    await actor.click(
      screen.getByRole("checkbox", { name: /I agree to send/ }),
    );
    await actor.click(
      screen.getByRole("button", { name: "Check this message" }),
    );
    expect((await screen.findByRole("alert")).textContent).toContain(
      "No live assessment",
    );
    expect(screen.queryByRole("heading", { name: report.title })).toBeNull();
  });
  it("shows the screenshot connection requirement and rejects bad file types", async () => {
    const actor = await boot();
    await openScanner(actor);
    await actor.click(screen.getByRole("tab", { name: "Upload screenshot" }));
    expect(screen.getByText(/Screenshot reading needs live AI/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Upload screenshot"), {
      target: {
        files: [new File(["not an image"], "note.txt", { type: "text/plain" })],
      },
    });
    expect(screen.getByRole("alert").textContent).toContain(
      "PNG, JPG, or WebP",
    );
  });
  it("opens Miso through the cat and sends a name-aware local chat", async () => {
    localStorage.setItem("scamlens-name", '"Avery"');
    const actor = await boot();
    await actor.click(screen.getByRole("button", { name: "Talk to Miso" }));
    await actor.click(
      screen.getByRole("button", { name: "Someone asked for my OTP" }),
    );
    expect(
      await screen.findByText(
        "Hi Avery, keep your OTP private. This is local guidance.",
      ),
    ).toBeTruthy();
    expect(calls.find((call) => call.path.endsWith("/chat"))?.body.name).toBe(
      "Avery",
    );
    expect(localStorage.getItem("scamlens-chat")).toBeNull();
  });
  it("continues the offline conversation with follow-up topics and Hindi voice controls", async () => {
    const actor = await boot();
    await actor.click(screen.getByRole("button", { name: "Talk to Miso" }));
    await actor.click(
      screen.getByRole("button", { name: "Someone asked for my OTP" }),
    );
    const chip = await screen.findByRole("button", {
      name: "Loan fee before release",
    });
    expect(
      screen.getByRole("button", { name: "UPI PIN to receive money" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Gift card payment" }),
    ).toBeTruthy();
    await actor.click(chip);
    expect(
      calls
        .filter((call) => call.path.endsWith("/chat"))
        .map((call) => call.body.message),
    ).toEqual(["Someone asked for my OTP", "Loan fee before release"]);
    await waitFor(() =>
      // One static greeting bubble plus the two sent replies.
      expect(document.querySelectorAll(".chat-bubble.assistant")).toHaveLength(
        3,
      ),
    );
    await actor.click(screen.getByRole("button", { name: "Talk out loud" }));
    expect(screen.getByText("You speak")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Slow and clear" })).toBeTruthy();
    await actor.click(screen.getByRole("button", { name: "हिन्दी" }));
    expect(
      screen.getByText("ऑर्ब दबाकर हिन्दी में बोलिए, फिर भेजने से पहले शब्द देख लीजिए।"),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "English" })).toBeTruthy();
  });
  it("opens field guide explanations and the safety quiz", async () => {
    const actor = await boot();
    await actor.click(screen.getByRole("button", { name: "Field guide" }));
    await screen.findByRole("heading", {
      name: "Know the tricks. Keep your calm.",
    });
    await actor.click(screen.getByRole("button", { name: /THE URGENCY TRAP/ }));
    expect(
      screen.getByText(/Your electricity disconnects tonight/),
    ).toBeTruthy();
    await actor.click(screen.getByRole("button", { name: "No, pause first" }));
    expect(screen.getByRole("status").textContent).toContain(
      "Receiving money does not require your UPI PIN",
    );
  });
  it("exposes keyboard-friendly preferences and a persistent motion control", async () => {
    const actor = await boot();
    await actor.click(screen.getByRole("button", { name: "Open preferences" }));
    const toggle = screen.getByRole("switch", { name: "Ambient motion" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    await actor.click(toggle);
    expect(localStorage.getItem("scamlens-pause")).toBe("false");
    expect(
      screen
        .getByRole("switch", { name: "Miso voice" })
        .getAttribute("aria-checked"),
    ).toBe("false");
  });
  it("mutes interface sound from the header and remembers the choice", async () => {
    const actor = await boot();
    const mute = screen.getByRole("switch", { name: /interface sounds/i });
    const wasOn = mute.getAttribute("aria-checked") === "true";
    // The glints are pure decoration, so they must stay out of the a11y tree.
    expect(
      document.querySelector(".sparkles")?.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(document.querySelectorAll(".glint").length).toBeGreaterThan(6);
    await actor.click(mute);
    expect(
      JSON.parse(localStorage.getItem("scamlens-material") || "{}").sound,
    ).toBe(!wasOn);
    expect(
      screen
        .getByRole("switch", {
          name: wasOn ? /unmute interface sounds/i : /mute interface sounds/i,
        })
        .getAttribute("aria-checked"),
    ).toBe(String(!wasOn));
    await actor.click(screen.getByRole("button", { name: "Open preferences" }));
    expect(
      screen
        .getByRole("switch", { name: "Interface sound" })
        .getAttribute("aria-checked"),
    ).toBe(String(!wasOn));
    // jsdom reports no vibration motor, so the haptics switch says so plainly.
    expect(
      screen.getByRole("switch", { name: "Haptics" }).hasAttribute("disabled"),
    ).toBe(true);
  });
  it("keeps a message draft in memory when switching screens", async () => {
    const actor = await boot();
    await openScanner(actor);
    const textbox = screen.getByRole("textbox", { name: "Message to check" });
    await actor.clear(textbox);
    await actor.type(textbox, "My private draft");
    await actor.click(screen.getByRole("button", { name: "Field guide" }));
    await screen.findByRole("heading", {
      name: "Know the tricks. Keep your calm.",
    });
    await actor.click(screen.getByRole("button", { name: "Check a message" }));
    expect(
      (
        (await screen.findByRole("textbox", {
          name: "Message to check",
        })) as HTMLTextAreaElement
      ).value,
    ).toBe("My private draft");
    expect(Object.values(localStorage).join("")).not.toContain(
      "My private draft",
    );
  });
  it("requests separate consent before AI chat even after an AI analysis", async () => {
    live = true;
    const actor = await boot();
    await openScanner(actor);
    await actor.click(
      screen.getByRole("checkbox", { name: /I agree to send/ }),
    );
    await actor.click(
      screen.getByRole("button", { name: "Check this message" }),
    );
    await screen.findByRole("heading", { name: report.title });
    await actor.click(
      screen.getByRole("button", { name: /A bit overwhelmed/ }),
    );
    expect(
      screen.getByRole("checkbox", { name: /Allow messages/ }),
    ).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: "Someone asked for my OTP",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(calls.filter((call) => call.path.endsWith("/chat"))).toHaveLength(0);
  });
  it("requires confirmation before clearing saved checks", async () => {
    localStorage.setItem(
      "scamlens-saved-account-test-user",
      JSON.stringify([report]),
    );
    const actor = await boot();
    await actor.click(screen.getByRole("button", { name: /Saved checks/ }));
    await screen.findByRole("button", { name: "Clear saved checks" });
    await actor.click(
      screen.getByRole("button", { name: "Clear saved checks" }),
    );
    expect(
      JSON.parse(
        localStorage.getItem("scamlens-saved-account-test-user") || "[]",
      ),
    ).toHaveLength(1);
    await actor.click(
      within(
        screen.getByRole("dialog", { name: "Clear saved checks" }),
      ).getByRole("button", { name: "Clear checks" }),
    );
    expect(
      JSON.parse(
        localStorage.getItem("scamlens-saved-account-test-user") || "[]",
      ),
    ).toHaveLength(0);
  });
  it("keeps rescue progress and language on this device", async () => {
    const actor = await boot();
    await actor.click(
      screen.getByRole("button", { name: /Already sent money or an OTP/ }),
    );
    const dialog = screen.getByRole("dialog", { name: "What to do now" });
    await actor.click(
      within(dialog).getByRole("button", { name: /Call 1930/ }),
    );
    expect(
      JSON.parse(localStorage.getItem("scamlens-rescue-done") || "[]"),
    ).toEqual(["helpline"]);
    expect(within(dialog).getByRole("status").textContent).toContain(
      "1 of 11 done",
    );
    await actor.click(within(dialog).getByRole("button", { name: "हिन्दी" }));
    expect(
      within(dialog).getByRole("button", { name: /1930 पर कॉल करें/ }),
    ).toBeTruthy();
    expect(localStorage.getItem("scamlens-rescue-lang")).toBe('"hi"');
    expect(localStorage.getItem("scamlens-theme")).toBe('"day"');
  });
  it("keeps rescue reference numbers local and names no third-party number", async () => {
    const actor = await boot();
    await actor.click(
      screen.getByRole("button", { name: /Already sent money or an OTP/ }),
    );
    const dialog = screen.getByRole("dialog", { name: "What to do now" });
    const field = within(dialog).getByLabelText(
      "Cybercrime complaint reference",
    );
    await actor.type(field, "CR-2026-009912");
    expect(localStorage.getItem("scamlens-rescue-refs")).toContain(
      "CR-2026-009912",
    );
    expect(calls.filter((call) => call.body)).toHaveLength(0);
    const card = within(dialog).getByRole("img");
    expect(card.getAttribute("aria-label")).toContain(
      "1930 · cybercrime.gov.in",
    );
    // No long digit runs anywhere: the list never invents a phone number.
    expect(dialog.textContent?.match(/\d{6,}/g) ?? []).toEqual([]);
  });
  it("lets the meteors fall on the sanctuary page only", async () => {
    const actor = await boot();
    expect(document.querySelectorAll(".ambient-scene__meteor")).toHaveLength(7);
    await actor.click(screen.getByRole("button", { name: "Field guide" }));
    await screen.findByRole("heading", {
      name: "Know the tricks. Keep your calm.",
    });
    expect(document.querySelector(".ambient-scene__meteors")).toBeNull();
  });
  it("walks the check pipeline to a level-tinted verdict", async () => {
    const actor = await boot();
    await openScanner(actor);
    const stages = () =>
      [...document.querySelectorAll<HTMLElement>(".chain-step")].map(
        (node) => node.dataset.state,
      );
    expect(stages()).toEqual(["done", "idle", "idle", "idle"]);
    await actor.click(
      screen.getByRole("button", { name: "Check this message" }),
    );
    await screen.findByRole("heading", { name: report.title });
    const nodes = [...document.querySelectorAll<HTMLElement>(".chain-step")];
    expect(nodes.map((node) => node.dataset.state)).toEqual([
      "done",
      "done",
      "done",
      "done-high",
    ]);
  });
  it("offers the rescue list beside a finished check", async () => {
    const actor = await boot();
    await openScanner(actor);
    await actor.click(
      screen.getByRole("button", { name: "Check this message" }),
    );
    await screen.findByRole("heading", { name: report.title });
    await actor.click(
      screen.getByRole("button", { name: /Already sent money or an OTP/ }),
    );
    expect(
      await screen.findByRole("heading", { name: "What to do now" }),
    ).toBeTruthy();
  });
});

export type User = { id: string | number; name: string; email: string };
export type Status = {
  aiConfigured: boolean;
  model: string;
  mode: "live" | "local";
};
export type Report = {
  id: string;
  source: "local" | "ai";
  level: "high" | "caution" | "unknown";
  title: string;
  summary: string;
  signals: { title: string; detail: string; evidence: string }[];
  nextSteps: string[];
  limitations: string[];
  createdAt: string;
};
export type ChatSuggestion = { id: string; label: string };
export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  source?: "local" | "ai";
  suggestions?: ChatSuggestion[];
};

export async function api<T>(
  path: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth/"))
      window.dispatchEvent(new Event("scamlens:auth-required"));
    throw new Error(
      data?.error ||
        data?.message ||
        "The connection did not finish. Please try again.",
    );
  }
  if (!data) throw new Error("The server returned an unreadable response.");
  return data as T;
}

export function stored<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function store(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export const samples = [
  {
    name: "The urgent bank text",
    category: "Bank impersonation",
    text: "URGENT: Your bank account will be blocked in 30 minutes. Complete KYC at https://bank-verify.example/login and share the OTP with our support agent to avoid suspension.",
  },
  {
    name: "The too-good job offer",
    category: "Upfront payment",
    text: "Congratulations! You are selected for a work-from-home job earning ₹8,000 daily. No interview needed. Pay a refundable registration fee of ₹1,999 now to secure your spot. Offer expires in 1 hour.",
  },
  {
    name: "An ordinary reminder",
    category: "Not enough evidence",
    text: "Hi, our library book club meets at 4 pm on Saturday. Bring the book you borrowed last week. See you there!",
  },
];
export const guides = [
  {
    title: "Pressure is a warning sign.",
    tag: "THE URGENCY TRAP",
    description:
      "“Act in 10 minutes” is designed to stop you thinking. A legitimate request can wait while you verify.",
    example:
      "Your electricity disconnects tonight. Pay this number immediately.",
    action:
      "Contact the provider using the number on a bill you already trust.",
    color: "peach",
  },
  {
    title: "An OTP is not a conversation.",
    tag: "THE SECRET REQUEST",
    description:
      "Never share an OTP, UPI PIN, password, or recovery phrase with someone who contacts you.",
    example: "Read your OTP to me so I can cancel this fraudulent transaction.",
    action:
      "End the conversation. Open your bank’s app independently and check there.",
    color: "sage",
  },
  {
    title: "A small fee. A big promise.",
    tag: "THE REWARD TRAP",
    description:
      "Paying to receive a prize, unlock a job, or withdraw supposed earnings is a classic advance-fee pattern.",
    example: "You won ₹50,000! Pay ₹499 in processing fees to claim it.",
    action:
      "Do not pay. Verify the offer independently, not through the sender’s contact details.",
    color: "lavender",
  },
  {
    title: "A familiar logo proves little.",
    tag: "THE IDENTITY TRAP",
    description:
      "Logos, caller IDs, and profile photos can be copied. Even a secure-looking link is not proof of trust.",
    example:
      "A bank-branded message links to bank-support.example for a refund.",
    action:
      "Navigate to the service yourself. Do not use the link or call the supplied number.",
    color: "blue",
  },
];

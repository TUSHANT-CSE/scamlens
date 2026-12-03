import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowUp,
  Check,
  LoaderCircle,
  MessageCircle,
  Mic,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import MisoCat from "./MisoCat";
import VoiceOrb from "./VoiceOrb";
import DynamicIsland, { type ActivityState } from "./DynamicIsland";
import Dialog from "./Dialog";
import { useSpeechInput, type VoicePace } from "../useMisoVoice";
import {
  api,
  type ChatMessage,
  type ChatSuggestion,
  type Report,
  type Status,
} from "../lib";

type Props = {
  open: boolean;
  onClose: () => void;
  name: string;
  status: Status | null;
  consent: boolean;
  setConsent: (value: boolean) => void;
  report: Report | null;
  voice: boolean;
  toggleVoice: () => void;
  speak: (text: string) => void | Promise<void>;
  speaking: boolean;
  preparing: boolean;
  stopVoice: () => void;
  reducedMotion: boolean;
  night: boolean;
  pace: VoicePace;
  setPace: (value: VoicePace) => void;
  hindiVoiceReady: boolean;
  identity: string;
  view: "chat" | "voice";
  setView: (value: "chat" | "voice") => void;
  onActivity: (state: ActivityState) => void;
  notify: (text: string) => void;
  notice?: string;
};
// Local guides are written with bullet steps; a screen reader of “bullet” adds
// nothing to a spoken reply.
const spoken = (text: string) => text.replace(/[•▪]\s*/gu, "");
export default function Chat({
  open,
  onClose,
  name,
  status,
  consent,
  setConsent,
  report,
  voice,
  toggleVoice,
  speak,
  speaking,
  preparing,
  stopVoice,
  reducedMotion,
  night,
  pace,
  setPace,
  hindiVoiceReady,
  identity,
  view,
  setView,
  onActivity,
  notify,
  notice,
}: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [micConsent, setMicConsent] = useState(false);
  const [micLang, setMicLang] = useState<"en" | "hi">("en");
  const [voiceError, setVoiceError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const request = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const current = useRef({ open, voice });
  current.current = { open, voice };
  const onTranscript = useCallback((text: string) => {
    setDraft((previous) =>
      [previous.trim(), text.trim()].filter(Boolean).join(" ").slice(0, 2000),
    );
  }, []);
  const recognitionNotice = useCallback(
    (text: string) => {
      setVoiceError(text);
      notify(text);
    },
    [notify],
  );
  const microphone = useSpeechInput({
    onTranscript,
    notify: recognitionNotice,
    language: micLang,
  });
  const { cancel: cancelMicrophone, stop: stopMicrophone } = microphone;
  const activity: ActivityState = microphone.listening
    ? "listening"
    : busy
      ? "thinking"
      : preparing
        ? "preparing"
        : speaking
          ? "speaking"
          : "idle";
  useEffect(() => {
    if (open) onActivity(activity);
  }, [activity, open, onActivity]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "instant", block: "end" });
  }, [messages, busy]);
  useEffect(() => {
    request.current?.abort();
    generation.current++;
    setMessages([]);
    setDraft("");
    setError("");
    setBusy(false);
    setMicConsent(false);
    cancelMicrophone();
  }, [identity, cancelMicrophone]);
  useEffect(() => {
    if (!open) {
      request.current?.abort();
      generation.current++;
      setBusy(false);
      cancelMicrophone();
      stopVoice();
      onActivity("idle");
    }
  }, [open, cancelMicrophone, stopVoice, onActivity]);
  useEffect(
    () => () => {
      request.current?.abort();
      generation.current++;
    },
    [],
  );
  const send = async (value: string, topic?: string) => {
    const text = value.trim();
    if (
      !text ||
      busy ||
      !status ||
      microphone.listening ||
      (status.aiConfigured && !consent)
    )
      return;
    cancelMicrophone();
    stopVoice();
    setBusy(true);
    setError("");
    setDraft("");
    const id = ++generation.current;
    const history = messages
      .slice(-6)
      .map(({ role, content }) => ({ role, content: content.slice(0, 2000) }));
    setMessages((value) => [...value, { role: "user", content: text }]);
    request.current = new AbortController();
    try {
      const response = await api<{
        reply: string;
        source: "ai" | "local";
        suggestions?: ChatSuggestion[];
      }>(
        "/chat",
        {
          message: text,
          name,
          history,
          topic,
          context: report ? `${report.title}\n${report.summary}` : "",
          consent,
        },
        request.current.signal,
      );
      if (id !== generation.current || !current.current.open) return;
      setMessages((value) => [
        ...value,
        {
          role: "assistant",
          content: response.reply,
          source: response.source,
          suggestions: response.suggestions,
        },
      ]);
      if (current.current.voice) void speak(spoken(response.reply));
    } catch (err) {
      if (
        id === generation.current &&
        !(err instanceof DOMException && err.name === "AbortError")
      ) {
        setError(
          err instanceof Error
            ? err.message
            : "That reply did not arrive. Please try again.",
        );
        setDraft(text);
      }
    } finally {
      if (id === generation.current) {
        setBusy(false);
        if (view === "chat") input.current?.focus();
      }
    }
  };
  const changeView = (value: "chat" | "voice") => {
    cancelMicrophone();
    setView(value);
    setVoiceError("");
  };
  const orbClick = () => {
    if (speaking || preparing) {
      stopVoice();
      return;
    }
    if (microphone.listening) {
      stopMicrophone();
      return;
    }
    if (!micConsent) {
      setVoiceError(
        "Please allow browser speech recognition below, then tap the orb to start.",
      );
      return;
    }
    if (busy) return;
    setVoiceError("");
    stopVoice();
    microphone.start();
  };
  const orbState = microphone.listening
    ? "listening"
    : busy || preparing
      ? "thinking"
      : speaking
        ? "speaking"
        : !microphone.supported
          ? "unavailable"
          : "idle";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      className={`chat-dialog ${view === "voice" ? "voice-dialog" : ""}`}
      label="Talk to Miso"
    >
      <header className="chat-header">
        <div className="chat-avatar">
          <MisoCat
            variant="companion"
            reducedMotion={reducedMotion}
            speaking={speaking}
            onInteract={() => input.current?.focus()}
          />
        </div>
        <div>
          <h2>
            Miso
            <span className="status-dot" />
          </h2>
          <p>
            {status?.aiConfigured
              ? "Your AI safety companion"
              : "Your local safety guide"}
          </p>
        </div>
        <button
          className="icon-button"
          aria-label={voice ? "Turn Miso voice off" : "Enable Miso voice"}
          onClick={toggleVoice}
        >
          {voice ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Close Miso chat"
        >
          <X size={20} />
        </button>
      </header>
      <div className="chat-view-switch" aria-label="Conversation mode">
        <button
          aria-pressed={view === "chat"}
          onClick={() => changeView("chat")}
        >
          <MessageCircle size={14} />
          Write to Miso
        </button>
        <button
          aria-pressed={view === "voice"}
          onClick={() => changeView("voice")}
        >
          <Mic size={14} />
          Talk out loud
        </button>
      </div>
      {view === "voice" ? (
        <div className="voice-body">
          <DynamicIsland
            inline
            state={activity}
            liveAI={!!status?.aiConfigured}
            onOpen={orbClick}
          />
          <div className="voice-stage">
            <div className="voice-stage-ripple" />
            <VoiceOrb
              state={orbState}
              onClick={orbClick}
              reducedMotion={reducedMotion}
              dark={night}
              disabled={busy}
            />
            <div className="voice-cat">
              <MisoCat
                variant="companion"
                onInteract={() => input.current?.focus()}
                reducedMotion={reducedMotion}
                speaking={speaking}
              />
            </div>
          </div>
          <h3>
            {microphone.listening
              ? "I’m listening."
              : busy
                ? "A little moment to think…"
                : preparing
                  ? "Finding my voice…"
                  : speaking
                    ? `Right here with you, ${name || "friend"}.`
                    : `What’s on your mind, ${name || "friend"}?`}
          </h3>
          <p className="voice-instruction">
            {microphone.listening
              ? "Tap the orb to stop. Then review your words below."
              : speaking
                ? "Tap the orb to stop speaking at any time."
                : micLang === "hi"
                  ? "ऑर्ब दबाकर हिन्दी में बोलिए, फिर भेजने से पहले शब्द देख लीजिए।"
                  : "Tap the orb, speak naturally, then review and send."}
          </p>
          {!microphone.supported && (
            <p className="inline-notice">
              Speech input is not supported in this browser. You can still type
              and use read-aloud.
            </p>
          )}
          {microphone.listening && (
            <p className="live-transcript" aria-live="polite">
              {microphone.interim || "Listening for your words…"}
            </p>
          )}
          <label className="consent voice-consent">
            <input
              type="checkbox"
              checked={micConsent}
              onChange={(event) => {
                setMicConsent(event.target.checked);
                if (!event.target.checked) cancelMicrophone();
              }}
            />
            <span>
              Allow browser speech recognition. Audio may be sent to your
              browser’s speech provider. Recording starts only when I tap the
              orb; text is reviewed before sending.
            </span>
          </label>
          <div className="voice-toggles">
            <div
              className="voice-toggle"
              role="group"
              aria-label="Language you speak"
            >
              <span className="toggle-cap">You speak</span>
              <button
                type="button"
                aria-pressed={micLang === "en"}
                onClick={() => setMicLang("en")}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={micLang === "hi"}
                onClick={() => setMicLang("hi")}
              >
                हिन्दी
              </button>
            </div>
            <div
              className="voice-toggle"
              role="group"
              aria-label="How fast Miso speaks"
            >
              <span className="toggle-cap">Miso speaks</span>
              <button
                type="button"
                aria-pressed={pace === "natural"}
                onClick={() => setPace("natural")}
              >
                Natural
              </button>
              <button
                type="button"
                aria-pressed={pace === "slow"}
                onClick={() => setPace("slow")}
              >
                Slow and clear
              </button>
            </div>
          </div>
          {micLang === "hi" && !hindiVoiceReady && !status?.aiConfigured && (
            <p className="micro voice-lang-note">
              This device has no Hindi voice installed, so Miso keeps Hindi
              replies as text. Install a हिन्दी voice, or turn on the natural AI
              voice in Settings to hear them.
            </p>
          )}
          <button
            className={`voice-reply-toggle ${voice ? "active" : ""}`}
            aria-pressed={voice}
            onClick={toggleVoice}
          >
            {voice ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {voice ? "Spoken replies on" : "Enable spoken replies"}
          </button>
          {!status?.aiConfigured && (
            <p className="micro centered">
              Local safety guide · works without live AI.
            </p>
          )}
          {messages.at(-1)?.role === "assistant" && (
            <div className="voice-last-reply">
              <span className="eyebrow">MISO’S REPLY</span>
              <p>{messages.at(-1)?.content}</p>
              {!!messages.at(-1)?.suggestions?.length && (
                <div className="chat-followups voice-followups">
                  <span className="eyebrow">ASK MISO ABOUT</span>
                  {messages.at(-1)?.suggestions?.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => void send(item.label, item.id)}
                      disabled={
                        busy || !status || (status.aiConfigured && !consent)
                      }
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {voiceError && (
            <p className="form-error" role="alert">
              {voiceError}
            </p>
          )}
          {notice && (
            <p className="micro voice-notice" role="status">
              {notice}
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="chat-privacy">
            <Check size={13} />
            This conversation isn’t saved when you reload.
          </div>
          <div
            className="chat-messages"
            role="log"
            aria-label="Conversation with Miso"
            aria-live="polite"
          >
            <div className="chat-bubble assistant">
              <span className="bubble-author">MISO</span>
              <p>
                Hey {name || "friend"}! I’m Miso. A little curious, a little
                cautious, and here to help you pause before you click.
              </p>
              <p>
                {status?.aiConfigured
                  ? "Want to talk through something that feels off?"
                  : "I’m in local guide mode, so no provider connection is needed. I have a written library of scam patterns — OTP, UPI, loan, job, delivery and call scams — and I answer in English or हिन्दी. Open-ended conversation needs a provider."}
              </p>
            </div>
            {!messages.length && (
              <div className="chat-suggestions">
                <span className="eyebrow">START WITH</span>
                {[
                  "Someone asked for my OTP",
                  "I already sent money",
                  "How do I check a suspicious link?",
                  "मुझे UPI PIN माँगने का फोन आया",
                ].map((text) => (
                  <button
                    key={text}
                    onClick={() => void send(text)}
                    disabled={!status || (status.aiConfigured && !consent)}
                  >
                    {text}
                    <MessageCircle size={14} />
                  </button>
                ))}
              </div>
            )}
            {messages.map((message, index) => (
              <div key={index} className={`chat-bubble ${message.role}`}>
                <span className="bubble-author">
                  {message.role === "user"
                    ? name || "YOU"
                    : `MISO · ${message.source === "ai" ? "AI" : "LOCAL GUIDE"}`}
                </span>
                <p>{message.content}</p>
                {message.role === "assistant" && (
                  <button
                    className="read-aloud"
                    aria-label="Read this reply aloud"
                    onClick={() => void speak(spoken(message.content))}
                  >
                    <Volume2 size={13} />
                    Read aloud
                  </button>
                )}
                {message.role === "assistant" &&
                  index === messages.length - 1 &&
                  !!message.suggestions?.length && (
                    <div className="chat-followups">
                      <span className="eyebrow">ASK MISO ABOUT</span>
                      {message.suggestions.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => void send(item.label, item.id)}
                          disabled={
                            busy || !status || (status.aiConfigured && !consent)
                          }
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))}
            {busy && (
              <div className="typing" aria-label="Miso is thinking">
                <span />
                <span />
                <span />
              </div>
            )}
            {notice && (
              <p className="micro" role="status">
                {notice}
              </p>
            )}
            <div ref={end} />
          </div>
        </>
      )}
      <div className="chat-compose">
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {report && (
          <div className="context-pill">
            <span className="status-dot" />
            Discussing your latest check
          </div>
        )}
        {status?.aiConfigured && !consent && (
          <label className="consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>
              Allow messages, my chosen name, conversation history, and current
              analysis to be sent to the AI provider.
            </span>
          </label>
        )}
        <form onSubmit={submit}>
          <label htmlFor="chat-message" className="sr-only">
            Message Miso
          </label>
          <textarea
            id="chat-message"
            ref={input}
            maxLength={2000}
            rows={2}
            disabled={microphone.listening}
            placeholder={
              view === "voice"
                ? "Your words appear here. Review, then send…"
                : `Ask me about staying safe, ${name || "friend"}…`
            }
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                void send(draft);
              }
            }}
          />
          <button
            className="send-button"
            aria-label="Send message to Miso"
            disabled={
              !draft.trim() ||
              busy ||
              microphone.listening ||
              !status ||
              (status.aiConfigured && !consent)
            }
          >
            {busy ? (
              <LoaderCircle className="spin" size={19} />
            ) : (
              <ArrowUp size={21} />
            )}
          </button>
        </form>
        <div className="chat-bottom">
          <span>Miso can be wrong. Verify independently.</span>
          {(speaking || preparing) && (
            <button onClick={stopVoice} aria-label="Stop read-aloud">
              <Square size={13} />
            </button>
          )}
          <button
            disabled={!messages.length || busy}
            onClick={() => {
              setMessages([]);
              setError("");
              stopVoice();
            }}
            aria-label="Clear conversation"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </Dialog>
  );
}

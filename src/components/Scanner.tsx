import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ScanLine,
  ImagePlus,
  FileText,
  X,
  LockKeyhole,
  Sparkles,
  TriangleAlert,
  BookmarkPlus,
  Check,
  LoaderCircle,
  RotateCcw,
  ShieldQuestion,
  MessageCircle,
  Copy,
  LifeBuoy,
} from "lucide-react";
import { api, samples, type Report, type Status } from "../lib";
import { runCat } from "./CatRunner";

type Props = {
  status: Status | null;
  consent: boolean;
  setConsent: (value: boolean) => void;
  text: string;
  setText: (value: string) => void;
  report: Report | null;
  setReport: (value: Report | null) => void;
  onSave: (report: Report) => void;
  onChat: () => void;
  onRescue: () => void;
  notify: (message: string) => void;
  onFocusChange: (value: boolean) => void;
  onBusyChange: (value: boolean) => void;
};
export default function Scanner({
  status,
  consent,
  setConsent,
  text,
  setText,
  report,
  setReport,
  onSave,
  onChat,
  onRescue,
  notify,
  onFocusChange,
  onBusyChange,
}: Props) {
  const [mode, setMode] = useState<"text" | "image">("text");
  const [image, setImage] = useState<{ data: string; name: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  const reportHeading = useRef<HTMLHeadingElement>(null);
  useEffect(
    () => () => {
      controller.current?.abort();
      onFocusChange(false);
      onBusyChange(false);
    },
    [onFocusChange, onBusyChange],
  );
  useEffect(() => {
    onBusyChange(busy);
  }, [busy, onBusyChange]);
  useEffect(() => {
    if (report) reportHeading.current?.focus();
  }, [report]);
  const attach = async (file?: File) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Choose a PNG, JPG, or WebP screenshot.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("This image is too large. Choose a screenshot under 5 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () =>
      setImage({ data: String(reader.result), name: file.name });
    reader.onerror = () =>
      setError("The image could not be read. Try another file.");
    reader.readAsDataURL(file);
  };
  const hasInput = !!text.trim() || (mode === "image" && !!image);
  const analyze = async () => {
    if (!hasInput || busy) return;
    setBusy(true);
    setError("");
    setReport(null);
    controller.current = new AbortController();
    try {
      const result = await api<Report>(
        "/analyze",
        {
          text: text.trim(),
          ...(mode === "image" && image ? { image: image.data } : {}),
          consent,
        },
        controller.current.signal,
      );
      setReport(result);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError"))
        setError(
          err instanceof Error
            ? err.message
            : "The check did not finish. Try again.",
        );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="scanner-layout">
      <section className="panel scanner-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">A SECOND PAIR OF EYES</span>
            <h2>Let’s take a closer look.</h2>
          </div>
          <span className="icon-tile">
            <ScanLine size={22} />
          </span>
        </div>
        <p className="muted">
          A suspicious text, an unexpected offer, that link that feels a little
          off. Start here.
        </p>
        <div className="input-tabs" role="tablist" aria-label="Message format">
          {(["text", "image"] as const).map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={mode === tab}
              onClick={() => {
                setMode(tab);
                setError("");
                runCat(tab === "image" ? 1 : -1);
              }}
              className={mode === tab ? "selected" : ""}
            >
              {mode === tab && (
                <motion.span
                  layoutId="input-tab"
                  className="input-tab-active"
                />
              )}
              <span>
                {tab === "text" ? (
                  <FileText size={16} />
                ) : (
                  <ImagePlus size={16} />
                )}
                {tab === "text" ? "Paste a message" : "Upload screenshot"}
              </span>
            </button>
          ))}
        </div>
        {mode === "image" && (
          <>
            <div
              className={`dropzone ${dragging ? "dragging" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void attach(event.dataTransfer.files[0]);
              }}
            >
              <input
                ref={input}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Upload screenshot"
                onChange={(event) => {
                  void attach(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              {image ? (
                <div className="image-preview">
                  <img src={image.data} alt="Your screenshot to inspect" />
                  <span>{image.name}</span>
                  <button
                    className="icon-button"
                    aria-label="Remove screenshot"
                    onClick={() => setImage(null)}
                  >
                    <X size={17} />
                  </button>
                </div>
              ) : (
                <button
                  className="dropzone-button"
                  onClick={() => input.current?.click()}
                >
                  <ImagePlus size={28} />
                  <strong>Drop a screenshot, or browse</strong>
                  <span>PNG, JPG or WebP · up to 5 MB</span>
                </button>
              )}
            </div>
            {!status?.aiConfigured && (
              <p className="inline-notice">
                <ShieldQuestion size={17} />
                Screenshot reading needs live AI. You can paste the message text
                below for a local check.
              </p>
            )}
          </>
        )}
        <label className="sr-only" htmlFor="scan-message">
          Message to check
        </label>
        <div
          className="message-input"
          onPointerEnter={() => onFocusChange(true)}
          onPointerLeave={(event) => {
            if (!event.currentTarget.contains(document.activeElement))
              onFocusChange(false);
          }}
          onFocusCapture={() => onFocusChange(true)}
          onBlurCapture={(event) => {
            if (
              !event.currentTarget.contains(event.relatedTarget as Node | null)
            )
              onFocusChange(false);
          }}
        >
          <textarea
            id="scan-message"
            value={text}
            maxLength={10000}
            onChange={(event) => setText(event.target.value)}
            placeholder={
              mode === "image"
                ? "Add context or paste the text from your screenshot…"
                : "Paste the message you’re unsure about…\n\n“Your account will be blocked. Verify your details now…”"
            }
            rows={7}
            spellCheck={false}
          />
          <div className="input-foot">
            <span>
              <LockKeyhole size={13} />
              Remove names, OTPs & account numbers first
            </span>
            <span>{text.length.toLocaleString()} / 10,000</span>
          </div>
        </div>
        {status?.aiConfigured && (
          <label className="consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>
              I agree to send this message or image to the configured AI
              provider for analysis. Remove private information first.
            </span>
          </label>
        )}
        <AnimatePresence>
          {error && (
            <motion.p
              role="alert"
              className="form-error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <TriangleAlert size={16} />
              {error}
            </motion.p>
          )}
        </AnimatePresence>
        <button
          className="button primary wide analyze-button"
          disabled={
            busy ||
            !status ||
            !hasInput ||
            (!!status?.aiConfigured && !consent) ||
            (mode === "image" && !!image && !status?.aiConfigured)
          }
          onClick={() => void analyze()}
        >
          {busy ? (
            <>
              <LoaderCircle className="spin" size={18} />
              Looking for warning signs…
            </>
          ) : (
            <>
              <ScanLine size={18} />
              Check this message
              <ArrowRight size={17} />
            </>
          )}
        </button>
        {/* Mirrors the stages this check really runs through. The button label
            and status island already announce it, so this stays decorative. */}
        <div className="chain" aria-hidden="true">
          {[
            {
              label: "read",
              state: hasInput ? "done" : "idle",
            },
            {
              label: "patterns",
              state: busy ? "active" : report ? "done" : "idle",
            },
            {
              label: "evidence",
              state: report ? "done" : busy ? "active" : "idle",
            },
            {
              label: "verdict",
              state: report ? `done-${report.level}` : "idle",
            },
          ].map((node) => (
            <span
              className="chain-step"
              data-state={node.state}
              key={node.label}
            >
              <span className="chain-dot" />
              <span className="chain-label">{node.label}</span>
            </span>
          ))}
        </div>
        <p className="micro centered">
          {status?.aiConfigured
            ? "AI-assisted explanation. Not a guarantee of safety."
            : "Local pattern check. No message is sent to an AI provider."}
        </p>
        <div className="sample-row">
          <span>Just exploring?</span>
          {samples.slice(0, 2).map((sample) => (
            <button
              key={sample.name}
              onClick={() => {
                setText(sample.text);
                setMode("text");
                setReport(null);
                setError("");
              }}
            >
              {sample.name}
              <ArrowRight size={12} />
            </button>
          ))}
        </div>
      </section>
      <aside className="scanner-aside">
        <AnimatePresence mode="wait">
          {report ? (
            <motion.section
              key={report.id}
              className={`panel report-panel report-${report.level}`}
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
            >
              <span className="report-label">
                {report.level === "high" ? (
                  <TriangleAlert size={16} />
                ) : (
                  <ShieldQuestion size={16} />
                )}
                {report.level === "high"
                  ? "Strong warning signs"
                  : report.level === "caution"
                    ? "Worth a careful pause"
                    : "Not enough evidence"}
              </span>
              <h2 tabIndex={-1} ref={reportHeading}>
                {report.title}
              </h2>
              <p>{report.summary}</p>
              <span className="source-label">
                {report.source === "ai"
                  ? "AI-assisted analysis"
                  : "Local pattern analysis"}{" "}
                · not a safety verdict
              </span>
              <div className="signals">
                {report.signals.map((item, index) => (
                  <div className="signal" key={index}>
                    <span className="signal-marker">{index + 1}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.detail}</p>
                      {item.evidence && (
                        <blockquote>{item.evidence}</blockquote>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <h3 className="next-title">Your next safe steps</h3>
              <ul className="next-steps">
                {report.nextSteps.map((step, index) => (
                  <li key={index}>
                    <Check size={15} />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
              <button className="rescue-invite" onClick={onRescue}>
                <span className="rescue-invite-mark">
                  <LifeBuoy size={17} />
                </span>
                <span>
                  <strong>Already sent money or an OTP?</strong>
                  <small>
                    Work through the order that matters, step by step.
                  </small>
                </span>
                <ArrowRight size={16} />
              </button>
              <details className="limitations">
                <summary>What this check cannot tell you</summary>
                {report.limitations.map((item, index) => (
                  <p key={index}>{item}</p>
                ))}
              </details>
              <div className="report-actions">
                <button
                  className="button secondary"
                  onClick={() => onSave(report)}
                >
                  <BookmarkPlus size={16} />
                  Save check
                </button>
                <button
                  className="icon-button"
                  aria-label="Copy analysis"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        `${report.title}\n${report.summary}\n\n${report.nextSteps.join("\n")}\n\n${report.limitations.join("\n")}`,
                      );
                      notify("Analysis copied.");
                    } catch {
                      notify("Copy is unavailable in this browser.");
                    }
                  }}
                >
                  <Copy size={17} />
                </button>
                <button
                  className="icon-button"
                  aria-label="Clear analysis"
                  onClick={() => setReport(null)}
                >
                  <RotateCcw size={17} />
                </button>
              </div>
              <p className="micro">
                Saved only when you choose. Stored on this device.
              </p>
            </motion.section>
          ) : (
            <motion.section
              key="empty"
              className="panel waiting-panel"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="lens-illustration" aria-hidden="true">
                <div className="lens-ring" />
                <ScanLine size={48} strokeWidth={1.2} />
                <span className="lens-dot" />
              </div>
              <span className="eyebrow">CLARITY, NOT ALARM</span>
              <h2>
                No judgment.
                <br />
                Just a clearer picture.
              </h2>
              <p>
                We’ll highlight warning signs, explain why they matter, and help
                you decide what to do next.
              </p>
              <div className="promise">
                <Check size={16} />
                No suspicious links are opened
              </div>
              <div className="promise">
                <Check size={16} />
                No “100% safe” promises
              </div>
              <div className="promise">
                <Check size={16} />
                Your checks aren’t saved automatically
              </div>
            </motion.section>
          )}
        </AnimatePresence>
        <button className="miso-help-card" data-tilt onClick={onChat}>
          <span className="icon-tile">
            <MessageCircle size={21} />
          </span>
          <span>
            <strong>A bit overwhelmed?</strong>
            <small>Talk it through with Miso.</small>
          </span>
          <ArrowRight size={19} />
        </button>
        <div className="small-tip">
          <Sparkles size={16} />
          <p>
            <strong>A little reminder</strong>
            <br />
            Being careful isn’t being paranoid. Even very convincing messages
            deserve a second look.
          </p>
        </div>
      </aside>
    </div>
  );
}

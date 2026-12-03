import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import MisoCat from "./MisoCat";
import ParticleFlower from "./ParticleFlower";
import { api, type User } from "../lib";

type Props = {
  onUser: (user: User) => void;
  reducedMotion: boolean;
  night: boolean;
  connectionError: string;
  onRetry: () => void;
};
export default function Auth({
  onUser,
  reducedMotion,
  night,
  connectionError,
  onRetry,
}: Props) {
  const [mode, setMode] = useState<"register" | "login">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [greeted, setGreeted] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api<{ user: User }>(`/auth/${mode}`, {
        ...(mode === "register" ? { name: name.trim() } : {}),
        email: email.trim(),
        password,
      });
      setPassword("");
      onUser(data.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Sign-in did not finish. Try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-entry" id="main">
      <section className="auth-welcome" aria-labelledby="welcome-title">
        <ParticleFlower
          className="particle-flower--welcome"
          dark={night}
          reducedMotion={reducedMotion}
        />
        <span className="eyebrow">
          <span className="status-dot" />A SOFTER SIDE OF THE INTERNET
        </span>
        <h1 id="welcome-title">
          A little safer.
          <br />
          <span>A little together.</span>
        </h1>
        <p>
          Some things deserve a second look.
          <br />
          Find your calm, trust your pause, and let
          <br className="desktop-break" /> a curious little cat keep you
          company.
        </p>
        <div className="auth-sanctuary">
          <div className="auth-landscape" />
          <div className="auth-forest-glass" />
          <div className="auth-orbit orbit-one" />
          <div className="auth-orbit orbit-two" />
          <div className="auth-cat-bubble">
            <span>MISO SAYS</span>
            <p>
              {greeted
                ? `Hey ${name.trim() || "friend"}! Get settled in. I’ll be right here.`
                : "Big internet. Little paws.\nI’ve got your back."}
            </p>
            <HeartMark />
          </div>
          <div className="auth-miso">
            <MisoCat
              name={name}
              variant="hero"
              onGreet={() => setGreeted(true)}
              onInteract={() => setGreeted(!greeted)}
              reducedMotion={reducedMotion}
            />
          </div>
          <div className="auth-scene-caption">
            <Leaf size={14} />
            <span>YOUR LITTLE SANCTUARY</span>
            <span className="auth-scene-dot" />
          </div>
        </div>
        <div className="auth-principles">
          <span>
            <ShieldCheck size={14} />A second opinion, not a guarantee
          </span>
          <span>
            <LockKeyhole size={13} />
            Private by default
          </span>
        </div>
      </section>
      <section className="auth-entry-form" aria-labelledby="auth-title">
        <div className="auth-form-flower">
          <Sparkles size={24} strokeWidth={1.4} />
        </div>
        <span className="eyebrow">COME ON IN. EXHALE A LITTLE.</span>
        <h2 id="auth-title">
          {mode === "login"
            ? "Your calm starts here."
            : "Let’s become friends."}
        </h2>
        <p className="muted">
          {mode === "login"
            ? "Sign in to your sanctuary. Miso saved you a spot."
            : "Create your account, and give Miso a name to remember."}
        </p>
        <div className="auth-modes" aria-label="Account access">
          {(["login", "register"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              disabled={busy}
              onClick={() => {
                setMode(value);
                setError("");
                setPassword("");
              }}
              className={mode === value ? "active" : ""}
            >
              {mode === value && (
                <motion.span
                  className="auth-mode-pill"
                  layoutId="auth-mode-pill"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <span>{value === "login" ? "Sign in" : "Create account"}</span>
            </button>
          ))}
        </div>
        {connectionError && (
          <div className="connection-error" role="alert">
            <span>{connectionError}</span>
            <button type="button" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}
        <form onSubmit={(event) => void submit(event)}>
          {mode === "register" && (
            <label className="field-label">
              What should Miso call you?
              <input
                autoComplete="given-name"
                maxLength={40}
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your first name"
              />
            </label>
          )}
          <label className="field-label">
            Email address
            <input
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label className="field-label">
            Password
            <div className="password-field">
              <input
                type={visible ? "text" : "password"}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={mode === "register" ? 12 : 1}
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={
                  mode === "register"
                    ? "At least 12 characters"
                    : "Your password"
                }
              />
              <button
                type="button"
                className="icon-button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button primary wide auth-submit"
            disabled={busy || !!connectionError}
          >
            {busy ? (
              <>
                <LoaderCircle className="spin" size={18} />
                Getting your sanctuary ready…
              </>
            ) : (
              <>
                {mode === "register"
                  ? "Create my sanctuary"
                  : "Step into your sanctuary"}
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
        <div className="auth-divider">
          <span />
          <Leaf size={13} />
          <span />
        </div>
        <p className="auth-confidential">
          <LockKeyhole size={15} />
          <span>
            Your password is hashed. Your checks are never saved automatically.
            Your peace of mind comes first.
          </span>
        </p>
        <div className="auth-voice-teaser">
          <span className="preview-orb" aria-hidden="true" />
          <div>
            <strong>A friend with a voice.</strong>
            <p>
              Meet Miso, or talk things through with the voice orb after you
              sign in.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
function HeartMark() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="13"
      height="13"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M10 17 3 10C-2 4 6 0 10 6c4-6 12-2 7 4Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

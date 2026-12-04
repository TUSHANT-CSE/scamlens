import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Heart,
  House,
  Leaf,
  LockKeyhole,
  LogOut,
  LifeBuoy,
  MessageCircle,
  MousePointer2,
  Pause,
  Play,
  ScanLine,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import MisoCat from "./components/MisoCat";
import ParticleFlower from "./components/ParticleFlower";
import Scanner from "./components/Scanner";
import RescueMode from "./components/RescueMode";
import Chat from "./components/Chat";
import Auth from "./components/Auth";
import Dialog from "./components/Dialog";
import PullCord from "./components/PullCord";
import AmbientScene from "./components/AmbientScene";
import VoiceOrb from "./components/VoiceOrb";
import DynamicIsland, { type ActivityState } from "./components/DynamicIsland";
import Loader from "./components/Loader";
import SparkleField from "./components/SparkleField";
import CatRunner, { runCat } from "./components/CatRunner";
import { attachMaterial, cue, primeAudio } from "./lib/sound";
import { useMaterial } from "./useMaterial";
import { attachTilt } from "./components/tilt";
import { useMisoVoice, type VoicePace } from "./useMisoVoice";
import {
  api,
  guides,
  samples,
  store,
  stored,
  type Report,
  type Status,
  type User,
} from "./lib";

type Page = "home" | "check" | "learn" | "saved";
const pages = [
  { id: "home" as const, title: "Sanctuary", icon: House },
  { id: "check" as const, title: "Check a message", icon: ScanLine },
  { id: "learn" as const, title: "Field guide", icon: BookOpen },
  { id: "saved" as const, title: "Saved checks", icon: Bookmark },
];
/** Desktop browsers report no vibrate method at all; the switch says so. */
const HAPTIC_DEVICE =
  typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [status, setStatus] = useState<Status | null>(null);
  const [connectionError, setConnectionError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [night, setNight] = useState(
    () => stored<string>("scamlens-theme", "day") === "night",
  );
  const [chatView, setChatView] = useState<"chat" | "voice">("chat");
  const [chatActivity, setChatActivity] = useState<ActivityState>("idle");
  const [scanBusy, setScanBusy] = useState(false);
  const [scanFocused, setScanFocused] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [rescueOpen, setRescueOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pauseMotion, setPauseMotion] = useState(
    () => stored<boolean>("scamlens-pause", false) === true,
  );
  const prefersReduced = useReducedMotion();
  const reducedMotion = pauseMotion || !!prefersReduced;
  const [consent, setConsent] = useState(false);
  const [chatConsent, setChatConsent] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [initialText, setInitialText] = useState("");
  const [saved, setSaved] = useState<Report[]>([]);
  const [toast, setToast] = useState("");
  const [greeting, setGreeting] = useState(false);
  const [learnOpen, setLearnOpen] = useState<number | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<boolean | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const name = user?.name || "";
  const identity = user ? `account-${user.id}` : "guest";
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const greetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastGreet = useRef(0);
  const touchX = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const previousPage = useRef(page);
  const notify = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4200);
  }, []);
  const voiceEngine = useMisoVoice(
    notify,
    stored<VoicePace>("scamlens-pace", "natural"),
  );
  const {
    speaking,
    preparing,
    enabled: voice,
    setEnabled: setVoice,
    stop: stopVoice,
    pace,
    setPace,
    hindiVoiceReady,
  } = voiceEngine;
  useEffect(() => {
    store("scamlens-pace", pace);
  }, [pace]);
  // The cards lean and flick under the pointer; nothing is attached when
  // motion is paused or the input has no hover state.
  useEffect(() => attachTilt(mainRef.current, !reducedMotion), [reducedMotion]);
  // Sound and haptics live on the body rather than in every button: one set of
  // delegated listeners, and the audio graph is only built on a real gesture.
  const material = useMaterial();
  useEffect(() => attachMaterial(document.body), []);
  const speak = voiceEngine.speak;
  const toggleVoice = () => {
    if (voice) {
      setVoice(false);
      stopVoice();
    } else {
      setVoice(true);
      void speak(
        `Hey ${name || "friend"}! I’m Miso. Let’s take a breath and look at it together.`,
      );
    }
  };
  useEffect(() => {
    document.documentElement.dataset.theme = night ? "night" : "day";
    document.documentElement.style.colorScheme = night ? "dark" : "light";
    store("scamlens-theme", night ? "night" : "day");
  }, [night]);
  useEffect(() => {
    const expire = () => {
      setUser(null);
      setChatOpen(false);
      setSettingsOpen(false);
      setPage("home");
      stopVoice();
      notify("Your session ended. Please sign in again.");
    };
    window.addEventListener("scamlens:auth-required", expire);
    return () => window.removeEventListener("scamlens:auth-required", expire);
  }, [notify, stopVoice]);
  const connect = useCallback(async () => {
    setConnectionError("");
    // A local reply lands in milliseconds, which would cut the bead sweep half
    // way through Miso. The floor is on the picture, not on the data: status
    // and session apply as soon as they arrive.
    const sweep = new Promise((resolve) => setTimeout(resolve, 900));
    try {
      const [service, session] = await Promise.all([
        api<Status>("/status"),
        api<{ user: User | null }>("/auth/me"),
      ]);
      setStatus(service);
      setUser(session.user);
    } catch {
      setStatus(null);
      /* The advice has to match where the app is running. On a deployed origin
         there is no API for anyone to start — a failure there is a cold or
         briefly unreachable function, and "start the server" reads like a
         instruction aimed at the wrong person. */
      const local = /^(localhost|127\.0\.0\.1|\[::1\]|::1)$/.test(
        window.location.hostname,
      );
      setConnectionError(
        local
          ? "The local server isn’t connected. Start the API, then retry."
          : "ScamLens can’t reach its service right now. The first attempt after a quiet spell can take a few seconds — retry in a moment.",
      );
    } finally {
      await sweep;
      setAuthLoading(false);
    }
  }, []);
  useEffect(() => {
    void connect();
  }, [connect]);
  useEffect(() => {
    const history = stored<Report[]>(`scamlens-saved-${identity}`, []);
    setSaved(
      Array.isArray(history)
        ? history
            .filter(
              (item) =>
                item &&
                typeof item.id === "string" &&
                typeof item.title === "string" &&
                Array.isArray(item.nextSteps),
            )
            .slice(0, 30)
        : [],
    );
    setReport(null);
    setInitialText("");
    setConsent(false);
    setChatConsent(false);
  }, [identity]);
  useEffect(() => {
    if (previousPage.current !== page) {
      const from = pages.findIndex((item) => item.id === previousPage.current);
      const to = pages.findIndex((item) => item.id === page);
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      cue("tab");
      // The cat trots the way the reader travelled; it retires itself when
      // motion is paused, so the caller stays clean.
      runCat(to >= from ? 1 : -1);
      previousPage.current = page;
    }
  }, [page]);
  useEffect(() => {
    store("scamlens-pause", pauseMotion);
  }, [pauseMotion]);
  // The Talk screen has the same change of surface, so it gets the same cat.
  const previousView = useRef(chatView);
  useEffect(() => {
    if (previousView.current !== chatView) {
      runCat(chatView === "voice" ? 1 : -1);
      previousView.current = chatView;
    }
  }, [chatView]);
  // A scan gets a rising shimmer while it runs and a settled chime when the
  // verdict lands; the two are told apart by the busy flag, not by the payload.
  const wasBusy = useRef(false);
  useEffect(() => {
    if (scanBusy && !wasBusy.current) cue("scan");
    else if (!scanBusy && wasBusy.current) cue("reveal");
    wasBusy.current = scanBusy;
  }, [scanBusy]);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (greetTimer.current) clearTimeout(greetTimer.current);
      window.speechSynthesis?.cancel();
    },
    [],
  );
  const greet = () => {
    if (Date.now() - lastGreet.current < 20000) return;
    lastGreet.current = Date.now();
    setGreeting(true);
    if (greetTimer.current) clearTimeout(greetTimer.current);
    greetTimer.current = setTimeout(() => setGreeting(false), 5500);
    if (voice && !chatOpen)
      speak(
        `Hey ${name || "friend"}! Something feel a little off? I'm right here.`,
      );
  };
  const startCheck = (text = "") => {
    setInitialText(text);
    setReport(null);
    setPage("check");
  };
  const saveReport = (value: Report) => {
    if (saved.some((item) => item.id === value.id)) {
      notify("This check is already saved.");
      return;
    }
    const next = [value, ...saved].slice(0, 30);
    if (!store(`scamlens-saved-${identity}`, next)) {
      notify("Browser storage is unavailable. This check was not saved.");
      return;
    }
    setSaved(next);
    cue("success");
    notify("Saved on this device. You can remove it anytime.");
  };
  const removeReport = (id: string) => {
    const next = saved.filter((item) => item.id !== id);
    if (store(`scamlens-saved-${identity}`, next)) {
      setSaved(next);
      notify("Saved check removed.");
    } else notify("Could not update browser storage.");
  };
  const logout = async () => {
    try {
      await api("/auth/logout", {});
      setUser(null);
      setSettingsOpen(false);
      setChatOpen(false);
      setPage("home");
      setVoice(false);
      voiceEngine.setNaturalVoice(false);
      stopVoice();
      notify("Signed out. Your saved checks remain on this device.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not sign out.");
    }
  };
  const greetingText = `Hey ${name || "friend"}, I’m right here.`;
  const openVoice = () => {
    setChatView("voice");
    setChatOpen(true);
  };
  const activity: ActivityState = speaking
    ? "speaking"
    : preparing
      ? "preparing"
      : scanBusy
        ? "checking"
        : chatActivity;
  if (authLoading || !user)
    return (
      <MotionConfig reducedMotion={reducedMotion ? "always" : "never"}>
        <div
          className={`app auth-first ${night ? "theme-night" : "theme-day"} ${reducedMotion ? "motion-paused" : ""}`}
        >
          <AmbientScene reducedMotion={reducedMotion} meteors />
          <SparkleField reducedMotion={reducedMotion} />
          <PullCord
            dark={night}
            onToggle={() => setNight(!night)}
            reducedMotion={reducedMotion}
          />
          <header className="auth-topbar">
            <a href="#main" className="brand" aria-label="ScamLens sign in">
              <span className="brand-mark">
                <ScanLine size={23} />
              </span>
              <span>
                scam<span className="brand-light">lens</span>
                <small>A LITTLE CLARITY GOES A LONG WAY</small>
              </span>
            </a>
            <span className="auth-top-note">
              <Leaf size={13} />A calm corner, just for you.
            </span>
          </header>
          {authLoading ? (
            <Loader dark={night} reducedMotion={reducedMotion} />
          ) : (
            <Auth
              onUser={(value) => {
                setUser(value);
                setPage("home");
                notify(`Welcome, ${value.name}. Miso is happy you’re here.`);
              }}
              reducedMotion={reducedMotion}
              night={night}
              connectionError={connectionError}
              onRetry={() => void connect()}
            />
          )}
          <footer className="auth-footer">
            <span>Made for humans. And one curious cat.</span>
            <button onClick={() => setPauseMotion(!pauseMotion)}>
              {reducedMotion ? <Play size={12} /> : <Pause size={12} />}
              {reducedMotion ? "Motion paused" : "Pause ambient motion"}
            </button>
          </footer>
          {toast && (
            <div className="toast" role="status">
              {toast}
            </div>
          )}
        </div>
      </MotionConfig>
    );
  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "never"}>
      <div
        className={`app ${night ? "theme-night" : "theme-day"} ${reducedMotion ? "motion-paused" : ""} ${scanFocused ? "lens-focused" : ""}`}
      >
        <AmbientScene
          reducedMotion={reducedMotion}
          focused={scanFocused}
          meteors={page === "home"}
        />
        <SparkleField reducedMotion={reducedMotion} />
        <CatRunner reducedMotion={reducedMotion} />
        <PullCord
          dark={night}
          onToggle={() => setNight(!night)}
          reducedMotion={reducedMotion}
        />
        <DynamicIsland
          state={activity}
          liveAI={!!status?.aiConfigured}
          onOpen={openVoice}
        />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <header className="site-header">
          <a
            className="brand"
            href="#"
            onClick={(event) => {
              event.preventDefault();
              setPage("home");
            }}
            aria-label="ScamLens sanctuary"
          >
            <span className="brand-mark">
              <ScanLine size={23} strokeWidth={1.7} />
              <span />
            </span>
            <span>
              scam<span className="brand-light">lens</span>
              <small>A LITTLE CLARITY GOES A LONG WAY</small>
            </span>
          </a>
          <nav
            className="main-nav"
            aria-label="Main navigation"
            onTouchStart={(event) => {
              touchX.current = event.touches[0].clientX;
            }}
            onTouchEnd={(event) => {
              const dx = event.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 70) {
                const index = pages.findIndex((item) => item.id === page);
                setPage(
                  pages[Math.max(0, Math.min(3, index + (dx < 0 ? 1 : -1)))].id,
                );
              }
            }}
          >
            {pages.map(({ id, title, icon: Icon }) => (
              <motion.button
                key={id}
                layout
                aria-current={page === id ? "page" : undefined}
                className={`nav-item ${page === id ? "active" : ""}`}
                onClick={() => setPage(id)}
                title={title}
              >
                {page === id && (
                  <motion.span
                    className="nav-active"
                    layoutId="navigation-pill"
                    transition={{ type: "spring", stiffness: 350, damping: 32 }}
                  />
                )}
                <Icon size={18} strokeWidth={1.8} />
                <span>{title}</span>
                {id === "saved" && saved.length > 0 && <i>{saved.length}</i>}
              </motion.button>
            ))}
          </nav>
          <div className="header-actions">
            <button
              className={`icon-button material-button sound-toggle ${
                material.sound ? "on" : ""
              }`}
              role="switch"
              aria-checked={material.sound}
              aria-label={
                material.sound
                  ? "Mute interface sounds"
                  : "Unmute interface sounds"
              }
              title={material.sound ? "Sounds on" : "Sounds off"}
              onClick={material.toggleSound}
            >
              <span className="sound-toggle__knob">
                {material.sound ? (
                  <Volume2 size={15} strokeWidth={2} />
                ) : (
                  <VolumeX size={15} strokeWidth={2} />
                )}
              </span>
              <span className="sound-toggle__trail" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            </button>
            <button
              className="icon-button settings-button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open preferences"
            >
              <SlidersHorizontal size={19} />
            </button>
            <button
              className="profile-button"
              aria-label={
                name ? `Open profile for ${name}` : "Personalize your profile"
              }
              onClick={() => setSettingsOpen(true)}
            >
              <span>
                {name ? (
                  name.slice(0, 1).toUpperCase()
                ) : (
                  <UserRound size={17} />
                )}
              </span>
              <span className="profile-label">{name || "Make it yours"}</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </header>
        <main id="main" ref={mainRef} className="main-container">
          <div className="page-meta">
            <span>
              <span className="tiny-leaf">
                <Leaf size={13} />
              </span>
              {name
                ? `Your calm corner, ${name}`
                : "Your calm corner of the internet"}
            </span>
            <button
              className="mode-status"
              onClick={() => setSettingsOpen(true)}
            >
              <span
                className={`status-dot ${status?.aiConfigured ? "" : "local"}`}
              />
              {!status
                ? "Connecting"
                : status.aiConfigured
                  ? "AI companion connected"
                  : "Local guide mode"}
              <CircleHelp size={13} />
            </button>
          </div>
          {connectionError && (
            <div className="connection-error" role="alert">
              {connectionError}
              <button onClick={() => void connect()}>Retry connection</button>
            </div>
          )}
          <h1 ref={heading} tabIndex={-1} className="sr-only">
            {pages.find((item) => item.id === page)?.title}
          </h1>
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: reducedMotion ? 0 : 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : -8 }}
              transition={{ duration: 0.27 }}
            >
              {page === "home" && (
                <>
                  <section className="hero">
                    <div className="hero-content">
                      <ParticleFlower
                        className="particle-flower--hero"
                        dark={night}
                        reducedMotion={reducedMotion}
                      />
                      <div className="hero-eyebrow">
                        <span />
                        TRUST YOUR PAUSE.
                      </div>
                      <h2>
                        A little pause. <br />A{" "}
                        <span>
                          clearer picture.
                          <svg viewBox="0 0 390 20" aria-hidden="true">
                            <path d="M5 12Q140-2 382 9M35 18Q235 8 340 16" />
                          </svg>
                        </span>
                      </h2>
                      <p>
                        The internet moves fast. You don’t have to.
                        <br />
                        Make sense of suspicious messages with a friendly
                        <br className="desktop-break" /> little companion by
                        your side.
                      </p>
                      <div className="hero-buttons">
                        <button
                          className="button primary"
                          onClick={() => startCheck()}
                        >
                          <ScanLine size={18} />
                          Check a message
                          <ArrowUpRight size={18} />
                        </button>
                        <button
                          className="button text-button"
                          onClick={() => setChatOpen(true)}
                        >
                          <MessageCircle size={18} />
                          Meet Miso
                        </button>
                      </div>
                      <div className="hero-trust">
                        <span className="hero-fact">
                          <i
                            className={
                              status?.mode === "live" ? "hero-fact-live" : ""
                            }
                          />
                          engine:{" "}
                          {status?.mode === "live"
                            ? status.model
                            : "local patterns"}
                        </span>
                        <span className="hero-fact">
                          <LockKeyhole size={11} />
                          links opened: 0
                        </span>
                        <span className="hero-fact">
                          saved on this device: {saved.length}
                        </span>
                      </div>
                      <div className="hero-voice">
                        <VoiceOrb
                          compact
                          state={speaking ? "speaking" : "idle"}
                          reducedMotion={reducedMotion}
                          dark={night}
                          onClick={openVoice}
                        />
                        <button onClick={openVoice}>
                          <strong>Rather talk it through?</strong>
                          <span>
                            A gentle voice. A little clarity.
                            <ArrowUpRight size={12} />
                          </span>
                        </button>
                      </div>
                    </div>
                    <div className="sanctuary-scene">
                      <div className="scene-photo" />
                      <div className="scene-tint" />
                      <div className="sun-ray" />
                      <div className="fireflies" aria-hidden="true">
                        {Array.from({ length: 16 }, (_, i) => (
                          <i
                            key={i}
                            style={{
                              left: `${(i * 37 + 7) % 96}%`,
                              top: `${(i * 23 + 19) % 88}%`,
                              animationDelay: `${-i * 1.37}s`,
                              animationDuration: `${7 + (i % 5)}s`,
                            }}
                          />
                        ))}
                      </div>
                      <div className="scene-top">
                        <span>
                          <Leaf size={13} />
                          THE LITTLE SANCTUARY
                        </span>
                        <button
                          aria-label={
                            reducedMotion
                              ? "Resume ambient motion"
                              : "Pause ambient motion"
                          }
                          title={
                            prefersReduced
                              ? "Device reduced-motion preference is respected"
                              : "Toggle ambient motion"
                          }
                          onClick={() => setPauseMotion(!pauseMotion)}
                          className="scene-motion"
                        >
                          {reducedMotion ? (
                            <Play size={14} />
                          ) : (
                            <Pause size={14} />
                          )}
                        </button>
                      </div>
                      <motion.div
                        className="miso-speech"
                        animate={!reducedMotion ? { y: [0, -4, 0] } : { y: 0 }}
                        transition={{ duration: 5, repeat: Infinity }}
                      >
                        <span>
                          psst…{" "}
                          {name
                            ? `hey, ${name.toLowerCase()}.`
                            : "hey, new friend."}
                        </span>
                        <p>
                          {greeting
                            ? "Something feels off? Let’s look together."
                            : "A suspicious message?\nLet’s untangle it together."}
                        </p>
                        <Heart size={13} />
                      </motion.div>
                      <div className="hero-cat">
                        <MisoCat
                          variant="hero"
                          name={name}
                          onInteract={() => setChatOpen(true)}
                          onGreet={greet}
                          speaking={speaking}
                          reducedMotion={reducedMotion}
                        />
                      </div>
                      <div className="cat-plinth" />
                      <div className="scene-bottom">
                        <div>
                          <strong>Miso</strong>
                          <span>Your curious safety companion</span>
                        </div>
                        <button
                          className="scene-chat"
                          onClick={() => setChatOpen(true)}
                          aria-label="Start talking with Miso"
                        >
                          <ArrowUpRight size={20} />
                        </button>
                      </div>
                      <span className="cat-interact">
                        <MousePointer2 size={12} />
                        Come say hello
                      </span>
                    </div>
                  </section>
                  <section className="home-bottom">
                    <div className="quick-check panel" data-tilt>
                      <div className="section-kicker">
                        <span className="icon-tile">
                          <ScanLine size={20} />
                        </span>
                        <span>THAT “WAIT, IS THIS REAL?” MOMENT</span>
                      </div>
                      <h3>Let’s look before you leap.</h3>
                      <p>
                        Paste a message. Spot the red flags. Know your next
                        step.
                      </p>
                      <button
                        className="fake-input"
                        onClick={() => startCheck()}
                      >
                        <span>Drop that questionable message here…</span>
                        <span className="round-arrow">
                          <ArrowRight size={17} />
                        </span>
                      </button>
                      <div className="try-example">
                        <span>Or try an example</span>
                        {samples.slice(0, 2).map((sample, i) => (
                          <button
                            key={i}
                            onClick={() => startCheck(sample.text)}
                          >
                            {i === 0 ? "A “bank” text" : "A job offer"}
                            <ArrowUpRight size={12} />
                          </button>
                        ))}
                      </div>
                      <button
                        className="rescue-invite"
                        onClick={() => setRescueOpen(true)}
                      >
                        <span className="rescue-invite-mark">
                          <LifeBuoy size={17} />
                        </span>
                        <span>
                          <strong>Already sent money or an OTP?</strong>
                          <small>
                            Do these few things first — in this order.
                          </small>
                        </span>
                        <ArrowRight size={16} />
                      </button>
                    </div>
                    <button
                      className="daily-note panel"
                      data-tilt
                      onClick={() => {
                        setPage("learn");
                        setLearnOpen(0);
                      }}
                    >
                      <div className="note-head">
                        <span className="small-sun">
                          <Sparkles size={17} />
                        </span>
                        <span>A LITTLE WISDOM</span>
                        <ArrowUpRight size={19} />
                      </div>
                      <h3>
                        Urgency is their trick.
                        <br />
                        <span>Taking a breath is yours.</span>
                      </h3>
                      <p>
                        Scammers want you to rush. A real opportunity will give
                        you time to think.
                      </p>
                      <span className="note-footer">
                        Explore the field guide
                        <ArrowRight size={15} />
                      </span>
                      <span className="note-decoration" aria-hidden="true">
                        <Leaf />
                      </span>
                    </button>
                  </section>
                  <div className="home-reassurance">
                    <span>
                      <ShieldCheck size={16} />A second opinion, not a safety
                      guarantee.
                    </span>
                    <button onClick={() => setPage("learn")}>
                      Built for a more thoughtful internet
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </>
              )}
              {page === "check" && (
                <>
                  <div className="page-title">
                    <span className="eyebrow">PAUSE. LOOK. UNDERSTAND.</span>
                    <h2>A hunch is a good place to start.</h2>
                    <p>
                      You don’t need to be sure it’s a scam to take a second
                      look.
                    </p>
                  </div>
                  <Scanner
                    status={status}
                    consent={consent}
                    setConsent={setConsent}
                    text={initialText}
                    setText={setInitialText}
                    report={report}
                    setReport={setReport}
                    onSave={saveReport}
                    onChat={() => setChatOpen(true)}
                    onRescue={() => setRescueOpen(true)}
                    notify={notify}
                    onFocusChange={setScanFocused}
                    onBusyChange={setScanBusy}
                  />
                </>
              )}
              {page === "learn" && (
                <>
                  <div className="page-title">
                    <span className="eyebrow">
                      A SMALL FIELD GUIDE TO A BIG INTERNET
                    </span>
                    <h2>
                      Know the tricks. <br />
                      <span>Keep your calm.</span>
                    </h2>
                    <p>
                      A little pattern recognition goes a long way. Tap a card
                      to look closer.
                    </p>
                  </div>
                  <div className="guide-grid">
                    {guides.map((guide, i) => (
                      <section
                        key={guide.tag}
                        data-tilt
                        className={`guide-card ${guide.color} ${learnOpen === i ? "expanded" : ""}`}
                      >
                        <button
                          onClick={() =>
                            setLearnOpen(learnOpen === i ? null : i)
                          }
                          aria-expanded={learnOpen === i}
                        >
                          <div className="guide-card-top">
                            <span className="eyebrow">{guide.tag}</span>
                            <ArrowUpRight size={21} />
                          </div>
                          <span className="guide-glyph" aria-hidden="true">
                            {i === 0
                              ? "!"
                              : i === 1
                                ? "✳"
                                : i === 2
                                  ? "₹"
                                  : "@"}
                          </span>
                          <h3>{guide.title}</h3>
                          <p>{guide.description}</p>
                          <span className="guide-expand">
                            {learnOpen === i
                              ? "A closer look"
                              : "See an example"}
                            <ArrowDown size={14} />
                          </span>
                        </button>
                        <AnimatePresence>
                          {learnOpen === i && (
                            <motion.div
                              className="guide-detail"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                            >
                              <div>
                                <span className="eyebrow">
                                  WHAT IT MIGHT SOUND LIKE
                                </span>
                                <blockquote>“{guide.example}”</blockquote>
                                <strong>Your move</strong>
                                <p>{guide.action}</p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </section>
                    ))}
                  </div>
                  <section className="mini-quiz panel">
                    <div>
                      <span className="eyebrow">A 10-SECOND GUT CHECK</span>
                      <h3>
                        “Scan this QR code and enter your UPI PIN to receive a
                        refund.”
                      </h3>
                      <p>Would you follow these instructions?</p>
                    </div>
                    <div className="quiz-actions">
                      <button
                        className="button secondary"
                        onClick={() => setQuizAnswer(false)}
                      >
                        Yes, scan it
                      </button>
                      <button
                        className="button primary"
                        onClick={() => setQuizAnswer(true)}
                      >
                        No, pause first
                      </button>
                    </div>
                    {quizAnswer !== null && (
                      <p
                        className={`quiz-feedback ${quizAnswer ? "correct" : ""}`}
                        role="status"
                      >
                        {quizAnswer
                          ? "Good instinct."
                          : "This is a reason to pause."}{" "}
                        Receiving money does not require your UPI PIN. Do not
                        approve a collect request to receive a refund.
                      </p>
                    )}
                  </section>
                  <div className="help-strip">
                    <Heart size={21} />
                    <div>
                      <h3>Already clicked or sent money?</h3>
                      <p>
                        No blame. Stop interacting, contact your bank through
                        its official app or trusted number, and preserve
                        evidence. Miso can help you organize the next steps.
                      </p>
                    </div>
                    <button
                      className="button secondary"
                      onClick={() => setChatOpen(true)}
                    >
                      Talk to Miso
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </>
              )}
              {page === "saved" && (
                <>
                  <div className="page-title title-row">
                    <div>
                      <span className="eyebrow">
                        YOUR OWN LITTLE REFERENCE SHELF
                      </span>
                      <h2>Clarity worth keeping.</h2>
                      <p>
                        Only the checks you choose to save. Stored in this
                        browser, not in the cloud.
                      </p>
                    </div>
                    {saved.length > 0 && (
                      <button
                        className="button secondary"
                        onClick={() => setClearOpen(true)}
                      >
                        <Trash2 size={16} />
                        Clear saved checks
                      </button>
                    )}
                  </div>
                  {saved.length === 0 ? (
                    <section className="empty-state panel">
                      <span className="empty-icon">
                        <Bookmark size={36} strokeWidth={1.3} />
                      </span>
                      <span className="eyebrow">A FRESH START</span>
                      <h3>Nothing tucked away. Yet.</h3>
                      <p>
                        After a check, tap “Save check” to keep the explanation
                        here.
                        <br />
                        It’s your choice, every time.
                      </p>
                      <button
                        className="button primary"
                        onClick={() => startCheck()}
                      >
                        Check your first message
                        <ArrowRight size={17} />
                      </button>
                    </section>
                  ) : (
                    <>
                      <div className="saved-grid">
                        {saved.map((item) => (
                          <article
                            className="saved-card panel"
                            data-tilt
                            key={item.id}
                          >
                            <span
                              className={`report-label report-${item.level}`}
                            >
                              {item.level === "high"
                                ? "Strong warning signs"
                                : item.level === "caution"
                                  ? "Needs a closer look"
                                  : "Not enough evidence"}
                            </span>
                            <h3>{item.title}</h3>
                            <p>{item.summary}</p>
                            <div className="saved-card-footer">
                              <small>
                                {new Date(item.createdAt).toLocaleDateString(
                                  undefined,
                                  { month: "short", day: "numeric" },
                                )}{" "}
                                ·{" "}
                                {item.source === "ai"
                                  ? "AI assisted"
                                  : "Local check"}
                              </small>
                              <button
                                className="icon-button"
                                onClick={() => removeReport(item.id)}
                                aria-label={`Remove saved check: ${item.title}`}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                            <button
                              className="button text-button"
                              onClick={() => {
                                setInitialText("");
                                setReport(item);
                                setPage("check");
                              }}
                            >
                              Read explanation
                              <ArrowRight size={15} />
                            </button>
                          </article>
                        ))}
                      </div>
                      <p className="privacy-foot">
                        <LockKeyhole size={14} />
                        Saved explanations may include message excerpts. They
                        are not encrypted. Clear them on shared devices.
                      </p>
                    </>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
          <footer className="site-footer">
            <span>Made for humans. And one curious cat.</span>
            <span>
              <Leaf size={12} />
              ScamLens · Take a breath. Then decide.
            </span>
          </footer>
        </main>
        {page !== "home" && !chatOpen && (
          <div className="companion-dock">
            <AnimatePresence>
              {greeting && (
                <motion.div
                  className="companion-greeting"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  {greetingText}
                  <br />
                  <small>Let’s figure this out together.</small>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="companion-cat">
              <MisoCat
                variant="companion"
                name={name}
                onInteract={() => setChatOpen(true)}
                onGreet={greet}
                speaking={speaking}
                reducedMotion={reducedMotion}
              />
            </div>
            <button
              onClick={() => setChatOpen(true)}
              className="companion-label"
            >
              Ask Miso
              <span className="status-dot" />
            </button>
          </div>
        )}
        <Chat
          open={chatOpen}
          onClose={() => {
            setChatOpen(false);
            stopVoice();
            setChatActivity("idle");
          }}
          name={name}
          identity={identity}
          status={status}
          consent={chatConsent}
          setConsent={setChatConsent}
          report={report}
          voice={voice}
          toggleVoice={toggleVoice}
          speak={(text) => {
            setVoice(true);
            return speak(text);
          }}
          speaking={speaking}
          preparing={preparing}
          stopVoice={stopVoice}
          view={chatView}
          setView={setChatView}
          onActivity={setChatActivity}
          notify={notify}
          notice={toast}
          reducedMotion={reducedMotion}
          night={night}
          pace={pace}
          setPace={setPace}
          hindiVoiceReady={hindiVoiceReady}
        />
        <Dialog
          open={rescueOpen}
          onClose={() => setRescueOpen(false)}
          className="rescue-dialog"
          label="What to do now"
        >
          <button
            className="icon-button close-modal"
            onClick={() => setRescueOpen(false)}
            aria-label="Close the rescue list"
          >
            <X size={20} />
          </button>
          {rescueOpen && (
            <RescueMode
              name={name}
              reducedMotion={reducedMotion}
              notify={notify}
            />
          )}
        </Dialog>
        <Dialog
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          className="settings-dialog"
          label="Your preferences"
        >
          <div className="modal-heading">
            <div>
              <span className="eyebrow">MAKE YOURSELF AT HOME</span>
              <h2>Your preferences</h2>
            </div>
            <button
              className="icon-button"
              onClick={() => setSettingsOpen(false)}
              aria-label="Close preferences"
            >
              <X size={20} />
            </button>
          </div>
          <div className="settings-profile">
            <span className="profile-avatar">
              {name ? name[0].toUpperCase() : <UserRound size={23} />}
            </span>
            <div>
              <strong>{name || "Hello, new friend"}</strong>
              <p>{user ? user.email : "Guest · no account needed"}</p>
            </div>
            <button
              className="button text-button"
              onClick={() => void logout()}
            >
              {user ? "Switch account" : "Personalize"}
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="preference">
            <div>
              <strong>Ambient motion</strong>
              <p>
                {prefersReduced
                  ? "Your device’s reduced-motion preference is active."
                  : "Gentle particles, springy transitions, a curious cat."}
              </p>
            </div>
            <button
              className={`toggle ${!reducedMotion ? "on" : ""}`}
              role="switch"
              aria-checked={!reducedMotion}
              aria-label="Ambient motion"
              disabled={!!prefersReduced}
              onClick={() => setPauseMotion(!pauseMotion)}
            >
              <span />
            </button>
          </div>
          <div className="preference">
            <div>
              <strong>Miso’s voice</strong>
              <p>
                A gentle voice for replies. The microphone starts only from the
                Talk screen.
              </p>
            </div>
            <button
              className={`toggle ${voice ? "on" : ""}`}
              role="switch"
              aria-checked={voice}
              aria-label="Miso voice"
              onClick={toggleVoice}
            >
              <span />
            </button>
          </div>
          <div className="preference">
            <div>
              <strong>Interface sound</strong>
              <p>
                Soft mallet and glass cues, written by the browser as they play.
                Nothing sounds before you touch the page.
              </p>
            </div>
            <button
              className={`toggle ${material.sound ? "on" : ""}`}
              role="switch"
              aria-checked={material.sound}
              aria-label="Interface sound"
              onClick={material.toggleSound}
            >
              <span />
            </button>
          </div>
          {material.sound && (
            <label className="field-label volume-field">
              <span>
                Volume
                <b>{Math.round(material.volume * 100)}%</b>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(material.volume * 100)}
                aria-label="Interface sound volume"
                onChange={(event) =>
                  material.changeVolume(Number(event.target.value) / 100)
                }
              />
            </label>
          )}
          <div className="preference">
            <div>
              <strong>Haptics</strong>
              <p>
                {HAPTIC_DEVICE
                  ? "A brief pulse under the fingers for tabs, toggles and verdicts."
                  : "This device has no vibration motor, so there is nothing to feel."}
              </p>
            </div>
            <button
              className={`toggle ${material.haptics ? "on" : ""}`}
              role="switch"
              aria-checked={material.haptics}
              aria-label="Haptics"
              disabled={!HAPTIC_DEVICE}
              onClick={material.toggleHaptics}
            >
              <span />
            </button>
          </div>
          <div className="voice-preferences">
            <label className="field-label">
              Device voice
              <select
                aria-label="Miso device voice"
                value={voiceEngine.voiceURI}
                disabled={
                  voiceEngine.naturalVoice || !voiceEngine.voices.length
                }
                onChange={(event) =>
                  voiceEngine.setVoiceURI(event.target.value)
                }
              >
                {!voiceEngine.voices.length && (
                  <option value="">No device voices available</option>
                )}
                {voiceEngine.voices.map((item) => (
                  <option key={item.voiceURI} value={item.voiceURI}>
                    {item.name} · {item.lang}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Speaking pace
              <select
                aria-label="Miso speaking pace"
                value={pace}
                onChange={(event) =>
                  setPace(event.target.value === "slow" ? "slow" : "natural")
                }
              >
                <option value="natural">Natural</option>
                <option value="slow">Slow and clear</option>
              </select>
            </label>
            <label className="consent">
              <input
                type="checkbox"
                disabled={!status?.aiConfigured}
                checked={voiceEngine.naturalVoice}
                onChange={(event) => {
                  voiceEngine.setNaturalVoice(event.target.checked);
                  stopVoice();
                }}
              />
              <span>
                <strong>Natural AI voice · Coral</strong>
                <br />A warm, expressive preset, not a real person. Enabling
                sends read-aloud text to OpenAI and may incur provider costs.{" "}
                {status?.aiConfigured
                  ? ""
                  : "Connect the server’s AI key to use this option."}
              </span>
            </label>
            <button
              className="button secondary"
              onClick={() => {
                setVoice(true);
                void speak(
                  `Hey ${name}. I’m Miso. No rush, no judgment. Let’s figure it out together.`,
                );
              }}
            >
              Preview Miso’s voice
            </button>
            {(speaking || preparing) && (
              <button className="button text-button" onClick={stopVoice}>
                Stop voice
              </button>
            )}
            <p className="micro">
              Device voice quality varies by browser and installed voices; a
              feminine voice is preferred when available. You can choose another
              above. Miso replies in Hindi when you write or speak Hindi
              {hindiVoiceReady
                ? ", and a Hindi device voice is installed here."
                : ", but this device has no Hindi voice installed, so those replies stay on screen unless natural AI voice is on."}
            </p>
          </div>
          <div className="connection-card">
            <div>
              <span
                className={`status-dot ${status?.aiConfigured ? "" : "local"}`}
              />
              <strong>
                {status?.aiConfigured
                  ? "Live AI is connected"
                  : "Local guide is ready"}
              </strong>
            </div>
            <p>
              {status?.aiConfigured
                ? `Using ${status.model}. Messages leave this device only with your consent. The provider’s data policy applies.`
                : "Text pattern checks and the full offline safety library work now, in English or हिन्दी. Live conversations and screenshot analysis require an AI provider key on the server."}
            </p>
            {!status?.aiConfigured && (
              <details>
                <summary>How to connect live AI</summary>
                <p>
                  On your machine, copy .env.example to .env in the ScamLens
                  project. Set OPENAI_API_KEY and OPENAI_MODEL, then restart the
                  server. Never paste your key into chat or the browser.
                </p>
                <button
                  className="button secondary"
                  onClick={() => void connect()}
                >
                  Recheck connection
                </button>
              </details>
            )}
            {(consent || chatConsent) && (
              <button
                className="button text-button"
                onClick={() => {
                  setConsent(false);
                  setChatConsent(false);
                  notify("AI sharing consent reset.");
                }}
              >
                Reset AI sharing consent
              </button>
            )}
          </div>
          <p className="micro">
            Accounts stay on this server. Saved checks stay in this browser.
            Live AI is not a human support service and cannot verify a sender’s
            identity.
          </p>
          <p className="micro">
            Landscape photograph:{" "}
            <a
              href="https://images.unsplash.com/photo-1496421391804-b7e33d1e543d"
              target="_blank"
              rel="noreferrer"
            >
              Unsplash
            </a>
            . Interface and Miso are original.
          </p>
          {user && (
            <button
              className="button secondary wide"
              onClick={() => void logout()}
            >
              <LogOut size={16} />
              Sign out
            </button>
          )}
        </Dialog>
        <Dialog
          open={clearOpen}
          onClose={() => setClearOpen(false)}
          className="confirm-dialog"
          label="Clear saved checks"
        >
          <h2>Clear your saved checks?</h2>
          <p>
            This removes saved explanations for this profile from this browser.
            It can’t be undone.
          </p>
          <div className="confirm-actions">
            <button
              className="button secondary"
              onClick={() => setClearOpen(false)}
            >
              Keep them
            </button>
            <button
              className="button primary"
              onClick={() => {
                if (store(`scamlens-saved-${identity}`, [])) {
                  setSaved([]);
                  setClearOpen(false);
                  notify("Your saved checks have been cleared.");
                } else notify("Could not clear browser storage.");
              }}
            >
              Clear checks
            </button>
          </div>
        </Dialog>
        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              className="toast"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
            >
              <Check size={16} />
              {toast}
              <button
                aria-label="Dismiss notification"
                onClick={() => setToast("")}
              >
                <X size={15} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

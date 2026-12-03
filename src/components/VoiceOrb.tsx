import ParticleCat from "./ParticleCat";
import "./voice-orb.css";

export type VoiceOrbProps = {
  state: "idle" | "listening" | "thinking" | "speaking" | "unavailable";
  onClick: () => void;
  reducedMotion: boolean;
  compact?: boolean;
  disabled?: boolean;
  dark?: boolean;
};

/** Atmospheric state animation, not an audio-level meter. */
export function VoiceOrb({
  state,
  onClick,
  reducedMotion,
  compact = false,
  disabled = false,
  dark = false,
}: VoiceOrbProps) {
  const label =
    state === "listening"
      ? "Stop listening"
      : state === "speaking"
        ? "Stop speaking"
        : "Start voice input";
  const active = state === "listening" || state === "speaking";

  return (
    <button
      type="button"
      className={`voice-orb voice-orb--cat${compact ? " voice-orb--compact" : ""}`}
      data-state={state}
      data-reduced-motion={reducedMotion}
      aria-label={label}
      aria-busy={state === "thinking" || undefined}
      title={
        state === "unavailable"
          ? "Voice input is unavailable in this browser"
          : label
      }
      disabled={disabled || state === "unavailable"}
      onClick={onClick}
    >
      <span className="voice-orb__halo" aria-hidden="true" />
      <span
        className="voice-orb__ring voice-orb__ring--outer"
        aria-hidden="true"
      />
      <span
        className="voice-orb__ring voice-orb__ring--middle"
        aria-hidden="true"
      />
      <span
        className="voice-orb__ring voice-orb__ring--inner"
        aria-hidden="true"
      />
      <span className="voice-orb__sphere" aria-hidden="true">
        <ParticleCat
          state={state}
          dark={dark}
          reducedMotion={reducedMotion}
          particles={compact ? 260 : 560}
        />
        <span className="voice-orb__glass" />
        <span className="voice-orb__glint" />
      </span>
      <svg
        className="voice-orb__icon"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        {active ? (
          <rect
            x="7"
            y="7"
            width="10"
            height="10"
            rx="2.4"
            fill="currentColor"
            stroke="none"
          />
        ) : state === "thinking" ? (
          <>
            <circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none" />
            <circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" />
            <circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none" />
          </>
        ) : (
          <>
            <rect x="9" y="3" width="6" height="12" rx="3" />
            <path d="M6 10v2a6 6 0 0 0 12 0v-2M12 18v3M9 21h6" />
            {state === "unavailable" && <path d="m3 3 18 18" />}
          </>
        )}
      </svg>
    </button>
  );
}

export default VoiceOrb;

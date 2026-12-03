import { useEffect, useId, useRef } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import "./ambient.css";

export type PullCordProps = {
  dark: boolean;
  onToggle: () => void;
  reducedMotion: boolean;
};

const PULL_THRESHOLD = 32;
const MAX_EXTENSION = 90;
const DRAG_SLOP = 6;

export function PullCord({ dark, onToggle, reducedMotion }: PullCordProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef(onToggle);
  const suppressClickRef = useRef(false);
  const y = useMotionValue(0);
  const cordScale = useTransform(y, (extension) => (64 + extension) / 64);
  const id = `pull-cord-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  useEffect(() => {
    toggleRef.current = onToggle;
  }, [onToggle]);

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;

    let spring: ReturnType<typeof animate> | undefined;
    let gesture: {
      pointerId: number;
      startX: number;
      startY: number;
      dragged: boolean;
    } | null = null;

    const returnCord = () => {
      spring?.stop();
      if (
        reducedMotion ||
        document.hidden ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        y.set(0);
      } else {
        spring = animate(y, 0, {
          type: "spring",
          stiffness: 360,
          damping: 23,
          mass: 0.7,
        });
      }
    };

    const removeGestureListeners = () => {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("pointercancel", cancelPointer, true);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", visibilityChanged);
      button.removeEventListener("lostpointercapture", cancelPointer);
      button.removeEventListener("keydown", escape);
    };

    const finish = (cancelled: boolean, extension = 0) => {
      if (!gesture) return;
      const { pointerId, dragged } = gesture;
      gesture = null;
      // Clear the gesture before releasing capture: lostpointercapture can fire
      // synchronously, and must never finish (or toggle) the same pull twice.
      removeGestureListeners();
      delete button.dataset.pulling;
      suppressClickRef.current = cancelled || dragged;
      try {
        if (button.hasPointerCapture?.(pointerId)) {
          button.releasePointerCapture?.(pointerId);
        }
      } catch {
        // A detached element or an already-ended pointer may have lost capture.
      }
      returnCord();
      if (!cancelled && extension >= PULL_THRESHOLD) toggleRef.current();
    };

    const measure = (event: PointerEvent) => {
      if (!gesture) return 0;
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      gesture.dragged ||= Math.hypot(dx, dy) > DRAG_SLOP;
      return Math.max(0, Math.min(MAX_EXTENSION, dy));
    };

    function move(event: PointerEvent) {
      if (event.pointerId !== gesture?.pointerId) return;
      y.set(measure(event));
    }

    function release(event: PointerEvent) {
      if (event.pointerId !== gesture?.pointerId) return;
      finish(false, measure(event));
    }

    function cancel() {
      finish(true);
    }

    function cancelPointer(event: PointerEvent) {
      if (event.pointerId === gesture?.pointerId) cancel();
    }

    function visibilityChanged() {
      if (document.hidden) cancel();
    }

    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") cancel();
    }

    const start = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || gesture) return;
      spring?.stop();
      y.set(0);
      suppressClickRef.current = false;
      gesture = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        dragged: false,
      };
      button.dataset.pulling = "true";
      // Window listeners also cover browsers without pointer capture support.
      window.addEventListener("pointermove", move, {
        capture: true,
        passive: true,
      });
      window.addEventListener("pointerup", release, true);
      window.addEventListener("pointercancel", cancelPointer, true);
      window.addEventListener("blur", cancel);
      document.addEventListener("visibilitychange", visibilityChanged);
      button.addEventListener("lostpointercapture", cancelPointer);
      button.addEventListener("keydown", escape);
      try {
        button.setPointerCapture?.(event.pointerId);
      } catch {
        // Continue with the window listeners if capture is unavailable.
      }
    };

    button.addEventListener("pointerdown", start);
    return () => {
      finish(true);
      removeGestureListeners();
      button.removeEventListener("pointerdown", start);
      spring?.stop();
      y.set(0);
    };
  }, [reducedMotion, y]);

  return (
    <div
      className="pull-cord"
      data-night={dark ? "true" : undefined}
      data-reduced-motion={reducedMotion ? "true" : undefined}
    >
      <motion.span
        className="pull-cord__thread"
        style={{ scaleY: cordScale }}
        aria-hidden="true"
      />
      <motion.button
        ref={buttonRef}
        type="button"
        className="pull-cord__handle"
        style={{ y }}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        aria-describedby={`${id}-hint`}
        onClick={(event) => {
          // Native Enter/Space and assistive activation have detail === 0.
          // Keep suppressing compatibility clicks until the next pointerdown;
          // there is no timer that can race a delayed touch click.
          if (suppressClickRef.current && event.detail !== 0) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          toggleRef.current();
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        <svg
          className="pull-cord__brass"
          width="28"
          height="44"
          viewBox="0 0 32 48"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient
              id={`${id}-brass`}
              x1="5"
              y1="12"
              x2="27"
              y2="39"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#8e6935" />
              <stop offset="0.27" stopColor="#e8cd8a" />
              <stop offset="0.48" stopColor="#f8e7b6" />
              <stop offset="0.7" stopColor="#c29a55" />
              <stop offset="1" stopColor="#846234" />
            </linearGradient>
          </defs>
          <path d="M16 1v7" stroke="#b5965f" strokeWidth="2" />
          <ellipse
            cx="16"
            cy="10"
            rx="3"
            ry="4"
            stroke="#aa8549"
            strokeWidth="1.4"
          />
          <path
            d="M16 12c-2.7 0-3.7 5.5-6.9 10.9C6.7 27 4.8 30.2 5.2 34.2 5.8 40.5 10.2 44 16 44s10.2-3.5 10.8-9.8c.4-4-1.5-7.2-3.9-11.3C19.7 17.5 18.7 12 16 12Z"
            fill={`url(#${id}-brass)`}
            stroke="#96713c"
            strokeWidth="0.8"
          />
          <path
            d="M13.8 18c-1.1 4.6-5.3 9.3-5.2 14.6"
            stroke="#fff3ce"
            strokeOpacity="0.72"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M11 39.5c3 2.1 7 2.1 10 0"
            stroke="#79582e"
            strokeOpacity="0.4"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        </svg>
      </motion.button>
      <motion.span id={`${id}-hint`} className="pull-cord__hint" style={{ y }}>
        {dark ? "Pull for day" : "Pull for night"}
      </motion.span>
    </div>
  );
}

export default PullCord;

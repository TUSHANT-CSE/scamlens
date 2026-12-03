import { useCallback, useEffect, useRef, useState } from "react";
import type { AnimationEvent } from "react";
import { cue } from "../lib/sound";
import "./cat-runner.css";

/**
 * Miso on the move. Every time the reader changes surface — main nav, the
 * paste/upload tabs, a swipe — a small pixel cat trots across the foot of the
 * screen in the direction of travel, and a second, smaller one follows a beat
 * behind.
 *
 * It is deliberately dumb machinery: a fixed overlay with pointer-events off,
 * two CSS animations (a run cycle of three poses plus a bob) and nothing on the
 * main thread but the unmount. A page swap never waits for it, and it is gone
 * entirely when motion is paused.
 */

/** Time to cross, including the follower's head start. */
const RUN_MS = 2150;

/** Whole-pixel units: the grid is 20x13, so a sprite is 20u x 13u CSS pixels and
 *  every block lands on an exact device pixel instead of a 2.3px smear. */
const LEAD_UNIT = 3;
const FOLLOWER_UNIT = 2;

/* Fills are theme variables, so the day cat can deepen its coat against warm
   paper while the night cat keeps the cream that reads on dark green. */
const FUR = "var(--cat-fur)";
const STRIPE = "var(--cat-stripe)";
const LIGHT = "var(--cat-light)";
const FAR = "var(--cat-far)";
const PINK = "var(--cat-pink)";
const EYE = "var(--cat-eye)";

type Rect = [x: number, y: number, w: number, h: number, fill: string];

/** x, y, width, height in grid units. Ground sits at y=13, body at y=9. */
const SHELL: Rect[] = [
  [3, 5, 9, 4, FUR], // back
  [3, 8, 3, 1, STRIPE], // haunch shading
  [10, 4, 4, 4, FUR], // shoulder
  [12, 2, 7, 4, FUR], // head
  [12, 0, 2, 2, FUR], // near ear
  [16, 0, 2, 2, FUR], // far ear
  [13, 1, 1, 1, PINK],
  [16, 1, 1, 1, PINK],
  [15, 3, 1, 1, EYE],
  [17, 4, 2, 2, LIGHT], // muzzle
  [18, 4, 1, 1, PINK],
  [12, 5, 2, 2, LIGHT], // bib
  [5, 8, 6, 1, LIGHT], // belly
];

/** Paws and tail change; everything else holds still. Every leg starts at y=9,
   the row the body ends on, so nothing floats free of the torso. */
const POSES: { legs: Rect[]; tail: Rect[] }[] = [
  {
    // Contact: weight gathered under the body, three paws planted.
    legs: [
      [4, 9, 1, 4, FUR],
      [10, 9, 1, 4, FUR],
      [6, 9, 1, 4, FAR],
      [12, 9, 1, 3, FAR],
    ],
    tail: [
      [1, 6, 2, 2, FUR],
      [0, 4, 2, 2, FUR],
      [0, 2, 2, 2, STRIPE],
    ],
  },
  {
    // Extension: fully stretched, the only frame with no paw on the ground.
    legs: [
      [3, 9, 1, 3, FUR],
      [12, 9, 1, 3, FUR],
      [5, 9, 1, 2, FAR],
      [14, 9, 1, 2, FAR],
    ],
    tail: [
      [1, 5, 2, 2, FUR],
      [0, 3, 2, 2, FUR],
      [0, 1, 2, 2, STRIPE],
    ],
  },
  {
    // Drive: pushing off behind, forelegs reaching forward.
    legs: [
      [3, 9, 1, 4, FUR],
      [11, 9, 1, 3, FUR],
      [4, 9, 1, 3, FAR],
      [13, 9, 1, 4, FAR],
    ],
    tail: [
      [1, 7, 2, 2, FUR],
      [0, 5, 2, 2, FUR],
      [0, 3, 2, 2, STRIPE],
    ],
  },
];

const Pixels = ({ rects }: { rects: Rect[] }) => (
  <>
    {rects.map(([x, y, w, h, fill], index) => (
      <rect key={index} x={x} y={y} width={w} height={h} style={{ fill }} />
    ))}
  </>
);

type Runner = { key: number; dir: 1 | -1 };

let seq = 0;
const listeners = new Set<(run: Runner) => void>();

/** Paused ambience, reduced motion and a background tab retire the cat entirely,
 *  so the paws are never heard for a crossing nobody is watching. */
const resting = () => {
  if (typeof document === "undefined") return true;
  if (document.hidden) return true;
  if (document.querySelector(".app.motion-paused")) return true;
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
};

/** Fire-and-forget: callers never wait on the cat, and never gate a swap. */
export function runCat(dir: 1 | -1 = 1) {
  if (resting()) return;
  seq += 1;
  const run = { key: seq, dir };
  cue("paws");
  listeners.forEach((fn) => fn(run));
}

export function CatRunner({
  reducedMotion = false,
}: {
  reducedMotion?: boolean;
}) {
  const [run, setRun] = useState<Runner | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const listener = (next: Runner) => {
      if (reducedMotion || document.hidden) return;
      setRun(next);
      if (timer.current) clearTimeout(timer.current);
      // The animation can stall while a background tab throttles it, so the
      // overlay is also dropped on a clock.
      timer.current = setTimeout(() => setRun(null), RUN_MS);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [reducedMotion]);

  const done = useCallback((event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName.startsWith("cat-cross")) setRun(null);
  }, []);

  if (!run) return null;

  return (
    <div
      className="cat-run"
      data-dir={run.dir}
      key={run.key}
      aria-hidden="true"
      onAnimationEnd={done}
    >
      <div className="cat-run__lane">
        <span className="cat-run__body cat-run__body--lead">
          <CatSprite unit={LEAD_UNIT} />
        </span>
        <span className="cat-run__body cat-run__body--second">
          <CatSprite unit={FOLLOWER_UNIT} />
        </span>
        <span className="cat-run__dust">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}

const CatSprite = ({ unit }: { unit: number }) => (
  <svg
    className="cat-run__sprite"
    viewBox="0 0 20 13"
    width={20 * unit}
    height={13 * unit}
    shapeRendering="crispEdges"
    xmlns="http://www.w3.org/2000/svg"
    focusable="false"
  >
    <Pixels rects={SHELL} />
    {POSES.map((pose, index) => (
      <g key={index} className={`cat-run__pose cat-run__pose--${index + 1}`}>
        <Pixels rects={pose.tail} />
        <Pixels rects={pose.legs} />
      </g>
    ))}
  </svg>
);

export default CatRunner;

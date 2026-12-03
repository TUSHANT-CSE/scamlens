import { useMemo } from "react";
import type { CSSProperties } from "react";
import "./sparkles.css";

/**
 * The glints from the reference reel: small four-point white stars sitting on
 * the rules of the layout, each twinkling on its own clock. They ride the
 * hairline bands of the page rather than floating in the middle of nowhere,
 * which is what makes the reference read as light catching an edge.
 *
 * One element per glint. The star is a clip-path, the halo is the element's own
 * background gradient and the streak is a pseudo — so the whole thing animates
 * as a single compositor layer with nothing but opacity and scale. No blur, no
 * blend mode, no per-frame JavaScript.
 */

/** Roughly where the page already draws a horizontal rule, in viewport units. */
const BANDS = [
  { y: 13.5, n: 3, spread: 2.2 },
  { y: 32.5, n: 4, spread: 2.6 },
  { y: 51.5, n: 3, spread: 2.0 },
  { y: 70.5, n: 3, spread: 2.4 },
  { y: 88.5, n: 2, spread: 1.8 },
];

const Glint = (
  y: number,
  x: number,
  s: number,
  dur: number,
  delay: number,
  peak: number,
  rot: number,
  streak: number,
): CSSProperties =>
  ({
    "--y": `${y.toFixed(2)}%`,
    "--x": `${x.toFixed(2)}%`,
    "--s": `${s.toFixed(1)}px`,
    "--dur": `${dur.toFixed(2)}s`,
    "--delay": `${delay.toFixed(2)}s`,
    "--peak": peak.toFixed(2),
    "--rot": `${rot.toFixed(1)}deg`,
    "--streak": streak.toFixed(2),
  }) as CSSProperties;

/** Fixed seed, so a reload shows the same sky and tests stay stable. */
const scatter = () => {
  let a = 0x9e3779b9;
  const rand = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: ReturnType<typeof Glint>[] = [];
  for (const band of BANDS) {
    for (let i = 0; i < band.n; i += 1) {
      // Keep off the very edges; a glint half out of the viewport looks like a
      // rendering mistake rather than a catch of light.
      const x = 6 + rand() * 88;
      const y = band.y + (rand() - 0.5) * band.spread;
      /* Below about 11px the star's arms are a single anti-aliased line and read
         as noise instead of a glint, so the smallest tier starts there. */
      const big = rand() > 0.72;
      const mid = !big && rand() > 0.55;
      out.push(
        Glint(
          y,
          x,
          big ? 22 + rand() * 9 : mid ? 15 + rand() * 5 : 11 + rand() * 4,
          2.9 + rand() * 2.6,
          -rand() * 5.5,
          // Nothing twinkles at half strength: a dim star is an invisible star.
          0.68 + rand() * 0.32,
          rand() * 90,
          big ? 1 : mid ? 0.6 : 0,
        ),
      );
    }
  }
  return out;
};

/** Named apart from the lucide `Sparkles` glyph the app already uses. */
export function SparkleField({
  reducedMotion = false,
}: {
  reducedMotion?: boolean;
}) {
  const glints = useMemo(scatter, []);
  return (
    <div
      className="sparkles"
      aria-hidden="true"
      data-reduced-motion={reducedMotion ? "true" : undefined}
    >
      {glints.map((style, index) => (
        <span key={index} className="glint" style={style} />
      ))}
    </div>
  );
}

export default SparkleField;

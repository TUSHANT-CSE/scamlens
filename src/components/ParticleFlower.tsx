import { useEffect, useRef } from "react";
import { bead, grain, mix, rasterize, sample, EMPTY } from "./beads";
import "./particle-flower.css";

type ParticleFlowerProps = {
  dark: boolean;
  reducedMotion: boolean;
  /** Rough bead budget: it sets the grid pitch, not a particle list. */
  particles?: number;
  className?: string;
};

/**
 * Bloom geometry in the element's own 200x250 space. The box is mapped to the
 * raster with separate x and y scales, so a petal drawn round here lands round
 * on the canvas instead of squashed by the element's aspect ratio.
 */
const CENTER = { x: 100, y: 92 };
/**
 * One cosmos petal: narrow where it leaves the throat, widest past its middle,
 * and notched at the tip. Eight overlap at the base and part near the rim, and
 * that notch is what makes the edge read as a flower instead of a disc.
 */
const PETAL =
  "M0 8 C-9 -4 -24 -26 -27 -48 C-30 -70 -23 -88 -16 -88 C-9 -88 -6 -80 0 -80 C6 -80 9 -88 16 -88 C23 -88 30 -70 27 -48 C24 -26 9 -4 0 8 Z";
const PETAL_SPAN = 88;
/** A stalk that bows once on the way down, so the bloom hangs rather than sits. */
const STEM = "M94 148C88 178 86 210 92 250L100 250C96 210 98 178 102 148Z";
/** The short branch that leaves the stalk for the bud, low enough to clear the
 *  head: a bud tucked under the petals is a bud nobody sees. */
const BRANCH =
  "M98 224C110 222 122 217 132 209L135 216C124 224 112 229 100 231Z";
const BUD_PATH =
  "M0 0 C-11 -5 -15 -22 -8 -35 C-3 -44 3 -44 8 -35 C15 -22 11 -5 0 0 Z";
const CALYX = "M-7 2 C-4 -6 4 -6 7 2 C4 8 -4 8 -7 2 Z";
const BOX = { x: 0, y: 0, w: 200, h: 250 };
const BLAST_MS = 1450;
const RASTER = 512;
const PIVOT = { x: 0.5, y: 1 };
/** How far the halo sits below full size: the bloom is a soft-focus photo. */
const GLOW_SCALE = 0.32;
const GLOW_BLUR = 1.8;

/**
 * Tone ramps, read like the reference photograph: the petals are palest where
 * they meet the throat, hold a saturated orchid through their middle, and pale
 * again only at the very rim. The stem is green rather than a dark violet,
 * because a violet stalk is what made the lower half read as one mass with the
 * head. Each ramp is sampled at 24 steps and lit at five levels, so a bead's
 * colour is one array read.
 */
const RAMP = 24;
const NIGHT_LEVELS = [0.64, 0.8, 0.96, 1.12, 1.3];
// The top lighting tier used to be 1.42, which pushed the pale stops past the
// warm paper — those beads simply vanished on one theme and flashed white on
// the other. Both sets now stop at a multiplier that keeps at least one channel
// clear of the background, so a lit bead reads as brighter violet, not as blank.
const DAY_LEVELS = [0.7, 0.84, 1, 1.14, 1.3];

const NIGHT = {
  petal: [
    [96, 54, 150],
    [132, 76, 190],
    [168, 112, 224],
    [176, 118, 222],
    [186, 132, 226],
  ] as [number, number, number][],
  core: [
    [168, 118, 54],
    [214, 172, 96],
    [236, 214, 164],
  ] as [number, number, number][],
  stem: [
    [62, 96, 70],
    [118, 162, 120],
  ] as [number, number, number][],
};
const DAY = {
  petal: [
    [64, 26, 116],
    [104, 44, 164],
    [148, 74, 206],
    [172, 100, 222],
    [198, 140, 236],
  ] as [number, number, number][],
  core: [
    [136, 92, 32],
    [196, 148, 68],
    [226, 200, 142],
  ] as [number, number, number][],
  stem: [
    [46, 78, 52],
    [100, 140, 100],
  ] as [number, number, number][],
};

const lerp = (
  stops: [number, number, number][],
  t: number,
): [number, number, number] => {
  const p = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(p));
  const f = p - i;
  return [
    stops[i][0] + (stops[i + 1][0] - stops[i][0]) * f,
    stops[i][1] + (stops[i + 1][1] - stops[i][1]) * f,
    stops[i][2] + (stops[i + 1][2] - stops[i][2]) * f,
  ];
};

/** `levels.length * RAMP` colours, so no bead ever builds a colour string. */
const table = (
  stops: [number, number, number][],
  levels: number[],
): string[] => {
  const out: string[] = [];
  for (const level of levels)
    for (let i = 0; i < RAMP; i += 1)
      out.push(mix(lerp(stops, i / (RAMP - 1)), level));
  return out;
};

const tables = (theme: typeof NIGHT, levels: number[]) => ({
  petal: table(theme.petal, levels),
  core: table(theme.core, levels),
  stem: table(theme.stem, levels),
});
const NIGHT_TABLES = tables(NIGHT, NIGHT_LEVELS);
const DAY_TABLES = tables(DAY, DAY_LEVELS);

/** Nearest lighting level for a brightness multiplier, quantised once. */
const lighting = (levels: number[]): Uint8Array =>
  Uint8Array.from({ length: 96 }, (_, i) => {
    const m = i / 40;
    let best = 0;
    for (let j = 1; j < levels.length; j += 1)
      if (Math.abs(levels[j] - m) < Math.abs(levels[best] - m)) best = j;
    return best;
  });
const NIGHT_LIGHTING = lighting(NIGHT_LEVELS);
const DAY_LIGHTING = lighting(DAY_LEVELS);
/** Start of the brightest lighting row, shared by both themes. */
const TOP_ROW = (NIGHT_LEVELS.length - 1) * RAMP;

/**
 * One ring of broad petals. Each is a little longer or wider than its
 * neighbour, because a symmetric blossom reads as a graphic, not a flower.
 */
const ring =
  (offset: number, count: number, scale: number, spread: number) =>
  (ctx: CanvasRenderingContext2D) => {
    for (let i = 0; i < count; i += 1) {
      ctx.save();
      ctx.rotate((i / count) * Math.PI * 2 + offset);
      ctx.scale(
        scale * (1 + spread * 0.5 * (grain(count, i) - 0.5)),
        scale * (1 + spread * (grain(i, count) - 0.5)),
      );
      ctx.fill(new Path2D(PETAL));
      ctx.restore();
    }
  };

const OUTER = ring(0.06, 8, 1, 0.12);
const INNER = ring(0.45, 8, 0.54, 0.1);

const at =
  (x: number, y: number, paint: (ctx: CanvasRenderingContext2D) => void) =>
  (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.translate(x, y);
    paint(ctx);
    ctx.restore();
  };

const HEAD = at(CENTER.x, CENTER.y, OUTER);
const HEART = at(CENTER.x, CENTER.y, INNER);
/** A bud still closed on its own short branch, not a second open flower. */
const onBranch =
  (paint: (ctx: CanvasRenderingContext2D) => void) =>
  (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.translate(134, 212);
    ctx.rotate(0.52);
    ctx.scale(0.55, 0.55);
    paint(ctx);
    ctx.restore();
  };
const SIDE = onBranch((ctx) => ctx.fill(new Path2D(BUD_PATH)));
const SEPALS = onBranch((ctx) => ctx.fill(new Path2D(CALYX)));

/** The warm middle, kept small: the photograph's light sits in it, it is not
 *  the subject, and a wide disc of amber turns the bloom into a sunflower. */
const CORE = (ctx: CanvasRenderingContext2D) => {
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 9, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 13; i += 1) {
    const a = (i / 13) * Math.PI * 2 + 0.4;
    const r = 12 + grain(i, 13) * 5;
    ctx.beginPath();
    ctx.arc(
      CENTER.x + Math.cos(a) * r,
      CENTER.y + Math.sin(a) * r * 0.92,
      2.6,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
};

const GREEN = (ctx: CanvasRenderingContext2D) => {
  ctx.fill(new Path2D(STEM));
  ctx.fill(new Path2D(BRANCH));
};

let cached: ReturnType<typeof rasterize> | null = null;

/** The bloom is rasterised once, then only ever read as a tag grid. */
function flowerField() {
  if (cached) return cached;
  const kx = (RASTER * 0.94) / BOX.w;
  const ky = (RASTER * 0.94) / BOX.h;
  const wrapped =
    (paint: (ctx: CanvasRenderingContext2D) => void) =>
    (ctx: CanvasRenderingContext2D) => {
      ctx.save();
      ctx.translate(
        RASTER / 2 - (BOX.x + BOX.w / 2) * kx,
        RASTER / 2 - (BOX.y + BOX.h / 2) * ky,
      );
      ctx.scale(kx, ky);
      paint(ctx);
      ctx.restore();
    };
  // Tag 0 is the whole silhouette, so the outer petals need no own pass. The
  // bud and its calyx come last: the closed tip keeps the petal ramp, the
  // small cup under it the stem's green, so the branch reads as growth rather
  // than as a smudge of the same colour as the head.
  return (cached = rasterize(RASTER, [
    wrapped((ctx) => {
      HEAD(ctx);
      HEART(ctx);
      CORE(ctx);
      GREEN(ctx);
      SIDE(ctx);
      SEPALS(ctx);
    }),
    wrapped(HEART),
    wrapped(CORE),
    wrapped(GREEN),
    wrapped(SIDE),
    wrapped(SEPALS),
  ]));
}

/** A decorative bloom: bead motion, not a live plant or an audio meter. */
export function ParticleFlower({
  dark,
  reducedMotion,
  particles = 3800,
  className = "",
}: ParticleFlowerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ dark });
  live.current = { dark };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const field = flowerField();
    if (!ctx) return;

    const off = document.createElement("canvas");
    const offCtx = off.getContext("2d");
    const glow = document.createElement("canvas");
    const glowCtx = glow.getContext("2d");

    let width = 1;
    let height = 1;
    let ratio = 1;
    let cols = 1;
    let rows = 1;
    let pitch = 6;
    let size = 4;
    let span = 2;
    // The grid is walked once per resize and collapsed to the cells the bloom
    // actually covers, with each one's position, grain and coverage remembered.
    // A frame then visits beads rather than every cell in the box.
    let drawCount = 0;
    let drawCol = new Int32Array(0);
    let drawRow = new Int32Array(0);
    let drawTone = new Float32Array(0);
    let drawLit = new Float32Array(0);
    const resize = () => {
      const box = canvas.getBoundingClientRect();
      // The picture is a soft focus pull, not a photograph: one device pixel
      // and a third is enough, and it keeps the halo pass cheap at this size.
      ratio = Math.min(1.35, window.devicePixelRatio || 1);
      width = Math.max(1, Math.round(box.width));
      height = Math.max(1, Math.round(box.height));
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      glow.width = Math.max(1, Math.round(canvas.width * GLOW_SCALE));
      glow.height = Math.max(1, Math.round(canvas.height * GLOW_SCALE));
      if (!offCtx) return;
      off.width = canvas.width;
      off.height = canvas.height;
      offCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // The budget picks the pitch; rounding to whole columns keeps the grid
      // anchored to the canvas, so beads never smear at the edges.
      const wanted = Math.sqrt(
        (width * height * 0.42) / Math.max(120, particles),
      );
      pitch =
        width /
        Math.max(6, Math.round(width / Math.min(11, Math.max(4.4, wanted))));
      size = pitch * 0.78;
      cols = Math.round(width / pitch);
      rows = Math.round(height / pitch);
      span = Math.max(1, Math.round((pitch / width) * RASTER * 0.5));
      // Beads only ever sit on the flower, so the grid is walked once per
      // resize: the fraction of a cell that the petal covers becomes the bead's
      // alpha, which is what feathers the rim instead of cutting it at the
      // grid. The probe spread has to clear both the sway and the cursor's
      // push, so it stays generous — cells that turn out empty cost one scan
      // per frame, far less than a bead that quietly disappears would.
      const spread = 0.08 * Math.max(width, height) + pitch * 2;
      const margin = spread / width;
      const marginY = spread / height;
      const keptCol: number[] = [];
      const keptRow: number[] = [];
      const keptTone: number[] = [];
      const keptLit: number[] = [];
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const bu = (col * pitch + pitch / 2) / width;
          const bv = (row * pitch + pitch / 2) / height;
          let lit = 0;
          for (let s = 0; s < PROBES.length; s += 1) {
            const [du, dv] = PROBES[s];
            if (
              sample(field, bu + du * margin, bv + dv * marginY, span) === EMPTY
            )
              continue;
            lit += 1;
          }
          if (!lit) continue;
          keptCol.push(col);
          keptRow.push(row);
          keptTone.push(grain(col, row));
          keptLit.push(lit / PROBES.length);
        }
      }
      drawCount = keptCol.length;
      drawCol = Int32Array.from(keptCol);
      drawRow = Int32Array.from(keptRow);
      drawTone = Float32Array.from(keptTone);
      drawLit = Float32Array.from(keptLit);
    };
    resize();

    let pointerX = -1e4;
    let pointerY = -1e4;
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !event.isPrimary) return;
      const box = canvas.getBoundingClientRect();
      pointerX = event.clientX - box.left;
      pointerY = event.clientY - box.top;
    };
    const clearPointer = () => {
      pointerX = pointerY = -1e4;
    };

    // Tap the bloom and its beads shatter outward in a travelling ring, then
    // fall back into the grid. A ring, not a pop, because that is what the reel
    // disintegrates with: the edge of the breaking moves across the picture.
    const blasts: { x: number; y: number; at: number }[] = [];
    const onDown = (event: PointerEvent) => {
      if (paused) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "a,button,input,textarea,select,summary,[role='button']",
        )
      )
        return;
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      if (x < 0 || y < 0 || x > box.width || y > box.height) return;
      if (blasts.length > 2) blasts.shift();
      blasts.push({ x, y, at: performance.now() });
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("blur", clearPointer);

    // Petals that come loose: they hop from cell to cell, like the reel's
    // falling leaves, instead of drifting on sub-pixel coordinates.
    const fallers = Array.from({ length: 12 }, (_, i) => ({
      x: 0.08 + ((i * 0.37) % 0.86),
      y: (i * 0.19) % 1,
      speed: 0.055 + (i % 5) * 0.016,
      drift: (i % 3) - 1,
    }));

    let last = performance.now();
    let clock = last;
    const paint = (motion: boolean, now: number) => {
      const dt = motion ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      clock = now;
      const target = offCtx ?? ctx;
      const night = live.current.dark;
      const tones = night ? NIGHT_TABLES : DAY_TABLES;
      const lumens = night ? NIGHT_LIGHTING : DAY_LIGHTING;
      const seconds = now / 1000;
      const breeze = motion ? 1 : 0;
      const sway =
        (Math.sin(seconds * 0.42) * 0.85 +
          Math.sin(seconds * 1.13 + 0.7) * 0.32) *
        0.052 *
        breeze;
      const cos = Math.cos(-sway);
      const sin = Math.sin(-sway);
      const pivotX = PIVOT.x * width;
      const pivotY = PIVOT.y * height;
      const reach = Math.min(width, height) * 0.34;
      const band = reach * 0.5;
      const far = (reach * 1.7 + band) ** 2;
      // The throat of the bloom, in canvas space, so tone follows the picture
      // as it bends rather than the grid it is drawn on.
      const coreX = (CENTER.x / BOX.w) * width;
      const coreY = (CENTER.y / BOX.h) * height;
      const petalSpan = (PETAL_SPAN / BOX.h) * height;
      const coreSpan = (20 / BOX.h) * height;
      // Age the shock rings once per frame; a finished one leaves the list, so
      // an idle bloom pays nothing for the effect.
      for (let i = blasts.length - 1; i >= 0; i -= 1)
        if (now - blasts[i].at > BLAST_MS) blasts.splice(i, 1);
      target.clearRect(0, 0, width, height);
      for (let i = 0; i < drawCount; i += 1) {
        const col = drawCol[i];
        const row = drawRow[i];
        const x = col * pitch;
        const y = row * pitch;
        const dx = x + pitch / 2 - pivotX;
        const dy = y + pitch / 2 - pivotY;
        let sx = dx * cos - dy * sin;
        let sy = dx * sin + dy * cos;
        // The grid never moves; the picture bends underneath it.
        const swell = 1 + 0.02 * Math.sin(seconds * 0.9) * breeze;
        sx /= swell;
        sy /= swell;
        const nearX = x + pitch / 2 - pointerX;
        const nearY = y + pitch / 2 - pointerY;
        const near = Math.hypot(nearX, nearY);
        let gust = 0;
        if (near < reach && near > 0.001) {
          const push = (1 - near / reach) ** 2;
          gust = push;
          sx += (nearX / near) * push * pitch * 2.4;
          sy += (nearY / near) * push * pitch * 2.4;
        }
        const bu = (pivotX + sx) / width;
        const bv = (pivotY + sy) / height;
        const tag = sample(field, bu, bv, span);
        if (tag === EMPTY) continue;
        const tone = drawTone[i];
        // Rim beads are half covered, so they are dimmer and thinner: the
        // edge of the flower fades out the way an out-of-focus one does.
        const lit = drawLit[i];
        // Beads the ring is passing through fly; the rest of the bloom keeps
        // its place, so the break travels across the picture.
        let scatter = 0;
        let scatterX = 0;
        let scatterY = 0;
        if (blasts.length) {
          for (const blast of blasts) {
            const age = (now - blast.at) / BLAST_MS;
            const ax = x + pitch / 2 - blast.x;
            const ay = y + pitch / 2 - blast.y;
            const d2 = ax * ax + ay * ay;
            if (d2 > far) continue;
            const d = Math.sqrt(d2) || 0.001;
            const t = (age * reach * 1.7 - d) / band;
            if (t < -1 || t > 1) continue;
            const edge = 1 - t * t;
            const k = Math.min(
              1,
              edge * edge * (1 - age) ** 1.5 * (0.5 + tone * 0.7),
            );
            if (k <= scatter) continue;
            scatter = k;
            const jitter = grain(row, col) - 0.5;
            scatterX = (ax / d) * k * reach * 0.42 + jitter * pitch * 2.4;
            scatterY =
              (ay / d) * k * reach * 0.42 -
              k * pitch * 1.8 +
              (tone - 0.5) * pitch * 2.4;
          }
        }
        const shimmer =
          0.66 +
          0.34 * Math.sin(tone * 6.28 + seconds * (motion ? 1.3 : 0)) +
          0.1 * Math.sin(row * 0.5 - seconds * 0.8);
        // Rare, sharp flashes: the reel's matrix twinkles, it never glows.
        const twinkle = motion
          ? Math.max(0, Math.sin(tone * 18.8 + seconds * 2.1 + col * 0.11)) **
            14
          : 0;
        // Tone comes from the picture, not a flat fill. The throat keeps some
        // light instead of going black — a dark mass in the middle is what made
        // the bloom read as a hole — and the petal deepens through its middle
        // before paling at the very rim.
        const vx = x - coreX;
        const vy = y - coreY;
        const from = Math.hypot(vx, vy) || 1;
        const radial = Math.min(1.1, from / petalSpan);
        let ramp = tones.petal;
        let shade = 0.2 + Math.pow(radial, 2.2) * 0.8;
        if (tag === 2) {
          // The middle is a cup: darkest in the hollow, catching light on
          // the ring of stamens, rather than a flat disc of random amber.
          ramp = tones.core;
          shade = 0.2 + Math.min(1, from / coreSpan) * 0.72;
        } else if (tag === 3 || tag === 5) {
          ramp = tones.stem;
          shade = 0.58 - Math.min(1, y / height) * 0.34 + tone * 0.16;
        } else if (tag === 4) {
          // The bud sits far down the stalk, but it is still a flower: it
          // keeps the petal ramp at its mid tone rather than the pale only
          // the rim of the open head earns.
          shade = 0.34 + tone * 0.3;
        } else {
          if (tag === 1) shade = shade * 0.86 + 0.16;
          // cos(8 theta) without a trig call. Its peaks fall on the eight
          // petal centres and its troughs in the seams, and it strengthens
          // towards the rim where the petals part — the one cue that stops
          // the head reading as a single flat disc.
          const u = (vx / from) ** 2;
          shade +=
            (1 + u * (-32 + u * (160 + u * (-256 + u * 128)))) *
            0.17 *
            (0.3 + 0.7 * Math.min(1, radial));
        }
        shade = Math.max(0, Math.min(1, shade));
        // Grain steps the tone sideways a little, so a band of identical
        // colour never forms across the petals.
        shade += (tone - 0.5) * 0.13;
        const step = Math.max(
          0,
          Math.min(RAMP - 1, Math.round(shade * (RAMP - 1))),
        );
        const light =
          (0.72 + 0.5 * tone) * shimmer * (1 + gust * 0.55) +
          twinkle * 0.8 +
          scatter * 0.5;
        target.fillStyle =
          ramp[
            lumens[Math.min(95, Math.max(0, Math.round(light * 40)))] * RAMP +
              step
          ];
        target.globalAlpha =
          (0.55 + 0.45 * lit) *
          ((night ? 0.96 : 0.9) * (1 + twinkle * 0.3) + gust * 0.12) *
          (1 - scatter * 0.26);
        bead(
          target,
          x + (pitch - size * (1 - scatter * 0.4)) / 2 + scatterX,
          y + (pitch - size * (1 - scatter * 0.4)) / 2 + scatterY,
          size * (0.72 + 0.28 * lit) * (1 - scatter * 0.4),
          size * 0.5,
        );
      }
      for (const petal of fallers) {
        if (motion) {
          petal.y += petal.speed * dt;
          petal.x += Math.sin(seconds * 0.7 + petal.drift * 3) * 0.06 * dt;
          if (petal.y > 1.04) {
            petal.y = -0.04;
            petal.x = 0.08 + ((petal.drift + 1) / 2) * 0.86;
          }
        }
        const col = Math.round(petal.x * cols);
        const row = Math.round(petal.y * rows);
        if (col < 0 || row < 0 || col >= cols || row >= rows) continue;
        target.globalAlpha = night ? 0.6 : 0.46;
        target.fillStyle =
          tones.petal[TOP_ROW + Math.round(grain(col, row) * (RAMP - 1))];
        bead(
          target,
          col * pitch + (pitch - size) / 2,
          row * pitch + (pitch - size) / 2,
          size,
          size * 0.5,
        );
      }
      target.globalAlpha = 1;
      if (!offCtx || !glowCtx) return;
      // The halo is blurred at a third of the size and stretched back up: one
      // small filter pass instead of one the whole canvas over, and it reads as
      // a photograph out of focus with the beads sitting sharp on top.
      glowCtx.setTransform(1, 0, 0, 1, 0, 0);
      glowCtx.clearRect(0, 0, glow.width, glow.height);
      if ("filter" in glowCtx) glowCtx.filter = `blur(${GLOW_BLUR}px)`;
      glowCtx.drawImage(off, 0, 0, glow.width, glow.height);
      glowCtx.filter = "none";
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      // The halo is already a blur, so the tier used to stretch it back up
      // makes no visible difference — and the high tier costs more than the
      // whole bead pass on a software-rendered frame.
      ctx.imageSmoothingQuality = "low";
      ctx.globalAlpha = night ? 0.36 : 0.3;
      if (night) ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(glow, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(off, 0, 0);
      ctx.restore();
    };

    let frame: number | null = null;
    let visible = true;
    let paused = false;
    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      if (paused || !visible || document.hidden) return;
      paint(true, now);
    };
    const start = () => {
      if (frame === null && !paused) frame = window.requestAnimationFrame(tick);
    };
    const stop = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    const observers: { disconnect: () => void }[] = [];
    if (typeof IntersectionObserver === "function") {
      const seen = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
        },
        { rootMargin: "140px" },
      );
      seen.observe(canvas);
      observers.push(seen);
    }
    if (typeof ResizeObserver === "function") {
      const sized = new ResizeObserver(() => {
        resize();
        if (paused) paint(false, clock);
      });
      sized.observe(canvas);
      observers.push(sized);
    }
    document.addEventListener("visibilitychange", onVisibility);

    if (reducedMotion) {
      paused = true;
      paint(false, performance.now());
    } else {
      start();
    }

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("blur", clearPointer);
      for (const observer of observers) observer.disconnect();
    };
  }, [particles, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={`particle-flower ${className}`}
      aria-hidden="true"
    />
  );
}

/** Cell centres probed when the coverage mask is built, at eight offsets. */
const PROBES: [number, number][] = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.75, 0.75],
  [-0.75, 0.75],
  [0.75, -0.75],
  [-0.75, -0.75],
];

export default ParticleFlower;

import { useEffect, useRef, useState } from "react";
import { bead, composite, grain, mix, rasterize, sample, EMPTY } from "./beads";
import "./loader.css";

const NOTES = [
  "warming the lamp",
  "letting Miso finish a nap",
  "folding the loud colours away",
  "making room for your questions",
];

/** Miso in the reel's own language: a loaf of beads, not a vector drawing. */
const CAT = { w: 124, h: 86 };
const RASTER = 256;
const SCALE = RASTER / CAT.w;
const V_FROM = (RASTER - CAT.h * SCALE) / 2 / RASTER;
const V_SPAN = 1 - V_FROM * 2;
const TAIL = "M104 58c13 3 11 15-3 15-9 0-13-5-11-11";
const EAR_LEFT = "M24 33 21 21l12 6z";
const EAR_RIGHT = "M48 33 51 21 39 27z";
const NOSE = "M36 48.4 38 50l-2 1.7L34 50z";

let cached: ReturnType<typeof rasterize> | null = null;

/**
 * Region order decides the tag each bead reads: 0 fur, 1 ears, 2 paws, 3 eyes,
 * 4 nose, 5 blush. Whiskers and the tail stay fur-toned, so they need no pass.
 */
function catField() {
  if (cached) return cached;
  const place = (ctx: CanvasRenderingContext2D) => {
    ctx.translate(0, (RASTER - CAT.h * SCALE) / 2);
    ctx.scale(SCALE, SCALE);
  };
  const wrapped =
    (paint: (ctx: CanvasRenderingContext2D) => void) =>
    (ctx: CanvasRenderingContext2D) => {
      ctx.save();
      place(ctx);
      paint(ctx);
      ctx.restore();
    };
  const loaf = (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.ellipse(72, 56, 38, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(36, 44, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fill(new Path2D(EAR_LEFT));
    ctx.fill(new Path2D(EAR_RIGHT));
    ctx.lineWidth = 8;
    ctx.stroke(new Path2D(TAIL));
  };
  const paws = (ctx: CanvasRenderingContext2D) => {
    for (const [x, y] of [
      [46, 68],
      [62, 68],
    ]) {
      ctx.beginPath();
      ctx.ellipse(x, y, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const eyes = (ctx: CanvasRenderingContext2D) => {
    ctx.lineWidth = 2.6;
    for (const x of [30, 42]) {
      ctx.beginPath();
      ctx.moveTo(x - 3.2, 42);
      ctx.quadraticCurveTo(x, 45.2, x + 3.2, 42);
      ctx.stroke();
    }
  };
  const nose = (ctx: CanvasRenderingContext2D) => ctx.fill(new Path2D(NOSE));
  const blush = (ctx: CanvasRenderingContext2D) => {
    for (const x of [25, 47]) {
      ctx.beginPath();
      ctx.ellipse(x, 49, 4, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const whiskers = (ctx: CanvasRenderingContext2D) => {
    ctx.lineWidth = 1.6;
    ctx.stroke(new Path2D("M20 48 8 46M20 51 9 54M52 48l11-2M52 51l10 3"));
  };
  return (cached = rasterize(RASTER, [
    wrapped(loaf),
    wrapped((ctx) => {
      ctx.fill(new Path2D(EAR_LEFT));
      ctx.fill(new Path2D(EAR_RIGHT));
    }),
    wrapped(paws),
    wrapped(eyes),
    wrapped(nose),
    wrapped(blush),
    wrapped(whiskers),
  ]));
}

const DAY: [number, number, number][] = [
  [222, 232, 209],
  [205, 220, 190],
  [243, 247, 234],
  [91, 113, 87],
  [214, 154, 134],
  [234, 184, 166],
  [169, 189, 157],
];
const NIGHT: [number, number, number][] = [
  [51, 82, 63],
  [44, 73, 57],
  [61, 95, 74],
  [227, 237, 207],
  [222, 159, 134],
  [201, 132, 108],
  [97, 124, 100],
];

/** The brief moment between opening the app and the login gate appearing. */
export default function Loader({
  reducedMotion = false,
  dark = false,
}: {
  reducedMotion?: boolean;
  dark?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ dark });
  live.current = { dark };

  useEffect(() => {
    if (reducedMotion) return;
    const timer = setInterval(
      () => setIndex((value) => (value + 1) % NOTES.length),
      2600,
    );
    return () => clearInterval(timer);
  }, [reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const field = catField();
    const off = document.createElement("canvas");
    const offCtx = off.getContext("2d");

    let width = 1;
    let height = 1;
    let ratio = 1;
    let cols = 1;
    let rows = 1;
    let pitch = 6;
    let size = 4;
    let span = 2;
    const resize = () => {
      const box = canvas.getBoundingClientRect();
      ratio = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, Math.round(box.width));
      height = Math.max(1, Math.round(box.height));
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!offCtx) return;
      off.width = canvas.width;
      off.height = canvas.height;
      offCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // A sprite-sized matrix: coarse enough that each bead stays a bead,
      // fine enough that the ears, the closed eyes and the blush survive.
      cols = Math.max(16, Math.round(width / 4.6));
      pitch = width / cols;
      rows = Math.max(10, Math.round(height / pitch));
      size = pitch * 0.74;
      span = Math.max(1, Math.round((pitch / width) * RASTER * 0.5));
    };
    resize();

    const start = performance.now();
    const paint = (motion: boolean, now: number) => {
      const target = offCtx ?? ctx;
      const palette = live.current.dark ? NIGHT : DAY;
      const seconds = (now - start) / 1000;
      // Beads light in a sweep from the paws upward, then settle.
      const reveal = motion ? Math.min(1, seconds / 0.7) : 1;
      const breath = motion ? Math.sin(seconds * 1.5) * 0.0045 : 0;
      const flick = motion ? Math.max(0, Math.sin(seconds * 1.05 - 1)) ** 3 : 0;
      target.clearRect(0, 0, width, height);
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const u = (col + 0.5) / cols;
          const v = (row + 0.5) / rows;
          const wag = v > 0.55 && v < 0.82 && u > 0.72 ? flick * 0.02 : 0;
          const tone = grain(col, row);
          const delay = u * 0.2 + (1 - v) * 0.55 + tone * 0.25;
          const lit = reveal * 1.35 - delay;
          if (lit <= 0) continue;
          const tag = sample(
            field,
            u,
            V_FROM + v * V_SPAN - breath - wag,
            span,
          );
          if (tag === EMPTY) continue;
          const pop = Math.min(1, lit);
          const shimmer = 0.72 + 0.28 * Math.sin(tone * 6.28 + seconds * 1.6);
          target.globalAlpha = (live.current.dark ? 0.9 : 0.82) * pop;
          target.fillStyle = mix(
            palette[tag],
            0.82 + 0.4 * tone + (1 - pop) * 0.9,
          );
          bead(
            target,
            col * pitch + (pitch - size) / 2,
            row * pitch + (pitch - size) / 2,
            size,
            size * 0.3,
          );
        }
      }
      // Three beads rise over the head, one cell at a time.
      for (let z = 0; z < 3; z += 1) {
        const rise = motion ? (seconds * 0.34 + z * 0.33) % 1 : 0.2 + z * 0.3;
        const col = Math.round(0.29 * cols + Math.sin(rise * 3) * 1.4);
        const row = Math.round((0.3 - rise * 0.34) * rows);
        if (row < 0 || row >= rows || col >= cols) continue;
        target.globalAlpha =
          Math.sin(rise * Math.PI) * (live.current.dark ? 0.8 : 0.7);
        target.fillStyle = mix(palette[0], 0.78);
        bead(
          target,
          col * pitch + (pitch - size) / 2,
          row * pitch + (pitch - size) / 2,
          size,
          size * 0.3,
        );
      }
      target.globalAlpha = 1;
      if (offCtx)
        composite(
          ctx,
          off,
          pitch * ratio * 0.8,
          live.current.dark ? 0.45 : 0.3,
          live.current.dark,
        );
    };

    let frame: number | null = null;
    const tick = (now: number) => {
      if (document.hidden) {
        frame = null;
        return;
      }
      paint(true, now);
      frame = window.requestAnimationFrame(tick);
    };
    const begin = () => {
      if (frame === null && !reducedMotion)
        frame = window.requestAnimationFrame(tick);
    };
    if (reducedMotion) paint(false, performance.now());
    else begin();
    const onVisibility = () => {
      if (document.hidden) {
        if (frame !== null) window.cancelAnimationFrame(frame);
        frame = null;
      } else begin();
    };
    document.addEventListener("visibilitychange", onVisibility);
    const observers: { disconnect: () => void }[] = [];
    if (typeof ResizeObserver === "function") {
      const sized = new ResizeObserver(() => {
        resize();
        if (reducedMotion) paint(false, performance.now());
      });
      sized.observe(canvas);
      observers.push(sized);
    }
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const observer of observers) observer.disconnect();
    };
  }, [reducedMotion]);

  return (
    <div className="auth-loading" role="status">
      <div className="loader-stage">
        <span className="loader-glow" aria-hidden="true" />
        <canvas ref={canvasRef} className="loader-beads" aria-hidden="true" />
      </div>
      <h1>Preparing your sanctuary…</h1>
      <p className="loader-hud" key={index} aria-hidden="true">
        <i />
        running · {NOTES[index]}
      </p>
    </div>
  );
}

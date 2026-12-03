import { useEffect, useRef } from "react";
import "./particle-cat.css";

export type ParticleCatState =
  "idle" | "listening" | "thinking" | "speaking" | "unavailable";

type ParticleCatProps = {
  state: ParticleCatState;
  dark: boolean;
  reducedMotion: boolean;
  particles?: number;
};

/** Miso's own outline, taken from the companion artwork in viewBox 320x300. */
const SILHOUETTE = [
  "M91 107C82 87 73 48 80 28C83 17 110 34 136 65L127 108Z",
  "M193 105L184 66C208 36 234 19 239 29C248 48 239 88 230 108Z",
  "M108 72C121 64 131 62 141 62L146 54L152 61L161 54L165 61L173 57L176 63C204 62 223 76 235 96C242 108 242 121 243 128L252 135L246 138L253 148L244 150L248 158L238 159C225 183 195 194 161 195C127 194 98 183 83 162L74 162L78 153L67 151L74 141L68 137L78 130C78 102 88 84 108 72Z",
  "M117 170C99 188 92 207 89 224L82 231L88 234L83 244L92 244C87 260 104 272 127 272H194C219 273 235 262 231 247L237 244L230 236L235 232L228 226C225 201 215 182 201 171Z",
  "M213 247C238 264 281 261 286 227C289 210 277 202 266 191C255 180 257 161 268 160C280 159 277 174 287 183C307 200 310 220 301 242C290 273 249 279 218 266Z",
];
/** 0 body, 1 eyes, 2 muzzle, 3 collar: each tag owns its own particle tone. */
const REGIONS = [
  [],
  [
    "M105 127a19 22 0 1 0 38 0a19 22 0 1 0 -38 0Z",
    "M177 127a19 22 0 1 0 38 0a19 22 0 1 0 -38 0Z",
  ],
  ["M152 166Q160 163 168 166C168 181 152 181 152 166Z"],
  ["M127 182Q160 198 194 182L195 190Q161 207 126 190Z"],
];
const BOX = { x: 67, y: 17, w: 243, h: 260 };
const MAX_POINTS = 900;
const RASTER = 256;

function seededOrder(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Rasterize the artwork once and keep the result as normalized points, so a
 * resize only rescales instead of rebuilding the cloud. Without a 2D context
 * (a headless DOM, for example) this simply yields no points.
 */
function sampleCat(): { x: number; y: number; tag: number }[] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = RASTER;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  const random = seededOrder(7);
  const k = (RASTER * 0.9) / BOX.h;
  const mask = (paths: string[]) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, RASTER, RASTER);
    ctx.translate(
      (RASTER - BOX.w * k) / 2 - BOX.x * k,
      (RASTER - BOX.h * k) / 2 - BOX.y * k,
    );
    ctx.scale(k, k);
    ctx.fillStyle = "#fff";
    for (const d of paths) ctx.fill(new Path2D(d));
    return ctx.getImageData(0, 0, RASTER, RASTER).data;
  };
  const body = mask(SILHOUETTE);
  const regions = REGIONS.slice(1).map(mask);
  const stride = Math.max(
    2,
    Math.round(Math.sqrt((RASTER * RASTER) / (MAX_POINTS * 3))),
  );
  const found: { x: number; y: number; tag: number }[] = [];
  for (let y = 0; y < RASTER; y += stride) {
    for (let x = 0; x < RASTER; x += stride) {
      const i = (y * RASTER + x) * 4 + 3;
      if (body[i] < 128) continue;
      let tag = 0;
      regions.forEach((region, index) => {
        if (region[i] > 128) tag = index + 1;
      });
      found.push({
        x: x / RASTER + (random() - 0.5) * (stride / RASTER) * 1.1,
        y: y / RASTER + (random() - 0.5) * (stride / RASTER) * 1.1,
        tag,
      });
    }
  }
  // A stable shuffle keeps the same sample across renders and reloads.
  for (let i = found.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [found[i], found[j]] = [found[j], found[i]];
  }
  return found;
}

let cached: { x: number; y: number; tag: number }[] | null = null;
const catPoints = () => (cached ??= sampleCat());

const NIGHT = [
  [240, 255, 249],
  [174, 236, 190],
  [242, 223, 179],
  [126, 226, 210],
];
const DAY = [
  [104, 66, 178],
  [63, 112, 84],
  [158, 104, 64],
  [22, 123, 144],
];
const BEHAVIOUR: Record<
  ParticleCatState,
  { spin: number; swell: number; wave: number; agitate: number; tempo: number }
> = {
  idle: { spin: 0, swell: 0.016, wave: 0, agitate: 1, tempo: 0.9 },
  listening: { spin: 0.12, swell: 0.02, wave: 0.05, agitate: 2.2, tempo: 2.1 },
  thinking: { spin: 0.5, swell: 0.03, wave: 0.012, agitate: 1.6, tempo: 1.4 },
  speaking: { spin: 0, swell: 0.026, wave: 0.062, agitate: 1.3, tempo: 3.1 },
  unavailable: { spin: 0, swell: 0, wave: 0, agitate: 0.3, tempo: 0.4 },
};

/** A decorative state animation: particle motion, never a measured audio level. */
export function ParticleCat({
  state,
  dark,
  reducedMotion,
  particles = 520,
}: ParticleCatProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ state, dark });
  live.current = { state, dark };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const shape = ctx ? catPoints() : [];
    if (!ctx || !shape.length) return;

    const count = Math.max(24, Math.min(particles, shape.length, MAX_POINTS));
    const px = new Float32Array(count);
    const py = new Float32Array(count);
    const vx = new Float32Array(count);
    const vy = new Float32Array(count);
    const phase = new Float32Array(count);
    const size = new Float32Array(count);
    const tone = new Uint8Array(count);
    const random = seededOrder(19);
    for (let i = 0; i < count; i += 1) {
      const tag = shape[i].tag;
      phase[i] = random() * Math.PI * 2;
      size[i] = 0.7 + random() * (tag ? 1.4 : 1.1);
      tone[i] =
        tag === 1 ? 1 : tag === 2 ? 2 : tag === 3 ? 3 : random() < 0.22 ? 3 : 0;
      px[i] = random();
      py[i] = random();
    }

    let width = 1;
    let height = 1;
    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, Math.round(box.width));
      height = Math.max(1, Math.round(box.height));
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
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
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("blur", clearPointer);

    let clock = 0;
    let step = 0;
    const paint = (motion: boolean, now: number) => {
      const dt = motion ? Math.min(0.034, (now - step) / 1000) : 0;
      step = now;
      clock = now;
      const { state: name, dark: night } = live.current;
      const behaviour = BEHAVIOUR[name];
      const palette = night ? NIGHT : DAY;
      const seconds = now / 1000;
      const radius = Math.min(width, height) / 2;
      const reach = radius * 0.62;
      // Small orbs need chunkier dots than the arithmetic scale gives, or the
      // silhouette dissolves into single-pixel dust.
      const dot = Math.max(0.74, radius / 52);
      // A slow blink keeps the eyes alive without implying measured audio.
      const lids = name === "unavailable" ? 0.4 : now % 5200 < 190 ? 0.12 : 1;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = night ? "lighter" : "source-over";
      for (let i = 0; i < count; i += 1) {
        let dx = shape[i].x - 0.5;
        let dy = shape[i].y - 0.52;
        const r = Math.hypot(dx, dy);
        let scale =
          1 + behaviour.swell * Math.sin(seconds * behaviour.tempo + r * 5.4);
        if (behaviour.wave)
          scale += behaviour.wave * Math.sin(seconds * 3.4 - r * 9.5);
        if (behaviour.spin) {
          const a = seconds * behaviour.spin;
          const rotated = dx * Math.sin(a) + dy * Math.cos(a);
          dx = dx * Math.cos(a) - dy * Math.sin(a);
          dy = rotated;
        }
        const wobble = behaviour.agitate * (motion ? 1 : 0.25);
        const tx =
          (0.5 + dx * scale) * width +
          Math.sin(seconds + phase[i]) * 1.6 * wobble;
        const ty =
          (0.52 + dy * scale) * height +
          Math.cos(seconds * 0.9 + phase[i] * 1.3) * 1.6 * wobble;
        if (motion) {
          vx[i] =
            (vx[i] + (tx - px[i] * width) * 9 * dt) * Math.pow(0.86, dt * 60);
          vy[i] =
            (vy[i] + (ty - py[i] * height) * 9 * dt) * Math.pow(0.86, dt * 60);
          const nearX = px[i] * width - pointerX;
          const nearY = py[i] * height - pointerY;
          const near = Math.hypot(nearX, nearY);
          if (near < reach && near > 0.001) {
            const push = (1 - near / reach) ** 2 * 52 * dt;
            vx[i] += (nearX / near) * push;
            vy[i] += (nearY / near) * push;
          }
          px[i] += (vx[i] * dt) / width;
          py[i] += (vy[i] * dt) / height;
        } else {
          px[i] = tx / width;
          py[i] = ty / height;
        }
        let alpha = night ? 0.62 : 0.55;
        if (tone[i] === 1) alpha *= lids;
        if (tone[i] === 3) alpha *= 1.15;
        if (name === "unavailable") alpha *= 0.42;
        alpha *= 0.74 + 0.26 * Math.sin(seconds * 1.6 + phase[i]);
        const color = palette[tone[i]];
        ctx.fillStyle = `rgb(${color[0]} ${color[1]} ${color[2]})`;
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.beginPath();
        ctx.arc(
          px[i] * width,
          py[i] * height,
          Math.max(0.6, size[i] * dot * (tone[i] ? 1.25 : 1)),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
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
      if (frame === null && !paused)
        frame = window.requestAnimationFrame((now) => {
          step = now;
          tick(now);
        });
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
        { rootMargin: "120px" },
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
      window.removeEventListener("blur", clearPointer);
      for (const observer of observers) observer.disconnect();
    };
  }, [particles, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={`particle-cat particle-cat--${state}`}
      data-dark={dark ? "true" : undefined}
      aria-hidden="true"
    />
  );
}

export default ParticleCat;

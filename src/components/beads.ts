/**
 * Dot-matrix beads, shared by the bloom and the boot loader so both are drawn
 * the way the reference reel draws its lakeside: a rigid grid, a visible gap
 * between cells, grain in the brightness, and a blurred copy under the crisp
 * one. Nothing here knows what the picture is — only how a cell gets lit.
 */

export type Tags = { size: number; data: Uint8Array };
export const EMPTY = 255;

/** A cell counts as covered once enough of it is painted. */
const THRESHOLD = 88;

/**
 * Paint each region alone at `size` x `size` and keep the coverage as a tag
 * grid. The first region is the base silhouette (tag 0); later regions win
 * wherever they overlap it, so eyes and petals stay their own colour.
 */
export function rasterize(
  size: number,
  regions: ((ctx: CanvasRenderingContext2D) => void)[],
): Tags {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const data = new Uint8Array(size * size).fill(EMPTY);
  if (!ctx) return { size, data };
  regions.forEach((paint, tag) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#fff";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    paint(ctx);
    const pixels = ctx.getImageData(0, 0, size, size).data;
    for (let i = 0; i < size * size; i += 1)
      if (pixels[i * 4 + 3] > THRESHOLD) data[i] = tag;
  });
  return { size, data };
}

/**
 * Tag for the cell centred at normalised (u, v). The centre is checked first,
 * then a small neighbourhood, so a thin stroke that only crosses the edge of a
 * cell still lights it instead of vanishing between samples.
 */
export function sample(
  tags: Tags,
  u: number,
  v: number,
  radius: number,
): number {
  const { size, data } = tags;
  const cx = Math.round(u * (size - 1));
  const cy = Math.round(v * (size - 1));
  if (cx < 0 || cy < 0 || cx >= size || cy >= size) return EMPTY;
  const centre = data[cy * size + cx];
  if (centre !== EMPTY) return centre;
  const r = Math.max(1, Math.round(radius));
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      if (!dx && !dy) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const tag = data[y * size + x];
      if (tag !== EMPTY) return tag;
    }
  }
  return EMPTY;
}

/** One bead: a rounded square, because the gap between them is the style. */
export function bead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function")
    ctx.roundRect(x, y, size, size, radius);
  else ctx.rect(x, y, size, size);
  ctx.fill();
}

/**
 * Lay a blurred copy of the bead pass under the crisp one. Where `filter` is
 * unsupported the crisp pass still draws, so the picture only loses its haze.
 */
export function composite(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  blur: number,
  alpha: number,
  night: boolean,
): void {
  const transform = ctx.getTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, src.width, src.height);
  if ("filter" in ctx) {
    ctx.filter = `blur(${Math.max(1, blur).toFixed(2)}px)`;
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = night ? "lighter" : "source-over";
    ctx.drawImage(src, 0, 0);
    ctx.filter = "none";
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.drawImage(src, 0, 0);
  ctx.setTransform(transform);
}

/** Stable per-cell hash, so grain does not crawl between frames. */
export function grain(col: number, row: number): number {
  let h = (col * 374761393 + row * 668265263) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function mix(rgb: [number, number, number], k: number): string {
  return `rgb(${rgb.map((c) => Math.max(0, Math.min(255, Math.round(c * k)))).join(" ")})`;
}

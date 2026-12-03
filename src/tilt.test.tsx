import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachTilt } from "./components/tilt";

/**
 * jsdom has no PointerEvent, and the tilt module only reads coordinates off the
 * event, so a MouseEvent with the same fields drives it exactly as a mouse does.
 */
const pointer = (
  type: string,
  target: Element,
  x: number,
  y: number,
  related: Element | null = null,
) => {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
  });
  Object.defineProperty(event, "relatedTarget", { value: related });
  target.dispatchEvent(event);
};

/** The four values tilt writes. Picked one function at a time, because the
 *  style layer puts its own spacing between them. */
const read = (el: HTMLElement) => {
  const value = el.style.transform;
  const pick = (re: RegExp) => {
    const match = value.match(re);
    return match ? Number(match[1]) : NaN;
  };
  return [
    pick(/rotateX\((-?[\d.]+)deg\)/),
    pick(/rotateY\((-?[\d.]+)deg\)/),
    pick(/translate3d\(\s*-?[\d.]+px\s*,\s*(-?[\d.]+)px/),
    pick(/scale\((-?[\d.]+)/),
  ];
};

let queue = new Map<number, FrameRequestCallback>();
let handle = 1;
let clock = 0;
let pending = 0;

const flush = (frames: number) => {
  for (let i = 0; i < frames; i += 1) {
    clock += 16;
    const batch = Array.from(queue.values());
    queue.clear();
    pending = 0;
    for (const cb of batch) cb(clock);
  }
};

describe("card momentum", () => {
  let root: HTMLElement;
  let card: HTMLElement;
  let detach: () => void;

  beforeEach(() => {
    queue = new Map();
    clock = performance.now();
    handle = 1;
    pending = 0;
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      const id = handle++;
      queue.set(id, cb);
      pending += 1;
      return id;
    };
    window.cancelAnimationFrame = (id: number) => {
      queue.delete(id);
      pending -= 1;
    };
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query === "(hover: hover) and (pointer: fine)",
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
          onchange: null,
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    );

    root = document.createElement("div");
    card = document.createElement("article");
    card.className = "panel";
    card.dataset.tilt = "";
    root.appendChild(card);
    document.body.appendChild(root);
    card.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 240,
        bottom: 160,
        width: 240,
        height: 160,
        toJSON: () => ({}),
      }) as DOMRect;
  });

  afterEach(() => {
    detach?.();
    root.remove();
    vi.restoreAllMocks();
  });

  it("stays off when motion is paused", () => {
    detach = attachTilt(root, false);
    pointer("pointerover", card, 200, 40);
    flush(10);
    expect(card.style.transform).toBe("");
    expect(card.classList.contains("is-tilting")).toBe(false);
  });

  it("leans toward the cursor and lifts without touching layout", () => {
    detach = attachTilt(root, true);
    pointer("pointerover", card, 200, 40);
    flush(24);
    const [rx, ry, lift, scale] = read(card);
    // Cursor right of centre and above it: the top edge tips away, the right
    // edge comes closer, and the card rises a few pixels.
    expect(rx).toBeGreaterThan(0);
    expect(ry).toBeGreaterThan(0);
    expect(lift).toBeLessThan(0);
    expect(scale).toBeGreaterThan(1);
    expect(card.classList.contains("is-tilting")).toBe(true);
  });

  it("dips when pressed, then settles by itself", () => {
    detach = attachTilt(root, true);
    pointer("pointerover", card, 120, 80);
    flush(30);
    const hover = read(card);
    const restLift = hover[2];
    const restScale = hover[3];
    pointer("pointerdown", card, 120, 80);
    let dipped = restLift;
    let pinched = restScale;
    for (let i = 0; i < 16; i += 1) {
      flush(1);
      const now = read(card);
      if (now[2] > dipped) dipped = now[2];
      if (now[3] < pinched) pinched = now[3];
    }
    // The press impulse drives the card back toward the page and squeezes it a
    // hair, which is what makes the click feel attached to the cursor.
    expect(dipped).toBeGreaterThan(restLift + 1);
    expect(pinched).toBeLessThan(restScale - 0.01);
    pointer("pointerout", card, 120, 80, document.body);
    flush(90);
    expect(card.style.transform).toBe("");
    expect(card.classList.contains("is-tilting")).toBe(false);
    expect(pending).toBe(0);
  });

  it("drops the card when the window blurs or the element goes away", () => {
    detach = attachTilt(root, true);
    pointer("pointerover", card, 220, 20);
    flush(16);
    expect(card.style.transform).not.toBe("");
    window.dispatchEvent(new Event("blur"));
    expect(card.style.transform).toBe("");

    pointer("pointerover", card, 220, 20);
    flush(4);
    expect(card.style.transform).not.toBe("");
    card.remove();
    flush(4);
    expect(pending).toBeLessThanOrEqual(0);
  });
});

/**
 * Card momentum, the reel's "object click momentum": cards lean toward the
 * cursor in shallow 3D and dip-and-recover when pressed. Only `transform` is
 * written, so the browser keeps every card on the compositor, and the loop
 * retires each element the moment its springs settle — nothing animates idle.
 */
import "./tilt.css";

type Spring = {
  x: number;
  v: number;
  target: number;
  rest: number;
  eps: number;
};

const spring = (rest = 0, eps = 0.012): Spring => ({
  x: rest,
  v: 0,
  target: rest,
  rest,
  eps,
});

type Card = {
  el: HTMLElement;
  rect: DOMRect | null;
  rx: Spring;
  ry: Spring;
  lift: Spring;
  scale: Spring;
  hot: boolean;
};

const LEAN_Y = 4.4; // deg, from a cursor at the card's left/right edge
const LEAN_X = 3.2; // deg, from a cursor at its top/bottom edge
const HOVER_LIFT = -5; // px
const HOVER_SCALE = 1.006;
const HOVER_IMPULSE = 62; // px/s, so arriving overshoots once
const PRESS_IMPULSE = 210; // px/s downward

const advance = (s: Spring, dt: number): boolean => {
  // Stiff enough to feel attached to the pointer, light enough to overshoot.
  s.v += ((s.target - s.x) * 330 - s.v * 25) * dt;
  s.x += s.v * dt;
  return Math.abs(s.x - s.target) < s.eps && Math.abs(s.v) < s.eps * 18;
};

const round = (n: number) => Math.round(n * 100) / 100;
/** Scale only ever moves in thousandths, so two decimals would step it. */
const close = (n: number) => Math.round(n * 1000) / 1000;

export function attachTilt(
  root: HTMLElement | null,
  enabled: boolean,
): () => void {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!root || !enabled || !fine.matches) return () => {};

  const cards = new Map<HTMLElement, Card>();
  let frame: number | null = null;
  let last = 0;
  const pick = (event: Event): HTMLElement | null => {
    const target = event.target as HTMLElement | null;
    const el = target?.closest<HTMLElement>("[data-tilt]");
    return el && root.contains(el) ? el : null;
  };

  const cardFor = (el: HTMLElement): Card => {
    let card = cards.get(el);
    if (!card) {
      card = {
        el,
        rect: null,
        rx: spring(),
        ry: spring(),
        lift: spring(),
        // Scale lives near 1, so it needs its own resting value and a much
        // tighter settle test than the pixels and degrees do.
        scale: spring(1, 0.0004),
        hot: false,
      };
      cards.set(el, card);
    }
    return card;
  };

  const retire = (card: Card) => {
    card.hot = false;
    card.rect = null;
    for (const s of [card.rx, card.ry, card.lift, card.scale]) {
      s.x = s.v = s.target = s.rest;
    }
    card.el.style.transform = "";
    card.el.classList.remove("is-tilting");
  };

  /** Send a card home; the springs carry it, so nothing snaps. */
  const cool = (card: Card) => {
    card.hot = false;
    card.rect = null;
    for (const s of [card.rx, card.ry, card.lift, card.scale]) {
      s.target = s.rest;
    }
  };

  const stop = () => {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
  };

  const tick = (now: number) => {
    frame = null;
    let running = false;
    const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000));
    last = now;
    for (const [el, card] of cards) {
      // Navigating away unmounts a card mid-spring; drop it or the loop outlives
      // the page it was animating.
      if (!el.isConnected) {
        cards.delete(el);
        continue;
      }
      const rx = advance(card.rx, dt);
      const ry = advance(card.ry, dt);
      const lift = advance(card.lift, dt);
      const scale = advance(card.scale, dt);
      if (rx && ry && lift && scale && !card.hot) {
        retire(card);
        continue;
      }
      running = true;
      card.el.style.transform = `perspective(760px) rotateX(${round(card.rx.x)}deg) rotateY(${round(
        card.ry.x,
      )}deg) translate3d(0,${round(card.lift.x)}px,0) scale(${close(
        card.scale.x,
      )})`;
    }
    if (running && !document.hidden) frame = window.requestAnimationFrame(tick);
  };

  const start = () => {
    last = performance.now();
    if (frame === null) frame = window.requestAnimationFrame(tick);
  };

  const lean = (card: Card, event: PointerEvent) => {
    const rect = card.rect ?? card.el.getBoundingClientRect();
    card.rect = rect;
    const nx = Math.max(
      -1,
      Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2),
    );
    const ny = Math.max(
      -1,
      Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2),
    );
    card.ry.target = nx * LEAN_Y;
    card.rx.target = -ny * LEAN_X;
  };

  const enter = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const el = pick(event);
    if (!el) return;
    const card = cardFor(el);
    card.hot = true;
    card.el.classList.add("is-tilting");
    card.lift.target = HOVER_LIFT;
    card.scale.target = HOVER_SCALE;
    if (!card.lift.x) card.lift.v = -HOVER_IMPULSE;
    lean(card, event);
    start();
  };

  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const el = pick(event);
    for (const card of cards.values()) {
      if (!card.hot) continue;
      if (card.el !== el) {
        cool(card);
        continue;
      }
      lean(card, event);
    }
    if (el && !cards.get(el)?.hot) enter(event);
    if (cards.size) start();
  };

  const leave = (event: PointerEvent) => {
    const el = pick(event);
    if (!el) return;
    const card = cards.get(el);
    if (!card || !card.hot) return;
    card.hot = false;
    card.rect = null;
    card.lift.target = 0;
    card.scale.target = 1;
    card.rx.target = card.ry.target = 0;
    start();
  };

  const down = (event: PointerEvent) => {
    const el = pick(event);
    if (!el) return;
    const card = cards.get(el);
    if (!card?.hot) return;
    card.lift.v += PRESS_IMPULSE;
    // Velocity is per second for the pixels, but scale only travels a few
    // thousandths, so its press needs its own much smaller order of magnitude.
    card.scale.v -= 2.6;
    start();
  };

  const drop = () => {
    for (const card of cards.values()) retire(card);
    stop();
  };

  const invalidate = () => {
    for (const card of cards.values()) card.rect = null;
  };

  root.addEventListener("pointerover", enter, { passive: true });
  root.addEventListener("pointermove", move, { passive: true });
  root.addEventListener("pointerout", leave, { passive: true });
  root.addEventListener("pointerdown", down, { passive: true });
  root.addEventListener("pointercancel", leave, { passive: true });
  window.addEventListener("scroll", invalidate, { passive: true });
  window.addEventListener("blur", drop);
  document.addEventListener("visibilitychange", drop);

  return () => {
    drop();
    root.removeEventListener("pointerover", enter);
    root.removeEventListener("pointermove", move);
    root.removeEventListener("pointerout", leave);
    root.removeEventListener("pointerdown", down);
    root.removeEventListener("pointercancel", leave);
    window.removeEventListener("scroll", invalidate);
    window.removeEventListener("blur", drop);
    document.removeEventListener("visibilitychange", drop);
  };
}

export default attachTilt;

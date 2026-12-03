/**
 * Miso's material — a small synthesised sound and haptics layer.
 *
 * The reference library people reach for on prompts like this is a bank of
 * ripped console audio. Those files are copyrighted recordings and the host
 * forbids hotlinking them, so nothing here is sampled from a game: every cue is
 * generated from oscillators and shaped noise at runtime. That keeps the bundle
 * free of binary assets, avoids licensing risk and lets a cue retune itself to
 * the moment it belongs to.
 *
 * The voice is deliberately quiet and warm — felt-pad mallets, glass, a short
 * room — because an award-winning site's sound design is heard as texture,
 * never as a notification. Nothing plays before the first gesture, so the page
 * never speaks for itself on load.
 */

export type Cue =
  | "tap"
  | "hover"
  | "tab"
  | "open"
  | "close"
  | "toggleOn"
  | "toggleOff"
  | "power"
  | "sparkle"
  | "scan"
  | "reveal"
  | "success"
  | "error"
  | "paws";

type Settings = {
  sound: boolean;
  haptics: boolean;
  volume: number;
};

const KEY = "scamlens-material";
/** Same cue inside this window is dropped; overlapping ticks read as clipping. */
const REFRAC = 40;
const HOVER_GAP = 110;

const read = (): Settings => {
  let raw: Partial<Settings> | null = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    raw = null;
  }
  return {
    sound: raw?.sound !== false,
    haptics: raw?.haptics !== false,
    volume:
      typeof raw?.volume === "number"
        ? Math.min(1, Math.max(0, raw.volume))
        : 0.55,
  };
};

let state: Settings = read();
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((fn) => fn());
const write = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode: the settings simply do not survive the reload */
  }
  emit();
};

export const getMaterial = (): Settings => state;
export const subscribeMaterial = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const setSound = (sound: boolean) => {
  state = { ...state, sound };
  write();
};
export const setHaptics = (haptics: boolean) => {
  state = { ...state, haptics };
  write();
};
export const setVolume = (volume: number) => {
  state = { ...state, volume: Math.min(1, Math.max(0, volume)) };
  write();
  if (gain) gain.gain.value = level();
};

/* ---------------------------------------------------------------- audio ---- */

type Ctor = typeof AudioContext;
let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let noise: AudioBuffer | null = null;
let started = 0;

/** master gain, pre-compressor: 0.55 lands around -22 dBFS peak. */
const level = () => 0.02 + state.volume * 0.14;

const impulse = (ac: AudioContext, seconds = 1.5, decay = 3.4) => {
  const len = Math.floor(ac.sampleRate * seconds);
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i += 1) {
      const t = i / len;
      // Early reflections are thinned so the tail stays a room, not a splash.
      data[i] =
        (Math.random() * 2 - 1) *
        Math.pow(1 - t, decay) *
        (i < 90 ? i / 90 : 1);
    }
  }
  return buf;
};

const open = (): AudioContext | null => {
  if (ctx) return ctx;
  const Ctor: Ctor | undefined =
    typeof window === "undefined"
      ? undefined
      : window.AudioContext ||
        (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }
  const room = ctx.createConvolver();
  room.buffer = impulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  // Soft-knee limiting keeps a hurried cluster of taps from ever cracking.
  const lid = ctx.createDynamicsCompressor();
  lid.threshold.value = -20;
  lid.knee.value = 24;
  lid.ratio.value = 3.5;
  lid.attack.value = 0.005;
  lid.release.value = 0.2;
  gain = ctx.createGain();
  gain.gain.value = level();
  gain.connect(lid);
  gain.connect(room);
  room.connect(wet);
  wet.connect(lid);
  lid.connect(ctx.destination);
  return ctx;
};

/** The browser will not build an audio graph without a gesture behind it. */
export const primeAudio = () => {
  if (typeof document === "undefined") return;
  const ac = open();
  if (ac && ac.state === "suspended") void ac.resume().catch(() => undefined);
};

const noiseBuffer = (ac: AudioContext) => {
  if (!noise) {
    noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.4), ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  return noise;
};

type Note = {
  freq: number;
  at?: number;
  dur?: number;
  peak?: number;
  type?: OscillatorType;
  cutoff?: number;
  q?: number;
  to?: number;
};

/** One struck thing: filter, exponential body, no click at either end. */
const note = ({
  freq,
  at = 0,
  dur = 0.18,
  peak = 0.4,
  type = "sine",
  cutoff = 4800,
  q = 0.8,
  to,
}: Note) => {
  if (!ctx || !gain) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  const body = ctx.createBiquadFilter();
  body.type = "lowpass";
  body.frequency.value = cutoff;
  body.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.014, dur * 0.2));
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(body);
  body.connect(env);
  env.connect(gain);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
  osc.onended = () => {
    osc.disconnect();
    body.disconnect();
    env.disconnect();
  };
};

type Gust = {
  at?: number;
  dur?: number;
  peak?: number;
  from: number;
  to: number;
  type?: BiquadFilterType;
  q?: number;
};

/** One moved thing: air through a filter, used for swooshes and latches. */
const gust = ({
  at = 0,
  dur = 0.22,
  peak = 0.22,
  from,
  to,
  type = "bandpass",
  q = 1.1,
}: Gust) => {
  if (!ctx || !gain) return;
  const t0 = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const shape = ctx.createBiquadFilter();
  shape.type = type;
  shape.Q.value = q;
  shape.frequency.setValueAtTime(from, t0);
  shape.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(peak, t0 + dur * 0.28);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(shape);
  shape.connect(env);
  env.connect(gain);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
  src.onended = () => {
    src.disconnect();
    shape.disconnect();
    env.disconnect();
  };
};

/** D5–F#5–A5: the pentatonic cell every melodic cue is cut from. */
const PENT = [587.33, 659.25, 783.99, 880, 1174.66, 1318.51];

const voices: Record<Cue, () => void> = {
  tap: () => {
    gust({ dur: 0.05, peak: 0.1, from: 2400, to: 900, q: 0.6 });
    note({
      freq: 659.25,
      dur: 0.13,
      peak: 0.2,
      type: "triangle",
      cutoff: 3000,
    });
  },
  hover: () => note({ freq: PENT[5], dur: 0.06, peak: 0.05, cutoff: 6000 }),
  tab: () => {
    note({
      freq: PENT[2],
      dur: 0.15,
      peak: 0.16,
      type: "triangle",
      cutoff: 3600,
    });
    note({ freq: PENT[4], at: 0.06, dur: 0.24, peak: 0.14, cutoff: 4200 });
  },
  open: () => {
    gust({ dur: 0.3, peak: 0.13, from: 380, to: 2600 });
    note({ freq: PENT[3], at: 0.07, dur: 0.3, peak: 0.13, cutoff: 3800 });
  },
  close: () => {
    gust({ dur: 0.26, peak: 0.11, from: 2200, to: 320 });
    note({ freq: PENT[1], at: 0.04, dur: 0.24, peak: 0.11, cutoff: 2600 });
  },
  toggleOn: () => {
    note({ freq: 392, dur: 0.1, peak: 0.2, type: "triangle", cutoff: 2200 });
    note({ freq: PENT[3], at: 0.05, dur: 0.26, peak: 0.14, cutoff: 3400 });
  },
  toggleOff: () => {
    note({ freq: 392, dur: 0.1, peak: 0.16, type: "triangle", cutoff: 1900 });
    note({ freq: 293.66, at: 0.05, dur: 0.26, peak: 0.13, cutoff: 1700 });
  },
  power: () => {
    // A latch, not a beep: the cord has weight at the end of it.
    gust({ dur: 0.13, peak: 0.24, from: 220, to: 70, type: "lowpass", q: 0.4 });
    note({
      freq: 174.61,
      dur: 0.42,
      peak: 0.2,
      type: "triangle",
      cutoff: 900,
      to: 130,
    });
    note({ freq: PENT[4], at: 0.09, dur: 0.5, peak: 0.09, cutoff: 4600 });
  },
  sparkle: () => {
    const base = PENT[4] + Math.random() * 320;
    note({ freq: base, dur: 0.14, peak: 0.06, cutoff: 7000 });
    note({ freq: base * 1.5, at: 0.04, dur: 0.2, peak: 0.04, cutoff: 8000 });
  },
  scan: () => {
    gust({ dur: 0.62, peak: 0.1, from: 260, to: 3200, q: 2.4 });
    note({
      freq: PENT[0],
      dur: 0.7,
      peak: 0.1,
      type: "triangle",
      cutoff: 2400,
      to: PENT[2],
    });
  },
  reveal: () => {
    note({ freq: PENT[0], dur: 0.34, peak: 0.15, cutoff: 4000 });
    note({ freq: PENT[2], at: 0.1, dur: 0.34, peak: 0.14, cutoff: 4400 });
    note({ freq: PENT[4], at: 0.2, dur: 0.62, peak: 0.13, cutoff: 5200 });
    note({ freq: PENT[4] * 2, at: 0.24, dur: 0.5, peak: 0.05, cutoff: 8000 });
  },
  success: () => {
    [PENT[0], PENT[2], PENT[3], PENT[5]].forEach((freq, i) =>
      note({
        freq,
        at: i * 0.085,
        dur: 0.5 - i * 0.05,
        peak: 0.13,
        cutoff: 5000,
      }),
    );
  },
  error: () => {
    // Never a buzzer. A step down, so the user reads it as a pause.
    note({
      freq: 311.13,
      dur: 0.2,
      peak: 0.14,
      type: "triangle",
      cutoff: 1500,
    });
    note({
      freq: 233.08,
      at: 0.11,
      dur: 0.36,
      peak: 0.13,
      type: "triangle",
      cutoff: 1300,
    });
  },
  paws: () => {
    for (let i = 0; i < 4; i += 1)
      gust({
        at: i * 0.13,
        dur: 0.055,
        peak: 0.075 - i * 0.008,
        from: 1500 + i * 180,
        to: 700,
        q: 0.7,
      });
  },
};

const SHAPES: Record<Cue, number | number[]> = {
  tap: 8,
  hover: 0,
  tab: [10, 26, 10],
  open: 14,
  close: 10,
  toggleOn: [12, 22],
  toggleOff: [22, 12],
  power: [26, 18, 40],
  sparkle: 0,
  scan: [0, 60],
  reveal: [14, 30, 14, 44],
  success: [16, 24, 16, 24, 40],
  error: [34, 40],
  paws: [12, 26, 12, 26, 12],
};

let lastAt = 0;
let lastHover = 0;
const stamps = new Map<Cue, number>();

const buzz = (shape: number | number[]) => {
  if (!shape || typeof navigator === "undefined") return;
  try {
    navigator.vibrate?.(shape);
  } catch {
    /* unsupported, or the page lost focus mid-buzz */
  }
};

/** Play one cue. Sound and haptics honour their own switches. */
export const cue = (name: Cue) => {
  if (typeof window === "undefined") return;
  const now = performance.now();
  if (state.sound) {
    if (name === "hover") {
      if (now - lastHover < HOVER_GAP) return;
      lastHover = now;
    } else if (now - (stamps.get(name) || 0) < REFRAC) {
      return;
    }
    stamps.set(name, now);
    // Two cues inside the same frame would stack into one loud transient.
    if (now - lastAt < 6) return;
    lastAt = now;
    const ac = open();
    if (ac) {
      if (ac.state === "suspended") void ac.resume().catch(() => undefined);
      try {
        voices[name]();
      } catch {
        /* a dropped frame is not worth breaking an interaction over */
      }
    }
  }
  if (state.haptics) buzz(SHAPES[name]);
};

/**
 * Delegated material for the whole shell: one pair of listeners instead of a
 * call in every button. `data-sfx` overrides the inferred cue.
 */
export const attachMaterial = (root: HTMLElement | null) => {
  if (!root) return () => undefined;
  const pick = (el: Element | null): Cue | null => {
    const forced = el?.closest<HTMLElement>("[data-sfx]");
    if (forced?.dataset.sfx && forced.dataset.sfx in voices)
      return forced.dataset.sfx as Cue;
    if (!el) return null;
    if (el.closest('[role="tab"], .nav-item')) return "tab";
    if (el.closest(".pull-cord, .cord-handle")) return "power";
    if (el.closest(".toggle")) return "tap";
    if (el.closest("button, a.button, .chip, summary")) return "tap";
    return null;
  };
  const down = (event: PointerEvent) => {
    primeAudio();
    const target = event.target instanceof Element ? event.target : null;
    const name = pick(target);
    if (name && name !== "hover") cue(name);
  };
  const key = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    primeAudio();
    const target = event.target instanceof Element ? event.target : null;
    const name = pick(target);
    if (name && name !== "hover") cue(name);
  };
  const over = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("button, .nav-item, [role='tab'], .toggle"))
      cue("hover");
  };
  const fine =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  root.addEventListener("pointerdown", down, { passive: true });
  root.addEventListener("keyup", key, { passive: true });
  if (fine) root.addEventListener("pointerover", over, { passive: true });
  return () => {
    root.removeEventListener("pointerdown", down);
    root.removeEventListener("keyup", key);
    root.removeEventListener("pointerover", over);
  };
};

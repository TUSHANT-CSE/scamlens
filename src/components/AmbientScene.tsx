import { useEffect, useId, useRef } from "react";
import type { CSSProperties } from "react";
import "./ambient.css";

export type AmbientSceneProps = {
  reducedMotion: boolean;
  focused?: boolean;
  meteors?: boolean;
};

/** Fixed so the sky does not rearrange itself on every render. */
type Streak = CSSProperties & { "--m-tilt": string };
const METEORS: Streak[] = [
  {
    left: "7%",
    width: 1.5,
    height: 120,
    animationDelay: "0s",
    animationDuration: "9.5s",
    "--m-tilt": "15deg",
  },
  {
    left: "23%",
    width: 1,
    height: 84,
    animationDelay: "2.4s",
    animationDuration: "12s",
    "--m-tilt": "19deg",
  },
  {
    left: "41%",
    width: 2,
    height: 150,
    animationDelay: "5.1s",
    animationDuration: "8.4s",
    "--m-tilt": "13deg",
  },
  {
    left: "58%",
    width: 1,
    height: 96,
    animationDelay: "1.2s",
    animationDuration: "13.5s",
    "--m-tilt": "21deg",
  },
  {
    left: "72%",
    width: 1.5,
    height: 130,
    animationDelay: "7.3s",
    animationDuration: "10.2s",
    "--m-tilt": "16deg",
  },
  {
    left: "88%",
    width: 1,
    height: 76,
    animationDelay: "3.6s",
    animationDuration: "14s",
    "--m-tilt": "24deg",
  },
  {
    left: "96%",
    width: 1.5,
    height: 108,
    animationDelay: "9.1s",
    animationDuration: "11.4s",
    "--m-tilt": "12deg",
  },
];

/** How far the halo may fall behind the pointer before it stops stretching. */
const MAXLAG = 230;

export function AmbientScene({
  reducedMotion,
  focused = false,
  meteors = false,
}: AmbientSceneProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const grainId = `ambient-grain-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const liquid = scene.querySelector<HTMLDivElement>(
      ".ambient-scene__liquid",
    );
    const halo = scene.querySelector<HTMLDivElement>(
      ".ambient-scene__liquid-halo",
    );
    const core = scene.querySelector<HTMLDivElement>(
      ".ambient-scene__liquid-core",
    );
    if (!liquid || !halo || !core) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let frame: number | null = null;
    let tracking = false;
    let shown = false;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let hx = 0;
    let hy = 0;
    let angle = 0;
    let last = 0;
    let moved = 0;

    const reset = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      shown = false;
      liquid.style.opacity = "0";
    };

    const paint = (now: number) => {
      frame = null;
      if (!tracking || document.hidden) return;
      const dt = Math.min(48, Math.max(1, now - last));
      last = now;
      // Two lags on one point: the core nearly keeps up, the halo does not, so
      // the drop stretches along the direction of travel and tears behind it.
      const tight = 1 - Math.exp(-dt / 26);
      const soft = 1 - Math.exp(-dt / 78);
      const ox = cx;
      const oy = cy;
      cx += (tx - cx) * tight;
      cy += (ty - cy) * tight;
      hx += (tx - hx) * soft;
      hy += (ty - hy) * soft;
      const speed = Math.hypot(cx - ox, cy - oy) / dt;
      if (speed > 0.05) angle = (Math.atan2(cy - oy, cx - ox) * 180) / Math.PI;
      const stretch = Math.min(0.42, speed * 0.075);
      // A flick can put the halo half a screen away; the tail reaches its full
      // length and waits there instead of detaching into its own light source.
      let lx = hx - tx;
      let ly = hy - ty;
      const lag = Math.hypot(lx, ly);
      if (lag > MAXLAG) {
        lx = (lx / lag) * MAXLAG;
        ly = (ly / lag) * MAXLAG;
      }
      liquid.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0)`;
      halo.style.transform =
        `translate3d(${lx.toFixed(2)}px,${ly.toFixed(2)}px,0)` +
        ` translate(-50%,-50%) rotate(${angle.toFixed(1)}deg)` +
        ` scale(${(1 + stretch).toFixed(3)},${(1 - stretch * 0.62).toFixed(3)})`;
      const lead = Math.hypot(cx - tx, cy - ty);
      core.style.transform =
        `translate3d(${(cx - tx).toFixed(2)}px,${(cy - ty).toFixed(2)}px,0)` +
        ` translate(-50%,-50%) scale(${Math.min(1.9, 1 + lead / 26).toFixed(3)})`;
      const settled = lead < 0.3 && lag < 0.4 && now - moved > 260;
      if (settled) {
        reset();
        return;
      }
      frame = window.requestAnimationFrame(paint);
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !event.isPrimary) return;
      tx = event.clientX;
      ty = event.clientY;
      moved = performance.now();
      if (!shown) {
        // Appear under the pointer instead of sliding across the page.
        cx = hx = tx;
        cy = hy = ty;
        shown = true;
        liquid.style.opacity = "1";
      }
      // One frame per batched pointer event, and no loop at all once idle.
      if (frame === null) {
        last = moved;
        frame = window.requestAnimationFrame(paint);
      }
    };

    const leave = (event: PointerEvent) => {
      if (event.relatedTarget === null) reset();
    };

    const stopTracking = () => {
      tracking = false;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerout", leave);
      window.removeEventListener("blur", reset);
      reset();
    };

    const sync = () => {
      stopTracking();
      const paused =
        reducedMotion || motionPreference.matches || document.hidden;
      scene.dataset.paused = String(paused);
      if (paused || !finePointer.matches) return;
      tracking = true;
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerout", leave, { passive: true });
      window.addEventListener("blur", reset);
    };

    sync();
    document.addEventListener("visibilitychange", sync);
    finePointer.addEventListener("change", sync);
    motionPreference.addEventListener("change", sync);
    return () => {
      stopTracking();
      document.removeEventListener("visibilitychange", sync);
      finePointer.removeEventListener("change", sync);
      motionPreference.removeEventListener("change", sync);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={sceneRef}
      className="ambient-scene"
      aria-hidden="true"
      data-focused={focused ? "true" : undefined}
      data-reduced-motion={reducedMotion ? "true" : undefined}
    >
      <div className="ambient-scene__mesh" />
      <div className="ambient-scene__beam" />
      {meteors && (
        <div className="ambient-scene__meteors">
          {METEORS.map((style, index) => (
            <span key={index} className="ambient-scene__meteor" style={style} />
          ))}
        </div>
      )}
      <div className="ambient-scene__liquid">
        <div className="ambient-scene__liquid-halo" />
        <div className="ambient-scene__liquid-core" />
      </div>
      <div className="ambient-scene__breathing">
        <span className="ambient-scene__circle" />
        <span className="ambient-scene__circle" />
        <span className="ambient-scene__circle" />
      </div>
      <svg
        className="ambient-scene__grain"
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <filter id={grainId} x="0" y="0" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.76"
              numOctaves="3"
              stitchTiles="stitch"
              seed="7"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter={`url(#${grainId})`} />
      </svg>
      <div className="ambient-scene__dim" />
    </div>
  );
}

export default AmbientScene;

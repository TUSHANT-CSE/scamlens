import { useSyncExternalStore } from "react";
import {
  cue,
  getMaterial,
  setHaptics,
  setSound,
  setVolume,
  subscribeMaterial,
} from "./lib/sound";

/** The material switches, mirrored into localStorage by the sound layer. */
export function useMaterial() {
  const settings = useSyncExternalStore(
    subscribeMaterial,
    getMaterial,
    getMaterial,
  );
  return {
    ...settings,
    toggleSound: () => {
      const next = !settings.sound;
      setSound(next);
      // Turning it on has to prove itself, or the switch reads as broken.
      if (next) cue("toggleOn");
    },
    toggleHaptics: () => {
      const next = !settings.haptics;
      setHaptics(next);
      if (next) cue("tap");
    },
    changeVolume: (value: number) => {
      setVolume(value);
      // A slider fires on every step, so it gets the faintest cue there is.
      cue("hover");
    },
  };
}

export default useMaterial;

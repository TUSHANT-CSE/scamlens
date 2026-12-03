import { AnimatePresence, motion } from "motion/react";
import { AudioLines, Mic, ScanLine, Sparkles } from "lucide-react";

export type ActivityState =
  "idle" | "listening" | "thinking" | "speaking" | "checking" | "preparing";
export default function DynamicIsland({
  state,
  liveAI,
  onOpen,
  inline = false,
}: {
  state: ActivityState;
  liveAI: boolean;
  onOpen: () => void;
  inline?: boolean;
}) {
  const labels = {
    idle: liveAI ? "Miso · AI connected" : "Miso · local guide",
    listening: "Listening to you",
    thinking: "Miso is thinking",
    speaking: "Miso is speaking",
    checking: "Looking a little closer",
    preparing: "Preparing Miso’s voice",
  };
  const Icon =
    state === "listening"
      ? Mic
      : state === "checking"
        ? ScanLine
        : state === "speaking"
          ? AudioLines
          : Sparkles;
  return (
    <motion.button
      layout
      className={`dynamic-island ${inline ? "island-inline" : ""} island-${state}`}
      aria-label={`Open Miso — ${labels[state]}`}
      onClick={onOpen}
      transition={{ type: "spring", stiffness: 330, damping: 29 }}
    >
      <span className="island-orb" aria-hidden="true" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={state}
          className="island-copy"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.14 }}
        >
          {labels[state]}
        </motion.span>
      </AnimatePresence>
      <span className="island-state" aria-hidden="true">
        {state === "speaking" || state === "listening" ? (
          <span className="island-waves">
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : (
          <Icon size={12} />
        )}
      </span>
    </motion.button>
  );
}

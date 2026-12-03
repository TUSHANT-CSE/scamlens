import { useCallback, useEffect, useRef, useState } from "react";

type Notify = (message: string) => void;

export type VoicePace = "slow" | "natural";

export type MisoVoiceControls = {
  speaking: boolean;
  preparing: boolean;
  enabled: boolean;
  setEnabled: (value: boolean) => void;
  voices: SpeechSynthesisVoice[];
  voiceURI: string;
  setVoiceURI: (value: string) => void;
  pace: VoicePace;
  setPace: (value: VoicePace) => void;
  hindiVoiceReady: boolean;
  naturalVoice: boolean;
  setNaturalVoice: (value: boolean) => void;
  speak: (text: string) => Promise<void>;
  stop: () => void;
};

/** Devanagari means the reply was written in Hindi, so the voice must match. */
export const isHindiText = (text: string) => /[ऀ-ॿ]/u.test(text);

const matchesLanguage = (voice: SpeechSynthesisVoice, hindi: boolean) =>
  hindi
    ? /^hi(?:[-_]|$)/u.test(voice.lang)
    : /^en(?:[-_]|$)/iu.test(voice.lang);

// Preserve every character, including an unpunctuated final sentence. Prefer
// sentence boundaries, then words, and split oversized words without splitting
// a UTF-16 surrogate pair. The same splitter bounds server requests to 1800.
function speechChunks(text: string, limit: number): string[] {
  const chunks: string[] = [];
  let rest = text;
  while (rest.length > limit) {
    const window = rest.slice(0, limit);
    const sentences = [...window.matchAll(/[.!?…。！？।॥]["'”’)\]]*\s+|\n+/gu)];
    const words = sentences.length ? [] : [...window.matchAll(/\s+/gu)];
    const boundary = sentences.at(-1) ?? words.at(-1);
    let cut = boundary ? boundary.index! + boundary[0].length : limit;
    if (/[\uD800-\uDBFF]/u.test(rest[cut - 1])) cut -= 1;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest) chunks.push(rest);
  return chunks;
}

function localVoices(synth: SpeechSynthesis): SpeechSynthesisVoice[] {
  // Names are installed presets, not a guarantee of gender or naturalness.
  const preference = (voice: SpeechSynthesisVoice) => {
    const english = /^en(?:[-_]|$)/i.test(voice.lang);
    const familiar = /\b(zira|samantha|susan|hazel|heera)\b/i.test(voice.name);
    return english
      ? familiar
        ? 0
        : voice.default
          ? 1
          : 2
      : voice.default
        ? 3
        : 4;
  };
  return synth
    .getVoices()
    .filter((voice) => voice.localService)
    .sort(
      (a, b) => preference(a) - preference(b) || a.name.localeCompare(b.name),
    );
}

/** Read-aloud is off by default; naturalVoice is separate, in-memory consent.
 * speak resolves after completion, cancellation, or a notified failure.
 */
export function useMisoVoice(
  notify: Notify,
  initialPace: VoicePace = "natural",
): MisoVoiceControls {
  const [speaking, setSpeaking] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [enabled, updateEnabled] = useState(false);
  const [naturalVoice, updateNaturalVoice] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, updateVoiceURI] = useState("");
  const [pace, updatePace] = useState<VoicePace>(
    initialPace === "slow" ? "slow" : "natural",
  );
  const [hindiVoiceReady, setHindiVoiceReady] = useState(false);
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const mounted = useRef(false);
  const enabledRef = useRef(false);
  const naturalRef = useRef(false);
  const voiceRef = useRef("");
  const paceRef = useRef<VoicePace>(
    initialPace === "slow" ? "slow" : "natural",
  );
  const active = useRef<{ cancel: () => void } | null>(null);

  const stop = useCallback(() => active.current?.cancel(), []);

  useEffect(() => {
    mounted.current = true;
    const synth = window.speechSynthesis;
    const refresh = () => {
      if (!mounted.current || !synth) return;
      const available = localVoices(synth);
      setVoices(available);
      setHindiVoiceReady(
        available.some((voice) => matchesLanguage(voice, true)),
      );
      if (!available.some((voice) => voice.voiceURI === voiceRef.current)) {
        voiceRef.current = available[0]?.voiceURI ?? "";
        updateVoiceURI(voiceRef.current);
      }
    };
    refresh();
    synth?.addEventListener("voiceschanged", refresh);
    return () => {
      mounted.current = false;
      synth?.removeEventListener("voiceschanged", refresh);
      stop();
    };
  }, [stop]);

  const setEnabled = useCallback(
    (value: boolean) => {
      enabledRef.current = value;
      updateEnabled(value);
      if (!value) stop();
    },
    [stop],
  );

  const setNaturalVoice = useCallback(
    (value: boolean) => {
      if (naturalRef.current !== value) stop();
      naturalRef.current = value;
      updateNaturalVoice(value);
    },
    [stop],
  );

  const setVoiceURI = useCallback(
    (value: string) => {
      if (voiceRef.current !== value) stop();
      voiceRef.current = value;
      updateVoiceURI(value);
    },
    [stop],
  );

  const setPace = useCallback(
    (value: VoicePace) => {
      if (paceRef.current !== value) stop();
      paceRef.current = value;
      updatePace(value);
    },
    [stop],
  );

  const speak = useCallback(
    (text: string): Promise<void> => {
      stop();
      if (!mounted.current || !enabledRef.current || !text.trim()) {
        return Promise.resolve();
      }
      const natural = naturalRef.current;
      const synth = window.speechSynthesis;
      let voice: SpeechSynthesisVoice | undefined;
      if (!natural) {
        if (!synth || typeof window.SpeechSynthesisUtterance !== "function") {
          notifyRef.current("Read-aloud is not supported in this browser.");
          return Promise.resolve();
        }
        const available = localVoices(synth);
        const hindi = isHindiText(text);
        const preferred = available.find(
          (item) => item.voiceURI === voiceRef.current,
        );
        voice =
          (preferred && matchesLanguage(preferred, hindi)
            ? preferred
            : undefined) ??
          available.filter((item) => matchesLanguage(item, hindi))[0];
        if (!voice) {
          notifyRef.current(
            hindi
              ? "No Hindi voice is installed on this device, so Miso left this reply on screen. Install a हिन्दी voice, or keep replies in English."
              : "No installed local voices are available. Install a device voice or explicitly enable natural voice.",
          );
          return Promise.resolve();
        }
        if (!preferred) {
          voiceRef.current = voice.voiceURI;
          updateVoiceURI(voice.voiceURI);
        }
      }

      return new Promise<void>((resolve) => {
        let finished = false;
        let utterance: SpeechSynthesisUtterance | null = null;
        let audio: HTMLAudioElement | null = null;
        let objectURL: string | null = null;
        const controller = natural ? new AbortController() : null;
        const chunks = speechChunks(text.trim(), natural ? 1800 : 220);
        let index = 0;
        const current = () =>
          !finished && mounted.current && active.current === session;

        const releaseAudio = () => {
          if (audio) {
            audio.onplaying = audio.onwaiting = audio.onpause = null;
            audio.onended = audio.onerror = null;
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
            audio = null;
          }
          if (objectURL) {
            URL.revokeObjectURL(objectURL);
            objectURL = null;
          }
        };
        const finish = () => {
          if (finished) return;
          finished = true;
          if (active.current === session) active.current = null;
          controller?.abort();
          if (utterance) {
            utterance.onstart = utterance.onend = utterance.onerror = null;
            utterance = null;
            synth?.cancel();
          }
          releaseAudio();
          if (mounted.current) {
            setSpeaking(false);
            setPreparing(false);
          }
          resolve();
        };
        const fail = (message: string) => {
          if (!current()) return;
          finish();
          notifyRef.current(message);
        };
        const session = { cancel: finish };
        active.current = session;
        setPreparing(true);

        const nextLocal = () => {
          if (!current()) return;
          if (index === chunks.length) {
            finish();
            return;
          }
          try {
            const part = new SpeechSynthesisUtterance(chunks[index++]);
            utterance = part;
            part.voice = voice!;
            part.lang = voice!.lang;
            part.rate = paceRef.current === "slow" ? 0.72 : 0.97;
            part.pitch = 1.06;
            const ownsPart = () => current() && utterance === part;
            part.onstart = () => {
              if (!ownsPart()) return;
              setPreparing(false);
              setSpeaking(true);
            };
            part.onend = () => {
              if (!ownsPart()) return;
              part.onstart = part.onend = part.onerror = null;
              utterance = null;
              setSpeaking(false);
              setPreparing(true);
              nextLocal();
            };
            part.onerror = (event) => {
              if (!ownsPart()) return;
              fail(
                event.error === "not-allowed"
                  ? "Read-aloud was blocked. Try again using the voice button."
                  : "The installed voice could not read this text. Try another local voice.",
              );
            };
            synth.speak(part);
          } catch {
            fail(
              "The installed voice could not start. Try another local voice.",
            );
          }
        };

        const nextNatural = async (): Promise<void> => {
          if (!current()) return;
          if (index === chunks.length) {
            finish();
            return;
          }
          try {
            const response = await fetch("/api/voice", {
              method: "POST",
              credentials: "same-origin",
              headers: {
                "Content-Type": "application/json",
                Accept: "audio/mpeg",
              },
              body: JSON.stringify({
                text: chunks[index++],
                consent: true,
                pace: paceRef.current,
              }),
              signal: controller!.signal,
            });
            if (!current()) return;
            if (!response.ok) {
              if (response.status === 401)
                window.dispatchEvent(new Event("scamlens:auth-required"));
              throw new Error("voice-service");
            }
            if (
              !/^audio\/mpeg(?:;|$)/i.test(
                response.headers.get("Content-Type") ?? "",
              )
            ) {
              throw new Error("voice-format");
            }
            const blob = await response.blob();
            if (!current()) return;
            if (!blob.size) throw new Error("voice-empty");
            objectURL = URL.createObjectURL(blob);
            const player = new Audio();
            audio = player;
            const ownsPlayer = () => current() && audio === player;
            player.preload = "auto";
            player.onplaying = () => {
              if (!ownsPlayer()) return;
              setPreparing(false);
              setSpeaking(true);
            };
            player.onwaiting = () => {
              if (!ownsPlayer()) return;
              setSpeaking(false);
              setPreparing(true);
            };
            player.onpause = () => {
              if (ownsPlayer()) setSpeaking(false);
            };
            player.onended = () => {
              if (!ownsPlayer()) return;
              releaseAudio();
              setSpeaking(false);
              setPreparing(true);
              void nextNatural();
            };
            player.onerror = () => {
              if (ownsPlayer())
                fail(
                  "Natural voice audio could not be played. No local voice was substituted.",
                );
            };
            player.src = objectURL;
            try {
              await player.play();
            } catch {
              if (ownsPlayer())
                fail(
                  "Natural voice playback was blocked or failed. Try again using the voice button.",
                );
            }
          } catch {
            fail(
              "Natural voice is unavailable. No local voice was substituted; you can turn natural voice off to use an installed voice.",
            );
          }
        };

        if (natural) void nextNatural();
        else nextLocal();
      });
    },
    [stop],
  );

  return {
    speaking,
    preparing,
    enabled,
    setEnabled,
    voices,
    voiceURI,
    setVoiceURI,
    pace,
    setPace,
    hindiVoiceReady,
    naturalVoice,
    setNaturalVoice,
    speak,
    stop,
  };
}

// Keep the nonstandard recognition API local: no DOM augmentation or dependency.
interface RecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: { length: number; [index: number]: RecognitionResult };
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onnomatch: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionConstructor = new () => Recognition;
function recognitionConstructor(): RecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const browser = window as Window & {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export type SpeechInputControls = {
  supported: boolean;
  listening: boolean;
  starting: boolean;
  /** Live draft (final segments plus interim words); never automatically sent. */
  interim: string;
  start: () => void;
  stop: () => void;
  cancel: () => void;
};

function recognizedText(parts: string[]): string {
  const text = parts.join(" ").replace(/\s+/gu, " ").trim().slice(0, 2000);
  return text.replace(/[\uD800-\uDBFF]$/u, "");
}

/** The caller must explain browser/vendor recognition privacy before start().
 * stop() delivers final text on end; cancel() discards it, including on hide.
 */
export function useSpeechInput({
  onTranscript,
  notify,
  language = "en",
}: {
  onTranscript: (text: string) => void;
  notify: Notify;
  language?: "en" | "hi";
}): SpeechInputControls {
  const [supported, setSupported] = useState(() =>
    Boolean(recognitionConstructor()),
  );
  const [listening, setListening] = useState(false);
  const [starting, setStarting] = useState(false);
  const [interim, setInterim] = useState("");
  const callbacks = useRef({ onTranscript, notify });
  callbacks.current = { onTranscript, notify };
  const languageRef = useRef(language);
  languageRef.current = language;
  const mounted = useRef(false);
  const active = useRef<{ cancel: () => void; stop: () => void } | null>(null);
  const cancel = useCallback(() => active.current?.cancel(), []);
  const stop = useCallback(() => active.current?.stop(), []);

  useEffect(() => {
    mounted.current = true;
    setSupported(Boolean(recognitionConstructor()));
    const onVisibility = () => {
      if (document.hidden) cancel();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      mounted.current = false;
      document.removeEventListener("visibilitychange", onVisibility);
      cancel();
    };
  }, [cancel]);

  const start = useCallback(() => {
    if (!mounted.current || active.current) return;
    const Constructor = recognitionConstructor();
    if (!Constructor) {
      setSupported(false);
      callbacks.current.notify(
        "Voice input is not supported in this browser. You can type your message instead.",
      );
      return;
    }
    if (document.hidden) {
      callbacks.current.notify(
        "Return to this page before starting voice input.",
      );
      return;
    }
    let recognition: Recognition;
    try {
      recognition = new Constructor();
    } catch {
      callbacks.current.notify(
        "Voice input could not start. You can type your message instead.",
      );
      return;
    }
    let finalText = "";
    let finished = false;
    let stopping = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let stopTimeout: ReturnType<typeof setTimeout> | undefined;
    const current = () =>
      !finished && mounted.current && active.current === session;
    const finish = (deliver: boolean, abort: boolean) => {
      if (finished) return;
      finished = true;
      if (active.current === session) active.current = null;
      clearTimeout(timeout);
      clearTimeout(stopTimeout);
      recognition.onstart = recognition.onend = recognition.onnomatch = null;
      recognition.onresult = recognition.onerror = null;
      if (abort) {
        try {
          recognition.abort();
        } catch {
          /* Already inactive. */
        }
      }
      if (!mounted.current) return;
      setListening(false);
      setStarting(false);
      setInterim("");
      if (deliver) {
        if (finalText) callbacks.current.onTranscript(finalText);
        else
          callbacks.current.notify(
            "No speech was recognized. Try again or type your message.",
          );
      }
    };
    const fail = (message: string) => {
      if (!current()) return;
      finish(false, true);
      callbacks.current.notify(message);
    };
    const requestStop = () => {
      if (!current() || stopping) return;
      stopping = true;
      clearTimeout(timeout);
      setStarting(false);
      setListening(false);
      // A broken vendor implementation must not leave an open mic indefinitely.
      stopTimeout = setTimeout(() => {
        fail(
          "Voice input did not finish. Please try again or type your message.",
        );
      }, 2000);
      try {
        recognition.stop();
      } catch {
        fail(
          "Voice input could not finish. Please try again or type your message.",
        );
      }
    };
    const session = { cancel: () => finish(false, true), stop: requestStop };
    active.current = session;
    setInterim("");
    setStarting(true);
    recognition.lang = languageRef.current === "hi" ? "hi-IN" : "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      if (!current()) return;
      setStarting(false);
      if (stopping) {
        try {
          recognition.stop();
        } catch {
          fail(
            "Voice input could not finish. Please try again or type your message.",
          );
        }
        return;
      }
      setListening(true);
    };
    recognition.onresult = (event) => {
      if (!current()) return;
      // Results is a cumulative snapshot, not a delta. Rebuild by index so a
      // repeated result event cannot append the same final segment twice.
      const finals: string[] = [];
      const preview: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) finals.push(text);
        preview.push(text);
      }
      finalText = recognizedText(finals);
      setInterim(recognizedText(preview));
      if (finalText.length >= 2000) requestStop();
    };
    recognition.onend = () => {
      if (current()) finish(true, false);
    };
    recognition.onnomatch = () =>
      fail("No speech could be recognized. Try again or type your message.");
    recognition.onerror = ({ error }) => {
      const messages: Record<string, string> = {
        "not-allowed":
          "Microphone access was denied. Allow it in browser settings, or type your message.",
        "service-not-allowed":
          "Voice recognition is not allowed in this browser. You can type your message instead.",
        "audio-capture":
          "No microphone is available. Check your device, or type your message.",
        "no-speech":
          "No speech was recognized. Try again or type your message.",
        network:
          "Voice recognition could not connect. Try again or type your message.",
        "language-not-supported":
          languageRef.current === "hi"
            ? "Hindi voice recognition is not available in this browser. You can type your message instead."
            : "English voice recognition is not available in this browser. You can type your message instead.",
      };
      fail(
        messages[error] ??
          "Voice input stopped unexpectedly. Try again or type your message.",
      );
    };
    timeout = setTimeout(requestStop, 30_000);
    try {
      recognition.start();
    } catch {
      fail(
        "Voice input could not start. Check microphone permissions or type your message.",
      );
    }
  }, []);

  return { supported, listening, starting, interim, start, stop, cancel };
}

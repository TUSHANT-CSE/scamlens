import { StrictMode } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMisoVoice, useSpeechInput } from "./useMisoVoice";
import { VoiceOrb } from "./components/VoiceOrb";

class MockUtterance {
  constructor(public text: string) {}
  voice: SpeechSynthesisVoice | null = null;
  lang = "";
  rate = 1;
  pitch = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
}
class MockSynthesis extends EventTarget {
  voices: SpeechSynthesisVoice[] = [];
  utterances: MockUtterance[] = [];
  getVoices = vi.fn(() => this.voices);
  speak = vi.fn((utterance: MockUtterance) => {
    this.utterances.push(utterance);
  });
  cancel = vi.fn();
}
class MockAudio {
  static instances: MockAudio[] = [];
  static rejectPlay = false;
  constructor() {
    MockAudio.instances.push(this);
  }
  src = "";
  preload = "";
  onplaying: (() => void) | null = null;
  onwaiting: (() => void) | null = null;
  onpause: (() => void) | null = null;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  play = vi.fn(() =>
    MockAudio.rejectPlay
      ? Promise.reject(new Error("NotAllowedError"))
      : Promise.resolve(),
  );
  pause = vi.fn();
  load = vi.fn();
  removeAttribute = vi.fn();
}
class MockRecognition {
  static instances: MockRecognition[] = [];
  static throwStart = false;
  constructor() {
    MockRecognition.instances.push(this);
  }
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onresult:
    | ((event: {
        resultIndex: number;
        results: {
          isFinal: boolean;
          length: number;
          0: { transcript: string };
        }[];
      }) => void)
    | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onnomatch: (() => void) | null = null;
  start = vi.fn(() => {
    if (MockRecognition.throwStart) throw new Error("denied");
  });
  stop = vi.fn();
  abort = vi.fn();
  result(parts: [string, boolean][], resultIndex = 0) {
    this.onresult?.({
      resultIndex,
      results: parts.map(([transcript, isFinal]) => ({
        isFinal,
        length: 1,
        0: { transcript },
      })),
    });
  }
}
const voice = (
  name: string,
  localService = true,
  lang = "en-US",
): SpeechSynthesisVoice => ({
  name,
  localService,
  lang,
  voiceURI: `installed:${name}`,
  default: false,
});
const mpeg = () =>
  new Response("mock mp3 bytes", { headers: { "Content-Type": "audio/mpeg" } });
let synth: MockSynthesis;
let notify: ReturnType<typeof vi.fn<(message: string) => void>>;
let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;
let createURL: ReturnType<typeof vi.fn<typeof URL.createObjectURL>>;
let revokeURL: ReturnType<typeof vi.fn<typeof URL.revokeObjectURL>>;

beforeEach(() => {
  synth = new MockSynthesis();
  synth.voices = [voice("Alex"), voice("Microsoft Zira")];
  notify = vi.fn();
  fetchMock = vi.fn<typeof fetch>().mockResolvedValue(mpeg());
  MockAudio.instances = [];
  MockAudio.rejectPlay = false;
  MockRecognition.instances = [];
  MockRecognition.throwStart = false;
  createURL = vi.fn(() => `blob:voice-${createURL.mock.calls.length}`);
  revokeURL = vi.fn();
  const NativeURL = URL;
  vi.stubGlobal(
    "URL",
    class extends NativeURL {
      static createObjectURL = createURL;
      static revokeObjectURL = revokeURL;
    },
  );
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal("SpeechSynthesisUtterance", MockUtterance);
  vi.stubGlobal("Audio", MockAudio);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("SpeechRecognition", MockRecognition);
  vi.stubGlobal("webkitSpeechRecognition", undefined);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useMisoVoice: installed voices", () => {
  it("defaults to off and never uses storage, network or audio implicitly", async () => {
    const storage = vi.spyOn(Storage.prototype, "setItem");
    const { result } = renderHook(() => useMisoVoice(notify));
    expect(result.current.enabled).toBe(false);
    expect(result.current.naturalVoice).toBe(false);
    await act(async () => {
      await result.current.speak("Hello");
    });
    expect(result.current.speaking).toBe(false);
    expect(result.current.preparing).toBe(false);
    expect(synth.speak).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(storage).not.toHaveBeenCalled();
  });

  it("lists only actual local voices, prefers installed English presets, and tracks changes", () => {
    synth.voices = [
      voice("Remote Samantha", false),
      voice("Local French", true, "fr-FR"),
      voice("Alex"),
      voice("Microsoft Zira"),
    ];
    const { result } = renderHook(() => useMisoVoice(notify));
    expect(result.current.voices.map((v) => v.name)).toEqual([
      "Microsoft Zira",
      "Alex",
      "Local French",
    ]);
    expect(result.current.voiceURI).toBe("installed:Microsoft Zira");
    act(() => result.current.setVoiceURI("installed:Alex"));
    act(() => synth.dispatchEvent(new Event("voiceschanged")));
    expect(result.current.voiceURI).toBe("installed:Alex");
    synth.voices = [voice("Samantha")];
    act(() => synth.dispatchEvent(new Event("voiceschanged")));
    expect(result.current.voiceURI).toBe("installed:Samantha");
  });

  it("reports speech only after onstart and uses a restrained pace/pitch", async () => {
    const { result } = renderHook(() => useMisoVoice(notify));
    let done!: Promise<void>;
    act(() => {
      result.current.setEnabled(true);
      done = result.current.speak("Hello there.");
    });
    expect(result.current.preparing).toBe(true);
    expect(result.current.speaking).toBe(false);
    const part = synth.utterances[0];
    expect(part.voice?.localService).toBe(true);
    expect(part.rate).toBe(0.97);
    expect(part.pitch).toBe(1.06);
    act(() => part.onstart?.());
    expect(result.current.speaking).toBe(true);
    expect(result.current.preparing).toBe(false);
    act(() => part.onend?.());
    await done;
    expect(result.current.speaking).toBe(false);
  });

  it("chunks long sentences and hard words without dropping or duplicating any remainder", async () => {
    const { result } = renderHook(() => useMisoVoice(notify));
    const text =
      "First sentence. " +
      "Long words without punctuation ".repeat(24) +
      "x".repeat(219) +
      "\u{1F600}" +
      "x".repeat(240) +
      " Final remainder without punctuation";
    let done!: Promise<void>;
    act(() => {
      result.current.setEnabled(true);
      done = result.current.speak(text);
    });
    for (let index = 0; index < synth.utterances.length; index += 1) {
      const part = synth.utterances[index];
      expect(part.text.length).toBeLessThanOrEqual(220);
      expect(part.text).not.toMatch(/[\uD800-\uDBFF]$/u);
      const ended = part.onend;
      act(() => part.onstart?.());
      act(() => ended?.());
      const count = synth.utterances.length;
      act(() => ended?.());
      expect(synth.utterances.length).toBe(count);
    }
    await done;
    expect(synth.utterances.map((part) => part.text).join("")).toBe(text);
    expect(result.current.preparing).toBe(false);
  });

  it("settles replaced/stopped sessions and ignores their queued callbacks", async () => {
    const { result } = renderHook(() => useMisoVoice(notify));
    let first!: Promise<void>;
    let second!: Promise<void>;
    act(() => {
      result.current.setEnabled(true);
      first = result.current.speak("Old speech");
    });
    const oldStart = synth.utterances[0].onstart;
    const oldEnd = synth.utterances[0].onend;
    const oldError = synth.utterances[0].onerror;
    act(() => {
      second = result.current.speak("New speech");
    });
    await first;
    act(() => {
      oldStart?.();
      oldEnd?.();
      oldError?.({ error: "interrupted" });
    });
    expect(synth.utterances).toHaveLength(2);
    expect(result.current.speaking).toBe(false);
    expect(notify).not.toHaveBeenCalled();
    act(() => synth.utterances[1].onstart?.());
    act(() => result.current.setEnabled(false));
    await second;
    expect(result.current.speaking).toBe(false);
    expect(result.current.preparing).toBe(false);
    expect(synth.cancel).toHaveBeenCalledTimes(2);
  });

  it("cleans up on unmount, including voiceschanged and outstanding promises", async () => {
    const remove = vi.spyOn(synth, "removeEventListener");
    const { result, unmount } = renderHook(() => useMisoVoice(notify), {
      wrapper: StrictMode,
    });
    let done!: Promise<void>;
    act(() => {
      result.current.setEnabled(true);
      done = result.current.speak("Pending");
    });
    const oldStart = synth.utterances[0].onstart;
    unmount();
    await done;
    oldStart?.();
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith("voiceschanged", expect.any(Function));
    expect(notify).not.toHaveBeenCalled();
  });

  it.each(["absent voices", "unsupported"])(
    "notifies %s without silently choosing remote voices",
    async (scenario) => {
      synth.voices = [voice("Remote", false)];
      if (scenario === "unsupported")
        vi.stubGlobal("speechSynthesis", undefined);
      const { result } = renderHook(() => useMisoVoice(notify));
      act(() => result.current.setEnabled(true));
      await act(async () => {
        await result.current.speak("Read this");
      });
      expect(notify).toHaveBeenCalledTimes(1);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(synth.speak).not.toHaveBeenCalled();
    },
  );

  it("notifies synthesis failures and ends pending state", async () => {
    const { result } = renderHook(() => useMisoVoice(notify));
    let done!: Promise<void>;
    act(() => {
      result.current.setEnabled(true);
      done = result.current.speak("Hello");
    });
    act(() => synth.utterances[0].onerror?.({ error: "not-allowed" }));
    await done;
    expect(notify).toHaveBeenCalledWith(expect.stringContaining("blocked"));
    expect(result.current.preparing).toBe(false);
  });
});

describe("useMisoVoice: explicit natural-voice consent", () => {
  it("requires both enablement and explicit natural consent, waits for actual playback, revokes URLs", async () => {
    const { result } = renderHook(() => useMisoVoice(notify));
    act(() => result.current.setNaturalVoice(true));
    await act(async () => {
      await result.current.speak("Not enabled");
    });
    expect(fetchMock).not.toHaveBeenCalled();
    let done!: Promise<void>;
    await act(async () => {
      result.current.setEnabled(true);
      done = result.current.speak("Read this aloud.");
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/voice",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
        body: JSON.stringify({
          text: "Read this aloud.",
          consent: true,
          pace: "natural",
        }),
      }),
    );
    expect(result.current.speaking).toBe(false);
    expect(result.current.preparing).toBe(true);
    const player = MockAudio.instances[0];
    act(() => player.onplaying?.());
    expect(result.current.speaking).toBe(true);
    act(() => player.onwaiting?.());
    expect(result.current.speaking).toBe(false);
    expect(result.current.preparing).toBe(true);
    act(() => player.onplaying?.());
    act(() => player.onended?.());
    await done;
    expect(revokeURL).toHaveBeenCalledWith(player.src);
    expect(player.pause).toHaveBeenCalled();
    expect(player.removeAttribute).toHaveBeenCalledWith("src");
    expect(result.current.speaking).toBe(false);
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("asks the provider to read slower when pace is slow", async () => {
    const { result } = renderHook(() => useMisoVoice(notify, "slow"));
    act(() => result.current.setNaturalVoice(true));
    let done!: Promise<void>;
    await act(async () => {
      result.current.setEnabled(true);
      done = result.current.speak("Take it slowly.");
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/voice",
      expect.objectContaining({
        body: JSON.stringify({
          text: "Take it slowly.",
          consent: true,
          pace: "slow",
        }),
      }),
    );
    const player = MockAudio.instances[0];
    act(() => player.onended?.());
    await done;
  });

  it("bounds every natural request to 1800 and reads the full remainder sequentially", async () => {
    fetchMock.mockImplementation(async () => mpeg());
    const { result } = renderHook(() => useMisoVoice(notify));
    const text = "A clear sentence. ".repeat(250) + "Last remainder";
    let done!: Promise<void>;
    await act(async () => {
      result.current.setEnabled(true);
      result.current.setNaturalVoice(true);
      done = result.current.speak(text);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    for (let i = 0; i < MockAudio.instances.length; i += 1) {
      const oldEnd = MockAudio.instances[i].onended;
      await act(async () => {
        oldEnd?.();
      });
      const calls = fetchMock.mock.calls.length;
      await act(async () => {
        oldEnd?.();
      });
      expect(fetchMock).toHaveBeenCalledTimes(calls);
    }
    await done;
    const bodies = fetchMock.mock.calls.map(
      ([, options]) =>
        JSON.parse(String(options?.body)) as { text: string; consent: boolean },
    );
    expect(bodies.length).toBeGreaterThan(2);
    expect(
      bodies.every((body) => body.text.length <= 1800 && body.consent === true),
    ).toBe(true);
    expect(bodies.map((body) => body.text).join("")).toBe(text);
    expect(revokeURL).toHaveBeenCalledTimes(bodies.length);
  });

  it("aborts a pending request and ignores a stale response after consent is revoked", async () => {
    let respond!: (response: Response) => void;
    fetchMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          respond = resolve;
        }),
    );
    const { result } = renderHook(() => useMisoVoice(notify));
    let done!: Promise<void>;
    act(() => {
      result.current.setEnabled(true);
      result.current.setNaturalVoice(true);
      done = result.current.speak("Private read-aloud text");
    });
    const signal = fetchMock.mock.calls[0][1]?.signal;
    act(() => result.current.setNaturalVoice(false));
    await done;
    expect(signal?.aborted).toBe(true);
    await act(async () => {
      respond(mpeg());
    });
    expect(MockAudio.instances).toHaveLength(0);
    expect(createURL).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
    expect(result.current.preparing).toBe(false);
  });

  it("cleans up playing audio on unmount and rejects stale playback events", async () => {
    const { result, unmount } = renderHook(() => useMisoVoice(notify));
    let done!: Promise<void>;
    await act(async () => {
      result.current.setEnabled(true);
      result.current.setNaturalVoice(true);
      done = result.current.speak("Hello");
    });
    const player = MockAudio.instances[0];
    const oldPlaying = player.onplaying;
    const oldEnded = player.onended;
    const oldError = player.onerror;
    unmount();
    await done;
    oldPlaying?.();
    oldEnded?.();
    oldError?.();
    expect(player.pause).toHaveBeenCalledTimes(1);
    expect(revokeURL).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(notify).not.toHaveBeenCalled();
  });

  it("rejects out-of-order responses after a new speak and releases audio on explicit stop", async () => {
    const responses: ((response: Response) => void)[] = [];
    fetchMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          responses.push(resolve);
        }),
    );
    const { result } = renderHook(() => useMisoVoice(notify));
    let first!: Promise<void>;
    let second!: Promise<void>;
    act(() => {
      result.current.setEnabled(true);
      result.current.setNaturalVoice(true);
      first = result.current.speak("Old request");
      second = result.current.speak("New request");
    });
    await first;
    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
    await act(async () => {
      responses[1](mpeg());
    });
    await act(async () => {
      responses[0](mpeg());
    });
    expect(MockAudio.instances).toHaveLength(1);
    expect(createURL).toHaveBeenCalledTimes(1);
    act(() => result.current.stop());
    await second;
    expect(revokeURL).toHaveBeenCalledTimes(1);
    expect(result.current.preparing).toBe(false);
    expect(notify).not.toHaveBeenCalled();
  });

  it("ends actual playback and releases the URL when the audio element errors", async () => {
    const { result } = renderHook(() => useMisoVoice(notify));
    let done!: Promise<void>;
    await act(async () => {
      result.current.setEnabled(true);
      result.current.setNaturalVoice(true);
      done = result.current.speak("Hello");
    });
    const player = MockAudio.instances[0];
    act(() => player.onplaying?.());
    expect(result.current.speaking).toBe(true);
    act(() => player.onerror?.());
    await done;
    expect(result.current.speaking).toBe(false);
    expect(revokeURL).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(
      expect.stringContaining("could not be played"),
    );
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it.each(["http error", "wrong mime", "empty audio", "autoplay", "network"])(
    "notifies %s without claiming playback or switching to a local voice",
    async (scenario) => {
      if (scenario === "http error")
        fetchMock.mockResolvedValue(
          new Response("unavailable", { status: 503 }),
        );
      if (scenario === "wrong mime")
        fetchMock.mockResolvedValue(
          new Response("<html>error</html>", {
            headers: { "Content-Type": "text/html" },
          }),
        );
      if (scenario === "empty audio")
        fetchMock.mockResolvedValue(
          new Response("", { headers: { "Content-Type": "audio/mpeg" } }),
        );
      if (scenario === "autoplay") MockAudio.rejectPlay = true;
      if (scenario === "network")
        fetchMock.mockRejectedValue(new Error("offline"));
      const { result } = renderHook(() => useMisoVoice(notify));
      await act(async () => {
        result.current.setEnabled(true);
        result.current.setNaturalVoice(true);
        await result.current.speak("Hello");
      });
      expect(notify).toHaveBeenCalledTimes(1);
      expect(result.current.speaking).toBe(false);
      expect(result.current.preparing).toBe(false);
      expect(synth.speak).not.toHaveBeenCalled();
      if (scenario === "autoplay") expect(revokeURL).toHaveBeenCalledTimes(1);
    },
  );
});

describe("useMisoVoice: language-aware read-aloud", () => {
  it("slows the local voice when pace is slow", async () => {
    const { result } = renderHook(() => useMisoVoice(notify, "slow"));
    let done!: Promise<void>;
    act(() => {
      result.current.setEnabled(true);
      done = result.current.speak("Breathe before you click.");
    });
    expect(synth.utterances[0].rate).toBe(0.72);
    act(() => synth.utterances[0].onstart?.());
    act(() => synth.utterances[0].onend?.());
    await done;
  });

  it("reads Hindi replies with a Hindi voice and English with English", async () => {
    synth.voices = [voice("Microsoft Zira"), voice("Heera", true, "hi-IN")];
    const { result } = renderHook(() => useMisoVoice(notify));
    let done!: Promise<void>;
    act(() => {
      result.current.setEnabled(true);
      done = result.current.speak("आपका OTP किसी को न दें।");
    });
    act(() => synth.utterances[0].onend?.());
    await done;
    act(() => {
      done = result.current.speak("Do not share your OTP.");
    });
    act(() => synth.utterances[1].onend?.());
    await done;
    expect(synth.utterances.map((utterance) => utterance.voice?.lang)).toEqual([
      "hi-IN",
      "en-US",
    ]);
    expect(result.current.hindiVoiceReady).toBe(true);
  });

  it("keeps a Hindi reply on screen when the device has no Hindi voice", async () => {
    const { result } = renderHook(() => useMisoVoice(notify));
    await act(async () => {
      result.current.setEnabled(true);
      await result.current.speak("आपका OTP किसी को न दें।");
    });
    expect(synth.speak).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(expect.stringContaining("Hindi voice"));
    expect(result.current.hindiVoiceReady).toBe(false);
  });
});

describe("useSpeechInput", () => {
  it("starts only explicitly, reports listening only onstart, and ignores duplicate starts", () => {
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript: vi.fn(), notify }),
    );
    expect(result.current.supported).toBe(true);
    expect(MockRecognition.instances).toHaveLength(0);
    act(() => {
      result.current.start();
      result.current.start();
    });
    expect(MockRecognition.instances).toHaveLength(1);
    expect(result.current.starting).toBe(true);
    expect(result.current.listening).toBe(false);
    act(() => MockRecognition.instances[0].onstart?.());
    expect(result.current.starting).toBe(false);
    expect(result.current.listening).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a live draft and delivers cumulative final segments exactly once onend", () => {
    const onTranscript = vi.fn();
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript, notify }),
    );
    act(() => result.current.start());
    const recognition = MockRecognition.instances[0];
    act(() =>
      recognition.result([
        ["It is", true],
        ["very", false],
      ]),
    );
    expect(result.current.interim).toBe("It is very");
    act(() =>
      recognition.result(
        [
          ["It is", true],
          ["very", true],
          ["very helpful.", true],
        ],
        1,
      ),
    );
    act(() =>
      recognition.result(
        [
          ["It is", true],
          ["very", true],
          ["very helpful.", true],
        ],
        1,
      ),
    );
    expect(onTranscript).not.toHaveBeenCalled();
    act(() => result.current.stop());
    expect(recognition.stop).toHaveBeenCalledTimes(1);
    const ended = recognition.onend;
    act(() => ended?.());
    act(() => ended?.());
    expect(onTranscript).toHaveBeenCalledExactlyOnceWith(
      "It is very very helpful.",
    );
    expect(result.current.interim).toBe("");
    expect(notify).not.toHaveBeenCalled();
  });

  it("accepts final results arriving after stop and delivers them only on end", () => {
    const onTranscript = vi.fn();
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript, notify }),
    );
    act(() => result.current.start());
    const recognition = MockRecognition.instances[0];
    act(() =>
      recognition.result([
        ["First part", true],
        ["last", false],
      ]),
    );
    act(() => result.current.stop());
    act(() =>
      recognition.result(
        [
          ["First part", true],
          ["last part", true],
        ],
        1,
      ),
    );
    expect(onTranscript).not.toHaveBeenCalled();
    act(() => recognition.onend?.());
    expect(onTranscript).toHaveBeenCalledExactlyOnceWith(
      "First part last part",
    );
  });

  it("aborts and notifies a synchronous stop failure without delivering outside onend", () => {
    const onTranscript = vi.fn();
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript, notify }),
    );
    act(() => result.current.start());
    const recognition = MockRecognition.instances[0];
    act(() => recognition.result([["Do not deliver", true]]));
    recognition.stop.mockImplementation(() => {
      throw new Error("InvalidStateError");
    });
    act(() => result.current.stop());
    expect(recognition.abort).toHaveBeenCalledTimes(1);
    expect(onTranscript).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledTimes(1);
  });

  it("does not promote unfinished interim speech to final text", () => {
    const onTranscript = vi.fn();
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript, notify }),
    );
    act(() => result.current.start());
    const recognition = MockRecognition.instances[0];
    act(() =>
      recognition.result([
        ["Confirmed", true],
        ["unfinished guess", false],
      ]),
    );
    act(() => recognition.onend?.());
    expect(onTranscript).toHaveBeenCalledExactlyOnceWith("Confirmed");
  });

  it("caps final/preview text at 2000 and requests stop without autosending", () => {
    const onTranscript = vi.fn();
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript, notify }),
    );
    act(() => result.current.start());
    const recognition = MockRecognition.instances[0];
    act(() => recognition.result([["a".repeat(2050), true]]));
    expect(result.current.interim).toHaveLength(2000);
    expect(recognition.stop).toHaveBeenCalledTimes(1);
    expect(onTranscript).not.toHaveBeenCalled();
    act(() => recognition.onend?.());
    expect(onTranscript).toHaveBeenCalledExactlyOnceWith("a".repeat(2000));
  });

  it("stops after 30 seconds and aborts a vendor that never emits onend", () => {
    vi.useFakeTimers();
    const onTranscript = vi.fn();
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript, notify }),
    );
    act(() => result.current.start());
    const recognition = MockRecognition.instances[0];
    act(() => recognition.onstart?.());
    act(() => vi.advanceTimersByTime(30_000));
    expect(recognition.stop).toHaveBeenCalledTimes(1);
    expect(result.current.listening).toBe(false);
    act(() => vi.advanceTimersByTime(2000));
    expect(recognition.abort).toHaveBeenCalledTimes(1);
    expect(onTranscript).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledTimes(1);
  });

  it("stops a pending start without claiming the late start as listening", () => {
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript: vi.fn(), notify }),
    );
    act(() => result.current.start());
    const recognition = MockRecognition.instances[0];
    act(() => result.current.stop());
    act(() => recognition.onstart?.());
    expect(result.current.listening).toBe(false);
    expect(result.current.starting).toBe(false);
    expect(recognition.stop).toHaveBeenCalledTimes(2);
  });

  it.each(["cancel", "hidden", "unmount"])(
    "discards transcripts and ignores all stale events after %s",
    (scenario) => {
      const onTranscript = vi.fn();
      const { result, unmount } = renderHook(() =>
        useSpeechInput({ onTranscript, notify }),
      );
      act(() => result.current.start());
      const recognition = MockRecognition.instances[0];
      act(() => recognition.onstart?.());
      act(() => recognition.result([["Discard this", true]]));
      const oldStart = recognition.onstart;
      const oldEnd = recognition.onend;
      const oldError = recognition.onerror;
      if (scenario === "cancel") act(() => result.current.cancel());
      if (scenario === "hidden") {
        vi.spyOn(document, "hidden", "get").mockReturnValue(true);
        act(() => document.dispatchEvent(new Event("visibilitychange")));
      }
      if (scenario === "unmount") unmount();
      act(() => {
        oldStart?.();
        oldEnd?.();
        oldError?.({ error: "aborted" });
      });
      expect(recognition.abort).toHaveBeenCalledTimes(1);
      expect(onTranscript).not.toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();
      if (scenario !== "unmount") {
        expect(result.current.interim).toBe("");
        expect(result.current.listening).toBe(false);
      }
    },
  );

  it("ignores canceled session events while a new session is active", () => {
    const onTranscript = vi.fn();
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript, notify }),
    );
    act(() => result.current.start());
    const oldEnd = MockRecognition.instances[0].onend;
    act(() => {
      result.current.cancel();
      result.current.start();
    });
    const latest = MockRecognition.instances[1];
    act(() => latest.onstart?.());
    act(() => oldEnd?.());
    expect(result.current.listening).toBe(true);
    act(() => latest.result([["Latest only", true]]));
    act(() => latest.onend?.());
    expect(onTranscript).toHaveBeenCalledExactlyOnceWith("Latest only");
  });

  it.each([
    "not-allowed",
    "no-speech",
    "network",
    "audio-capture",
    "service-not-allowed",
  ])("notifies %s once and discards failed input", (error) => {
    const onTranscript = vi.fn();
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript, notify }),
    );
    act(() => result.current.start());
    const recognition = MockRecognition.instances[0];
    const oldEnd = recognition.onend;
    act(() => recognition.onerror?.({ error }));
    act(() => oldEnd?.());
    expect(notify).toHaveBeenCalledTimes(1);
    expect(result.current.starting).toBe(false);
    expect(result.current.listening).toBe(false);
    expect(onTranscript).not.toHaveBeenCalled();
  });

  it("notifies a silent end and synchronous start failure", () => {
    const { result } = renderHook(() =>
      useSpeechInput({ onTranscript: vi.fn(), notify }),
    );
    act(() => result.current.start());
    act(() => MockRecognition.instances[0].onend?.());
    expect(notify).toHaveBeenLastCalledWith(
      expect.stringContaining("No speech"),
    );
    MockRecognition.throwStart = true;
    act(() => result.current.start());
    expect(notify).toHaveBeenLastCalledWith(
      expect.stringContaining("could not start"),
    );
    expect(result.current.starting).toBe(false);
  });

  it("supports the WebKit constructor and reports unsupported browsers", () => {
    vi.stubGlobal("SpeechRecognition", undefined);
    vi.stubGlobal("webkitSpeechRecognition", MockRecognition);
    const first = renderHook(() =>
      useSpeechInput({ onTranscript: vi.fn(), notify }),
    );
    act(() => first.result.current.start());
    expect(MockRecognition.instances).toHaveLength(1);
    first.unmount();
    vi.stubGlobal("webkitSpeechRecognition", undefined);
    const second = renderHook(() =>
      useSpeechInput({ onTranscript: vi.fn(), notify }),
    );
    expect(second.result.current.supported).toBe(false);
    act(() => second.result.current.start());
    expect(notify).toHaveBeenCalledWith(
      expect.stringContaining("not supported"),
    );
  });

  it("uses the latest transcript callback without restarting recognition", () => {
    const oldTranscript = vi.fn();
    const latestTranscript = vi.fn();
    const { result, rerender } = renderHook(
      ({ callback }) => useSpeechInput({ onTranscript: callback, notify }),
      {
        initialProps: { callback: oldTranscript },
      },
    );
    act(() => result.current.start());
    rerender({ callback: latestTranscript });
    act(() => MockRecognition.instances[0].result([["Latest callback", true]]));
    act(() => MockRecognition.instances[0].onend?.());
    expect(MockRecognition.instances).toHaveLength(1);
    expect(latestTranscript).toHaveBeenCalledExactlyOnceWith("Latest callback");
    expect(oldTranscript).not.toHaveBeenCalled();
  });
});

describe("VoiceOrb", () => {
  it.each([
    ["idle", "Start voice input"],
    ["listening", "Stop listening"],
    ["speaking", "Stop speaking"],
    ["thinking", "Start voice input"],
  ] as const)(
    "provides the native %s action without inferring mic/audio state",
    (state, name) => {
      const onClick = vi.fn();
      render(
        <VoiceOrb state={state} onClick={onClick} reducedMotion={false} />,
      );
      const button = screen.getByRole("button", { name });
      expect(button.getAttribute("type")).toBe("button");
      fireEvent.click(button);
      expect(onClick).toHaveBeenCalledTimes(1);
    },
  );

  it("supports compact, reduced-motion and unavailable/disabled states", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <VoiceOrb state="unavailable" onClick={onClick} reducedMotion compact />,
    );
    const button = screen.getByRole("button", {
      name: "Start voice input",
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("data-reduced-motion")).toBe("true");
    expect(button.classList.contains("voice-orb--compact")).toBe(true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    rerender(
      <VoiceOrb
        state="idle"
        onClick={onClick}
        reducedMotion={false}
        disabled
      />,
    );
    expect(button.disabled).toBe(true);
  });
});

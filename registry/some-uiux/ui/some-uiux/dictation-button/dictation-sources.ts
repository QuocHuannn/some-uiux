/** @registry part-of="dictation-button" */
/* Speech sources for Dictation Button. A source is a function that starts listening and resolves once audio
   flows; it reports words and a 0–1 level through handlers and stops when asked or when the signal aborts. Two come
   with the kit: the browser's own speech recognition (asks for the microphone only when called) and a scripted one
   for demos and tests that never touches the microphone. */

export type DictationErrorCode = "not-allowed" | "no-microphone" | "unsupported" | "no-speech" | "network" | "unknown";

export class DictationError extends Error {
  code: DictationErrorCode;
  constructor(code: DictationErrorCode, message?: string) {
    super(message ?? code);
    this.name = "DictationError";
    this.code = code;
  }
}

export interface DictationTranscript {
  /** Words the source has settled on. */
  settled: string;
  /** Its current guess for the words after them; may still change. */
  guess: string;
}

export interface DictationHandlers {
  onWords: (transcript: DictationTranscript) => void;
  /** Input level from 0 to 1, as often as the source likes. */
  onVolume: (level: number) => void;
  /** The source failed after it started (it stops itself). */
  onFail: (code: DictationErrorCode) => void;
  /** The source stopped on its own (a silence or time limit of the speech service): the take should finish. */
  onEnd?: () => void;
}

export interface DictationSession {
  /** Finish: resolves with the settled text once the last words are settled. */
  stop: () => Promise<string>;
}

/** Start listening. Settle when sound is coming in; throw a DictationError (code "not-allowed" for a refused microphone). Abort the signal to drop everything. */
export type DictationSource = (handlers: DictationHandlers, signal: AbortSignal) => Promise<DictationSession>;

interface SpeechAlternative {
  transcript: string;
}
interface SpeechResult {
  isFinal: boolean;
  0: SpeechAlternative;
}
interface SpeechEvent {
  resultIndex: number;
  results: { length: number; [i: number]: SpeechResult };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const speechCtor = (): SpeechRecognitionCtor | undefined => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** True when this browser has built-in speech recognition. Reads no device and asks for nothing. */
export const browserSpeechAvailable = () => !!speechCtor();

const errorCode = (name: string): DictationErrorCode =>
  name === "not-allowed" || name === "service-not-allowed" || name === "NotAllowedError" || name === "SecurityError"
    ? "not-allowed"
    : name === "audio-capture" || name === "NotFoundError" || name === "NotReadableError" || name === "OverconstrainedError"
      ? "no-microphone"
      : name === "no-speech"
        ? "no-speech"
        : name === "network"
          ? "network"
          : name === "NotSupportedError" || name === "language-not-supported"
            ? "unsupported"
            : "unknown";

/**
 * The browser's speech recognition (Chromium and Safari). The microphone is requested when the returned source is
 * called, never before, and released on stop, abort and error. Levels come from an analyser on the same stream.
 * Note that some browsers send the audio to their vendor's servers for recognition.
 */
export function browserSpeechSource({ lang = "en-US", levels = true }: { lang?: string; levels?: boolean } = {}): DictationSource {
  return async (handlers, signal) => {
    const Ctor = speechCtor();
    if (!Ctor) throw new DictationError("unsupported", "This browser has no built-in speech recognition.");
    if (!navigator.mediaDevices?.getUserMedia) throw new DictationError("unsupported", "This page cannot reach a microphone.");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      throw new DictationError(errorCode((e as DOMException)?.name ?? ""), (e as Error)?.message);
    }
    if (signal.aborted) {
      stream.getTracks().forEach((t) => t.stop());
      throw new DictationError("unknown", "aborted");
    }

    let ctx: AudioContext | null = null;
    let raf = 0;
    if (levels && typeof AudioContext !== "undefined") {
      let analyser: AnalyserNode;
      try {
        ctx = new AudioContext();
        analyser = ctx.createAnalyser();
        ctx.createMediaStreamSource(stream).connect(analyser);
      } catch (e) {
        // No level, no dictation: the microphone must not stay open behind an error.
        stream.getTracks().forEach((t) => t.stop());
        void ctx?.close().catch(() => {});
        throw new DictationError("unknown", (e as Error)?.message);
      }
      analyser.fftSize = 512;
      const buf = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        handlers.onVolume(Math.min(1, Math.sqrt(sum / buf.length) * 4));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    let settled = "";
    let ended = false;
    let finishing: ((text: string) => void) | null = null;
    const release = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
      void ctx?.close().catch(() => {});
      ctx = null;
    };
    rec.onresult = (e) => {
      let guess = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (!r) continue;
        if (r.isFinal) settled = `${settled} ${r[0].transcript}`.trim();
        else guess += r[0].transcript;
      }
      handlers.onWords({ settled, guess: guess.trim() });
    };
    rec.onerror = (e) => {
      if (e.error === "aborted") return;
      if (finishing && e.error === "no-speech") return;
      ended = true;
      release();
      handlers.onFail(errorCode(e.error));
    };
    rec.onend = () => {
      const failed = ended;
      ended = true;
      release();
      if (finishing) {
        finishing(settled);
        finishing = null;
      } else if (!failed && !signal.aborted) handlers.onEnd?.();
    };
    signal.addEventListener("abort", () => {
      if (!ended) rec.abort();
      release();
    });

    try {
      rec.start();
    } catch (e) {
      release();
      throw new DictationError("unknown", (e as Error)?.message);
    }

    return {
      stop: () =>
        new Promise<string>((resolve) => {
          if (ended) return resolve(settled);
          finishing = resolve;
          rec.stop();
        }),
    };
  };
}

/** A scripted line: the words, and the wrong guesses shown before some of them settle. */
export interface DictationPhrase {
  text: string;
  /** Interim guesses keyed by word index, replaced by the real word once it settles. */
  guesses?: Record<number, string>;
}

/**
 * Scripted speech for demos and tests: it never asks for the microphone. Each call plays the next phrase word by
 * word with a wrong guess before each word settles and a speech-like level; `deny` rejects every start the way a
 * refused microphone does, after a pause like a permission prompt.
 */
export function scriptedSpeechSource({ phrases, deny = false, startDelay = 450, wordMs = 230 }: { phrases: DictationPhrase[]; deny?: boolean; startDelay?: number; wordMs?: number }): DictationSource {
  let next = 0;
  return async (handlers, signal) => {
    const wait = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const t = setTimeout(resolve, ms);
        signal.addEventListener("abort", () => {
          clearTimeout(t);
          reject(new DictationError("unknown", "aborted"));
        });
      });
    await wait(startDelay);
    if (deny) throw new DictationError("not-allowed", "Microphone access was refused.");
    const phrase = phrases[next++ % Math.max(1, phrases.length)] ?? { text: "" };
    const words = phrase.text.split(" ").filter(Boolean);
    let i = 0;
    let half = false;
    let finalText = "";
    let t0 = performance.now();
    let raf = 0;
    const level = (now: number) => {
      // Syllable-like bumps while words come, a low floor between phrases; deterministic, no randomness.
      const s = (now - t0) / 1000;
      const speaking = i < words.length;
      const v = speaking ? 0.12 + 0.55 * Math.abs(Math.sin(s * 7.3)) * (0.55 + 0.45 * Math.sin(s * 1.9)) + 0.18 * Math.abs(Math.sin(s * 17.1)) : 0.04 + 0.02 * Math.abs(Math.sin(s * 5));
      handlers.onVolume(Math.min(1, v));
      raf = requestAnimationFrame(level);
    };
    raf = requestAnimationFrame(level);
    const timer = setInterval(() => {
      if (i >= words.length) return;
      const guess = phrase.guesses?.[i];
      if (!half && guess) {
        half = true;
        handlers.onWords({ settled: finalText, guess });
        return;
      }
      half = false;
      i += 1;
      // The newest two words stay unsettled until the next one arrives, like a real source revising itself.
      finalText = words.slice(0, Math.max(0, i - 2)).join(" ");
      handlers.onWords({ settled: finalText, guess: words.slice(Math.max(0, i - 2), i).join(" ") });
    }, wordMs);
    const clean = () => {
      clearInterval(timer);
      cancelAnimationFrame(raf);
    };
    signal.addEventListener("abort", clean);
    t0 = performance.now();
    return {
      stop: async () => {
        clean();
        await wait(420).catch(() => {});
        return words.slice(0, i).join(" ");
      },
    };
  };
}

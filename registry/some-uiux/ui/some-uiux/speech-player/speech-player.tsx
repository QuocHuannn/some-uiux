"use client";
/* Speech Player: listen to an AI reply. Listen in the reply's action row turns the row into a small player in the same
   slot (play, a scrubbable bar with the times, speed, a voice menu and close), and a bar slides under the word being
   spoken while the words already read fade back. Speech comes from your TTS call; without one it is a silent,
   timed simulation. Nothing plays until someone presses Listen. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing, NONE, orSample, writeClipboard } from "@/lib/some-uiux/utils";

export interface SpeechVoice {
  id: string;
  name: string;
  /** One short line for the menu. */
  description?: string;
}

/** Start and end of one word, in ms on the 1× timeline. */
export interface SpeechTiming {
  start: number;
  end: number;
}

export interface SpeechAudio {
  /** Where the sound is (any URL an audio element can play). Leave it out and the player only keeps time. */
  src?: string;
  /** One entry for every word of the text; when absent they are guessed from word lengths and stretched to the sound. */
  timings?: SpeechTiming[];
  /** Length in ms; used to fit estimated timings when there is no src. */
  duration?: number;
}

export interface SpeechRequest {
  text: string;
  voice: SpeechVoice;
  signal: AbortSignal;
}

export type SpeechSpeed = 1 | 1.25 | 1.5 | 2;

export interface SpeechEvent {
  /** Position in ms on the 1× timeline. */
  time: number;
  duration: number;
  wordIndex: number;
  voice: SpeechVoice;
  speed: SpeechSpeed;
}

export interface SpeechPlayerProps {
  /** The reply. Blank lines start paragraphs; every whitespace-separated word is one step. */
  text?: string;
  /** Your TTS call. Without it the sample is a silent simulation with estimated timing, and your own text has no Listen button. */
  synthesize?: (request: SpeechRequest) => Promise<SpeechAudio>;
  voices?: SpeechVoice[];
  voice?: string;
  defaultVoice?: string;
  onVoiceChange?: (voice: SpeechVoice) => void;
  speed?: SpeechSpeed;
  defaultSpeed?: SpeechSpeed;
  onSpeedChange?: (speed: SpeechSpeed) => void;
  onPlay?: (e: SpeechEvent) => void;
  onPause?: (e: SpeechEvent) => void;
  onEnd?: (e: SpeechEvent) => void;
  /** Once per seek: a released drag, a key on the bar or a click on a word. */
  onSeek?: (e: SpeechEvent) => void;
  /** Who wrote the reply, above it. null hides it. */
  author?: { name: string; mark?: ReactNode } | null;
  /** No sound comes out (a stand-in synthesize): the voice menu and announcements say so. Defaults to true without synthesize. */
  simulated?: boolean;
  /** Extra controls beside Listen; a Copy button when left out, nothing at all with null. */
  actions?: ReactNode;
  /** card draws a surface; plain sits inside your own message column. */
  variant?: "card" | "plain";
  className?: string;
}

export const SPEECH_SAMPLE_TEXT =
  "Your heat pump used 41% less power this week than last, mostly because the nights stayed above eight degrees. The defrost cycle ran twice on Tuesday morning, which is normal when the fog settles in.\n\nIf you lower the night setpoint from 20 to 18, the model expects another 6% saving with no change in how warm the living room feels by breakfast.";

export const SPEECH_SAMPLE_VOICES: SpeechVoice[] = [
  { id: "iris", name: "Iris", description: "Bright and quick" },
  { id: "otto", name: "Otto", description: "Low and steady" },
  { id: "june", name: "June", description: "Soft, unhurried" },
];

const SPEEDS: SpeechSpeed[] = [1, 1.25, 1.5, 2];

/** Rough timings from the text alone: longer words take longer, commas and full stops add a pause. */
export function estimateTimings(text: string, msPerChar = 52): SpeechTiming[] {
  let t = 0;
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const start = t;
      const end = start + 110 + w.length * msPerChar;
      t = end + (/[.!?]$/.test(w) ? 360 : /[,;:]$/.test(w) ? 170 : 40);
      return { start, end };
    });
}

/** Stretch timings so the last word ends at `duration` ms. */
export function fitTimings(timings: SpeechTiming[], duration: number): SpeechTiming[] {
  const end = timings[timings.length - 1]?.end ?? 0;
  if (!end || !duration) return timings;
  const k = duration / end;
  return timings.map((x) => ({ start: x.start * k, end: x.end * k }));
}

/** Stand-in for a TTS call: after a short delay it returns guessed word timings and no sound. */
export function simulateSpeech({ text, signal }: SpeechRequest, { delay = 700, fail = false }: { delay?: number; fail?: boolean } = {}): Promise<SpeechAudio> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => (fail ? reject(new Error("No voice server answered in time.")) : resolve({ timings: estimateTimings(text) })), delay);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(signal.reason);
    });
  });
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const wordAt = (timings: SpeechTiming[], t: number) => {
  let lo = 0;
  let hi = timings.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((timings[mid]?.start ?? 0) <= t) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
};

const CSS = `
.su-sp-face { animation: su-speech-player-face 160ms ease-out backwards; }
.su-sp-shimmer { background: linear-gradient(90deg, var(--muted-foreground) 0%, var(--muted-foreground) 40%, var(--foreground) 50%, var(--muted-foreground) 60%, var(--muted-foreground) 100%); background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: su-speech-player-shine 1.6s linear infinite; }
.su-sp-word { transition: color 160ms ease-out; }
@media (prefers-reduced-motion: reduce) { .su-sp-face, .su-sp-shimmer { animation: none; } .su-sp-shimmer { background: none; color: var(--muted-foreground); } .su-sp-word { transition: none; } }
`;

const Svg = ({ children, className }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4 shrink-0", className)}>
    {children}
  </svg>
);
const SparkMark = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 text-primary">
    <path fill="currentColor" d="M8 1.5c.4 2.9 1.6 4.1 4.5 4.5-2.9.4-4.1 1.6-4.5 4.5-.4-2.9-1.6-4.1-4.5-4.5 2.9-.4 4.1-1.6 4.5-4.5zM12.5 10c.2 1.4.8 2 2 2.2-1.2.2-1.8.8-2 2.2-.2-1.4-.8-2-2-2.2 1.2-.2 1.8-.8 2-2.2z" />
  </svg>
);

const ghostBtn = cn("inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-disabled:cursor-default", focusRing);

type Phase = "idle" | "preparing" | "playing" | "paused" | "ended" | "failed";

export function SpeechPlayer(props: SpeechPlayerProps) {
  // The sample reply is read when no data is given.
  const data = orSample(props, { text: SPEECH_SAMPLE_TEXT, voices: SPEECH_SAMPLE_VOICES });
  return <SpeechPlayerView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function SpeechPlayerView({ data, sample }: { data: SpeechPlayerProps; sample: boolean }) {
  const {
    text = "",
    synthesize,
    voices = NONE,
    voice: voiceProp,
    defaultVoice,
    onVoiceChange,
    speed: speedProp,
    defaultSpeed = 1,
    onSpeedChange,
    onPlay,
    onPause,
    onEnd,
    onSeek,
    author = sample ? { name: "Lumen Swift 2", mark: <SparkMark /> } : null,
    simulated: simulatedProp,
    actions,
    variant = "card",
    className,
  } = data;
  const uid = useId();
  const simulated = simulatedProp ?? !synthesize;
  // Your own reply is read by synthesize, or pretended when you say so.
  const canListen = sample || !!synthesize || simulatedProp === true;
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.split(/\s+/).filter(Boolean));
  const wordCount = paragraphs.reduce((n, p) => n + p.length, 0);

  const [ownVoice, setOwnVoice] = useState(defaultVoice ?? voices[0]?.id);
  const voice = voices.find((v) => v.id === (voiceProp ?? ownVoice)) ?? voices[0] ?? { id: "default", name: "Default" };
  const [ownSpeed, setOwnSpeed] = useState<SpeechSpeed>(defaultSpeed);
  const speed = speedProp ?? ownSpeed;

  const [open, setOpen] = useState(false);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [error, setError] = useState("");
  const [word, setWord] = useState(-1);
  const [second, setSecond] = useState(0);
  const [duration, setDuration] = useState(0);
  const [said, setSaid] = useState("");
  const [copied, setCopied] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);

  const pos = useRef(0);
  const timingsRef = useRef<SpeechTiming[]>([]);
  const durRef = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const cache = useRef(new Map<string, { src?: string; timings: SpeechTiming[]; duration: number }>());
  const request = useRef<AbortController | null>(null);
  const raf = useRef(0);
  const last = useRef(0);
  const fill = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const textBox = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<"play" | "listen" | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cb = useRef({ onPlay, onPause, onEnd, onSeek, speed, voice });
  useEffect(() => {
    cb.current = { onPlay, onPause, onEnd, onSeek, speed, voice };
  });

  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const say = (m: string) => {
    setSaid("");
    requestAnimationFrame(() => setSaid(m));
  };
  const event = (): SpeechEvent => ({ time: pos.current, duration: durRef.current, wordIndex: wordAt(timingsRef.current, pos.current), voice: cb.current.voice, speed: cb.current.speed });

  // Draw the bar from the clock; React hears only about word and whole-second changes.
  const paint = () => {
    const d = durRef.current || 1;
    const f = Math.min(1, Math.max(0, pos.current / d));
    if (fill.current) fill.current.style.transform = `scaleX(${f})`;
    if (thumb.current) thumb.current.style.transform = `translateX(${f * 100}%)`;
    setWord(wordAt(timingsRef.current, pos.current));
    setSecond(Math.floor(pos.current / 1000));
  };

  const stopLoop = () => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
  };
  const loop = (now: number) => {
    // The first frame after a start only anchors the clock.
    const dt = last.current < 0 ? 0 : Math.min(64, now - last.current);
    last.current = now;
    if (audio.current) pos.current = audio.current.currentTime * 1000;
    else pos.current += dt * cb.current.speed;
    // A file a little shorter than the stated duration ends on its own: that is the end too.
    if (pos.current >= durRef.current || audio.current?.ended) {
      pos.current = durRef.current;
      paint();
      stopLoop();
      audio.current?.pause();
      setPhase("ended");
      say("Finished reading.");
      cb.current.onEnd?.(event());
      return;
    }
    paint();
    raf.current = requestAnimationFrame(loop);
  };
  const run = () => {
    stopLoop();
    last.current = -1;
    if (audio.current) {
      audio.current.playbackRate = cb.current.speed;
      audio.current.currentTime = pos.current / 1000;
      void audio.current.play().catch((e: unknown) => {
        // Cut off by a pause, a close or another voice: that one has set the state already.
        if (e instanceof DOMException && e.name === "AbortError") return;
        // Playback refused (no user gesture, missing file): wait paused at the same spot.
        stopLoop();
        setPhase("paused");
        say("The browser held the audio back. Press Play.");
      });
    }
    setPhase("playing");
    raf.current = requestAnimationFrame(loop);
  };

  /** Fetch (or reuse) `v` and resume at a time, or at the start of a word: another voice has other timings. */
  const prepare = (v: SpeechVoice, resume: { ms?: number; word?: number }, autoplay: boolean) => {
    request.current?.abort();
    stopLoop();
    audio.current?.pause();
    const hit = cache.current.get(v.id);
    const apply = (r: { src?: string; timings: SpeechTiming[]; duration: number }) => {
      timingsRef.current = r.timings;
      durRef.current = r.duration;
      setDuration(r.duration);
      if (audio.current) {
        audio.current.pause();
        audio.current = null;
      }
      if (r.src) {
        const a = new Audio(r.src);
        a.preload = "auto";
        audio.current = a;
      }
      pos.current = resume.word !== undefined ? (r.timings[resume.word]?.start ?? 0) : Math.min(resume.ms ?? 0, r.duration);
      paint();
      if (autoplay) {
        run();
        say(`Reading with ${v.name} at ${cb.current.speed}×${simulated ? ". Simulated: no sound plays" : ""}.`);
        cb.current.onPlay?.(event());
      } else setPhase("paused");
    };
    if (hit) return apply(hit);
    const c = new AbortController();
    request.current = c;
    setPhase("preparing");
    setError("");
    say(`Loading ${v.name}.`);
    const call = synthesize ? synthesize({ text, voice: v, signal: c.signal }) : simulateSpeech({ text, voice: v, signal: c.signal });
    call.then(
      (res) => {
        if (c.signal.aborted) return;
        const est = res.timings && res.timings.length === wordCount ? res.timings : estimateTimings(text);
        const finish = (duration: number) => {
          if (c.signal.aborted) return;
          const timings = res.timings && res.timings.length === wordCount && !duration ? est : fitTimings(est, duration || (est[est.length - 1]?.end ?? 0));
          const entry = { src: res.src, timings, duration: duration || (timings[timings.length - 1]?.end ?? 0) + 200 };
          cache.current.set(v.id, entry);
          apply(entry);
        };
        if (res.src && !res.duration) {
          const probe = new Audio(res.src);
          probe.preload = "metadata";
          probe.addEventListener("loadedmetadata", () => finish(Number.isFinite(probe.duration) ? probe.duration * 1000 : 0), { once: true });
          probe.addEventListener("error", () => finish(0), { once: true });
        } else finish(res.duration ?? 0);
      },
      (err: unknown) => {
        if (c.signal.aborted) return;
        const msg = err instanceof Error && err.message ? err.message : "The voice could not be prepared.";
        setError(msg);
        setPhase("failed");
        say(`The voice didn't load. ${msg}`);
      },
    );
  };

  const listen = () => {
    focusAfter.current = "play";
    setOpen(true);
    prepare(voice, { ms: phaseRef.current === "ended" ? 0 : pos.current }, true);
  };
  const close = () => {
    request.current?.abort();
    stopLoop();
    audio.current?.pause();
    if (phaseRef.current === "playing") cb.current.onPause?.(event());
    focusAfter.current = "listen";
    setOpen(false);
    setPhase("idle");
    setWord(-1);
    say("Stopped reading.");
  };
  const toggle = () => {
    const p = phaseRef.current;
    if (p === "preparing") return;
    if (p === "failed") return prepare(voice, { ms: pos.current }, true);
    if (p === "playing") {
      stopLoop();
      audio.current?.pause();
      setPhase("paused");
      say(`Paused at ${clock(pos.current)}.`);
      cb.current.onPause?.(event());
      return;
    }
    if (p === "ended") pos.current = 0;
    run();
    say(p === "ended" ? "Reading again." : "Reading.");
    cb.current.onPlay?.(event());
  };
  const seek = (ms: number, commit = true) => {
    pos.current = Math.min(durRef.current, Math.max(0, ms));
    if (audio.current) audio.current.currentTime = pos.current / 1000;
    if (phaseRef.current === "ended" && pos.current < durRef.current) setPhase("paused");
    else if (phaseRef.current === "paused" && pos.current >= durRef.current) setPhase("ended");
    paint();
    if (commit) cb.current.onSeek?.(event());
  };
  const pickVoice = (id: string) => {
    const v = voices.find((x) => x.id === id);
    if (!v || v.id === voice.id) return;
    if (voiceProp === undefined) setOwnVoice(id);
    onVoiceChange?.(v);
    // Resume from the start of the word being spoken, in the new voice.
    const playing = phaseRef.current === "playing" || phaseRef.current === "preparing";
    say(`Switching to ${v.name}.`);
    prepare(v, { word: Math.max(0, wordAt(timingsRef.current, pos.current)) }, playing);
  };
  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1;
    if (speedProp === undefined) setOwnSpeed(next);
    onSpeedChange?.(next);
    cb.current.speed = next;
    if (audio.current) audio.current.playbackRate = next;
    say(`Speed ${next}×.`);
  };

  // New text closes the player (adjusted while rendering) and drops every fetched voice.
  const [lastText, setLastText] = useState(text);
  if (lastText !== text) {
    setLastText(text);
    if (open) {
      setOpen(false);
      setPhaseState("idle");
      setWord(-1);
    }
  }
  useEffect(() => {
    phaseRef.current = phase;
  });
  useEffect(() => {
    cache.current.clear();
    pos.current = 0;
  }, [text]);
  useEffect(() => {
    if (!open) {
      request.current?.abort();
      stopLoop();
      audio.current?.pause();
    }
  }, [open, text]);

  useEffect(
    () => () => {
      request.current?.abort();
      cancelAnimationFrame(raf.current);
      audio.current?.pause();
      clearTimeout(copyTimer.current);
    },
    [],
  );

  // The bar mounts after the clock moved (a paused voice switch, a reopen): place it before paint.
  useLayoutEffect(() => {
    const f = Math.min(1, Math.max(0, pos.current / (durRef.current || 1)));
    if (fill.current) fill.current.style.transform = `scaleX(${f})`;
    if (thumb.current) thumb.current.style.transform = `translateX(${f * 100}%)`;
  }, [phase, open]);

  // The swap between row and player keeps focus on the control in the same spot.
  useLayoutEffect(() => {
    const f = focusAfter.current;
    if (!f) return;
    focusAfter.current = null;
    row.current?.querySelector<HTMLElement>(`[data-sp="${f}"]`)?.focus();
  }, [open]);

  // The marker under the spoken word: it glides between words on one line and jumps when the line changes.
  const lastLine = useRef<number | null>(null);
  useLayoutEffect(() => {
    const m = marker.current;
    const box = textBox.current;
    if (!m || !box) return;
    const w = open && word >= 0 ? box.querySelector<HTMLElement>(`[data-w="${word}"]`) : null;
    if (!w) {
      m.style.opacity = "0";
      lastLine.current = null;
      return;
    }
    const x = w.offsetLeft;
    const y = w.offsetTop + w.offsetHeight - 2;
    const sameLine = lastLine.current === y;
    lastLine.current = y;
    const glide = sameLine && !prefersReducedMotion();
    m.style.transition = glide ? `transform ${Math.round(120 / speed)}ms cubic-bezier(0.22, 1, 0.36, 1), opacity 120ms` : "opacity 120ms";
    m.style.transform = `translate(${x}px, ${y}px) scaleX(${w.offsetWidth / 100})`;
    m.style.opacity = "1";
  }, [word, open, speed]);
  // Re-measure on resize, without a glide.
  useEffect(() => {
    const box = textBox.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      lastLine.current = null;
      const m = marker.current;
      const w = box.querySelector<HTMLElement>(`[data-w="${wordAt(timingsRef.current, pos.current)}"]`);
      if (!m || !w || m.style.opacity !== "1") return;
      m.style.transition = "none";
      m.style.transform = `translate(${w.offsetLeft}px, ${w.offsetTop + w.offsetHeight - 2}px) scaleX(${w.offsetWidth / 100})`;
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const track = useRef<HTMLDivElement>(null);
  const fromPointer = (e: ReactPointerEvent) => {
    const r = track.current?.getBoundingClientRect();
    if (!r) return 0;
    return ((e.clientX - r.left) / r.width) * durRef.current;
  };
  const onBarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 5000 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -5000 : e.key === "PageUp" ? 15000 : e.key === "PageDown" ? -15000 : 0;
    if (step) {
      e.preventDefault();
      return seek(pos.current + step);
    }
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      return seek(e.key === "Home" ? 0 : durRef.current);
    }
    if (e.key === " " || e.key === "k" || e.key === "K") {
      e.preventDefault();
      toggle();
    }
  };

  const copy = async () => {
    try {
      await writeClipboard(text);
    } catch {
      /* blocked clipboard: still confirm */
    }
    setCopied(true);
    say("Reply copied.");
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1600);
  };

  const ready = phase === "playing" || phase === "paused" || phase === "ended";
  const playLabel = phase === "playing" ? "Pause" : phase === "ended" ? "Replay" : phase === "failed" ? "Try again" : phase === "preparing" ? "Loading voice" : "Play";
  const firstWord = paragraphs.map((_, pi) => paragraphs.slice(0, pi).reduce((s, p) => s + p.length, 0));

  return (
    <section
      aria-label={author ? `Reply from ${author.name}` : "Reply"}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          close();
        }
      }}
      className={cn("@container w-full max-w-[620px] text-card-foreground", variant === "card" && "rounded-[14px] bg-card p-4 shadow-[0_0_0_1px_var(--border)] @min-[440px]:p-5", className)}
    >
      <MotionStyle />
      <style href="su-speech-player" precedence="default">
        {CSS}
      </style>
      {author && (
        <p className="mb-2 flex items-center gap-2 text-[13px] font-medium">
          {author.mark && <span className="grid size-4 place-items-center">{author.mark}</span>}
          {author.name}
        </p>
      )}
      <div ref={textBox} id={`${uid}-text`} className="relative text-[15px] leading-[26px]">
        {paragraphs.map((p, pi) => (
          <p key={pi} className={cn(pi > 0 && "mt-3")}>
            {p.map((w, wi) => {
              const i = (firstWord[pi] ?? 0) + wi;
              const read = open && word >= 0 && i < word;
              return (
                <span key={wi}>
                  <span
                    data-w={i}
                    onClick={open && ready ? () => seek(timingsRef.current[i]?.start ?? 0) : undefined}
                    className={cn("su-sp-word", open && ready && "cursor-pointer", read && "text-muted-foreground")}
                  >
                    {w}
                  </span>{" "}
                </span>
              );
            })}
          </p>
        ))}
        <span ref={marker} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-[2px] w-[100px] origin-left rounded-full bg-primary opacity-0" />
      </div>

      <div ref={row} className="relative mt-3 h-9 @max-[360px]:h-10">
        {!open ? (
          <div className="su-sp-face -ml-2 flex h-full items-center gap-0.5">
            {canListen && <button type="button" data-sp="listen" aria-describedby={`${uid}-text`} onClick={listen} className={ghostBtn}>
              <Svg>
                <path d="M3 6.25h2l3-2.5v8.5l-3-2.5H3zM10.5 6a2.5 2.5 0 0 1 0 4M12.25 4.25a5 5 0 0 1 0 7.5" />
              </Svg>
              Listen
            </button>}
            {actions === undefined ? (
              <Tooltip content={copied ? "Copied" : "Copy reply"}>
                <button type="button" aria-label={copied ? "Copied" : "Copy reply"} onClick={() => void copy()} className={cn(ghostBtn, "w-8 justify-center px-0")}>
                  <Svg className={cn(copied && "text-emerald-600 dark:text-emerald-400")}>
                    {copied ? <path d="M3.5 8.5l3 3 6-7" /> : <path d="M5.5 5.5V3.75c0-.69.56-1.25 1.25-1.25h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25H10.5M3.75 5.5h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25h-5.5c-.69 0-1.25-.56-1.25-1.25v-5.5c0-.69.56-1.25 1.25-1.25z" />}
                  </Svg>
                </button>
              </Tooltip>
            ) : (
              actions
            )}
          </div>
        ) : (
          <div role="group" aria-label={voices.length ? `Reading aloud with ${voice.name}` : "Reading aloud"} className="su-sp-face -ml-1 flex h-full items-center gap-2">
            <button
              type="button"
              data-sp="play"
              aria-label={playLabel}
              aria-disabled={phase === "preparing" || undefined}
              onClick={toggle}
              className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground", focusRing, phase === "failed" && "bg-destructive text-white")}
            >
              <span key={phase} className="su-sp-face grid place-items-center">
                {phase === "preparing" ? (
                  <Svg className="size-3.5 motion-safe:animate-spin">
                    <path d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5" />
                  </Svg>
                ) : phase === "playing" ? (
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
                    <rect x="4" y="3" width="2.75" height="10" rx="1" />
                    <rect x="9.25" y="3" width="2.75" height="10" rx="1" />
                  </svg>
                ) : phase === "ended" || phase === "failed" ? (
                  <Svg className="size-3.5">
                    <path d="M12.75 6A5 5 0 1 0 13 9.5M13 3v3h-3" />
                  </Svg>
                ) : (
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="ml-0.5 size-3.5" fill="currentColor">
                    <path d="M4.5 2.9v10.2a.6.6 0 0 0 .9.5l8.1-5.1a.6.6 0 0 0 0-1L5.4 2.4a.6.6 0 0 0-.9.5z" />
                  </svg>
                )}
              </span>
            </button>
            {phase === "preparing" || phase === "failed" ? (
              <p className={cn("min-w-0 flex-1 truncate text-[13px]", phase === "preparing" ? "su-sp-shimmer" : "text-foreground")}>
                {phase === "preparing" ? (
                  voices.length ? `Loading ${voice.name}…` : "Loading the voice…"
                ) : (
                  <>
                    <span className="font-medium text-destructive">The voice didn&apos;t load.</span> <span className="text-muted-foreground">{error}</span>
                  </>
                )}
              </p>
            ) : (
              <>
                <span className="w-8 shrink-0 text-right text-[12px] tabular-nums text-muted-foreground" aria-hidden="true">
                  {clock(second * 1000)}
                </span>
                <div
                  ref={track}
                  role="slider"
                  tabIndex={0}
                  aria-label="Position"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration / 1000)}
                  aria-valuenow={second}
                  aria-valuetext={`${clock(second * 1000)} of ${clock(duration)}`}
                  onKeyDown={onBarKey}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setScrubbing(true);
                    seek(fromPointer(e), false);
                  }}
                  onPointerMove={(e) => scrubbing && seek(fromPointer(e), false)}
                  onPointerUp={(e) => {
                    if (!scrubbing) return;
                    setScrubbing(false);
                    seek(fromPointer(e));
                  }}
                  onPointerCancel={() => setScrubbing(false)}
                  className={cn("group/bar relative flex h-8 min-w-0 flex-1 cursor-pointer touch-none items-center rounded-full outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring")}
                >
                  <div className="relative h-1 w-full overflow-hidden rounded-full bg-foreground/12 transition-transform group-hover/bar:scale-y-150 group-focus-visible/bar:scale-y-150 motion-reduce:transition-none">
                    <div ref={fill} className="absolute inset-0 origin-left bg-foreground" style={{ transform: "scaleX(0)" }} />
                  </div>
                  <ThumbDot thumbRef={thumb} active={scrubbing} />
                </div>
                <span className="w-8 shrink-0 text-[12px] tabular-nums text-muted-foreground @max-[420px]:hidden" aria-hidden="true">
                  {clock(duration)}
                </span>
              </>
            )}
            <Tooltip content="Speed">
              <button type="button" aria-label={`Speed ${speed}×`} onClick={cycleSpeed} className={cn(ghostBtn, "w-12 shrink-0 justify-center px-0 tabular-nums")}>
                {speed}×
              </button>
            </Tooltip>
            {voices.length > 0 && <Menu
              aria-label="Voice"
              align="end"
              onSelect={(item) => pickVoice(item.id)}
              header={simulated ? <p className="px-2 pt-1.5 pb-1 text-[12px] text-muted-foreground">Simulated: no sound plays</p> : undefined}
              items={voices.map((v) => ({ id: v.id, label: v.name, description: v.description, kind: "radio" as const, checked: v.id === voice.id }))}
              trigger={
                <button type="button" aria-label={`Voice: ${voice.name}`} className={cn(ghostBtn, "shrink-0 gap-1 px-1.5")}>
                  <span className="max-w-16 truncate">{voice.name}</span>
                  <Svg className="size-3">
                    <path d="m4 6 4 4 4-4" />
                  </Svg>
                </button>
              }
            />}
            <Tooltip content="Stop listening" description="Esc">
              <button type="button" aria-label="Stop listening" onClick={close} className={cn(ghostBtn, "w-8 shrink-0 justify-center px-0")}>
                <Svg>
                  <path d="m4.5 4.5 7 7m0-7-7 7" />
                </Svg>
              </button>
            </Tooltip>
          </div>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </section>
  );
}

function ThumbDot({ thumbRef, active }: { thumbRef: RefObject<HTMLDivElement | null>; active: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/2 h-3 -translate-y-1/2">
      <div ref={thumbRef} className="relative h-3 w-full" style={{ transform: "translateX(0)" }}>
        <div className={cn("absolute top-0 -left-1.5 size-3 scale-0 rounded-full bg-foreground shadow-sm transition-transform group-hover/bar:scale-100 group-focus-visible/bar:scale-100 motion-reduce:transition-none", active && "scale-100")} />
      </div>
    </div>
  );
}

export default SpeechPlayer;

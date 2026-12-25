"use client";

/**
 * VoiceRecorder: a thread of voice notes with a composer that records real audio. The microphone is asked for only
 * when the record button is pressed; while recording, a bar shows the level as it comes in with a timer, and stopping
 * leads to a review where the take can be played, scrubbed, sent or thrown away. Sent notes join the thread as
 * bubbles that play and scrub the same way. A refused or missing microphone leaves a sentence and a way to try again.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useAnalyser, useMicrophone, readLevel } from "@/components/ui/some-uiux/live-waveform/live-waveform";

export interface VoiceNote {
  id: string;
  /** The audio: a URL, or a loader that resolves to one the first time the note is played. */
  src: string | (() => Promise<string>);
  /** Length in seconds. */
  duration: number;
  /** Bar heights 0..1, any count; they are resampled to fit. */
  peaks: number[];
  /** Name of the sender for notes from someone else; leave out for your own. */
  from?: string;
  /** Small line under the bubble, such as the time it was sent. */
  meta?: string;
}

export interface VoiceRecorderProps {
  defaultNotes?: VoiceNote[];
  /** Each sent take, with its recorded audio. The bubble plays from an object URL until you replace the note. */
  onSend?: (note: VoiceNote, audio: Blob) => void;
  /** A take was thrown away (the bin button or Escape). */
  onDiscard?: () => void;
  /** Recording stops by itself after this many seconds and goes to review. */
  maxSeconds?: number;
  /** Heading of the thread. */
  title?: string;
  subtitle?: string;
  /** Line beside the record button while idle. */
  hint?: string;
  /** Meta line under notes you send. */
  sentMeta?: string;
  /** What assistive tech calls the section. */
  label?: string;
  className?: string;
}

type Phase = "idle" | "asking" | "recording" | "review";

const BARS = 36;
/** Rejection for a load that a newer source or an unmount made pointless. */
const STALE = new Error("stale audio source");
const SAMPLE_MS = 80;
const fmt = (s: number) => {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

/** Resample peaks to `n` bars by taking the loudest value in each window. */
function fit(peaks: number[], n: number) {
  if (!peaks.length) return Array.from({ length: n }, () => 0);
  return Array.from({ length: n }, (_, i) => {
    const a = Math.floor((i * peaks.length) / n);
    const b = Math.max(a + 1, Math.floor(((i + 1) * peaks.length) / n));
    let m = 0;
    for (let k = a; k < b; k++) m = Math.max(m, peaks[k] ?? 0);
    return m;
  });
}

function Icon({ d, className, fill }: { d: string; className?: string; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-4", className)} fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const MIC = "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM6 11a6 6 0 0 0 12 0M12 17v4";
const STOP = "M7 7h10v10H7z";
const PLAY = "M8 5.5v13l11-6.5z";
const PAUSE = "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z";
const SEND = "M5 12h13M12 5l7 7-7 7";
const BIN = "M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12";

/** Bars of a waveform with the played part filled, as a slider you can click, drag or step. */
function Scrubber({ peaks, progress, duration, onSeek, label, tone, className }: { peaks: number[]; progress: number; duration: number; onSeek: (seconds: number) => void; label: string; tone: "own" | "other" | "draft"; className?: string }) {
  const bars = fit(peaks, BARS);
  const dragging = useRef<number | null>(null);
  const seekAt = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    onSeek(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * duration);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const now = progress * duration;
    const map: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
    if (e.key in map) onSeek(Math.min(duration, Math.max(0, now + (map[e.key] ?? 0))));
    else if (e.key === "Home") onSeek(0);
    else if (e.key === "End") onSeek(duration);
    else return;
    e.preventDefault();
  };
  return (
    // Time runs left to right in every writing direction, for the pointer and for the bars.
    <div
      role="slider"
      dir="ltr"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(progress * duration)}
      aria-valuetext={`${fmt(progress * duration)} of ${fmt(duration)}`}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        dragging.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        seekAt(e);
      }}
      onPointerMove={(e) => dragging.current === e.pointerId && seekAt(e)}
      onPointerUp={(e) => {
        if (dragging.current === e.pointerId) dragging.current = null;
      }}
      onPointerCancel={() => (dragging.current = null)}
      className={cn("flex h-8 min-w-0 flex-1 cursor-pointer touch-pan-y items-center gap-[2px] rounded-md", focusRing, className)}
    >
      {bars.map((v, i) => {
        const played = (i + 0.5) / BARS <= progress;
        return (
          <span
            key={i}
            aria-hidden="true"
            style={{ height: `${Math.max(12, Math.round(v * 100))}%` }}
            className={cn(
              "min-w-[1.5px] flex-1 rounded-full transition-colors duration-100 motion-reduce:transition-none",
              tone === "own" ? (played ? "bg-primary-foreground" : "bg-primary-foreground/40") : played ? "bg-foreground" : "bg-muted-foreground/45",
            )}
          />
        );
      })}
    </div>
  );
}

/** One playable note: a play button, the scrubber and the time. Only one note plays at a time (see `playing`). */
function useNotePlayer(note: { id: string; src: VoiceNote["src"]; duration: number }, playing: string | null, setPlaying: (id: string | null) => void) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const raf = useRef(0);
  const isPlaying = playing === note.id;
  const { src, duration } = note;

  // A new source (the next take in review) starts from the top with a fresh element.
  const [seenSrc, setSeenSrc] = useState(() => src);
  if (seenSrc !== src) {
    setSeenSrc(() => src);
    setProgress(0);
    setFailed(false);
  }
  const pending = useRef<Promise<HTMLAudioElement> | null>(null);
  useEffect(() => {
    return () => {
      audio.current?.pause();
      audio.current = null;
      pending.current = null;
    };
  }, [src]);

  // One element per source: a seek and a play that both start loading share the same load, so no second element can
  // play out of reach of pause.
  const ensure = useCallback((): Promise<HTMLAudioElement> => {
    if (audio.current) return Promise.resolve(audio.current);
    if (pending.current) return pending.current;
    // `pending` is cleared when the source changes or the hook unmounts, which makes this load stale.
    const load = async () => {
      const url = await (typeof src === "string" ? src : src());
      if (pending.current !== job) throw STALE;
      const el = new Audio(url);
      el.preload = "auto";
      el.addEventListener("ended", () => {
        setPlaying(null);
        setProgress(1);
      });
      audio.current = el;
      pending.current = null;
      return el;
    };
    const job = load();
    pending.current = job;
    return job;
  }, [src, setPlaying]);

  useEffect(() => {
    const el = audio.current;
    if (!isPlaying) {
      el?.pause();
      cancelAnimationFrame(raf.current);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        setLoading(true);
        const a = await ensure();
        if (cancelled) return;
        if (a.ended || a.currentTime >= (a.duration || duration) - 0.05) a.currentTime = 0;
        await a.play();
        setLoading(false);
        const tick = () => {
          setProgress(Math.min(1, a.currentTime / (Number.isFinite(a.duration) && a.duration > 0 ? a.duration : duration)));
          raf.current = requestAnimationFrame(tick);
        };
        raf.current = requestAnimationFrame(tick);
      } catch (err) {
        if (cancelled || err === STALE) return;
        setLoading(false);
        setFailed(true);
        setPlaying(null);
      }
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf.current);
    };
  }, [isPlaying, ensure, duration, setPlaying]);

  useEffect(
    () => () => {
      audio.current?.pause();
      cancelAnimationFrame(raf.current);
    },
    [],
  );

  const seek = async (seconds: number) => {
    setProgress(duration ? seconds / duration : 0);
    try {
      const a = await ensure();
      a.currentTime = seconds;
    } catch (err) {
      if (err !== STALE) setFailed(true);
    }
  };
  return { progress, isPlaying, loading: loading && isPlaying, failed, toggle: () => !failed && setPlaying(isPlaying ? null : note.id), seek };
}

function Bubble({ note, playing, setPlaying }: { note: VoiceNote; playing: string | null; setPlaying: (id: string | null) => void }) {
  const p = useNotePlayer(note, playing, setPlaying);
  const own = !note.from;
  const who = note.from ?? "you";
  return (
    <li className={cn("flex max-w-full flex-col gap-1", own ? "items-end" : "items-start")}>
      {!own && <span className="px-1 text-xs font-medium text-muted-foreground">{note.from}</span>}
      <div className={cn("flex w-[min(17rem,100%)] items-center gap-2.5 rounded-full py-1.5 pr-3.5 pl-1.5", own ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
        <button
          type="button"
          onClick={p.toggle}
          aria-disabled={p.failed || undefined}
          aria-label={p.failed ? `Voice note from ${who} could not be played` : `${p.isPlaying ? "Pause" : "Play"} voice note from ${who}, ${fmt(note.duration)}`}
          className={cn("grid size-8 shrink-0 place-items-center rounded-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50", own ? "bg-primary-foreground text-primary" : "bg-foreground text-background", focusRing)}
        >
          <Icon d={p.isPlaying ? PAUSE : PLAY} fill className={cn("size-3.5", p.loading && "animate-pulse motion-reduce:animate-none")} />
        </button>
        <Scrubber peaks={note.peaks} progress={p.progress} duration={note.duration} onSeek={p.seek} label={`Position in voice note from ${who}`} tone={own ? "own" : "other"} />
        <span aria-hidden="true" className={cn("w-9 shrink-0 text-right text-xs tabular-nums", own ? "text-primary-foreground/80" : "text-muted-foreground")}>
          {fmt(p.isPlaying || p.progress > 0 ? p.progress * note.duration : note.duration)}
        </span>
      </div>
      {note.meta && <span className="px-1 text-[11px] text-muted-foreground">{note.meta}</span>}
    </li>
  );
}

export function VoiceRecorder({
  defaultNotes = [],
  onSend,
  onDiscard,
  maxSeconds = 90,
  title,
  subtitle,
  hint = "Press the mic and say what you need",
  sentMeta = "Sent",
  label = "Voice notes",
  className,
}: VoiceRecorderProps) {
  const [notes, setNotes] = useState<VoiceNote[]>(defaultNotes);
  const [phase, setPhase] = useState<Phase>("idle");
  const [playing, setPlaying] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [livePeaks, setLivePeaks] = useState<number[]>([]);
  const [take, setTake] = useState<{ url: string; blob: Blob; duration: number; peaks: number[] } | null>(null);
  const [announce, setAnnounce] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const mic = useMicrophone();
  const recordingStream = phase === "recording" ? mic.stream : null;
  const analyser = useAnalyser(recordingStream);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const peaks = useRef<number[]>([]);
  const startedAt = useRef(0);
  const urls = useRef<string[]>([]);
  const micBtn = useRef<HTMLButtonElement>(null);
  const stopBtn = useRef<HTMLButtonElement>(null);
  const sendBtn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const focusNext = useRef<"mic" | "stop" | "send" | null>(null);
  const listId = useId();
  const draftId = `${listId}-draft`;
  const player = useNotePlayer({ id: draftId, src: take?.url ?? "", duration: take?.duration ?? 0 }, playing, setPlaying);

  // Focus follows the flow: record → stop, stop → send, send or discard → record.
  useLayoutEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    (target === "mic" ? micBtn : target === "stop" ? stopBtn : sendBtn).current?.focus();
  }, [phase]);

  // Level sampling while recording: one reading every SAMPLE_MS into the take's peaks.
  useEffect(() => {
    if (phase !== "recording" || !analyser) return;
    const id = window.setInterval(() => {
      peaks.current.push(Math.min(1, readLevel(analyser, 1.3)));
      setLivePeaks(peaks.current.slice(-BARS));
    }, SAMPLE_MS);
    return () => window.clearInterval(id);
  }, [phase, analyser]);

  const finish = useCallback(() => {
    const rec = recorder.current;
    if (rec && rec.state !== "inactive") rec.stop();
  }, []);

  // Timer and the automatic stop.
  useEffect(() => {
    if (phase !== "recording") return;
    const id = window.setInterval(() => {
      const s = (performance.now() - startedAt.current) / 1000;
      setElapsed(s);
      if (s >= maxSeconds) finish();
    }, 200);
    return () => window.clearInterval(id);
  }, [phase, maxSeconds, finish]);

  // Release everything on unmount: the recorder, the microphone and every object URL made here.
  useEffect(() => {
    const made = urls.current;
    return () => {
      const rec = recorder.current;
      if (rec && rec.state !== "inactive") {
        rec.onstop = null;
        rec.stop();
      }
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const record = async () => {
    if (phase !== "idle") return;
    setProblem(null);
    setPlaying(null);
    if (typeof MediaRecorder === "undefined") {
      setProblem("Recording is not supported in this browser.");
      setAnnounce("Recording is not supported in this browser.");
      return;
    }
    setPhase("asking");
    setAnnounce("Asking for the microphone");
    const res = await mic.start();
    if (!res.stream) {
      setPhase("idle");
      const msg = res.error ?? "The microphone could not be opened.";
      setProblem(msg);
      setAnnounce(msg);
      return;
    }
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(res.stream);
    } catch {
      mic.stop();
      setPhase("idle");
      setProblem("Recording could not start.");
      setAnnounce("Recording could not start.");
      return;
    }
    chunks.current = [];
    peaks.current = [];
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.current.push(e.data);
    rec.onstop = () => {
      const duration = Math.max(0.5, (performance.now() - startedAt.current) / 1000);
      mic.stop();
      const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
      const url = URL.createObjectURL(blob);
      urls.current.push(url);
      setTake({ url, blob, duration, peaks: peaks.current.length ? peaks.current.slice() : [0] });
      focusNext.current = "send";
      setPhase("review");
      setAnnounce(`Recorded ${fmt(duration)}. Play it back, send it or discard it.`);
    };
    recorder.current = rec;
    startedAt.current = performance.now();
    setElapsed(0);
    setLivePeaks([]);
    rec.start(250);
    focusNext.current = "stop";
    setPhase("recording");
    setAnnounce("Recording. Press stop when you are done.");
  };

  const discard = () => {
    if (phase === "recording") {
      const rec = recorder.current;
      if (rec) {
        rec.onstop = null;
        if (rec.state !== "inactive") rec.stop();
      }
      mic.stop();
    }
    if (take) URL.revokeObjectURL(take.url);
    setTake(null);
    setPlaying(null);
    focusNext.current = "mic";
    setPhase("idle");
    setAnnounce("Voice note discarded");
    onDiscard?.();
  };

  const send = () => {
    if (!take) return;
    const note: VoiceNote = { id: `${listId}-${notes.length}-${Math.round(take.duration * 1000)}`, src: take.url, duration: take.duration, peaks: take.peaks, meta: sentMeta };
    setPlaying(null);
    setNotes((n) => [...n, note]);
    onSend?.(note, take.blob);
    setTake(null);
    focusNext.current = "mic";
    setPhase("idle");
    setAnnounce(`Voice note sent, ${fmt(take.duration)}`);
  };

  // The thread keeps its newest note in view.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [notes.length]);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && (phase === "recording" || phase === "review")) {
      e.preventDefault();
      discard();
    }
  };

  const live = fit(livePeaks.length < BARS ? [...Array.from({ length: BARS - livePeaks.length }, () => 0), ...livePeaks] : livePeaks, BARS);
  const roundBtn = "grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-150 motion-reduce:transition-none";

  return (
    <section aria-label={label} onKeyDown={onKeyDown} className={cn("flex w-full max-w-md flex-col rounded-2xl border border-border bg-card text-card-foreground shadow-sm", className)}>
      {(title || subtitle) && (
        <header className="border-b border-border px-4 py-3">
          {title && <p className="text-sm font-semibold">{title}</p>}
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </header>
      )}
      <ol ref={list} aria-label="Messages" className="flex max-h-80 min-h-32 flex-col gap-3 overflow-y-auto px-4 py-4">
        {notes.map((n) => (
          <Bubble key={n.id} note={n} playing={playing} setPlaying={setPlaying} />
        ))}
        {notes.length === 0 && <li className="m-auto text-sm text-muted-foreground">No voice notes yet</li>}
      </ol>

      <div className="flex min-h-16 items-center gap-2 border-t border-border px-3 py-3">
        {phase === "recording" || phase === "review" ? (
          <button type="button" onClick={discard} aria-label="Discard voice note" className={cn(roundBtn, "text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
            <Icon d={BIN} />
          </button>
        ) : null}

        {phase === "idle" || phase === "asking" ? (
          <p className={cn("min-w-0 flex-1 px-1 text-sm", problem ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>{problem ?? (phase === "asking" ? "Waiting for the microphone…" : hint)}</p>
        ) : phase === "recording" ? (
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-red-500 animate-pulse motion-reduce:animate-none" />
            <div aria-hidden="true" className="flex h-8 min-w-0 flex-1 items-center gap-[2px]">
              {live.map((v, i) => (
                <span key={i} style={{ height: `${Math.max(10, Math.round(v * 100))}%` }} className="min-w-[1.5px] flex-1 rounded-full bg-foreground/70" />
              ))}
            </div>
            <span aria-hidden="true" className="w-9 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
              {fmt(elapsed)}
            </span>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button type="button" onClick={player.toggle} aria-label={`${player.isPlaying ? "Pause" : "Play"} your recording, ${fmt(take?.duration ?? 0)}`} className={cn(roundBtn, "size-8 bg-muted text-foreground hover:bg-muted/70", focusRing)}>
              <Icon d={player.isPlaying ? PAUSE : PLAY} fill className="size-3.5" />
            </button>
            <Scrubber peaks={take?.peaks ?? []} progress={player.progress} duration={take?.duration ?? 0} onSeek={player.seek} label="Position in your recording" tone="draft" />
            <span aria-hidden="true" className="w-9 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
              {fmt(player.isPlaying || player.progress > 0 ? player.progress * (take?.duration ?? 0) : (take?.duration ?? 0))}
            </span>
          </div>
        )}

        {phase === "recording" ? (
          <button ref={stopBtn} type="button" onClick={finish} aria-label="Stop recording" className={cn(roundBtn, "bg-red-600 text-white hover:bg-red-600/90 dark:bg-red-500", focusRing)}>
            <Icon d={STOP} fill className="size-3.5" />
          </button>
        ) : phase === "review" ? (
          <button ref={sendBtn} type="button" onClick={send} aria-label={`Send voice note, ${fmt(take?.duration ?? 0)}`} className={cn(roundBtn, "bg-primary text-primary-foreground hover:bg-primary/90", focusRing)}>
            <Icon d={SEND} />
          </button>
        ) : (
          <button
            ref={micBtn}
            type="button"
            onClick={record}
            aria-busy={phase === "asking" || undefined}
            aria-label={problem ? "Try recording again" : "Record a voice note"}
            className={cn(roundBtn, "bg-primary text-primary-foreground hover:bg-primary/90", phase === "asking" && "animate-pulse motion-reduce:animate-none", focusRing)}
          >
            <Icon d={MIC} />
          </button>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

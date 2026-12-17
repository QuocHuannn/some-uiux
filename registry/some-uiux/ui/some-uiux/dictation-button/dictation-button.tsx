"use client";
/** @registry name="dictation-button" type="ui" title="Dictation Button" description="Voice input for a text field: the mic opens into a recording pill with a live waveform, a timer, discard and done; words appear in the field as you speak, lighter until the source commits to them." */
/* Dictation Button: speech to text for a field. Pressing the mic opens a recording pill (discard, a live waveform, the
   time, done) in its place; your words appear in the field as you speak, lighter while the source may still change them, until they
   settle, and done adds them. The microphone is only asked for on that press; a refusal leaves a plain way to retry.
   useDictationState is the state machine, DictationButton the control, DictationComposer a small composer around both. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { DictationError, type DictationErrorCode, type DictationSource, type DictationSession, type DictationTranscript } from "./dictation-sources";

export { DictationError, browserSpeechAvailable, browserSpeechSource, scriptedSpeechSource } from "./dictation-sources";
export type { DictationErrorCode, DictationHandlers, DictationPhrase, DictationSource, DictationSession, DictationTranscript } from "./dictation-sources";

export type DictationStatus = "idle" | "starting" | "listening" | "finishing" | "blocked" | "failed";

export interface DictationStateOptions {
  source: DictationSource;
  /** A take ends by itself after this many seconds (0: never). */
  maxSeconds?: number;
  /** Live words of the current take. */
  onWords?: (transcript: DictationTranscript) => void;
  /** The settled words of a take that was finished, not discarded. */
  onInsert?: (text: string) => void;
  /** A take was discarded. */
  onDiscard?: () => void;
  onStateChange?: (status: DictationStatus, error?: DictationErrorCode) => void;
}

export interface Dictation {
  status: DictationStatus;
  transcript: DictationTranscript;
  error: DictationErrorCode | null;
  /** Input level 0–1, updated outside React for per-frame drawing. */
  levelRef: RefObject<number>;
  /** performance.now() when listening began. */
  startedAtRef: RefObject<number>;
  start: () => void;
  finish: () => void;
  cancel: () => void;
  /** Close a blocked or failed state. */
  dismiss: () => void;
}

const EMPTY: DictationTranscript = { settled: "", guess: "" };
const joined = (t: DictationTranscript) => `${t.settled} ${t.guess}`.trim();

/** The dictation state machine: idle → starting → listening → finishing → idle, or blocked / failed. */
export function useDictationState({ source, maxSeconds = 90, onWords, onInsert, onDiscard, onStateChange }: DictationStateOptions): Dictation {
  const [status, setStatusState] = useState<DictationStatus>("idle");
  const [transcript, setTranscript] = useState<DictationTranscript>(EMPTY);
  const [error, setError] = useState<DictationErrorCode | null>(null);
  const levelRef = useRef(0);
  const startedAtRef = useRef(0);
  const ctl = useRef<AbortController | null>(null);
  const session = useRef<DictationSession | null>(null);
  const live = useRef<DictationTranscript>(EMPTY);
  const limit = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const statusRef = useRef<DictationStatus>("idle");
  const cb = useRef({ onWords, onInsert, onDiscard, onStateChange, source, maxSeconds });
  useEffect(() => {
    cb.current = { onWords, onInsert, onDiscard, onStateChange, source, maxSeconds };
  });

  const setStatus = (s: DictationStatus, code?: DictationErrorCode) => {
    statusRef.current = s;
    setStatusState(s);
    cb.current.onStateChange?.(s, code);
  };
  const reset = () => {
    clearTimeout(limit.current);
    ctl.current?.abort();
    ctl.current = null;
    session.current = null;
    live.current = EMPTY;
    levelRef.current = 0;
    setTranscript(EMPTY);
  };
  const fail = (code: DictationErrorCode) => {
    reset();
    setError(code);
    setStatus(code === "not-allowed" ? "blocked" : "failed", code);
  };

  const finishRef = useRef<() => void>(() => {});
  const start = () => {
    if (statusRef.current === "starting" || statusRef.current === "listening" || statusRef.current === "finishing") return;
    reset();
    setError(null);
    const c = new AbortController();
    ctl.current = c;
    setStatus("starting");
    cb.current
      .source(
        {
          onWords: (t) => {
            if (c.signal.aborted) return;
            live.current = t;
            setTranscript(t);
            cb.current.onWords?.(t);
          },
          onVolume: (l) => {
            if (!c.signal.aborted) levelRef.current = l;
          },
          onFail: (code) => {
            if (!c.signal.aborted) fail(code);
          },
          // The service stopped by itself: keep what was heard, as if Done was pressed.
          onEnd: () => {
            if (!c.signal.aborted) finishRef.current();
          },
        },
        c.signal,
      )
      .then(
        (s) => {
          if (c.signal.aborted) return;
          session.current = s;
          startedAtRef.current = performance.now();
          setStatus("listening");
          const max = cb.current.maxSeconds;
          if (max > 0) limit.current = setTimeout(() => finishRef.current(), max * 1000);
        },
        (e: unknown) => {
          if (c.signal.aborted) return;
          fail(e instanceof DictationError ? e.code : "unknown");
        },
      );
  };

  const cancel = () => {
    if (statusRef.current === "idle") return;
    const had = statusRef.current !== "blocked" && statusRef.current !== "failed";
    reset();
    setError(null);
    setStatus("idle");
    if (had) cb.current.onDiscard?.();
  };

  const finish = () => {
    if (statusRef.current === "starting") return cancel();
    if (statusRef.current !== "listening") return;
    const s = session.current;
    const c = ctl.current;
    clearTimeout(limit.current);
    setStatus("finishing");
    const heard = joined(live.current);
    (s ? s.stop() : Promise.resolve(heard)).then(
      (text) => {
        if (c?.signal.aborted) return;
        const out = (text || heard).trim();
        reset();
        setStatus("idle");
        if (out) cb.current.onInsert?.(out);
      },
      () => {
        if (c?.signal.aborted) return;
        reset();
        setStatus("idle");
        if (heard) cb.current.onInsert?.(heard);
      },
    );
  };
  useEffect(() => {
    finishRef.current = finish;
  });

  const dismiss = () => {
    if (statusRef.current !== "blocked" && statusRef.current !== "failed") return;
    setError(null);
    setStatus("idle");
  };

  useEffect(
    () => () => {
      clearTimeout(limit.current);
      ctl.current?.abort();
    },
    [],
  );

  return { status, transcript, error, levelRef, startedAtRef, start, finish, cancel, dismiss };
}

/** Short words for each failure, for a status line or a tooltip. */
export const DICTATION_ERROR_TEXT: Record<DictationErrorCode, { short: string; help: string }> = {
  "not-allowed": { short: "Mic access off", help: "Allow the microphone for this site from the icon in the address bar, then press Retry." },
  "no-microphone": { short: "No microphone found", help: "Plug in or switch on a microphone, then press Retry." },
  unsupported: { short: "No speech input here", help: "This browser has no speech recognition. Type instead, or try another browser." },
  "no-speech": { short: "Nothing heard", help: "Nothing was heard. Press Retry and speak a little closer to the microphone." },
  network: { short: "Speech service down", help: "The connection to the speech service dropped. Press Retry." },
  unknown: { short: "Dictation stopped", help: "Something went wrong while listening. Press Retry." },
};

const CSS = `
.su-dict-pill { animation: su-dictation-open 240ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
.su-dict-face { animation: su-dictation-face 160ms ease-out 40ms backwards; }
@media (prefers-reduced-motion: reduce) { .su-dict-pill, .su-dict-face { animation: none; } }
`;

const Svg = ({ children, className }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4 shrink-0", className)}>
    {children}
  </svg>
);
const MicIcon = () => (
  <Svg>
    <rect x="5.75" y="1.75" width="4.5" height="8" rx="2.25" />
    <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.25" />
  </Svg>
);
const MicOffIcon = () => (
  <Svg>
    <path d="M10.25 6.5V4a2.25 2.25 0 0 0-4.2-1.13M5.75 6.5v1.25a2.25 2.25 0 0 0 3.4 1.93M3.5 7.5a4.5 4.5 0 0 0 7.1 3.67M12.5 7.5c0 .5-.08 1-.23 1.45M8 12v2.25M2.5 2.5l11 11" />
  </Svg>
);

const roundBtn = cn("grid size-7 shrink-0 place-items-center rounded-full transition-colors aria-disabled:cursor-default", focusRing);

function Waveform({ dictation, active }: { dictation: Dictation; active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const timer = useRef<HTMLSpanElement>(null);
  const activeRef = useRef(active);
  const kick = useRef<() => void>(() => {});
  useEffect(() => {
    activeRef.current = active;
    if (active) kick.current();
  }, [active]);
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const reduced = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();
    let sampleAt = 0;
    let shownSecond = -1;
    let visible = true;
    let hist: number[] = [];
    let bars: number[] = [];
    let color = "currentColor";
    let w = 0;
    let h = 0;
    const BAR = 2;
    const GAP = 3;
    const measure = () => {
      const r = cv.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(1, Math.floor((w + GAP) / (BAR + GAP)));
      hist = Array.from({ length: n }, (_, i) => hist[hist.length - n + i] ?? 0);
      bars = Array.from({ length: n }, (_, i) => bars[bars.length - n + i] ?? 0);
      color = getComputedStyle(cv).color;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(cv);
    const io = new IntersectionObserver((e) => {
      visible = e.some((x) => x.isIntersecting);
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(cv);
    function frame(now: number) {
      raf = 0;
      const dt = Math.min(64, now - last);
      last = now;
      const on = activeRef.current;
      const level = on ? dictation.levelRef.current : 0;
      if (reduced) {
        // Still bars: one shape that breathes with the voice, nothing travels.
        for (let i = 0; i < bars.length; i++) bars[i] = level * (0.55 + 0.45 * Math.abs(Math.sin((i + 1) * 1.7)));
      } else {
        sampleAt += dt;
        if (sampleAt >= 75) {
          sampleAt = 0;
          hist.push(level);
          hist.shift();
        }
        const k = 1 - Math.pow(0.78, dt / 16.7);
        for (let i = 0; i < bars.length; i++) bars[i]! += ((hist[i] ?? 0) - bars[i]!) * k;
      }
      const ctx = cv!.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = color;
        const total = bars.length * (BAR + GAP) - GAP;
        const x0 = w - total;
        for (let i = 0; i < bars.length; i++) {
          const bh = Math.max(BAR, Math.min(h, (bars[i] ?? 0) * h * 1.15));
          const x = x0 + i * (BAR + GAP);
          ctx.beginPath();
          ctx.roundRect(x, (h - bh) / 2, BAR, bh, BAR / 2);
          ctx.fill();
        }
      }
      if (on && timer.current) {
        const s = Math.floor((now - dictation.startedAtRef.current) / 1000);
        if (s !== shownSecond && s >= 0) {
          shownSecond = s;
          timer.current.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
        }
      }
      // Keep drawing while listening; after it ends, until the bars have settled into dots.
      const moving = on || bars.some((b) => b > 0.01);
      if (moving && visible) raf = requestAnimationFrame(frame);
    }
    kick.current = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      kick.current = () => {};
      ro.disconnect();
      io.disconnect();
    };
  }, [dictation.levelRef, dictation.startedAtRef]);
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="h-5 min-w-0 flex-1 text-foreground/70" />
      <span ref={timer} role="timer" aria-label="Recording time" className="w-9 shrink-0 text-right text-[12px] tabular-nums text-muted-foreground">
        0:00
      </span>
    </>
  );
}

export interface DictationButtonProps {
  /** Speech source. */
  source: DictationSource;
  /** A state machine from useDictationState to share with your field; leave out and the button keeps its own. */
  dictation?: Dictation;
  onWords?: (transcript: DictationTranscript) => void;
  onInsert?: (text: string) => void;
  onDiscard?: () => void;
  onStateChange?: (status: DictationStatus, error?: DictationErrorCode) => void;
  maxSeconds?: number;
  /** Where focus goes after Done; defaults to the mic. */
  returnFocus?: () => HTMLElement | null | undefined;
  /** What the mic is called, for its tooltip and for screen readers. */
  label?: string;
  /** The source is a stand-in: the announcement says no microphone is used. */
  simulated?: boolean;
  disabled?: boolean;
  className?: string;
}

/** The mic and its recording pill, for a field you already have. */
export function DictationButton({ source, dictation: shared, onWords, onInsert, onDiscard, onStateChange, maxSeconds, returnFocus, label = "Speak to type", simulated, disabled, className }: DictationButtonProps) {
  const [said, setSaid] = useState("");
  const own = useDictationState({
    source,
    maxSeconds,
    onWords,
    onInsert: (text) => {
      onInsert?.(text);
      setSaid(`Added ${text.split(/\s+/).length} words.`);
    },
    onDiscard,
    onStateChange,
  });
  const d = shared ?? own;
  // One announcement per state change, worked out while rendering (never per word).
  const [heard, setHeard] = useState(d.status);
  if (heard !== d.status) {
    setHeard(d.status);
    const s = d.status;
    const text = DICTATION_ERROR_TEXT[d.error ?? "unknown"];
    setSaid(
      s === "starting"
        ? simulated
          ? "Starting dictation. This demo is scripted; no microphone is used."
          : "Starting dictation. Your browser may ask for the microphone."
        : s === "listening"
          ? "Listening. Press Enter to add the text, Escape to discard it."
          : s === "finishing"
            ? "Finishing the text."
            : s === "blocked" || s === "failed"
              ? `${text.short}. ${text.help}`
              : heard === "starting" || heard === "listening"
                ? "Dictation discarded."
                : said,
    );
  }
  const root = useRef<HTMLDivElement>(null);
  const want = useRef<"done" | "mic" | "retry" | "return" | null>(null);
  const prev = useRef<DictationStatus>(d.status);

  // Focus follows the action: mic → Done, Done → the field (or the mic), discard → mic, a refusal → Retry.
  useLayoutEffect(() => {
    const was = prev.current;
    prev.current = d.status;
    if (was === d.status) return;
    const inside = !!root.current?.contains(document.activeElement) || document.activeElement === document.body;
    let target = want.current;
    want.current = null;
    if (!target && inside) target = d.status === "blocked" || d.status === "failed" ? "retry" : d.status === "idle" ? (was === "finishing" ? "return" : "mic") : "done";
    if (!target) return;
    if (target === "return") {
      const el = returnFocus?.();
      if (el) {
        el.focus();
        // Land after the words that were just added.
        if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) el.setSelectionRange(el.value.length, el.value.length);
        return;
      }
      target = "mic";
    }
    root.current?.querySelector<HTMLElement>(`[data-dict="${target}"]`)?.focus();
  }, [d.status, returnFocus]);

  const active = d.status === "starting" || d.status === "listening" || d.status === "finishing";
  const problem = d.status === "blocked" || d.status === "failed";
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && (active || problem)) {
      e.preventDefault();
      e.stopPropagation();
      want.current = "mic";
      if (problem) d.dismiss();
      else d.cancel();
    }
  };

  return (
    <div ref={root} onKeyDown={onKeyDown} className={cn("inline-flex h-9 shrink-0 items-center justify-end", className)}>
      <MotionStyle />
      <style href="su-dictation-button" precedence="default">
        {CSS}
      </style>
      {active ? (
        <div role="group" aria-label="Dictation" className="su-dict-pill flex h-9 w-[200px] items-center gap-2 rounded-full bg-muted p-1 pl-1">
          <Tooltip content="Discard" description="Esc">
            <button
              type="button"
              data-dict="discard"
              aria-label="Discard dictation"
              onClick={() => {
                want.current = "mic";
                d.cancel();
              }}
              className={cn(roundBtn, "text-muted-foreground hover:bg-foreground/8 hover:text-foreground")}
            >
              <Svg>
                <path d="m4.5 4.5 7 7m0-7-7 7" />
              </Svg>
            </button>
          </Tooltip>
          <Waveform dictation={d} active={d.status === "listening"} />
          <Tooltip content={d.status === "listening" ? "Add the text" : d.status === "finishing" ? "Finishing" : "Starting"} description={d.status === "listening" ? "Enter" : undefined}>
          <button
            type="button"
            data-dict="done"
            aria-label={d.status === "listening" ? "Done, add the text" : d.status === "finishing" ? "Finishing the text" : "Starting the microphone"}
            aria-disabled={d.status !== "listening" || undefined}
            onClick={() => d.status === "listening" && d.finish()}
            className={cn(roundBtn, "bg-primary text-primary-foreground")}
          >
            {d.status === "listening" ? (
              <Svg className="size-3.5">
                <path d="M3.5 8.5l3 3 6-7" />
              </Svg>
            ) : (
              <Svg className="size-3.5 motion-safe:animate-spin">
                <path d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5" />
              </Svg>
            )}
          </button>
          </Tooltip>
        </div>
      ) : problem ? (
        <div role="group" aria-label="Dictation problem" className="su-dict-pill flex h-9 max-w-[248px] min-w-0 items-center gap-1.5 rounded-full bg-muted py-1 pr-1 pl-2.5">
          <span className="text-destructive">{d.status === "blocked" ? <MicOffIcon /> : <Svg><circle cx="8" cy="8" r="6" /><path d="M8 4.75v3.75M8 11h.01" /></Svg>}</span>
          <span className="su-dict-face min-w-0 truncate text-[12px] font-medium">{DICTATION_ERROR_TEXT[d.error ?? "unknown"].short}</span>
          {d.error !== "unsupported" && (
            <button type="button" data-dict="retry" onClick={() => d.start()} className={cn("h-7 shrink-0 rounded-full bg-background px-2.5 text-[12px] font-medium shadow-[0_0_0_1px_var(--border)] hover:bg-background/70", focusRing)}>
              Retry
            </button>
          )}
          <button
            type="button"
            data-dict={d.error === "unsupported" ? "retry" : "close"}
            aria-label="Close"
            onClick={() => {
              want.current = "mic";
              d.dismiss();
            }}
            className={cn(roundBtn, "text-muted-foreground hover:bg-foreground/8 hover:text-foreground")}
          >
            <Svg>
              <path d="m4.5 4.5 7 7m0-7-7 7" />
            </Svg>
          </button>
        </div>
      ) : (
        <Tooltip content={label}>
        <button
          type="button"
          data-dict="mic"
          aria-label={label}
          disabled={disabled}
          onClick={() => {
            want.current = "done";
            d.start();
          }}
          className={cn("su-dict-face grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50", focusRing)}
        >
          <MicIcon />
        </button>
        </Tooltip>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

export interface DictationComposerProps {
  source: DictationSource;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Sends the message; return a promise to show a spinner until it settles. Without it, sending is simulated. */
  onSend?: (text: string) => void | Promise<unknown>;
  /** The source is a stand-in: announcements say no microphone is used. */
  simulated?: boolean;
  placeholder?: string;
  maxSeconds?: number;
  onStateChange?: (status: DictationStatus, error?: DictationErrorCode) => void;
  disabled?: boolean;
  "aria-label"?: string;
  className?: string;
}

/** A small composer with dictation: the field, a status line, the mic and send. */
export function DictationComposer({ source, value: valueProp, defaultValue = "", onValueChange, onSend, simulated, placeholder = "Write a message, or dictate it", maxSeconds, onStateChange, disabled, "aria-label": ariaLabel = "Message", className }: DictationComposerProps) {
  const uid = useId();
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const setValue = (v: string) => {
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v);
  };
  const field = useRef<HTMLTextAreaElement>(null);
  const [said, setSaid] = useState("");
  const say = (m: string) => {
    setSaid("");
    requestAnimationFrame(() => setSaid(m));
  };
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const sentTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(sentTimer.current), []);

  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  });
  const d = useDictationState({
    source,
    maxSeconds,
    onStateChange,
    onInsert: (text) => {
      const base = valueRef.current;
      setValue(base ? `${base.replace(/\s+$/, "")} ${text}` : text);
      say(`Added ${text.split(/\s+/).length} words.`);
    },
  });

  // The field grows with its text up to six lines, then scrolls.
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 6 * 24 + 4)}px`;
  }, [value, d.status]);

  const active = d.status === "starting" || d.status === "listening" || d.status === "finishing";
  const live = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (live.current) live.current.scrollTop = live.current.scrollHeight;
  }, [d.transcript]);

  const send = async () => {
    const text = value.trim();
    if (!text || sending || active) return;
    const r = onSend?.(text);
    if (r && typeof (r as Promise<unknown>).then === "function") {
      setSending(true);
      say("Sending.");
      try {
        await r;
      } catch {
        setSending(false);
        say("Couldn't send. Your text is still in the field.");
        return;
      }
      setSending(false);
    }
    setValue("");
    setSent(true);
    say(onSend ? "Sent." : "Sent. Simulated, nothing left this page.");
    clearTimeout(sentTimer.current);
    sentTimer.current = setTimeout(() => setSent(false), 2200);
  };

  const statusLine =
    d.status === "listening"
      ? "Listening…"
      : d.status === "starting"
        ? "Starting the microphone…"
        : d.status === "finishing"
          ? "Finishing…"
          : d.status === "blocked" || d.status === "failed"
            ? ""
            : sent
              ? onSend
                ? "Sent"
                : "Sent (simulated)"
              : "Enter sends, Shift+Enter adds a line";
  const canSend = !!value.trim() && !active && !sending && !disabled;

  return (
    <div
      className={cn("@container w-full max-w-[600px] rounded-[18px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)] transition-shadow focus-within:shadow-[0_0_0_1px_var(--ring)]", className)}
      onKeyDown={(e) => {
        // Enter anywhere in the composer while listening adds the text; Escape discards it.
        if (e.key === "Enter" && !e.shiftKey && d.status === "listening" && !(e.target as HTMLElement).closest("button")) {
          e.preventDefault();
          d.finish();
        } else if (e.key === "Escape" && (d.status === "starting" || d.status === "listening" || d.status === "finishing")) {
          e.preventDefault();
          d.cancel();
        }
      }}
    >
      <div className="px-4 pt-3.5 pb-1">
        {active ? (
          <div ref={live} id={`${uid}-live`} aria-hidden="true" className="max-h-[148px] min-h-6 overflow-y-auto text-[15px] leading-6 whitespace-pre-wrap">
            {value && <span>{value.replace(/\s+$/, "")} </span>}
            {d.transcript.settled && <span>{d.transcript.settled} </span>}
            {d.transcript.guess ? <span className="text-muted-foreground">{d.transcript.guess}</span> : !d.transcript.settled && <span className="text-muted-foreground">{d.status === "starting" ? "…" : "Go ahead, I'm listening"}</span>}
          </div>
        ) : (
          <textarea
            ref={field}
            rows={1}
            value={value}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-describedby={`${uid}-status`}
            placeholder={placeholder}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            className="block max-h-[148px] min-h-6 w-full resize-none bg-transparent text-[15px] leading-6 outline-none placeholder:text-muted-foreground disabled:opacity-60"
          />
        )}
      </div>
      {(d.status === "blocked" || d.status === "failed") && <p className="su-dict-face px-4 pt-1 text-[12px] leading-4 text-muted-foreground">{DICTATION_ERROR_TEXT[d.error ?? "unknown"].help}</p>}
      <div className="flex items-center gap-2 px-2.5 pt-1 pb-2.5">
        <p id={`${uid}-status`} className={cn("min-w-0 flex-1 truncate pl-1.5 text-[12px] leading-5 text-muted-foreground", active && "@max-[420px]:sr-only")}>
          {d.status === "listening" && <span aria-hidden="true" className="mr-1.5 inline-block size-1.5 rounded-full bg-destructive align-middle" />}
          {statusLine}
        </p>
        <DictationButton source={source} dictation={d} simulated={simulated} disabled={disabled || sending} returnFocus={() => field.current} />
        <button
          type="button"
          aria-label={sending ? "Sending" : "Send"}
          aria-disabled={!canSend || undefined}
          onClick={() => void send()}
          className={cn("grid size-9 shrink-0 place-items-center rounded-full transition-colors", canSend || sending ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground", focusRing)}
        >
          {sending ? (
            <Svg className="size-4 motion-safe:animate-spin">
              <path d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5" />
            </Svg>
          ) : (
            <Svg>
              <path d="M8 13V3.5M4 7.25 8 3.25l4 4" />
            </Svg>
          )}
        </button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}

export default DictationButton;

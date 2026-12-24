"use client";

/**
 * TypewriterTerminal: a scripted shell session that plays itself. Commands are typed with a human rhythm seeded from
 * their text (identical on each replay and in server rendering) and coloured as shell syntax as they appear; output prints
 * under them: plain or coloured lines, bars advancing in uneven chunks, and tasks whose spinner turns into a tick. The window keeps a fixed number of lines and glides up to the newest one.
 * Everything on screen is a function of one session time. A status bar under the screen holds play and pause, a
 * scrubber with a tick at each command (drag it and text disappears and reappears with you), the time and Replay. The clock runs
 * only while playing, on screen and in a visible tab. Reduced motion opens on the finished session and drops the
 * glides; Play still plays it. Screen readers get the whole session as a hidden list.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { TOKEN_CLASS, tokenize, type CodeToken } from "../code-block/code-block-utils";
import { barShare, clock, commandAt, compileScript, type CompiledScript, type TerminalCommand, type TerminalTone } from "./typewriter-terminal-script";

export type { TerminalCommand, TerminalLine, TerminalTone } from "./typewriter-terminal-script";

export interface TypewriterTerminalProps {
  /** The session, in order. */
  script: TerminalCommand[];
  /** Name in the title bar. Default "Terminal". */
  title?: string;
  /** Directory shown before the prompt sign; a command's own cwd replaces it from there on. Default "~". */
  cwd?: string;
  /** Prompt sign after the directory. Default "❯". */
  prompt?: string;
  /** Pace multiplier. The rhythm itself comes from the commands' text. Default 1. */
  speed?: number;
  /** Start playing on mount (true), once a third of it is on screen ("in-view"), or wait for Play (false). Default "in-view". */
  autoPlay?: boolean | "in-view";
  /** Play again from the start after a short rest. It stops looping once someone uses the controls. Default false. */
  loop?: boolean;
  /** Lines the screen shows; older ones slide up out of view. Default 9. */
  lines?: number;
  /** Show a copy button up top; it puts all commands on the clipboard, newline-separated. Default true. */
  copy?: boolean;
  /** Name of the figure for assistive tech. Default "Terminal recording". */
  label?: string;
  /** A visible caption under the window. */
  caption?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const LINE_EM = 1.65;
/** Seeks from the keys or Replay ease over time rather than jump. */
const GLIDE_MS = 420;
const SNAP_PX = 6;

const TONE_CLASS: Record<TerminalTone, string> = {
  neutral: "text-foreground",
  muted: "text-muted-foreground",
  success: STATE_TEXT.finished,
  warning: STATE_TEXT.blocked,
  danger: STATE_TEXT.failed,
  accent: "text-primary",
};

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Where the session is, in words: the scrubber's value text and what a seek announces. */
function positionText(script: CompiledScript, time: number) {
  if (time >= script.idleAt) return "End of the session";
  const k = commandAt(script, time);
  return k < 0 ? "Start of the session" : `Command ${k + 1} of ${script.commands.length}: ${script.commands[k]?.input ?? ""}`;
}

/** The screen at one moment: a row list and a signature that changes only when something visible changes. */
function screenAt(script: CompiledScript, time: number) {
  type Row =
    | { kind: "prompt"; key: string; cwd: string; input: string; typed: number; caret?: "typing" | "idle" }
    | { kind: "text"; key: string; text: string; tone: TerminalTone }
    | { kind: "bar"; key: string; label: string; share: number }
    | { kind: "task"; key: string; label: string; result?: string; turn: number; done: boolean };
  const rows: Row[] = [];
  let sig = "";
  script.commands.forEach((c, k) => {
    if (c.at > time) return;
    let typed = 0;
    while (typed < c.keys.length && (c.keys[typed] ?? 0) <= time) typed++;
    const entered = time >= c.enter;
    const lastKey = typed ? (c.keys[typed - 1] ?? 0) : -1e9;
    const caret = entered ? undefined : time - lastKey < 420 ? "typing" : "idle";
    rows.push({ kind: "prompt", key: `p${k}`, cwd: c.cwd, input: c.input, typed, caret });
    sig += `p${k}.${typed}.${caret ?? ""}|`;
    if (!entered) return;
    c.output.forEach((e, j) => {
      if (e.at > time) return;
      const key = `${k}.${j}`;
      if (e.kind === "text") {
        rows.push({ kind: "text", key, text: e.text, tone: e.tone });
        sig += "t|";
      } else if (e.kind === "bar") {
        const share = barShare(e.steps, (time - e.at) / (e.end - e.at));
        rows.push({ kind: "bar", key, label: e.label, share });
        sig += `b${Math.round(share * 100)}|`;
      } else {
        const done = time >= e.end;
        const turn = Math.floor((time - e.at) / 70) % 12;
        rows.push({ kind: "task", key, label: e.label, result: e.result, turn, done });
        sig += done ? "d|" : `s${turn}|`;
      }
    });
  });
  if (time >= script.idleAt) {
    rows.push({ kind: "prompt", key: "idle", cwd: script.idleCwd, input: "", typed: 0, caret: "idle" });
    sig += "idle|";
  }
  return { rows, sig };
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function ToneIcon({ tone }: { tone: TerminalTone }) {
  if (tone === "success")
    return (
      <svg {...svg} className="mr-[0.6ch] inline size-[1em] -translate-y-px">
        <path d="m3.5 8.5 3 3 6-7" />
      </svg>
    );
  if (tone === "warning")
    return (
      <svg {...svg} className="mr-[0.6ch] inline size-[1em] -translate-y-px">
        <path d="M8 2.75 14 13.25H2Z" />
        <path d="M8 6.75v2.5M8 11.4v.1" />
      </svg>
    );
  if (tone === "danger")
    return (
      <svg {...svg} className="mr-[0.6ch] inline size-[1em] -translate-y-px">
        <circle cx="8" cy="8" r="5.75" />
        <path d="m6 6 4 4M10 6l-4 4" />
      </svg>
    );
  return null;
}

/** URLs drawn underlined (the screen is a recording, so they are not links). */
function withUrls(text: string): ReactNode {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((p, i) => (i % 2 ? <span key={i} className="underline decoration-current/40 underline-offset-2">{p}</span> : p));
}

/** Shell tokens of a command, each with the character offset it starts at, so a typed count can cut through one. */
function shellTokens(input: string) {
  const out: (CodeToken & { start: number })[] = [];
  let at = 0;
  for (const t of tokenize(input, "bash")[0] ?? []) {
    out.push({ ...t, start: at });
    at += t.text.length;
  }
  return out;
}

function Command({ input, typed }: { input: string; typed: number }) {
  const tokens = useMemo(() => shellTokens(input), [input]);
  return (
    <>
      {tokens.map((t, i) => {
        if (t.start >= typed) return null;
        const text = t.text.slice(0, typed - t.start);
        return t.kind === "plain" || t.kind === "inserted" || t.kind === "deleted" ? (
          <span key={i}>{text}</span>
        ) : (
          <span key={i} className={TOKEN_CLASS[t.kind]}>
            {text}
          </span>
        );
      })}
    </>
  );
}

export function TypewriterTerminal({ script, title = "Terminal", cwd = "~", prompt = "❯", speed = 1, autoPlay = "in-view", loop = false, lines = 9, copy = true, label = "Terminal recording", caption, className, style }: TypewriterTerminalProps) {
  const compiled = useMemo(() => compileScript(script, { cwd, speed }), [script, cwd, speed]);
  const total = compiled.total;

  const rootRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const scroll = useRef<SpringHandle | null>(null);
  const options = useRef({ autoPlay, loop });
  useEffect(() => {
    options.current = { autoPlay, loop };
  }, [autoPlay, loop]);

  // Session time lives in a ref the clock, the scrubber, Replay and a script change all write; React draws only when
  // the screen's signature changes.
  const timeRef = useRef(0);
  const [frame, setFrame] = useState(0);
  const sigRef = useRef("");
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  const [said, setSaid] = useState("");
  const [copied, setCopied] = useState(false);
  const engaged = useRef(false);
  const holding = useRef(false);
  const glide = useRef<{ from: number; to: number; start: number } | null>(null);
  const kick = useRef<() => void>(() => {});
  const compiledRef = useRef(compiled);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const loopTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(copyTimer.current);
      clearTimeout(loopTimer.current);
    },
    [],
  );

  /** Puts the thumb and the fill at the current time, and draws the screen if it changed. */
  const sync = useCallback(() => {
    const c = compiledRef.current;
    const t = timeRef.current;
    const share = c.total ? Math.min(1, t / c.total) : 0;
    if (fillRef.current) fillRef.current.style.transform = `scaleX(${share})`;
    if (thumbRef.current) thumbRef.current.style.left = `${share * 100}%`;
    const sig = `${screenAt(c, t).sig}${Math.floor(t / 1000)}`;
    if (sig !== sigRef.current) {
      sigRef.current = sig;
      setFrame(t);
    }
  }, []);

  const setPlay = useCallback((on: boolean) => {
    playingRef.current = on;
    setPlaying(on);
    kick.current();
  }, []);

  // A new script (or pace) keeps the same share of the way through, clamped so it never indexes past the new end.
  useLayoutEffect(() => {
    const prev = compiledRef.current;
    if (prev !== compiled) {
      timeRef.current = prev.total ? Math.min(compiled.total, (timeRef.current / prev.total) * compiled.total) : 0;
      compiledRef.current = compiled;
      glide.current = null;
    }
    sync();
  }, [compiled, sync]);

  // The clock.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    let last = 0;
    let visible = false;
    let seen = false;

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(64, now - last);
      last = now;
      const c = compiledRef.current;
      const g = glide.current;
      if (g) {
        const u = Math.min(1, (now - g.start) / GLIDE_MS);
        timeRef.current = g.from + (g.to - g.from) * easeInOut(u);
        if (u >= 1) glide.current = null;
      } else if (playingRef.current && !holding.current) {
        timeRef.current = Math.min(c.total, timeRef.current + dt);
        if (timeRef.current >= c.total) {
          playingRef.current = false;
          setPlaying(false);
          if (options.current.loop && !engaged.current) {
            clearTimeout(loopTimer.current);
            // After a rest the session rewinds (the text untypes quickly) and plays again.
            loopTimer.current = setTimeout(() => {
              if (engaged.current) return;
              glide.current = prefersReducedMotion() ? null : { from: timeRef.current, to: 0, start: performance.now() };
              if (!glide.current) timeRef.current = 0;
              setPlay(true);
            }, 1600);
          }
        }
      }
      sync();
      if ((glide.current || (playingRef.current && !holding.current)) && visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const run = () => {
      if (raf || !visible || document.hidden) return;
      if (!glide.current && !(playingRef.current && !holding.current)) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    kick.current = run;

    const reduced = prefersReducedMotion();
    const { autoPlay: auto } = options.current;
    if (reduced) {
      // The whole session at once; Play replays it.
      timeRef.current = compiledRef.current.total;
      sync();
    } else if (auto === true) {
      playingRef.current = true;
      setPlaying(true);
    }
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        visible = Boolean(e?.isIntersecting);
        if (visible && !seen && auto === "in-view" && !reduced && !engaged.current && (e?.intersectionRatio ?? 0) >= 0.3) {
          seen = true;
          playingRef.current = true;
          setPlaying(true);
        }
        if (visible) run();
        else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: [0, 0.3] },
    );
    io.observe(root);
    const onVisibility = () => (document.hidden ? (cancelAnimationFrame(raf), (raf = 0)) : run());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
      kick.current = () => {};
    };
  }, [setPlay, sync]);

  // Keep the newest line in view.
  useLayoutEffect(() => {
    const inner = innerRef.current;
    const view = viewRef.current;
    if (!inner || !view) return;
    scroll.current ??= createSpring(0, { onUpdate: (y) => (inner.style.transform = `translateY(${y}px)`) });
    scroll.current.set(-Math.max(0, inner.scrollHeight - view.clientHeight));
  }, [frame, lines]);
  useEffect(() => () => scroll.current?.stop(), []);

  const engage = () => {
    engaged.current = true;
    clearTimeout(loopTimer.current);
  };

  const seek = (to: number, how: "glide" | "cut") => {
    const c = compiledRef.current;
    const target = Math.max(0, Math.min(c.total, to));
    if (how === "glide" && !prefersReducedMotion()) glide.current = { from: timeRef.current, to: target, start: performance.now() };
    else {
      glide.current = null;
      timeRef.current = target;
    }
    sync();
    kick.current();
  };

  const describe = (t: number) => positionText(compiledRef.current, t);

  const togglePlay = () => {
    engage();
    const c = compiledRef.current;
    if (playingRef.current) {
      setPlay(false);
      setSaid(`Paused at ${clock(timeRef.current)}`);
      return;
    }
    if (timeRef.current >= c.total) timeRef.current = 0;
    glide.current = null;
    setPlay(true);
    setSaid("Playing");
  };

  const replay = () => {
    engage();
    seek(0, "glide");
    setPlay(true);
    setSaid("Replaying from the start");
  };

  const starts = compiled.commands.map((c) => c.at);
  const jump = (dir: 1 | -1) => {
    const t = glide.current?.to ?? timeRef.current;
    let to: number;
    if (dir > 0) to = starts.find((s) => s > t + 1) ?? compiled.total;
    else {
      const before = starts.filter((s) => s < t - 400);
      to = before.length ? (before[before.length - 1] ?? 0) : 0;
    }
    seek(to, "glide");
    setSaid(describe(to));
  };

  const onSliderKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const key = e.key;
    if (key === "ArrowRight" || key === "ArrowUp" || key === "PageUp") jump(1);
    else if (key === "ArrowLeft" || key === "ArrowDown" || key === "PageDown") jump(-1);
    else if (key === "Home") {
      seek(0, "glide");
      setSaid(describe(0));
    } else if (key === "End") {
      seek(compiled.total, "glide");
      setSaid(describe(compiled.total));
    } else if (key === " " || key === "k" || key === "K") togglePlay();
    else return;
    e.preventDefault();
    engage();
  };

  const timeAtX = (clientX: number) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r || r.width === 0) return 0;
    return (Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * compiledRef.current.total);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    engage();
    e.currentTarget.setPointerCapture(e.pointerId);
    holding.current = true;
    seek(timeAtX(e.clientX), "cut");
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!holding.current) return;
    seek(timeAtX(e.clientX), "cut");
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!holding.current) return;
    holding.current = false;
    const r = trackRef.current?.getBoundingClientRect();
    let to = timeAtX(e.clientX);
    // Let go near a command's tick and it settles on that command.
    if (r && r.width) {
      const near = starts.find((s) => Math.abs((s / compiledRef.current.total) * r.width - (e.clientX - r.left)) <= SNAP_PX);
      if (near !== undefined) to = near;
    }
    seek(to, "glide");
    setSaid(describe(to));
    kick.current();
  };

  const doCopy = async () => {
    engage();
    try {
      await writeClipboard(script.map((c) => c.input).join("\n"));
    } catch {
      return;
    }
    setCopied(true);
    setSaid(script.length === 1 ? "Command copied" : `${script.length} commands copied`);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1600);
  };

  const { rows } = screenAt(compiled, frame);
  const atEnd = frame >= total;
  const btn = cn("inline-flex size-8 flex-none cursor-pointer items-center justify-center rounded-[min(8px,calc(var(--radius,1rem)*99))] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) [@media(hover:hover)_and_(pointer:fine)]:hover:bg-foreground/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground pointer-coarse:size-11", focusRing);

  return (
    <figure
      ref={rootRef}
      data-slot="typewriter-terminal"
      aria-label={label}
      onPointerDownCapture={engage}
      onKeyDownCapture={engage}
      onFocusCapture={engage}
      className={cn("@container m-0 min-w-0 text-foreground", className)}
      style={style}
    >
      <div className="overflow-hidden rounded-[min(12px,calc(var(--radius,1rem)*99))] border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] dark:shadow-none">
        <div className="flex min-h-10 items-center gap-2 border-b border-border bg-muted/40 py-1 pr-1.5 pl-3.5 dark:bg-muted/25">
          <svg {...svg} className="size-3.5 flex-none text-muted-foreground">
            <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" />
            <path d="m4.75 6.5 2 1.5-2 1.5M8.5 10h2.75" />
          </svg>
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-foreground">{title}</span>
          {copy && (
            <button type="button" onClick={doCopy} aria-label={copied ? "Commands copied" : "Copy commands"} className={btn}>
              {copied ? (
                <svg {...svg} className={cn("size-4", STATE_TEXT.finished)}>
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
              ) : (
                <svg {...svg} className="size-4">
                  <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
                  <path d="M10.75 5.25V3.5a1.25 1.25 0 0 0-1.25-1.25h-6A1.25 1.25 0 0 0 2.25 3.5v6a1.25 1.25 0 0 0 1.25 1.25h1.75" />
                </svg>
              )}
            </button>
          )}
        </div>
        <div
          ref={viewRef}
          aria-hidden
          className="relative overflow-hidden px-3.5 py-3 font-mono text-[12px] @[520px]:px-4 @[520px]:text-[13px] [mask-image:linear-gradient(to_bottom,transparent_0,black_0.9em,black)]"
          style={{ height: `calc(${lines * LINE_EM}em + 1.5rem)`, lineHeight: LINE_EM }}
        >
          <div ref={innerRef} className="will-change-transform">
            {rows.map((r) => {
              if (r.kind === "prompt")
                return (
                  <div key={r.key} className={cn("break-all whitespace-pre-wrap", r.key !== "p0" && "mt-[0.5em]")}>
                    <span className="text-[color:var(--su-code-type,var(--color-sky-700))] dark:text-[color:var(--su-code-type,var(--color-sky-300))]">{r.cwd}</span> <span className="text-[color:var(--su-code-string,var(--color-emerald-700))] dark:text-[color:var(--su-code-string,var(--color-emerald-400))]">{prompt}</span> <Command input={r.input} typed={r.typed} />
                    {r.caret && (
                      <span
                        className={cn(
                          "ml-px inline-block h-[1.15em] w-[0.55em] translate-y-[0.2em] bg-foreground/75",
                          r.caret === "idle" && "animate-[su-typewriter-terminal-blink_1.1s_steps(1,end)_infinite] motion-reduce:animate-none",
                        )}
                      />
                    )}
                  </div>
                );
              if (r.kind === "text")
                return (
                  <div key={r.key} className={cn("min-h-[1em] break-all whitespace-pre-wrap animate-[su-typewriter-terminal-in_160ms_var(--su-ease-out)_both] motion-reduce:animate-none", TONE_CLASS[r.tone])}>
                    <ToneIcon tone={r.tone} />
                    {withUrls(r.text)}
                  </div>
                );
              if (r.kind === "bar")
                return (
                  <div key={r.key} className="flex items-center gap-[1.5ch] animate-[su-typewriter-terminal-in_160ms_var(--su-ease-out)_both] motion-reduce:animate-none">
                    <span className="min-w-0 truncate">{r.label}</span>
                    <span className="h-[0.4em] w-[14ch] flex-none overflow-hidden rounded-full bg-foreground/10">
                      <span className="block h-full origin-left rounded-full bg-primary" style={{ transform: `scaleX(${r.share})` }} />
                    </span>
                    <span className="w-[4ch] flex-none text-right text-muted-foreground tabular-nums">{Math.round(r.share * 100)}%</span>
                  </div>
                );
              return (
                <div key={r.key} className="break-all whitespace-pre-wrap animate-[su-typewriter-terminal-in_160ms_var(--su-ease-out)_both] motion-reduce:animate-none">
                  {r.done ? (
                    <svg {...svg} className={cn("mr-[0.6ch] inline size-[1em] -translate-y-px", STATE_TEXT.finished)}>
                      <path d="m3.5 8.5 3 3 6-7" />
                    </svg>
                  ) : (
                    <svg {...svg} className="mr-[0.6ch] inline size-[1em] -translate-y-px text-primary" style={{ transform: `rotate(${r.turn * 30}deg)` }}>
                      <path d="M8 2.25a5.75 5.75 0 1 0 5.75 5.75" />
                    </svg>
                  )}
                  <span className={r.done ? "text-foreground" : "text-muted-foreground"}>{r.label}</span>
                  {r.done && r.result && <span className="ml-[1ch] text-muted-foreground">{r.result}</span>}
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-1 border-t border-border py-1 pr-1.5 pl-1.5 @[400px]:gap-2">
          <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : atEnd ? "Play again" : "Play"} className={btn}>
            {playing ? (
              <svg {...svg} className="size-4">
                <path d="M5.5 3.5v9M10.5 3.5v9" />
              </svg>
            ) : (
              <svg {...svg} className="size-4">
                <path d="M5 3.25v9.5L12.5 8Z" />
              </svg>
            )}
          </button>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Session time"
            aria-valuemin={0}
            aria-valuemax={Number((total / 1000).toFixed(1))}
            aria-valuenow={Number((Math.min(frame, total) / 1000).toFixed(1))}
            aria-valuetext={positionText(compiled, frame)}
            aria-orientation="horizontal"
            onKeyDown={onSliderKey}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className={cn("group/scrub relative flex h-8 min-w-0 flex-1 cursor-pointer touch-pan-y items-center rounded-[min(6px,calc(var(--radius,1rem)*99))] px-2 pointer-coarse:h-11", focusRing)}
          >
            <div ref={trackRef} className="relative h-1 w-full rounded-full bg-foreground/10">
              <div ref={fillRef} className="absolute inset-0 origin-left rounded-full bg-foreground/55" style={{ transform: "scaleX(0)" }} />
              {compiled.commands.map((c, i) =>
                i === 0 ? null : <span key={i} aria-hidden className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-foreground/30" style={{ left: `${(c.at / total) * 100}%` }} />,
              )}
              <div
                ref={thumbRef}
                className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border bg-background shadow-[0_1px_3px_rgb(0_0_0/0.2)] transition-transform duration-(--su-dur-fast) group-active/scrub:scale-125 motion-reduce:transition-none"
                style={{ left: 0 }}
              />
            </div>
          </div>
          <span className="hidden flex-none text-[12px] text-muted-foreground tabular-nums @[400px]:inline">
            {clock(frame)} / {clock(total)}
          </span>
          <button type="button" onClick={replay} aria-label="Replay from the start" className={btn}>
            <svg {...svg} className="size-4">
              <path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.8" />
              <path d="M2.5 2.5v3h3" />
            </svg>
          </button>
        </div>
      </div>
      {caption && <figcaption className="mt-2 text-[12.5px] text-muted-foreground">{caption}</figcaption>}
      <ol className="sr-only" aria-label="Session transcript">
        {script.map((c, i) => (
          <li key={i}>
            {`Command: ${c.input}.`}
            {(c.output ?? []).map((line, j) => {
              const text = typeof line === "string" ? line : "text" in line ? line.text : "bar" in line ? `${line.bar}, complete` : `${line.task}, ${line.result ? `done in ${line.result}` : "done"}`;
              return text ? <span key={j}>{` ${text}.`}</span> : null;
            })}
          </li>
        ))}
      </ol>
      <span role="status" className="sr-only">
        {said}
      </span>
    </figure>
  );
}

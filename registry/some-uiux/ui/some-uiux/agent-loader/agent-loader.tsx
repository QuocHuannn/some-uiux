"use client";
/** @registry name="agent-loader" type="ui" title="Agent loader" description="A small inline loader for an agent run: one glyph per phase (thinking, searching, reading, writing, running a tool, waiting for you, done, failed), an optional label and an optional elapsed time." */
/**
 * The compact sibling of ThinkingState: it fits in a chat bubble, a button, a table row, a toast or a status bar.
 * Each phase has its own small loop that explains the work. A phase change crossfades the glyph (at size "xl", or with
 * `morph`, it twists the old glyph out and the new one in), and done and failed play once (a check that draws, a shake and an X). Nothing plays on first render except the loop of an active phase.
 * Reduced motion shows a still glyph for every phase. Screen readers hear the label once, on a phase change.
 */
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION, prefersReducedMotion, useChangeCount } from "@/lib/some-uiux/motion";
import { ShimmerText } from "../text-animation/shimmer-text";
import { type AgentPhase, type SparkPose, defaultLabel, elapsedSeconds, formatElapsed, isBusyPhase, isLoopPhase, mixSpark, playFor, sparkEase, sparkPath, sparkPose } from "./agent-loader-utils";

export type { AgentPhase } from "./agent-loader-utils";
export type AgentLoaderSize = "sm" | "md" | "xl";
export type AgentLoaderLayout = "inline" | "stack";
export type AgentLoaderTone = "accent" | "neutral";
/** "glyph": one small picture per phase. "spark": one four-point star for every phase, moving differently in each. */
export type AgentLoaderMarkKind = "glyph" | "spark";

export interface AgentLoaderProps {
  /** The step the run is in. */
  phase: AgentPhase;
  /** Text next to the glyph. Default: a short word for the phase ("Searching"). */
  label?: string;
  /** Show the label. false leaves just the glyph, which still announces the phase to a screen reader. Default true. */
  showLabel?: boolean;
  /** When the run started (ms since epoch or a Date). Shows the elapsed time and ticks it while the agent is busy. */
  startedAt?: number | Date;
  /** When it ended. The time stops there. Without it the time stops at the moment the phase becomes done or failed. */
  endedAt?: number | Date;
  /** Seconds spent, if you track it yourself. Wins over startedAt. */
  elapsed?: number;
  /** "sm" is 16px, "md" is 20px, "xl" is a 112px mark for a hero or a status panel. Default "sm". */
  size?: AgentLoaderSize;
  /** "inline" puts the label beside the glyph. "stack" centres it under the glyph (the time under the label). Default "inline", or "stack" for size "xl". */
  layout?: AgentLoaderLayout;
  /** On a phase change, twist the old glyph out and the new one in (280ms) instead of the quick crossfade, so a large mark reads as one thing changing shape. Default true for size "xl", false otherwise. */
  morph?: boolean;
  /** "accent" tints a working glyph with --su-accent, "neutral" keeps it in the text colour. Waiting, done and failed always use their status colour. Default "accent". */
  tone?: AgentLoaderTone;
  /** Sweep a light band through the label while the agent is busy. Default true. */
  shimmer?: boolean;
  /** "spark" swaps the per-phase glyphs for one star that keeps its shape and changes how it moves, so the mark reads as the assistant itself. Default "glyph". */
  mark?: AgentLoaderMarkKind;
  className?: string;
}

/* Private keyframes (sual-): periods, not UI durations. Each moves transform, opacity or a stroke offset only. The one-shots
   use the global duration tokens. Reduced motion drops every animation and leaves a still glyph for each phase. */
const CSS = `
@keyframes sual-dot { 0%, 100% { opacity: var(--sual-dim, .35); transform: translateY(0); } 40% { opacity: 1; transform: translateY(-1.5px); } }
@keyframes sual-lens { 0%, 100% { transform: translate(-1.25px, -.75px); } 50% { transform: translate(1.5px, 1px); } }
@keyframes sual-scan { 0%, 100% { opacity: var(--sual-dim, .3); } 30% { opacity: 1; } 60% { opacity: var(--sual-dim, .3); } }
@keyframes sual-grow { 0% { transform: scaleX(.35); } 70%, 100% { transform: scaleX(1); } }
@keyframes sual-caret { 0% { transform: translateX(0); } 70%, 100% { transform: translateX(5.9px); } }
@keyframes sual-brl { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(1.25px); } }
@keyframes sual-brr { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(-1.25px); } }
@keyframes sual-core { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }
@keyframes sual-ring { 0% { opacity: .55; transform: scale(.9); } 100% { opacity: 0; transform: scale(1.35); } }
@keyframes sual-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes sual-pop { from { opacity: 0; transform: scale(.92); } to { opacity: 1; transform: scale(1); } }
@keyframes sual-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-1.25px); } 45% { transform: translateX(1.25px); } 70% { transform: translateX(-.75px); } }
@keyframes sual-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes sual-out { from { opacity: 1; } to { opacity: 0; } }
[data-knal] [data-k] { transform-box: fill-box; transform-origin: center; }
/* The resting think dots and read lines: about a third on a light page (the fallbacks), brighter on a dark page or a black surface such as a notch, where a third of the accent is lost. */
.dark [data-knal] { --sual-dim: .55; }
[data-knal] [data-k="grow"], [data-knal] [data-k="caret"] { transform-origin: left center; }
[data-knal] .sual-in, .sual-label-in { animation: sual-in var(--su-dur, 180ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) both; }
@keyframes sual-morph-in { from { opacity: 0; transform: rotate(60deg) scale(.9); } to { opacity: 1; transform: none; } }
@keyframes sual-morph-out { from { opacity: 1; transform: none; } to { opacity: 0; transform: rotate(-60deg) scale(.9); } }
[data-knal] .sual-morph-in { animation: sual-morph-in var(--su-dur-slow, 280ms) var(--su-ease-inout, cubic-bezier(.65,0,.35,1)) both; }
[data-knal] .sual-morph-out { animation: sual-morph-out var(--su-dur-slow, 280ms) var(--su-ease-inout, cubic-bezier(.65,0,.35,1)) both; }
[data-knal] .sual-out { animation: sual-out var(--su-dur-fast, 120ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) both; }
[data-knal] [data-play] [data-k="check"], [data-knal] [data-play] [data-k="cross"] { animation: sual-draw var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) both; }
[data-knal] [data-play="done"] [data-k="disc"] { animation: sual-pop var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) both; }
[data-knal] [data-play="error"] { animation: sual-shake var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) both; }
@media (prefers-reduced-motion: reduce) {
  [data-knal] *, [data-knal] *::before, [data-knal] *::after, .sual-label-in { animation: none !important; }
  [data-knal] [data-k="dot"] { opacity: .7; }
  [data-knal] [data-k="scan"] { opacity: .7; }
  [data-knal] [data-k="caret"] { transform: translateX(5.9px); }
  [data-knal] [data-k="ring"] { opacity: .35; }
  [data-knal] .sual-out, [data-knal] .sual-morph-out { display: none; }
}
`;

const EASE_IO = "var(--su-ease-inout, cubic-bezier(.65,0,.35,1))";
const paused = (on: boolean) => ({ animationPlayState: on ? "running" : "paused" }) as const;

function toneClass(phase: AgentPhase, tone: AgentLoaderTone): string {
  if (phase === "done") return "text-emerald-600 dark:text-emerald-400";
  if (phase === "error") return "text-red-600 dark:text-red-400";
  if (phase === "wait") return "text-amber-600 dark:text-amber-400";
  return tone === "accent" ? "text-[color:var(--su-accent,var(--color-indigo-500))] dark:text-[color:var(--su-accent,var(--color-indigo-400))]" : "text-foreground/70";
}

/** One glyph on a 16px grid: 1.5 stroke, round caps, the same optical size for every phase. */
function Glyph({ phase, play }: { phase: AgentPhase; play?: "done" | "error" }) {
  const a = (name: string, period: string, delay = "", ease = EASE_IO) => ({ animation: `${name} ${period} ${ease} ${delay} infinite`.replace(/\s+/g, " ") }) as const;
  switch (phase) {
    case "think":
      return (
        <g fill="currentColor" stroke="none">
          {[3.5, 8, 12.5].map((x, i) => (
            <circle key={x} data-k="dot" cx={x} cy={8} r={1.5} style={{ ...a("sual-dot", "1.3s", `${i * 0.18}s`), opacity: "var(--sual-dim, .35)" }} />
          ))}
        </g>
      );
    case "search":
      return (
        <g data-k="lens" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" style={a("sual-lens", "1.8s")}>
          <circle cx={7} cy={7} r={3.75} />
          <path d="M9.9 9.9 13 13" />
        </g>
      );
    case "read":
      return (
        <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
          {[
            ["M3 4.5h10", 0],
            ["M3 8h8", 0.22],
            ["M3 11.5h9.5", 0.44],
          ].map(([d, delay]) => (
            <path key={d as string} data-k="scan" d={d as string} style={{ ...a("sual-scan", "1.5s", `${delay}s`), opacity: "var(--sual-dim, .3)" }} />
          ))}
        </g>
      );
    case "write":
      return (
        <g fill="currentColor" stroke="none">
          <rect data-k="grow" x={2} y={9.25} width={9} height={1.5} rx={0.75} style={a("sual-grow", "1.8s")} />
          <rect data-k="caret" x={5.9} y={4.5} width={1.5} height={7} rx={0.75} style={a("sual-caret", "1.8s")} />
          <rect x={2} y={4.5} width={5} height={1.5} rx={0.75} opacity={0.3} />
        </g>
      );
    case "tool":
      return (
        <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <path data-k="brl" d="M5.5 3.5h-2v9h2" style={a("sual-brl", "1.4s")} />
          <path data-k="brr" d="M10.5 3.5h2v9h-2" style={a("sual-brr", "1.4s")} />
          <circle data-k="core" cx={8} cy={8} r={1.25} fill="currentColor" stroke="none" style={{ ...a("sual-core", "1.4s"), opacity: 0.45 }} />
        </g>
      );
    case "wait":
      return (
        <g fill="none" stroke="currentColor" strokeWidth={1.5}>
          <circle cx={8} cy={8} r={5.25} opacity={0.22} />
          <circle data-k="ring" cx={8} cy={8} r={5.25} style={{ ...a("sual-ring", "2.2s", "", "var(--su-ease-out, cubic-bezier(.22, 1, .36, 1))"), opacity: 0.35 }} />
          <circle cx={8} cy={8} r={2} fill="currentColor" stroke="none" />
        </g>
      );
    case "done":
      return (
        <g data-play={play === "done" ? "done" : undefined} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <circle data-k="disc" cx={8} cy={8} r={6} />
          <path data-k="check" d="M5.2 8.3 7.2 10.3 10.9 6.2" pathLength={1} strokeDasharray={1} />
        </g>
      );
    case "error":
      return (
        <g data-play={play === "error" ? "error" : undefined} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
          <circle cx={8} cy={8} r={6} />
          <path data-k="cross" d="M6 6l4 4M10 6l-4 4" pathLength={1} strokeDasharray={1} />
        </g>
      );
  }
}

function Svg({ phase, play, size, className, busy }: { phase: AgentPhase; play?: "done" | "error"; size: number; className?: string; busy: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden className={cn("absolute inset-0", className)} style={paused(busy || phase === "wait")}>
      {/* a looping phase is only ever mounted while it is the current one, so it always runs */}
      <Glyph phase={phase} play={play} />
    </svg>
  );
}

/** Where the two stars sit on the 16px grid. */
const SPARK = { cx: 7, cy: 9, r: 5.6, scx: 12.9, scy: 3.1, sr: 2.3 } as const;
function sparkDs(p: SparkPose): [string, string] {
  return [sparkPath(SPARK.cx + p.shake, SPARK.cy, SPARK.r * p.scale, p.tips, p.waist, p.rot), p.small > 0.01 ? sparkPath(SPARK.scx, SPARK.scy, SPARK.sr * p.small, [1, 1, 1, 1], 0.24, 0) : ""];
}

/**
 * The spark mark: a frame loop writes the two star paths directly. A phase change blends from the pose on screen over
 * 380ms. The loop stops offscreen, in a hidden tab and once done or failed has settled; reduced motion paints a still
 * pose per phase.
 */
function SparkSvg({ phase, size }: { phase: AgentPhase; size: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const [first] = useState(() => sparkDs(sparkPose(phase, 0, 0, true)));
  const sim = useRef({ clock: 0, since: 0, phase, from: sparkPose(phase, 0, 0, true), shown: sparkPose(phase, 0, 0, true), blendAt: -1, wake: () => {}, paint: (() => {}) as (still: boolean) => void });
  const [inView, setInView] = useState(true);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = svg.current;
    const onVis = () => setVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onVis);
    let io: IntersectionObserver | undefined;
    if (el && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => setInView(entries.some((e) => e.isIntersecting)), { rootMargin: "80px" });
      io.observe(el);
    }
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      io?.disconnect();
    };
  }, []);

  useEffect(() => {
    const s = sim.current;
    const [big, small] = Array.from(svg.current?.querySelectorAll("path") ?? []);
    s.paint = (still) => {
      const target = sparkPose(s.phase, s.clock, s.clock - s.since, still);
      const k = still ? 1 : sparkEase(Math.min(1, (s.clock - s.blendAt) / 0.38));
      const pose = k >= 1 ? target : mixSpark(s.from, target, k);
      s.shown = pose;
      const [d1, d2] = sparkDs(pose);
      if (big && big.getAttribute("d") !== d1) big.setAttribute("d", d1);
      if (small && small.getAttribute("d") !== d2) small.setAttribute("d", d2);
    };
  }, []);

  // A phase change blends from the pose on screen; under reduced motion it switches to the still pose.
  useEffect(() => {
    const s = sim.current;
    if (s.phase === phase) return;
    s.from = s.shown;
    s.phase = phase;
    s.since = s.clock;
    s.blendAt = s.clock;
    if (prefersReducedMotion()) s.paint(true);
    else s.wake();
  }, [phase]);

  useEffect(() => {
    const s = sim.current;
    if (prefersReducedMotion()) {
      s.paint(true);
      return;
    }
    if (!inView || !visible) return;
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = 0;
      // Capped step: a tab coming back does not jump the pose.
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      s.clock += dt / 1000;
      s.paint(false);
      const busy = isLoopPhase(s.phase) || s.clock - s.since < 1.4;
      if (busy) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    s.wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    s.wake();
    return () => {
      cancelAnimationFrame(raf);
      s.wake = () => {};
    };
  }, [inView, visible]);

  return (
    <svg ref={svg} viewBox="0 0 16 16" width={size} height={size} aria-hidden className="absolute inset-0 overflow-visible">
      <path d={first[0]} fill="currentColor" />
      <path d={first[1]} fill="currentColor" opacity={0.62} />
    </svg>
  );
}

/**
 * Just the glyph, for a button, a row or a header. Decorative (aria-hidden): pair it with text. On a phase change the old glyph
 * fades out as the new one fades in.
 */
export function AgentLoaderMark({ phase, size = "sm", tone = "accent", morph = size === "xl", mark = "glyph", className }: { phase: AgentPhase; size?: AgentLoaderSize; tone?: AgentLoaderTone; morph?: boolean; mark?: AgentLoaderMarkKind; className?: string }) {
  const px = size === "xl" ? 112 : size === "md" ? 20 : 16;
  if (mark === "spark")
    return (
      <span aria-hidden data-phase={phase} data-mark="spark" className={cn("relative inline-block flex-none transition-colors duration-(--su-dur-slow) ease-(--su-ease-out)", toneClass(phase, tone), className)} style={{ width: px, height: px }}>
        <SparkSvg phase={phase} size={px} />
      </span>
    );
  return <GlyphMark phase={phase} px={px} tone={tone} morph={morph} className={className} />;
}

/** The per-phase glyphs with their crossfade or twist. */
function GlyphMark({ phase, px, tone, morph, className }: { phase: AgentPhase; px: number; tone: AgentLoaderTone; morph: boolean; className?: string }) {
  const [last, setLast] = useState(phase);
  const [leaving, setLeaving] = useState<AgentPhase | null>(null);
  const [play, setPlay] = useState<"done" | "error" | undefined>(undefined);
  const [changed, setChanged] = useState(false);
  if (last !== phase) {
    const prev = last;
    setLast(phase);
    setPlay(playFor(prev, phase));
    setChanged(true);
    setLeaving(prefersReducedMotion() ? null : prev);
  }
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setLeaving(null), (morph ? MOTION.slow : MOTION.fast) + 20);
    return () => clearTimeout(t);
  }, [leaving, morph]);
  return (
    <span aria-hidden data-knal={phase} data-phase={phase} className={cn("relative inline-block flex-none", toneClass(phase, tone), className)} style={{ width: px, height: px }}>
      <style href="knal" precedence="default">
        {CSS}
      </style>
      {leaving && <Svg key={`out-${leaving}`} phase={leaving} size={px} className={cn(morph ? "sual-morph-out" : "sual-out", toneClass(leaving, tone))} busy />}
      <Svg key={phase} phase={phase} play={play} size={px} className={changed ? (morph ? "sual-morph-in" : "sual-in") : undefined} busy />
    </span>
  );
}

/** Seconds for the timer: ticks once a second while the agent is busy, then holds its last value (or stops at `endedAt`). */
function useSeconds(o: { busy: boolean; elapsed?: number; startedAt?: number | Date; endedAt?: number | Date }): number | undefined {
  const live = o.busy && o.elapsed === undefined && o.endedAt === undefined && o.startedAt !== undefined;
  const [now, setNow] = useState<number | null>(null);
  const [held, setHeld] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (!live) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- starts the clock from the real time; Date.now cannot run during render
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [live]);
  let value: number | undefined;
  if (o.elapsed !== undefined || o.endedAt !== undefined) value = elapsedSeconds({ elapsed: o.elapsed, startedAt: o.startedAt, endedAt: o.endedAt, now: 0 });
  else if (o.startedAt === undefined) value = undefined;
  else if (live) value = now === null ? (held ?? 0) : elapsedSeconds({ startedAt: o.startedAt, now });
  else value = held ?? 0;
  if (live && value !== undefined && value !== held) setHeld(value);
  return value;
}

/**
 * "[glyph] Searching 12s": an inline loader for the phase a run is in. The label changes through SwapText, the
 * timer is optional, and screen readers hear the label once per phase change (the timer is silent).
 */
export function AgentLoader({ phase, label, showLabel = true, startedAt, endedAt, elapsed, size = "sm", layout = size === "xl" ? "stack" : "inline", morph, tone = "accent", shimmer = true, mark = "glyph", className }: AgentLoaderProps) {
  const text = label ?? defaultLabel(phase);
  const busy = isBusyPhase(phase);
  const seconds = useSeconds({ busy, elapsed, startedAt, endedAt });
  const stack = layout === "stack";
  const swaps = useChangeCount(phase + text);
  const labelClass = cn("whitespace-normal font-medium text-foreground/85", size === "xl" && "font-semibold");
  const parts = (
    <>
      {showLabel ? (
        <span key={swaps} className={cn("inline-flex min-w-0 items-center", swaps > 0 && "sual-label-in")}>
          {/* Wraps instead of clipping: a label is never cut, and the swap is opacity only (no travel for an overflow box to clip).
              Only a busy label shimmers; a settled one (waiting, done, failed) is plain text at full contrast, since the
              shimmer keeps its base text dimmed for the glint even when still. */}
          {busy && shimmer ? <ShimmerText text={text} variant="sweep" className={labelClass} /> : <span className={labelClass}>{text}</span>}
        </span>
      ) : (
        <span className="sr-only">{text}</span>
      )}
      {seconds !== undefined && (
        <span aria-hidden className="min-w-[3ch] tabular-nums">
          {formatElapsed(seconds)}
        </span>
      )}
    </>
  );
  return (
    <span role="status" className={cn("inline-flex items-center align-middle text-[13px] text-muted-foreground", stack ? "flex-col gap-3 text-center" : "gap-2", size === "md" && "text-[13.5px]", size === "xl" && "text-[17px]", className)}>
      <AgentLoaderMark phase={phase} size={size} tone={tone} morph={morph} mark={mark} />
      {stack ? <span className="inline-flex items-baseline gap-2">{parts}</span> : parts}
    </span>
  );
}

export default AgentLoader;

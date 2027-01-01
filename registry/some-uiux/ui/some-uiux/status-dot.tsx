"use client";
/** @registry name="status-dot" type="ui" title="Status dot" description="Status mark for agent states (idle, busy, blocked, failed, finished) or presence (online, busy, away, degraded, offline). Colour by default; with a shape each state also gets its own outline that morphs in place, and a visible label that changes without a width jump." */
// The shaped variant (status presets, shapes, morphing label) is adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/status-dot/status-dot.tsx via https://uiarc.dev/r/status-dot.json (fetched 2026-12-20).
import { cva } from "class-variance-authority";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createSpring, SPRING, type SpringHandle } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";

export type StatusDotState = "idle" | "busy" | "blocked" | "failed" | "finished";
export type StatusDotTone = "neutral" | "accent" | "success" | "warning" | "danger";
/** Presence and service presets for the shaped variant. */
export type StatusDotStatus = "online" | "busy" | "away" | "degraded" | "offline";
/** dot is filled, ring is hollow, bar carries a minus, moon is a crescent, diamond is a turned square. */
export type StatusDotShape = "dot" | "ring" | "bar" | "moon" | "diamond";
export type StatusDotSize = "sm" | "md" | "lg";

const COLOR: Record<StatusDotState, string> = {
  idle: "bg-muted-foreground/50",
  busy: "bg-sky-500",
  blocked: "bg-amber-500",
  failed: "bg-red-500",
  finished: "bg-emerald-500",
};

const TONE_COLOR: Record<StatusDotTone, string> = {
  neutral: "bg-muted-foreground/50",
  accent: "bg-[color:var(--su-accent,var(--primary))]",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
};

/** The dot colour as a cva map: by `state`, or by `tone` (which wins). Add your own under either. */
export const statusDotVariants = cva("", { variants: { state: COLOR, tone: TONE_COLOR }, defaultVariants: { state: "idle" } });

const LABEL: Record<StatusDotState, string> = { idle: "Idle", busy: "Working", blocked: "Needs you", failed: "Failed", finished: "Done" };

/* ── Shaped variant ── */

// The shaped mark paints with currentColor (fill and outline), so its colours are text classes.
const STATE_INK: Record<StatusDotState, string> = {
  idle: "text-muted-foreground",
  busy: "text-sky-500",
  blocked: "text-amber-500",
  failed: "text-red-500",
  finished: "text-emerald-500",
};
const TONE_INK: Record<StatusDotTone, string> = {
  neutral: "text-muted-foreground",
  accent: "text-[color:var(--su-accent,var(--primary))]",
  success: "text-emerald-500",
  warning: "text-amber-500",
  danger: "text-red-500",
};

/** Label, colour, shape and pulse of each presence preset. Busy is red with a bar (do not disturb), not the agent's blue. */
export const STATUS_PRESETS: Record<StatusDotStatus, { label: string; tone: StatusDotTone; shape: StatusDotShape; pulse: boolean }> = {
  online: { label: "Online", tone: "success", shape: "dot", pulse: true },
  busy: { label: "Busy", tone: "danger", shape: "bar", pulse: false },
  away: { label: "Away", tone: "warning", shape: "moon", pulse: false },
  degraded: { label: "Degraded", tone: "warning", shape: "diamond", pulse: false },
  offline: { label: "Offline", tone: "neutral", shape: "ring", pulse: false },
};

const SIZE: Record<StatusDotSize, string> = {
  sm: "gap-1.5 text-xs [--su-sd-size:8px] [--su-sd-stroke:1.25px]",
  md: "gap-2 text-[13px] [--su-sd-size:10px] [--su-sd-stroke:1.5px]",
  lg: "gap-2 text-sm [--su-sd-size:12px] [--su-sd-stroke:1.75px]",
};

// Every shape is the same box with different settings, so a change of state is a morph rather than a swap. The minus
// and the crescent are holes in a mask (a bar and a disc that grow from nothing), so they show whatever surface the mark
// sits on. The registered lengths let the holes transition; without @property they appear at once.
const CSS = `
@property --su-sd-bite { syntax: "<length>"; inherits: false; initial-value: 0px; }
@property --su-sd-bar { syntax: "<length>"; inherits: false; initial-value: 0px; }
[data-su-sd-dot] {
  --su-sd-bite: 0px;
  --su-sd-bar: 0px;
  --su-sd-mask: radial-gradient(circle at 22% 22%, transparent calc(var(--su-sd-bite) - .3px), #000 calc(var(--su-sd-bite) + min(.3px, var(--su-sd-bite)))), linear-gradient(#000 0 0) center / var(--su-sd-bar) max(1.5px, calc(var(--su-sd-size) * .2)) no-repeat;
  -webkit-mask: var(--su-sd-mask);
  -webkit-mask-composite: xor;
  mask: var(--su-sd-mask);
  mask-composite: exclude;
  transition: background-color var(--su-dur, 200ms) var(--su-ease-out, ease-out), border-radius var(--su-dur, 200ms) var(--su-ease-out, ease-out), transform var(--su-dur-glide, 420ms) var(--su-ease-glide, cubic-bezier(.2,.8,.2,1)), --su-sd-bite var(--su-dur-glide, 420ms) var(--su-ease-glide, cubic-bezier(.2,.8,.2,1)), --su-sd-bar var(--su-dur-glide, 420ms) var(--su-ease-glide, cubic-bezier(.2,.8,.2,1));
}
[data-su-sd-shape="ring"] [data-su-sd-dot] { background-color: transparent; }
[data-su-sd-shape="diamond"] [data-su-sd-dot] { border-radius: 1.5px; transform: rotate(45deg) scale(.8); }
[data-su-sd-shape="bar"] [data-su-sd-dot] { --su-sd-bar: calc((var(--su-sd-size) - 2 * var(--su-sd-stroke)) * .7); }
[data-su-sd-shape="moon"] [data-su-sd-dot] { --su-sd-bite: calc(var(--su-sd-size) * .4); }
@keyframes su-sd-breathe { 0% { opacity: .42; transform: scale(1); } 65%, 100% { opacity: 0; transform: scale(2.6); } }
@keyframes su-sd-in { from { opacity: 0; transform: translateY(.35em); filter: blur(2px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes su-sd-out { from { opacity: 1; transform: none; filter: none; } to { opacity: 0; transform: translateY(-.35em); filter: blur(2px); } }
@media (prefers-reduced-motion: reduce) {
  [data-su-sd-dot] { transition-duration: 0ms; }
}
/* In a PDF the minus is not cut out of the mask, so it is drawn in the page colour. */
@media print {
  [data-su-sd-shape="bar"] [data-su-sd-dot] { -webkit-mask: none; mask: none; background-image: linear-gradient(var(--background, #fff) 0 0); background-position: center; background-size: var(--su-sd-bar) max(1.5px, calc(var(--su-sd-size) * .2)); background-repeat: no-repeat; }
}
`;

/** The visible label: the new text rises in while the old one leaves upward, and the slot springs to the new width. */
function MorphLabel({ text }: { text: string }) {
  const slot = useRef<HTMLSpanElement>(null);
  const measure = useRef<HTMLSpanElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  const [shown, setShown] = useState({ text, prev: null as string | null, n: 0 });
  if (shown.text !== text) setShown({ text, prev: shown.text, n: shown.n + 1 });

  // The slot holds an explicit width from the first measure, so every later change springs from the old width.
  useLayoutEffect(() => {
    const node = measure.current;
    const box = slot.current;
    if (!node || !box) return;
    const write = (w: number) => {
      box.style.width = `${w}px`;
    };
    spring.current ??= createSpring(Math.ceil(node.getBoundingClientRect().width), { config: SPRING.glide, onUpdate: write });
    const s = spring.current;
    let first = true;
    const fit = () => {
      const w = Math.ceil(node.getBoundingClientRect().width);
      if (!w) return;
      if (first) s.jump(w);
      else s.set(w);
      first = false;
    };
    fit();
    if (typeof ResizeObserver === "undefined") return () => s.stop();
    const ro = new ResizeObserver(() => {
      const w = Math.ceil(node.getBoundingClientRect().width);
      if (w && w !== Math.round(s.target)) s.set(w);
    });
    ro.observe(node);
    return () => {
      ro.disconnect();
      s.stop();
    };
  }, []);

  return (
    <span ref={slot} className="relative inline-block overflow-clip align-top [overflow-clip-margin:4px]">
      <span ref={measure} aria-hidden="true" className="invisible absolute top-0 left-0 w-max">
        {shown.text}
      </span>
      {shown.prev !== null && (
        <span
          key={`out-${shown.n}`}
          aria-hidden="true"
          onAnimationEnd={() => setShown((s) => (s.n === shown.n ? { ...s, prev: null } : s))}
          className="absolute top-0 left-0 block w-max animate-[su-sd-out_var(--su-dur-fast,120ms)_var(--su-ease-out,ease-out)_forwards] motion-reduce:hidden"
        >
          {shown.prev}
        </span>
      )}
      <span key={`in-${shown.n}`} className={cn("block w-max", shown.n > 0 && "motion-safe:animate-[su-sd-in_var(--su-dur,200ms)_var(--su-ease-out,ease-out)_both]")}>
        {shown.text}
      </span>
    </span>
  );
}

export interface StatusDotProps {
  /** Agent state. busy and blocked pulse. Ignored for colour and shape when `status` is set. */
  state?: StatusDotState;
  /** Busy and blocked ping (online in the shaped variant). Pass false to keep the colour and drop the ping, e.g. when several dots share a screen. */
  pulse?: boolean;
  /** A colour role in place of the state's colour; the pulse still follows `state`. */
  tone?: StatusDotTone;
  /** Accessible label, defaulting to a word for the state; false makes the mark decorative. Shown when `showLabel` is set. */
  label?: string | false;
  className?: string;
  /** Shaped variant: a presence preset with its own label, colour, shape and pulse. */
  status?: StatusDotStatus;
  /** Shaped variant: the outline (overrides the preset's). Setting it on a plain `state` turns the shaped mark on too. */
  shape?: StatusDotShape;
  /** Shaped variant: show the label beside the mark; it morphs on change without the width jumping. */
  showLabel?: boolean;
  /** Shaped variant: announce label changes politely. Use it for the one status that matters, not every row of a list. */
  announce?: boolean;
  /** Shaped variant: mark size, 8, 10 or 12px. Default "md". */
  size?: StatusDotSize;
}

/**
 * Small coloured dot for a state; busy and blocked pulse. Pass `label` to announce it.
 * Pass `status`, `shape` or `showLabel` for the shaped variant: each state has its own outline as well as its colour
 * (so it does not rest on colour alone), a change morphs the outline in place, and the optional label rolls over.
 */
export function StatusDot({ state = "idle", tone, label, className, pulse = true, status, shape, showLabel, announce = false, size = "md" }: StatusDotProps) {
  if (status === undefined && shape === undefined && !showLabel) {
    const live = (state === "busy" || state === "blocked") && pulse;
    return (
      <span
        role={label === false ? undefined : "img"}
        aria-label={label === false ? undefined : label ?? LABEL[state]}
        aria-hidden={label === false || undefined}
        className={cn("relative inline-flex size-2 flex-none", className)}
      >
        {live && <span className={cn("absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping", statusDotVariants({ state, tone }))} />}
        <span className={cn("relative size-full rounded-full", statusDotVariants({ state, tone }))} />
      </span>
    );
  }

  const preset = status ? STATUS_PRESETS[status] : undefined;
  const text = label === false ? "" : label ?? preset?.label ?? LABEL[state];
  const ink = tone ? TONE_INK[tone] : preset ? TONE_INK[preset.tone] : STATE_INK[state];
  const resolvedShape = shape ?? preset?.shape ?? "dot";
  const live = pulse && (preset ? preset.pulse : state === "busy" || state === "blocked");
  return (
    <span
      data-su-sd-shape={resolvedShape}
      data-status={status ?? state}
      role={announce && text ? "status" : undefined}
      aria-live={announce && text ? "polite" : undefined}
      aria-hidden={text ? undefined : true}
      className={cn("inline-flex items-center align-middle leading-5 font-medium whitespace-nowrap text-muted-foreground", SIZE[size], className)}
    >
      <style href="su-status-dot" precedence="default">
        {CSS}
      </style>
      <span aria-hidden="true" className={cn("relative inline-grid size-(--su-sd-size) flex-none place-items-center", ink)}>
        {live && <span className="pointer-events-none absolute inset-0 rounded-full bg-current opacity-0 motion-safe:animate-[su-sd-breathe_2800ms_var(--su-ease-out,ease-out)_infinite]" />}
        <span data-su-sd-dot="" className="relative box-border size-full rounded-full border-solid border-current bg-current" style={{ borderWidth: "var(--su-sd-stroke)" } as CSSProperties} />
      </span>
      {text && (showLabel ? <MorphLabel text={text} /> : <span className="sr-only">{text}</span>)}
    </span>
  );
}

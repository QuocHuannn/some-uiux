"use client";
/** @registry name="action-swap" type="ui" title="Action Swap" description="A button whose label is the state it is in, morphing to the next state on press: Follow to Following, Add to library to Saved, Send invite to Sent. Shared letters stay put while the rest rolls, the width springs, and an async step shows a spinner (folding to a circle without a pending label) or a failure that falls back." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/action-swap/action-swap.tsx via https://uiarc.dev/r/action-swap.json (fetched 2026-12-15).

/**
 * ActionSwap: cycles through `states` (the first is the start; the last wraps to the first), one press per step.
 * `onAction(next, current)` runs first: a promise shows the working face (a spinner and the next state's
 * `pendingLabel`, or the pill folds into a circle around the spinner) for at least 450ms, so a fast answer still
 * reads as a step; a rejection shows `failureLabel` with an alert for 1.8s, then the current state again. A state
 * with `holdFor` moves on by itself (Sent, then Send again). Letters both labels share at the start or end keep their
 * place; the changed run leaves upward and the new one rises in, one letter after another, while the width springs
 * (SPRING.glide). Presses while working are ignored (aria-busy, still focusable). Each new state is announced.
 * Reduced motion: labels and widths change at once.
 */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, SPRING, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { buttonClass } from "../button";
import { Spinner } from "../spinner";

export type ActionSwapTone = "primary" | "secondary" | "success" | "warning";

export interface ActionSwapState {
  id: string;
  label: string;
  icon?: ReactNode;
  /** "primary" and "secondary" are the Button looks; "success" and "warning" tint the chip and colour the icon. Default "primary". */
  tone?: ActionSwapTone;
  /** Shown beside the spinner while onAction runs on the way into this state, e.g. "Sending" before "Sent". Without it the pill folds into a circle. */
  pendingLabel?: string;
  /** ms to stay in this state before moving on by itself, for a brief confirmation such as "Sent". */
  holdFor?: number;
}

export interface ActionSwapProps {
  states: ActionSwapState[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, state: ActionSwapState) => void;
  /** Runs on press before moving on. A promise shows the working face; a rejection shows `failureLabel`, then the current state. */
  onAction?: (next: ActionSwapState, current: ActionSwapState) => void | PromiseLike<unknown>;
  /** Default "Try again". */
  failureLabel?: string;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  className?: string;
}

type Phase = { kind: "idle" } | { kind: "working"; target: ActionSwapState } | { kind: "failed" };
const IDLE: Phase = { kind: "idle" };
const FAILURE_HOLD = 1800;
/** A fast answer still shows the working face long enough to read as a step. */
const MIN_WORKING = 450;

const TONE: Record<ActionSwapTone | "danger", string> = {
  primary: "",
  secondary: "",
  success:
    "bg-emerald-500/[0.09] text-foreground shadow-[0_0_0_1px_rgb(16_185_129/0.28)] not-disabled:hover:bg-emerald-500/[0.13] dark:bg-emerald-500/12 dark:shadow-[0_0_0_1px_rgb(52_211_153/0.25)] [&_[data-icon]]:text-emerald-600 dark:[&_[data-icon]]:text-emerald-400",
  warning:
    "bg-amber-500/[0.1] text-foreground shadow-[0_0_0_1px_rgb(245_158_11/0.32)] not-disabled:hover:bg-amber-500/[0.15] dark:bg-amber-500/12 dark:shadow-[0_0_0_1px_rgb(251_191_36/0.25)] [&_[data-icon]]:text-amber-600 dark:[&_[data-icon]]:text-amber-400",
  danger:
    "bg-red-500/[0.08] text-foreground shadow-[0_0_0_1px_rgb(239_68_68/0.22)] dark:bg-red-500/12 dark:shadow-[0_0_0_1px_rgb(248_113_113/0.24)] [&_[data-icon]]:text-red-600 dark:[&_[data-icon]]:text-red-400",
};

const Alert = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 5v3.5M8 10.9v.1" />
  </svg>
);

interface Glyph {
  key: string;
  char: string;
  /** Position among the new letters, for the stagger; -1 for a kept letter. */
  order: number;
}

/** The new label's letters: those shared with the old label at the start or end keep their keys, the rest are new. */
function diffGlyphs(prev: Glyph[], prevText: string, text: string, seq: number): { glyphs: Glyph[]; gone: Glyph[] } {
  const a = [...prevText];
  const b = [...text];
  let start = 0;
  let end = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  // A single shared letter is a coincidence, not a word staying put.
  if (start < 2) start = 0;
  if (end < 2) end = 0;
  const kept = (g: Glyph) => ({ ...g, order: -1 });
  const fresh = b.slice(start, b.length - end).map((char, i) => ({ key: `${seq}:${i}`, char, order: i }));
  const glyphs = [...prev.slice(0, start).map(kept), ...fresh, ...prev.slice(prev.length - end).map(kept)];
  // The old letters, with the kept ones marked as spacers, so the leaving run fades from exactly where it was.
  const gone = prev.map((g, i) => ({ ...g, order: i >= start && i < prev.length - end ? 0 : -1 }));
  return { glyphs, gone };
}

function useGlyphs(text: string) {
  const [s, setS] = useState(() => ({ text, seq: 0, lead: 0, glyphs: [...text].map((char, i) => ({ key: `0:${i}`, char, order: -1 })), gone: [] as Glyph[] }));
  if (s.text === text) return s;
  const seq = s.seq + 1;
  // Letters that grow out of a folded pill wait a beat, so they arrive as the shape opens.
  const next = { text, seq, lead: s.text ? 0 : 60, ...diffGlyphs(s.glyphs, s.text, text, seq) };
  setS(next);
  return next;
}

export function ActionSwap({ states, value, defaultValue, onValueChange, onAction, failureLabel = "Try again", size = "md", disabled, className }: ActionSwapProps) {
  const [ownValue, setOwnValue] = useState(defaultValue ?? states[0]?.id ?? "");
  const [phase, setPhase] = useState<Phase>(IDLE);
  const [spoken, setSpoken] = useState("");
  const run = useRef(0);
  const activeValue = value ?? ownValue;
  const index = Math.max(0, states.findIndex((s) => s.id === activeValue));
  const current = states[index] ?? states[0];
  const next = states[(index + 1) % states.length] ?? current;
  const inactive = disabled || states.length < 2;
  const working = phase.kind === "working";
  const folded = working && !phase.target.pendingLabel;

  const commit = (to: ActionSwapState) => {
    setPhase(IDLE);
    if (value === undefined) setOwnValue(to.id);
    setSpoken(to.label);
    onValueChange?.(to.id, to);
  };
  const fail = () => {
    setPhase({ kind: "failed" });
    setSpoken(failureLabel);
  };
  const advance = () => {
    if (!current || !next || inactive || working) return;
    const to = next;
    const id = ++run.current;
    let result: void | PromiseLike<unknown>;
    try {
      result = onAction?.(to, current);
    } catch {
      fail();
      return;
    }
    if (!result || typeof result.then !== "function") return commit(to);
    setPhase({ kind: "working", target: to });
    setSpoken(to.pendingLabel ?? "Working");
    const started = performance.now();
    const settle = (done: () => void) => window.setTimeout(() => run.current === id && done(), Math.max(0, MIN_WORKING - (performance.now() - started)));
    result.then(
      () => settle(() => commit(to)),
      () => settle(fail),
    );
  };

  // Timers read the latest props through a ref, so a parent re-render never restarts a hold.
  const latest = useRef({ commit, next });
  useLayoutEffect(() => {
    latest.current = { commit, next };
  });
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );
  const holdFor = phase.kind === "idle" ? current?.holdFor : undefined;
  useEffect(() => {
    if (!holdFor) return;
    const t = window.setTimeout(() => latest.current.next && latest.current.commit(latest.current.next), holdFor);
    return () => window.clearTimeout(t);
  }, [holdFor, current?.id]);
  useEffect(() => {
    if (phase.kind !== "failed") return;
    const t = window.setTimeout(() => setPhase(IDLE), FAILURE_HOLD);
    return () => window.clearTimeout(t);
  }, [phase]);

  const view =
    phase.kind === "working"
      ? { key: "working", label: phase.target.pendingLabel ?? "", icon: <Spinner className="size-full" label="" />, tone: current?.tone ?? "primary" }
      : phase.kind === "failed"
        ? { key: "failed", label: failureLabel, icon: <Alert />, tone: "danger" as const }
        : { key: `state:${current?.id}`, label: current?.label ?? "", icon: current?.icon, tone: current?.tone ?? "primary" };

  const { glyphs, gone, seq, lead } = useGlyphs(view.label);

  /* The label slot springs its width to the new text (0 when the pill folds); other resizes just follow. */
  const slot = useRef<HTMLSpanElement>(null);
  const row = useRef<HTMLSpanElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  const restWidth = useRef<number | null>(null);
  useLayoutEffect(() => {
    const s = slot.current;
    const r = row.current;
    if (!s || !r) return;
    spring.current ??= createSpring(0, {
      config: SPRING.glide,
      onUpdate: (v) => {
        s.style.width = `${Math.max(0, v)}px`;
      },
      onRest: () => {
        s.style.width = "";
        restWidth.current = s.offsetWidth;
      },
    });
    const sp = spring.current;
    const to = r.offsetWidth;
    const from = sp.running ? sp.value : restWidth.current;
    if (from === null || prefersReducedMotion() || Math.abs(from - to) < 0.5) {
      sp.jump(to);
      s.style.width = "";
      restWidth.current = to;
      return;
    }
    sp.jump(from);
    sp.set(to);
  }, [seq]);
  useEffect(() => () => spring.current?.stop(), []);

  if (!current) return null;
  const chip = view.tone === "secondary" || view.tone === "primary" ? view.tone : "secondary";
  const hasIcon = Boolean(view.icon);

  return (
    <>
      <MotionStyle />
      <button
        type="button"
        disabled={inactive}
        aria-disabled={working || undefined}
        aria-busy={working || undefined}
        data-phase={phase.kind}
        data-tone={view.tone}
        onClick={advance}
        className={buttonClass(
          chip,
          size,
          false,
          cn(
            "relative gap-0 rounded-full transition-[background-color,color,box-shadow,scale,padding] motion-reduce:transition-none",
            TONE[view.tone],
            working && "cursor-progress",
            folded && (size === "sm" ? "px-1.5 pointer-coarse:px-2.5" : size === "md" ? "px-2 pointer-coarse:px-3" : "px-2.5 pointer-coarse:px-3.5"),
            className,
          ),
        )}
      >
        {/* The icon cell: the outgoing and incoming glyphs share it and crossfade; its width closes when a state has none. */}
        <span
          aria-hidden="true"
          className={cn(
            "grid flex-none place-items-center overflow-hidden transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
            size === "sm" ? "h-3.5" : "h-4",
            hasIcon ? (size === "sm" ? "w-3.5" : "w-4") : "w-0",
          )}
        >
          {hasIcon && (
            <span key={view.key} data-icon="" data-su-m={phase.kind === "failed" ? "shake" : seq ? "pop" : undefined} className="col-start-1 row-start-1 grid size-full place-items-center [&>svg]:size-full">
              {view.icon}
            </span>
          )}
        </span>
        <span ref={slot} aria-hidden="true" className="relative inline-flex min-w-0 overflow-hidden">
          <span ref={row} className={cn("relative inline-flex flex-none whitespace-pre", hasIcon && view.label && "ps-2")}>
            {glyphs.map((g) => (
              <span
                key={g.key}
                className={cn("inline-block", g.order >= 0 && seq > 0 && "animate-[su-action-swap-in_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none")}
                style={g.order >= 0 ? { animationDelay: `${Math.min(g.order * 14, 120) + lead}ms` } : undefined}
              >
                {g.char}
              </span>
            ))}
            {gone.some((g) => g.order >= 0) && (
              <span key={`gone-${seq}`} className="pointer-events-none absolute inset-y-0 start-0 inline-flex whitespace-pre motion-reduce:hidden" style={{ paddingInlineStart: "inherit" }}>
                {gone.map((g) => (
                  <span key={g.key} className={cn("inline-block", g.order < 0 ? "invisible" : "animate-[su-action-swap-out_var(--su-dur-fast)_var(--su-ease-out)_both]")}>
                    {g.char}
                  </span>
                ))}
              </span>
            )}
          </span>
        </span>
        <span className="sr-only">{view.label || current.label}</span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {spoken}
      </span>
    </>
  );
}

export default ActionSwap;

"use client";
/* Adapted from kyh/uicapsule (MIT, © 2023 Kaiyu Hsu) content/pattern-unlock/pattern-unlock.tsx @bbef4bc. */

/**
 * PatternUnlock: a grid of dots you join with one stroke to unlock. The line glows behind the finger, each dot it
 * catches swells with a ripple, a dot jumped over on a straight run is caught too, a wrong pattern turns red and shakes,
 * a right one turns green. It works without a pointer: arrow keys move a ring between dots, Space links the ringed dot,
 * the number keys 1–9 link a dot directly on a 3 × 3 grid, Backspace takes back the last one, Enter checks and Escape
 * clears. Screen readers hear how many dots are linked, never which ones.
 *
 * Changes from the source: keyboard entry, a polite count-only announcement, dots skipped on a straight line are linked
 * (the way pattern locks behave), a minimum length, async checks, a lock-out state, theme tokens instead of fixed
 * colours, a board that shrinks to fit, and reduced motion (no shake or ripple; colours and words still change).
 */

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";

export type PatternUnlockPhase = "idle" | "drawing" | "checking" | "error" | "success";

export interface PatternUnlockProps {
  /** Dots per side. */
  grid?: 3 | 4 | 5;
  /** Says whether a finished pattern (dot indices, row by row from the top left) is right. May be async. */
  verify: (pattern: number[]) => boolean | Promise<boolean>;
  /** Called after a pattern passes, once the success state has shown. */
  onUnlock?: (pattern: number[]) => void;
  /** Called after a pattern fails (not for one that is too short). */
  onFail?: (pattern: number[]) => void;
  /** Fewest dots a pattern may have; shorter ones are refused without calling `verify`. */
  minLength?: number;
  /** Hide the line and the lit dots while drawing (for use in public). The count is still announced. */
  hidden?: boolean;
  /** Ignore input, e.g. during a lock-out. The board stays focusable and says why through `prompt`. */
  disabled?: boolean;
  /** Largest board size in px; the board shrinks with its container below that. */
  size?: number;
  /** Milliseconds the red state holds before the board clears. */
  errorHold?: number;
  /** Milliseconds the green state holds before `onUnlock` runs and the board clears. */
  successHold?: number;
  /** Line under the board when idle, and the hint shown while disabled. */
  prompt?: ReactNode;
  errorText?: string;
  successText?: string;
  checkingText?: string;
  /** Message for a pattern shorter than `minLength`. */
  tooShortText?: (min: number) => string;
  /** Accessible name of the board. */
  label?: string;
  /** Spoken after each linked or removed dot. Counts only, never positions. */
  countText?: (count: number) => string;
  className?: string;
  style?: CSSProperties;
}

interface Point {
  x: number;
  y: number;
}

const UNIT = 100;
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Dots strictly between `from` and `to` on a straight grid line (a knight-like jump has none). */
function between(from: number, to: number, grid: number): number[] {
  const [r0, c0, r1, c1] = [Math.floor(from / grid), from % grid, Math.floor(to / grid), to % grid];
  const dr = r1 - r0;
  const dc = c1 - c0;
  const steps = gcd(dr, dc);
  const out: number[] = [];
  for (let s = 1; s < steps; s++) out.push((r0 + (dr / steps) * s) * grid + c0 + (dc / steps) * s);
  return out;
}

/** The path with `dot` linked, plus any unlinked dot it jumped over in a straight line. */
function link(path: number[], dot: number, grid: number): number[] {
  if (path.includes(dot)) return path;
  const last = path.at(-1);
  const skipped = last === undefined ? [] : between(last, dot, grid).filter((d) => !path.includes(d));
  return [...path, ...skipped, dot];
}

const STROKE: Record<PatternUnlockPhase, string> = {
  idle: "var(--primary)",
  drawing: "var(--primary)",
  checking: "var(--primary)",
  error: "var(--color-red-500, #ef4444)",
  success: "var(--color-emerald-500, #10b981)",
};

/** A new grid size starts a fresh board: nothing half drawn carries over. */
export function PatternUnlock(props: PatternUnlockProps) {
  return <PatternBoard key={props.grid ?? 3} {...props} />;
}

function PatternBoard({
  grid = 3,
  verify,
  onUnlock,
  onFail,
  minLength = 4,
  hidden = false,
  disabled = false,
  size = 264,
  errorHold = 900,
  successHold = 1200,
  prompt = "Draw your pattern",
  errorText = "Wrong pattern. Try again.",
  successText = "Unlocked",
  checkingText = "Checking…",
  tooShortText = (min) => `Connect at least ${min} dots`,
  label = "Pattern lock",
  countText = (n) => (n === 0 ? "No dots linked" : `${n} ${n === 1 ? "dot" : "dots"} linked`),
  className,
  style,
}: PatternUnlockProps) {
  const total = grid * grid;
  const board = UNIT * grid;
  const [path, setPath] = useState<number[]>([]);
  const [phase, setPhase] = useState<PatternUnlockPhase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [ring, setRing] = useState(Math.floor(total / 2));
  const [keyboard, setKeyboard] = useState(false);
  const [focused, setFocused] = useState(false);
  const [said, setSaid] = useState("");
  const boardRef = useRef<HTMLDivElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<number[]>([]);
  const phaseRef = useRef<PatternUnlockPhase>("idle");
  const pointerRef = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const run = useRef(0);
  const ids = useId();
  const hintId = `${ids}-hint`;
  const statusId = `${ids}-status`;

  const set = useCallback((next: number[], nextPhase?: PatternUnlockPhase) => {
    pathRef.current = next;
    setPath(next);
    if (nextPhase) {
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
    }
  }, []);

  const clear = useCallback(() => {
    clearTimeout(timer.current);
    run.current++;
    pointerRef.current = null;
    setCursor(null);
    setMessage(null);
    set([], "idle");
  }, [set]);

  // Unmounting also drops a pending async check, so onUnlock / onFail never run for a board that is gone.
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      run.current++;
    },
    [],
  );

  // A lock-out drops whatever was half drawn, with its pending timer, which live in refs.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the reset also clears refs and a timer, so it cannot be derived during render
    if (disabled) clear();
  }, [disabled, clear]);

  const announce = (text: string) => setSaid((prev) => (prev === text ? `${text}\u00a0` : text));

  const shake = () => {
    const el = shakeRef.current;
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
    el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-10px)" }, { transform: "translateX(9px)" }, { transform: "translateX(-6px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }], { duration: 420, easing: EASE.inOut });
  };

  const finish = async () => {
    const pattern = pathRef.current;
    pointerRef.current = null;
    setCursor(null);
    if (pattern.length === 0) {
      set([], "idle");
      return;
    }
    const token = ++run.current;
    if (pattern.length < minLength) {
      const text = tooShortText(minLength);
      set(pattern, "error");
      setMessage(text);
      announce(text);
      shake();
      timer.current = setTimeout(() => token === run.current && clear(), errorHold);
      return;
    }
    set(pattern, "checking");
    setMessage(null);
    let ok = false;
    try {
      const result = verify(pattern);
      if (result instanceof Promise) {
        setMessage(checkingText);
        ok = await result;
      } else ok = result;
    } catch {
      ok = false;
    }
    if (token !== run.current) return;
    if (ok) {
      set(pattern, "success");
      setMessage(successText);
      announce(successText);
      timer.current = setTimeout(() => {
        if (token !== run.current) return;
        clear();
        onUnlock?.(pattern);
      }, successHold);
    } else {
      set(pattern, "error");
      setMessage(errorText);
      announce(errorText);
      shake();
      onFail?.(pattern);
      timer.current = setTimeout(() => token === run.current && clear(), errorHold);
    }
  };

  const busy = phase === "checking" || phase === "error" || phase === "success";

  const add = (dot: number) => {
    if (disabled || busy) return;
    const prev = pathRef.current;
    const next = link(prev, dot, grid);
    if (next === prev) return;
    if (phaseRef.current === "idle") setMessage(null);
    set(next, "drawing");
    announce(countText(next.length));
  };

  const center = (i: number): Point => ({ x: (i % grid) * UNIT + UNIT / 2, y: Math.floor(i / grid) * UNIT + UNIT / 2 });

  const local = (e: { clientX: number; clientY: number }): Point | null => {
    const r = boardRef.current?.getBoundingClientRect();
    if (!r || r.width === 0) return null;
    return { x: ((e.clientX - r.left) / r.width) * board, y: ((e.clientY - r.top) / r.height) * board };
  };

  const hit = (p: Point) => {
    for (let i = 0; i < total; i++) {
      const c = center(i);
      if (Math.hypot(c.x - p.x, c.y - p.y) < UNIT * 0.34) return i;
    }
    return -1;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || busy || e.button > 0 || pointerRef.current !== null) return;
    setKeyboard(false);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointerRef.current = e.pointerId;
    set([], "drawing");
    setMessage(null);
    const p = local(e);
    if (!p) return;
    setCursor(p);
    const i = hit(p);
    if (i >= 0) add(i);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerRef.current !== e.pointerId) return;
    const p = local(e);
    if (!p) return;
    setCursor(p);
    const i = hit(p);
    if (i >= 0) add(i);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerRef.current !== e.pointerId) return;
    void finish();
  };
  const onPointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerRef.current !== e.pointerId) return;
    clear();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const r = Math.floor(ring / grid);
    const c = ring % grid;
    const move = (nr: number, nc: number) => {
      e.preventDefault();
      setKeyboard(true);
      setRing(Math.max(0, Math.min(grid - 1, nr)) * grid + Math.max(0, Math.min(grid - 1, nc)));
    };
    if (e.key === "ArrowUp") return move(r - 1, c);
    if (e.key === "ArrowDown") return move(r + 1, c);
    if (e.key === "ArrowLeft") return move(r, c - 1);
    if (e.key === "ArrowRight") return move(r, c + 1);
    if (e.key === "Home") return move(r, 0);
    if (e.key === "End") return move(r, grid - 1);
    if (e.key === "Escape") {
      if (pathRef.current.length === 0 || busy) return;
      e.preventDefault();
      clear();
      announce(countText(0));
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      setKeyboard(true);
      add(ring);
      return;
    }
    if (grid === 3 && /^[1-9]$/.test(e.key)) {
      e.preventDefault();
      const dot = Number(e.key) - 1;
      // In hidden mode no ring follows the number keys: it would show the pattern to onlookers.
      if (!hidden) {
        setKeyboard(true);
        setRing(dot);
      }
      add(dot);
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      if (disabled || busy || pathRef.current.length === 0) return;
      const next = pathRef.current.slice(0, -1);
      set(next, next.length ? "drawing" : "idle");
      announce(countText(next.length));
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (disabled || busy || phaseRef.current !== "drawing") return;
      void finish();
    }
  };

  const stroke = STROKE[phase];
  const points = path.map(center);
  // The cursor is only set while a pointer draws.
  const trail = phase === "drawing" && cursor ? [...points, cursor] : points;
  const lit = hidden ? [] : path;
  const status = disabled ? prompt : (message ?? (phase === "drawing" ? countText(path.length) : prompt));
  const tone = phase === "error" ? "text-red-600 dark:text-red-400" : phase === "success" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground";
  const showRing = focused && keyboard && !busy;

  return (
    <div data-slot="pattern-unlock" data-su-pattern-state={phase} className={cn("flex w-full flex-col items-center gap-4 rounded-[28px] border border-border bg-card px-5 py-6 text-card-foreground shadow-sm", className)} style={style}>
      <MotionStyle />
      <p id={statusId} className={cn("flex min-h-5 items-center gap-1.5 text-center text-sm font-medium transition-colors", tone, disabled && "text-muted-foreground")}>
        {phase === "success" ? (
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="7" width="10" height="7" rx="1.5" />
            <path d="M5.5 7V5a2.5 2.5 0 0 1 4.9-.7" />
          </svg>
        ) : null}
        <span key={phase === "success" ? "ok" : "line"} className={cn(phase === "success" && "su-m-text")}>
          {status}
        </span>
      </p>
      <div ref={shakeRef} className="w-full" style={{ maxWidth: size }}>
        <div
          ref={boardRef}
          role="application"
          aria-roledescription="pattern lock"
          aria-label={label}
          aria-describedby={`${hintId} ${statusId}`}
          aria-disabled={disabled || undefined}
          aria-busy={phase === "checking" || undefined}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onLostPointerCapture={(e) => pointerRef.current === e.pointerId && void finish()}
          onContextMenu={(e) => e.preventDefault()}
          className={cn(
            "relative aspect-square w-full touch-none rounded-2xl outline-none select-none [-webkit-touch-callout:none]",
            "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring focus-visible:outline-solid",
            disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
          )}
        >
          <svg viewBox={`0 0 ${board} ${board}`} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
            {!hidden && trail.length > 1 ? (
              <polyline
                points={trail.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke={stroke}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                opacity={0.85}
                style={{ filter: `drop-shadow(0 0 6px ${stroke})`, transition: `stroke ${MOTION.base}ms ${EASE.out}` }}
              />
            ) : null}
          </svg>
          {Array.from({ length: total }, (_, i) => {
            const c = center(i);
            const on = lit.includes(i);
            return (
              <span key={i} aria-hidden="true" className="pointer-events-none absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `${(c.x / board) * 100}%`, top: `${(c.y / board) * 100}%` }}>
                {showRing && ring === i ? <span className="absolute size-9 rounded-full ring-2 ring-ring" /> : null}
                <span
                  className={cn("size-3 rounded-full motion-reduce:transition-none!", on ? "" : "bg-foreground/25")}
                  style={{ transform: on ? "scale(1.5)" : "scale(1)", backgroundColor: on ? stroke : undefined, transition: `transform ${MOTION.pop}ms ${EASE.pop}, background-color ${MOTION.base}ms ${EASE.out}` }}
                />
                {on && phase === "drawing" ? <span key={path.indexOf(i)} className="absolute size-6 rounded-full opacity-0 motion-safe:animate-[su-pattern-ripple_450ms_ease-out]" style={{ backgroundColor: stroke }} /> : null}
              </span>
            );
          })}
        </div>
      </div>
      <p id={hintId} className="sr-only">
        {grid === 3 ? "Use the number keys 1 to 9, read like a page from the top left, or the arrow keys and Space, to link dots. " : "Use the arrow keys to move between dots and Space to link one. "}
        Backspace removes the last dot, Enter checks the pattern and Escape clears it.
      </p>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

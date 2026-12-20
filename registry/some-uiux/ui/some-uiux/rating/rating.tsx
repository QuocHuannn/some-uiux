"use client";
/** @registry name="rating" type="ui" title="Rating" description="Star rating on native radios: whole or half steps, hover preview, a word per score, clear by pressing the score again or Delete, a read-only display that fills fractions, and RatingBreakdown with the average and a bar per score." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/rating.tsx @8385bba.
 *
 * Rating: a row of stars backed by one native radio per score (sr-only), so the group is a real radio group: Tab lands on
 * the checked score (or the first), the arrow keys move and check, and a form gets the value through `name`. The pointer
 * works on the stars themselves: hovering previews the score (half stars by the side of the star under the pointer) and a
 * press picks it. Pressing the picked score again, Delete or Backspace clears it when `clearable`. Digits 0–9 jump to a
 * whole score. `readOnly` draws a display (role img) that fills any fraction, e.g. 4.3.
 */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type RatingSize = "sm" | "md" | "lg";

/* ── Pure helpers (exported for tests) ── */

/** The scores a rating offers: 1…max, or 0.5…max in half steps. */
export function ratingScores(max: number, step: 1 | 0.5): number[] {
  const n = Math.round(max / step);
  return Array.from({ length: n }, (_, i) => +((i + 1) * step).toFixed(1));
}

/** How much of star `index` (0-based) is filled at `value`: 0…1. */
export function starFill(value: number, index: number): number {
  return Math.min(1, Math.max(0, value - index));
}

/** The score under a pointer at `fraction` (0 left edge, 1 right edge) of star `index`. */
export function scoreAt(index: number, fraction: number, step: 1 | 0.5): number {
  return step === 0.5 && fraction < 0.5 ? index + 0.5 : index + 1;
}

/** "3 stars", "1 star", "2.5 stars", plus the word for that score when there is one. */
export function scoreLabel(score: number, labels?: string[]): string {
  const base = `${score} ${score === 1 ? "star" : "stars"}`;
  const word = labels?.[Math.ceil(score) - 1];
  return word ? `${base}, ${word}` : base;
}

/* ── Glyph ── */

/** The default star: rounded points, drawn on a 24px grid. */
function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-full" fill="currentColor">
      <path d="M11.05 2.93a1.05 1.05 0 0 1 1.9 0l2.33 4.88 5.35.7c.88.12 1.23 1.2.59 1.81l-3.92 3.73.99 5.31c.16.87-.76 1.54-1.54 1.11L12 17.88l-4.75 2.59c-.78.43-1.7-.24-1.54-1.11l.99-5.31-3.92-3.73c-.64-.61-.29-1.69.59-1.81l5.35-.7z" />
    </svg>
  );
}

const SIZE: Record<RatingSize, { star: string; gap: string; text: string }> = {
  sm: { star: "size-4", gap: "gap-0.5", text: "text-[12px]" },
  md: { star: "size-5", gap: "gap-1", text: "text-[13px]" },
  lg: { star: "size-6", gap: "gap-1", text: "text-[13.5px]" },
};

/* ── Component ── */

export interface RatingProps {
  /** The score (0 = none). Controlled. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Called with the score under the pointer while hovering, and null when the pointer leaves. */
  onHoverChange?: (value: number | null) => void;
  /** Number of stars. Default 5. */
  max?: number;
  /** Whole or half stars. Default 1. */
  step?: 1 | 0.5;
  size?: RatingSize;
  /** Pressing the picked score again, Delete or Backspace clears it. Default true. */
  clearable?: boolean;
  /** A display, not an input: role img, any fraction, no focus. */
  readOnly?: boolean;
  disabled?: boolean;
  /** A word per whole score, e.g. ["Poor", "Fair", "Good", "Great", "Excellent"]. Read with the score and shown with `showLabel`. */
  labels?: string[];
  /** Shows the word (or "3.5 / 5") after the stars; it follows the hover. */
  showLabel?: boolean;
  /** Your own glyph instead of the star: an SVG that fills with currentColor and sizes to its box. */
  icon?: ReactNode;
  /** Name of the radios, for a form. */
  name?: string;
  required?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

/** Star rating on native radios: arrows move and pick, hover previews, a press on the picked score clears it. */
export function Rating({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  onHoverChange,
  max = 5,
  step = 1,
  size = "md",
  clearable = true,
  readOnly = false,
  disabled = false,
  labels,
  showLabel = false,
  icon,
  name,
  required,
  id,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
}: RatingProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [hover, setHover] = useState<number | null>(null);
  const auto = useId();
  const group = name ?? `${auto}-rating`;
  const stars = useRef<(HTMLSpanElement | null)[]>([]);
  const s = SIZE[size];
  const interactive = !readOnly && !disabled;
  const shown = interactive && hover !== null ? hover : value;

  const set = (next: number, from?: number) => {
    if (next === value) return;
    if (valueProp === undefined) setOwn(next);
    onValueChange?.(next);
    // A small pop on the star that took the press (rare confirm; reduced motion: none).
    const el = from !== undefined ? stars.current[from] : null;
    if (el && next > 0 && typeof el.animate === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: 280, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" });
    }
  };
  const setHovered = (next: number | null) => {
    if (next === hover) return;
    setHover(next);
    onHoverChange?.(next);
  };

  const pointerScore = (e: PointerEvent<HTMLSpanElement>, index: number) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const f = r.width ? (e.clientX - r.left) / r.width : 1;
    return scoreAt(index, rtl ? 1 - f : f, step);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if ((e.key === "Delete" || e.key === "Backspace") && clearable && value > 0) {
      e.preventDefault();
      set(0);
      return;
    }
    if (/^[0-9]$/.test(e.key)) {
      const n = Number(e.key);
      if (n > max || (n === 0 && !clearable)) return;
      e.preventDefault();
      const root = e.currentTarget;
      set(n, n > 0 ? n - 1 : undefined);
      // Keep focus on the radio that is now checked, so Tab order and the arrows continue from it.
      if (n > 0) requestAnimationFrame(() => root.querySelector<HTMLInputElement>(`input[value="${n}"]`)?.focus());
    }
  };

  const word = labels?.[Math.ceil(shown) - 1];
  const readout = shown > 0 ? (word ?? `${shown} / ${max}`) : labels ? "No rating" : `0 / ${max}`;

  const glyph = icon ?? <Star />;
  const row = (
    <span className={cn("flex items-center", s.gap)} onPointerLeave={() => setHovered(null)}>
      {Array.from({ length: max }, (_, i) => {
        const fill = starFill(shown, i);
        const scores = step === 0.5 ? [i + 0.5, i + 1] : [i + 1];
        return (
          <span
            key={i}
            ref={(el) => {
              stars.current[i] = el;
            }}
            data-slot="rating-star"
            onPointerMove={interactive ? (e) => setHovered(pointerScore(e, i)) : undefined}
            onPointerDown={interactive ? (e) => e.pointerType === "mouse" && e.preventDefault() : undefined}
            onClick={
              interactive
                ? (e) => {
                    const sc = pointerScore(e as unknown as PointerEvent<HTMLSpanElement>, i);
                    const next = clearable && sc === value ? 0 : sc;
                    set(next, i);
                    // The pointer still rests on the star: without this the preview would keep showing the cleared score.
                    if (next === 0) setHovered(null);
                    e.currentTarget.querySelector<HTMLInputElement>(`input[value="${next || sc}"]`)?.focus({ preventScroll: true });
                  }
                : undefined
            }
            className={cn(
              "relative grid flex-none place-items-center rounded-[4px]",
              s.star,
              interactive && "cursor-pointer",
              // The ring of the radio inside, drawn around the whole star.
              "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-solid",
            )}
          >
            <span aria-hidden="true" className="absolute inset-0 text-[color-mix(in_srgb,var(--foreground)_14%,transparent)] [&>svg]:size-full">
              {glyph}
            </span>
            <span
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden text-[color:var(--su-rating,var(--color-amber-400))] transition-[clip-path] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none [&>svg]:size-full"
              style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}
            >
              {glyph}
            </span>
            {/* Disabled keeps its radios (disabled), so the group still says what the score is. */}
            {!readOnly &&
              scores.map((sc) => (
                <input
                  key={sc}
                  type="radio"
                  name={group}
                  value={sc}
                  checked={value === sc}
                  required={required}
                  disabled={disabled}
                  aria-label={scoreLabel(sc, labels)}
                  onChange={() => set(sc, i)}
                  onClick={(e) => e.stopPropagation()}
                  // Visually hidden, but anchored at the star's edge so the browser scrolls to the star and tools that look
                  // for the focus ring around the focused element find the star's ring there.
                  className="sr-only top-1/2 left-0"
                />
              ))}
          </span>
        );
      })}
    </span>
  );

  return (
    <div
      id={id}
      role={readOnly ? "img" : "radiogroup"}
      aria-label={readOnly ? (ariaLabel ? `${ariaLabel}: ${value} out of ${max}` : `Rated ${value} out of ${max}`) : ariaLabel}
      aria-labelledby={readOnly ? undefined : labelledBy}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      aria-required={!readOnly && required ? true : undefined}
      data-slot="rating"
      onKeyDown={onKeyDown}
      className={cn("inline-flex items-center gap-2", disabled && "opacity-50", className)}
    >
      {row}
      {disabled && name && value > 0 && <input type="hidden" name={name} value={value} />}
      {showLabel && (
        <span aria-hidden="true" className={cn("min-w-[4.5em] tabular-nums text-muted-foreground", s.text)}>
          {readout}
        </span>
      )}
    </div>
  );
}

/* ── Breakdown ──
   Rating breakdown adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/ui/rating-breakdown.tsx
   @2898c0d. Changes: the kit's read-only Rating, bars that slide (transform) and grow when first seen rather than on
   first paint, an optional filter (rows become toggle buttons), a container-query layout, an empty state. */

/** Votes per score: an array from the lowest score ([ones, twos, …]) or an object keyed by score. */
export type RatingCounts = readonly number[] | Readonly<Record<number, number>>;

export interface RatingBreakdownProps {
  counts: RatingCounts;
  /** Highest score. Default: the array's length, or 5. */
  max?: number;
  /** The score whose row is pressed, with `onScoreSelect`. */
  selected?: number | null;
  /** Makes each row a toggle button: called with its score, or null when the pressed row is pressed again. */
  onScoreSelect?: (score: number | null) => void;
  /** The big average. Default: one decimal ("4.6"). */
  formatAverage?: (average: number) => string;
  /** The count at the end of each row. Default: en-US grouping ("1,204"). */
  formatCount?: (count: number) => string;
  /** The line under the stars. Default: "1,204 ratings". */
  formatTotal?: (total: number) => string;
  /** Bars grow from zero the first time the breakdown scrolls into view. Default true. */
  animate?: boolean;
  /** Names the breakdown (list and buttons). Default "Ratings by score". */
  label?: string;
  icon?: ReactNode;
  className?: string;
}

const countOf = (counts: RatingCounts, score: number) => {
  const raw = Array.isArray(counts) ? (counts as readonly number[])[score - 1] : (counts as Record<number, number>)[score];
  return typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : 0;
};

/** The average and a bar per score, highest first. With `onScoreSelect` the rows filter, like a reviews page. */
export function RatingBreakdown({
  counts,
  max: maxProp,
  selected = null,
  onScoreSelect,
  formatAverage = (a) => a.toFixed(1),
  formatCount = (n) => n.toLocaleString("en-US"),
  formatTotal = (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "rating" : "ratings"}`,
  animate = true,
  label = "Ratings by score",
  icon,
  className,
}: RatingBreakdownProps) {
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(!animate);
  const max = Math.max(1, Math.round(maxProp ?? (Array.isArray(counts) ? counts.length : 5)));
  const scores = Array.from({ length: max }, (_, i) => max - i);
  let total = 0;
  let sum = 0;
  for (const s of scores) {
    const n = countOf(counts, s);
    total += n;
    sum += n * s;
  }
  const average = total ? sum / total : 0;
  const shownAverage = Math.round(average * 10) / 10;

  // Grow the bars once, when the breakdown first comes into view (reduced motion draws them without a transition).
  useEffect(() => {
    const el = root.current;
    if (seen || !el) return;
    if (typeof IntersectionObserver !== "function") return void queueMicrotask(() => setSeen(true));
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  return (
    <div ref={root} data-slot="rating-breakdown" className={cn("@container w-full", className)}>
      <div className="flex flex-col gap-5 @md:flex-row @md:items-center @md:gap-8">
        <div className="flex shrink-0 flex-col items-center gap-1.5 @md:w-36">
          {/* The stars below carry the average for screen readers ("Average: 4.4 out of 5"). */}
          <span aria-hidden="true" className="text-5xl font-semibold tracking-tight tabular-nums">
            {total ? formatAverage(average) : "–"}
          </span>
          <Rating readOnly value={shownAverage} max={max} size="sm" icon={icon} aria-label="Average" />
          <span className="text-[12.5px] text-muted-foreground tabular-nums">{formatTotal(total)}</span>
        </div>
        <ul aria-label={label} className="flex min-w-0 flex-1 flex-col gap-1">
          {scores.map((score, i) => {
            const n = countOf(counts, score);
            const pct = total ? (n / total) * 100 : 0;
            const text = `${score} ${score === 1 ? "star" : "stars"}: ${formatCount(n)}, ${Math.round(pct)}%`;
            const pressed = selected === score;
            const inner = (
              <>
                <span aria-hidden="true" className="flex w-7 shrink-0 items-center justify-end gap-0.5 text-[13px] font-medium tabular-nums">
                  {score}
                  <span className="size-3 text-[color:var(--su-rating,var(--color-amber-400))] [&>svg]:size-full">{icon ?? <Star />}</span>
                </span>
                <span aria-hidden="true" className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted rtl:-scale-x-100">
                  <span
                    className={cn(
                      "absolute inset-0 rounded-full bg-[color:var(--su-rating,var(--color-amber-400))] transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none",
                      selected !== null && !pressed && "opacity-45",
                    )}
                    style={{ transform: `translateX(${(seen ? pct : 0) - 100}%)`, transitionDelay: seen ? `${i * 60}ms` : undefined }}
                  />
                </span>
                <span aria-hidden="true" className="w-12 shrink-0 text-end text-[12.5px] text-muted-foreground tabular-nums">
                  {formatCount(n)}
                </span>
              </>
            );
            return (
              <li key={score}>
                {onScoreSelect ? (
                  <button
                    type="button"
                    aria-pressed={pressed}
                    aria-label={text}
                    onClick={() => onScoreSelect(pressed ? null : score)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md px-1.5 py-1 text-start transition-colors hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:outline-solid",
                      pressed && "bg-muted",
                    )}
                  >
                    {inner}
                  </button>
                ) : (
                  <div className="flex items-center gap-3 px-1.5 py-1">
                    <span className="sr-only">{text}</span>
                    {inner}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

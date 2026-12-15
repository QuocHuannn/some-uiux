"use client";
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/blocks/comparison-table/comparison-table.tsx via https://uiarc.dev/r/comparison-table.json (fetched 2026-12-15).

/**
 * Shared pieces of Plan Comparison and Comparison Table: the value type, its text for screen readers and for "only
 * differences", the included / partial / not included marks with a legend, and a row presence that folds a table row
 * open and closed (every cell's content rides the kit fold, grid rows 0fr to 1fr, so the row never jumps).
 */

import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";

/** true: included. false: not included. "partial": limited (say how in a note). A string prints as written ("30 days"). */
export type ComparisonMark = boolean | "partial" | string;
/** A mark, or a mark with a short note printed under it ("Enterprise plan"). */
export type ComparisonValue = ComparisonMark | { value: ComparisonMark; note?: string };

/** The mark and note of a value; a missing value reads as not included. */
export function readValue(value: ComparisonValue | undefined): { value: ComparisonMark; note?: string } {
  if (value === undefined) return { value: false };
  if (typeof value === "object") return value;
  return { value };
}

/** What a value reads as: "Included", "Partial", "Not included" or its text. */
export function markText(mark: ComparisonMark): string {
  if (mark === true) return "Included";
  if (mark === false) return "Not included";
  if (mark === "partial") return "Partial";
  return mark;
}

/** Whether every value reads the same (rows like this drop out under "only differences"). Notes do not count. */
export function sameValues(values: (ComparisonValue | undefined)[]): boolean {
  const texts = values.map((v) => markText(readValue(v).value));
  return texts.every((t) => t === texts[0]);
}

/** A focus ring drawn inside the control, for controls inside a fold or scroll box that would clip one drawn outside. */
export const insetRing = "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

/**
 * A background that paints column bands across a whole row, for rows whose cells do not line up with the columns (a
 * feature name on its own line above the values). Spans are fractions of the row width. Returns the left-to-right
 * and right-to-left gradients, or "none" when there is nothing to paint.
 */
export function columnBands(spans: { start: number; end: number; color: string }[]): { ltr: string; rtl: string } {
  if (spans.length === 0) return { ltr: "none", rtl: "none" };
  const stops = [...spans]
    .sort((a, b) => a.start - b.start)
    .map((s) => `transparent ${s.start * 100}%, ${s.color} ${s.start * 100}% ${s.end * 100}%, transparent ${s.end * 100}%`)
    .join(", ");
  return { ltr: `linear-gradient(to right, ${stops})`, rtl: `linear-gradient(to left, ${stops})` };
}

const ICON = { viewBox: "0 0 20 20", fill: "none", "aria-hidden": true } as const;

/** A tick in a filled disc (strong) or a soft disc (quiet). A parent can draw the tick in through `data-su-check` and `--su-delay`. */
export function CheckMark({ strong = false, className, style }: { strong?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <svg {...ICON} className={cn("size-5 flex-none", className)} style={style} data-su-check="">
      <circle cx="10" cy="10" r="9" className={strong ? "fill-foreground" : "fill-[color-mix(in_srgb,var(--foreground)_9%,transparent)]"} />
      <path
        d="M6 10.3l2.7 2.7L14 7.4"
        pathLength={1}
        strokeWidth={strong ? 1.9 : 1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn("su-m-stroke", strong ? "stroke-background" : "stroke-foreground")}
      />
    </svg>
  );
}

/** A half-filled ring: limited. */
export function PartialMark({ className }: { className?: string }) {
  return (
    <svg {...ICON} className={cn("size-5 flex-none text-muted-foreground", className)}>
      <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 2.75a7.25 7.25 0 0 1 0 14.5z" fill="currentColor" />
    </svg>
  );
}

/** A short dash: not included. */
export function CrossMark({ className }: { className?: string }) {
  return (
    <svg {...ICON} className={cn("size-5 flex-none text-[color-mix(in_srgb,var(--foreground)_38%,transparent)]", className)}>
      <path d="M6.5 10h7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * One value: a mark with its words for screen readers, or the text as written, and the note under it. `strong` fills the
 * tick (your column). `drawDelay` (ms) staggers the tick when the parent draws checks in.
 */
export function ValueMark({ value, strong, align = "center", drawDelay, className }: { value: ComparisonValue | undefined; strong?: boolean; align?: "start" | "center"; drawDelay?: number; className?: string }) {
  const { value: mark, note } = readValue(value);
  const isText = typeof mark === "string" && mark !== "partial";
  return (
    <span className={cn("flex min-w-0 flex-col gap-1", align === "center" ? "items-center text-center" : "items-start text-left", className)}>
      {isText ? (
        <span className={cn("text-pretty break-words", strong ? "font-medium text-foreground" : "text-foreground/90")}>{mark}</span>
      ) : (
        <span className="inline-flex h-5 items-center">
          {mark === true ? (
            <CheckMark strong={strong} style={drawDelay !== undefined ? ({ "--su-delay": `${drawDelay}ms` } as CSSProperties) : undefined} />
          ) : mark === "partial" ? (
            <PartialMark />
          ) : (
            <CrossMark />
          )}
          <span className="sr-only">{markText(mark)}</span>
        </span>
      )}
      {note && (
        <span className="text-[12px] leading-4 text-pretty break-words text-muted-foreground">
          <span className="sr-only">, </span>
          {note}
        </span>
      )}
    </span>
  );
}

/** What the marks mean, in words beside each shape, so meaning never rests on the icon alone. */
export function MarkLegend({ className, labels = { included: "Included", partial: "Partial", excluded: "Not included" } }: { className?: string; labels?: { included: string; partial: string; excluded: string } }) {
  return (
    <ul aria-label="Legend" className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-muted-foreground", className)}>
      <li className="inline-flex items-center gap-1.5">
        <CheckMark className="size-4" />
        {labels.included}
      </li>
      <li className="inline-flex items-center gap-1.5">
        <PartialMark className="size-4" />
        {labels.partial}
      </li>
      <li className="inline-flex items-center gap-1.5">
        <CrossMark className="size-4" />
        {labels.excluded}
      </li>
    </ul>
  );
}

/**
 * Presence of a row that folds: `mounted` keeps it in the table through the exit, `shown` drives every cell's fold.
 * Open on first render shows it with no entrance; closing drops `shown` at once and unmounts after the fold.
 * Reduced motion: at once.
 */
export function useRowPresence(open: boolean, ms: number = MOTION.base): { mounted: boolean; shown: boolean } {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(open);
  if (open && !mounted) setMounted(true);
  if (!open && shown) setShown(false);
  useLayoutEffect(() => {
    if (!open || !mounted || shown) return;
    // The closed fold is in the DOM now; open on the next frame so its rows transition from 0fr.
    if (prefersReducedMotion()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- opening follows the closed style that just mounted
      setShown(true);
      return;
    }
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, [open, mounted, shown]);
  useEffect(() => {
    if (open) return;
    const t = setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return { mounted, shown };
}

/** A cell's content inside the kit fold. Padding and borders live inside, so a closed row has no height at all. */
export function FoldCell({ shown, className, children }: { shown: boolean; className?: string; children: ReactNode }) {
  return (
    <div className="su-m-fold" data-open={shown || undefined}>
      <div>
        <div className={className}>{children}</div>
      </div>
    </div>
  );
}

/** A chevron that turns a quarter when its group opens. */
export function FoldChevron({ open, className }: { open: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn("size-3.5 flex-none transition-[rotate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none rtl:-scale-x-100", open && "rotate-90 rtl:-rotate-90", className)}
    >
      <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

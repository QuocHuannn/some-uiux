"use client";
/** @registry name="share-bar" type="ui" title="Share bar" description="One bar of thin ticks that splits a total into parts, ranked largest first. Breakdown slides each part into its own row and Collapse plays it back; point at a part and the headline reads its figure." */

import { useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button } from "@/components/ui/some-uiux/button";

export interface ShareBarItem {
  key: string;
  label: ReactNode;
  value: number;
  /** Any CSS colour. Default: the theme chart colours (--chart-1 to --chart-5), in turn. */
  color?: string;
}

export interface ShareBarProps {
  /** The parts. Ranked largest first; zero, negative and non-finite values are left out. */
  items: ShareBarItem[];
  /** Show each part in its own row. Controlled or uncontrolled. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** A label above the headline. */
  title?: ReactNode;
  /** The line under the headline while nothing is pointed at. Default "Total". */
  caption?: ReactNode;
  /** How values are written in the headline, the rows and the table. Default: the locale's number format. */
  format?: (value: number) => string;
  /** Locale for numbers and percentages. Default "en-US", so the server and the browser write the same text. */
  locale?: string;
  className?: string;
}

/** Chart colours in turn: the neutral --chart-2 is skipped, and the fifth part takes a sky blue. */
const PALETTE = [
  "var(--chart-1, oklch(0.585 0.2 277))",
  "var(--chart-3, oklch(0.66 0.14 160))",
  "var(--chart-4, oklch(0.74 0.15 75))",
  "var(--chart-5, oklch(0.62 0.19 20))",
  "oklch(0.66 0.13 235)",
];

const BAR = 20;
/** Smallest hit width of a part (WCAG 2.5.8): a thinner part keeps its true drawn width inside a wider button. */
const HIT = 24;
const PITCH = 52;
const ROW_Y = 24;
/** The first four parts step 40ms apart; later ones move with the fourth. */
const STEPS = 3;
const STEP_MS = 40;

const CSS = `
@keyframes su-sb-in { from { opacity: 0; } }
[data-su-sb-in] { animation: su-sb-in var(--su-dur-fast, 120ms) var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) backwards; }
@media (prefers-reduced-motion: reduce) {
  [data-su-sb], [data-su-sb] * { transition: none !important; }
  [data-su-sb-in] { animation: none !important; }
}
`;

/** Parts that count: finite and above zero, largest first (ties keep their order). */
export function rankItems(items: ShareBarItem[]) {
  return items
    .map((item, i) => ({ item, i }))
    .filter(({ item }) => Number.isFinite(item.value) && item.value > 0)
    .sort((a, b) => b.item.value - a.item.value || a.i - b.i)
    .map(({ item }) => item);
}

/** "48%", "6.8%": one decimal under 10%, whole numbers above. */
export function sharePercent(share: number, locale = "en-US") {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: share < 0.1 ? 1 : 0 }).format(share);
}

const textOf = (n: ReactNode) => (typeof n === "string" || typeof n === "number" ? String(n) : "");

/**
 * One bar of thin ticks that splits a total into parts, ranked largest first. The toggle slides each part into its own row
 * (Breakdown) and back (Collapse); pointing at, focusing or touching a part dims the others and makes the headline read
 * that part's figure. A hidden table lists every part for screen readers.
 */
export function ShareBar({ items, expanded: expandedProp, defaultExpanded = false, onExpandedChange, title, caption = "Total", format, locale = "en-US", className }: ShareBarProps) {
  const id = useId();
  const stageId = `${id}-stage`;
  const ranked = useMemo(() => rankItems(items), [items]);
  const total = ranked.reduce((n, p) => n + p.value, 0);
  const fmt = useMemo(() => format ?? ((v: number) => new Intl.NumberFormat(locale).format(v)), [format, locale]);

  const [ownExpanded, setOwnExpanded] = useState(defaultExpanded);
  const expanded = (expandedProp ?? ownExpanded) && ranked.length > 1;
  const toggle = () => {
    if (expandedProp === undefined) setOwnExpanded(!expanded);
    onExpandedChange?.(!expanded);
  };

  const [active, setActive] = useState<number | null>(null);
  const lit = active !== null ? ranked[active] : undefined;

  const parts: (ShareBarItem & { i: number; w: number; x: number; share: string; color: string })[] = [];
  let at = 0;
  for (const [i, p] of ranked.entries()) {
    const w = p.value / total;
    parts.push({ ...p, i, w, x: at, share: sharePercent(w, locale), color: p.color ?? PALETTE[i % PALETTE.length]! });
    at += w;
  }
  // In the bar, a part thinner than HIT px gets a HIT px button; the extra width comes off the largest part (first, at the
  // left), so every later button starts `shift` px left of where its part is drawn: the sum of the extra widths from it on.
  const extra = (w: number) => `max(0px, ${HIT}px - ${w} * 100cqw)`;
  const shiftFrom = (i: number) => {
    const terms = parts.slice(Math.max(1, i)).map((p) => extra(p.w));
    return terms.length ? `calc(${terms.join(" + ")})` : "0px";
  };
  const rows = parts.length;
  const group = textOf(title) || "Share";

  return (
    <div data-slot="share-bar" data-su-sb className={cn("flex w-full flex-col gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground", className)}>
      <style href="su-share-bar" precedence="default">
        {CSS}
      </style>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          {title && <div className="truncate text-[12.5px] text-muted-foreground">{title}</div>}
          <span className="inline-flex items-baseline text-[26px] leading-none font-semibold tracking-tight tabular-nums">
            <AnimatedNumber value={lit ? lit.value : total} format={fmt} />
          </span>
          <div className="truncate text-[12.5px] text-muted-foreground">{lit ? `${textOf(lit.label) || lit.key} · ${sharePercent(lit.value / total, locale)}` : caption}</div>
        </div>
        {rows > 1 && (
          <Button variant="secondary" size="sm" className="flex-none" aria-expanded={expanded} aria-controls={stageId} onClick={toggle}>
            {expanded ? "Collapse" : "Breakdown"}
          </Button>
        )}
      </div>

      <div id={stageId} role="group" aria-label={group} className="relative w-full" style={{ containerType: "inline-size" }}>
        <div style={{ height: BAR }} />
        <div className={cn("grid transition-[grid-template-rows] duration-(--su-dur-slow) ease-(--su-ease-inout)", expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
          <div className="overflow-hidden">
            <div style={{ height: Math.max(0, rows * PITCH - BAR) }} />
          </div>
        </div>
        {parts.map((p) => {
          const delay = Math.min(p.i, STEPS) * STEP_MS;
          const shift = p.i === 0 ? "0px" : shiftFrom(p.i);
          const vars = { "--sb-c": p.color, "--sb-w": p.w, "--sb-x": p.x, "--sb-shift": shift } as CSSProperties;
          const rowY = p.i * PITCH;
          const fade = "transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)";
          const trueWidth = "max(2px, calc(var(--sb-w) * 100cqw))";
          return (
            <div key={p.key} className="contents">
              {/* Row label */}
              <div
                aria-hidden="true"
                className={cn("pointer-events-none absolute top-0 left-0 flex w-full items-baseline justify-between gap-3 text-[13px]", fade, expanded ? "opacity-100" : "opacity-0")}
                style={{ transform: `translate3d(0, ${rowY}px, 0)`, transitionDelay: expanded ? `${160 + delay}ms` : "0ms" }}
              >
                <span className="min-w-0 truncate font-medium">{p.label}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {fmt(p.value)} <span className="ml-1.5">{p.share}</span>
                </span>
              </div>
              {/* The part's own row, faint */}
              <div
                aria-hidden="true"
                className={cn("pointer-events-none absolute top-0 left-0 w-full", fade, expanded ? "opacity-100" : "opacity-0")}
                style={{ ...vars, height: BAR, transform: `translate3d(0, ${rowY + ROW_Y}px, 0)`, backgroundImage: "repeating-linear-gradient(90deg, color-mix(in oklab, var(--sb-c) 16%, transparent) 0 2px, transparent 2px 5px)", transitionDelay: expanded ? `${delay}ms` : "0ms" }}
              />
              {/* The part: sits in the bar, slides to its row. The button is the hit area (at least HIT px wide), the span the drawn part. */}
              <button
                type="button"
                aria-label={`${textOf(p.label) || p.key}, ${fmt(p.value)}, ${p.share}`}
                onPointerEnter={() => setActive(p.i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(p.i)}
                onBlur={() => setActive(null)}
                className={cn("absolute top-0 left-0 block cursor-default rounded-[1px] p-0 outline-none transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout)", focusRing)}
                style={{
                  ...vars,
                  height: BAR,
                  width: p.i === 0 && !expanded ? `max(2px, calc(var(--sb-w) * 100cqw - ${shiftFrom(1)}))` : `max(${HIT}px, ${trueWidth})`,
                  transform: expanded ? `translate3d(0, ${rowY + ROW_Y}px, 0)` : "translate3d(calc(var(--sb-x) * 100cqw - var(--sb-shift)), 0, 0)",
                  transitionDelay: `${delay}ms`,
                }}
              >
                <span
                  data-su-sb-in=""
                  className="absolute top-0 h-full"
                  style={{
                    left: expanded || p.i === 0 ? 0 : "var(--sb-shift)",
                    width: trueWidth,
                    backgroundImage: "repeating-linear-gradient(90deg, var(--sb-c) 0 2px, transparent 2px 5px)",
                    opacity: active === null || active === p.i ? 1 : 0.3,
                    transition: `opacity var(--su-dur-fast) var(--su-ease-out), left var(--su-dur-slow) var(--su-ease-inout) ${delay}ms`,
                  }}
                />
              </button>
            </div>
          );
        })}
        <div className="sr-only">
          <table>
            <caption>{group}</caption>
            <thead>
              <tr>
                <th scope="col">Part</th>
                <th scope="col">Value</th>
                <th scope="col">Share</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((p) => (
                <tr key={p.key}>
                  <th scope="row">{p.label}</th>
                  <td>{fmt(p.value)}</td>
                  <td>{p.share}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ShareBar;

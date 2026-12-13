"use client";
/** @registry part-of="expense-report" */
/* React pieces of the expense report, insight and receipt blocks: named line glyphs, the agent mark, block headings, the sheet side, insight
   tones, a budget meter and the evidence rows. Category tiles and chips come from expense-core (expense-parts). */

import { useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { CategoryTile, type ExpenseCategory } from "@/components/ui/some-uiux/blocks/expense/expense-parts";
import { money, type Evidence, type InsightTone } from "./expense-insight-utils";

// ------------------------------------------------------------------------------------------------------- glyphs

const GLYPHS: Record<string, ReactNode> = {
  plane: (
    <>
      <path d="M21 3L3 10.5l7 2.5 2.5 7L21 3z" />
      <path d="M10 13l4-4" />
    </>
  ),
  cup: (
    <>
      <path d="M5 9h11v4a5 5 0 01-5 5h-1a5 5 0 01-5-5V9z" />
      <path d="M16 10h1.5a2.5 2.5 0 010 5H16M8 3v3M11 3v3" />
    </>
  ),
  cloud: <path d="M7 18a4 4 0 01-.8-7.9A6 6 0 0117.6 9 4.5 4.5 0 0117 18H7z" />,
  train: (
    <>
      <rect x="5" y="4" width="14" height="12" rx="3" />
      <path d="M5 11h14M8 19l-1 2M16 19l1 2M8.5 14h.01M15.5 14h.01" />
    </>
  ),
  box: (
    <>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
      <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
    </>
  ),
  bolt: <path d="M13 3L5 13.5h6L10 21l8-10.5h-6L13 3z" />,
  tag: (
    <>
      <path d="M3 12V5a2 2 0 012-2h7l9 9-9 9-9-9z" />
      <circle cx="8" cy="8" r="1.5" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M3 10h18M7 15h3" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),
  repeat: <path d="M4 11V9a3 3 0 013-3h12l-3-3M20 13v2a3 3 0 01-3 3H5l3 3" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5M12 16h.01" />
    </>
  ),
  "arrow-up": <path d="M12 19V5M6 11l6-6 6 6" />,
  chevron: <path d="M9 6l6 6-6 6" />,
  comment: <path d="M4 5h16v11H9l-5 4V5z" />,
  bell: (
    <>
      <path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15L6 16z" />
      <path d="M10 20.5a2 2 0 004 0" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4V8z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20h4L19 9l-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20 20l-4-4" />
    </>
  ),
  filters: <path d="M4 6h16M7 12h10M10 18h4" />,
  send: <path d="M4 12l16-8-6 16-2.5-6.5L4 12z" />,
  sparkle: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
      <path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7L19 16z" />
    </>
  ),
  upload: <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />,
};

export type ExpenseGlyph = keyof typeof GLYPHS;

/** A 24-unit line glyph that takes its size from the parent (`[&_svg]:size-4`) and its colour from `currentColor`. */
export function Glyph({ name, className }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {GLYPHS[name] ?? GLYPHS.tag}
    </svg>
  );
}

/** A sheet comes from the edge on a desktop and from the bottom on a phone. */
export function useSheetSide(): "right" | "bottom" {
  return useSyncExternalStore(
    (cb) => {
      const q = window.matchMedia("(max-width: 639px)");
      q.addEventListener("change", cb);
      return () => q.removeEventListener("change", cb);
    },
    () => (window.matchMedia("(max-width: 639px)").matches ? "bottom" : "right"),
    () => "right",
  );
}

/** The dark round mark of the agent: a sparkle in a filled circle. */
export function AgentMark({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex flex-none items-center justify-center rounded-full bg-foreground text-background size-5 [&_svg]:size-3", className)}>
      <Glyph name="sparkle" />
    </span>
  );
}

// --------------------------------------------------------------------------------------------------------- tones

export const TONE_TEXT: Record<InsightTone, string> = {
  danger: "text-red-700 dark:text-red-400",
  warning: "text-amber-700 dark:text-amber-400",
  info: "text-sky-700 dark:text-sky-400",
  success: "text-emerald-700 dark:text-emerald-400",
  neutral: "text-muted-foreground",
};

export const TONE_TILE: Record<InsightTone, string> = {
  danger: "bg-red-500/12",
  warning: "bg-amber-500/12",
  info: "bg-sky-500/12",
  success: "bg-emerald-500/12",
  neutral: "bg-muted",
};

export const TONE_GLYPH: Record<InsightTone, string> = { danger: "alert", warning: "arrow-up", info: "repeat", success: "sparkle", neutral: "tag" };

// --------------------------------------------------------------------------------------------------------- meter

/** The bar of a budget: the fill grows from the left, `pace` is where an even pace would be today. */
export function Meter({ ratio, color, pace, label, className }: { ratio: number; color: string; pace?: number; label: string; className?: string }) {
  const filled = Math.min(1, Math.max(0, ratio));
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)} className={cn("relative h-1.5 w-full rounded-full bg-muted", className)}>
      <div className="h-full overflow-hidden rounded-full">
        <div className="h-full w-full rounded-full transition-[translate,background-color] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" style={{ translate: `${-(1 - filled) * 100}%`, background: color }} />
      </div>
      {pace !== undefined && <span aria-hidden="true" className="absolute -top-1 h-3.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${Math.min(1, Math.max(0, pace)) * 100}%` }} />}
    </div>
  );
}

// --------------------------------------------------------------------------------------------------- headings

/** The block title and the line under it. */
export function BlockHeading({ title, children, className, compact }: { title: ReactNode; children?: ReactNode; className?: string; compact?: boolean }) {
  return (
    <div className={cn("min-w-0 flex-1", className)}>
      <h2 className={cn("font-semibold tracking-tight sm:text-[15px]", compact ? "text-[17px]" : "text-[20px]")}>{title}</h2>
      {children && <p className="text-[12.5px] text-muted-foreground">{children}</p>}
    </div>
  );
}

// --------------------------------------------------------------------------------------------------- evidence

export interface EvidenceRowsProps {
  items: readonly Evidence[];
  currency: string;
  locale: string;
  /** Number each row (the sources of an answer) instead of showing the category tile. */
  numbered?: boolean;
  /** Id prefix for the row ids, so a citation can find its row. */
  idPrefix: string;
  /** The row that is lit. */
  lit?: string | null;
  /** The meta line of a row, already written. */
  meta: (e: Evidence) => string;
  category: (id: string | undefined) => ExpenseCategory;
}

/** Transactions behind an insight or an answer: a tile or a number, merchant with its tag, the line under it and the amount. */
export function EvidenceRows({ items, currency, locale, numbered, idPrefix, lit, meta, category }: EvidenceRowsProps) {
  return (
    <ol className="flex flex-col overflow-hidden rounded-xl border">
      {items.map((e, i) => (
        <li key={e.id} id={`${idPrefix}-${e.id}`} className={cn("flex min-h-13 items-center gap-3 border-b bg-card px-3 py-2 transition-colors duration-(--su-dur) ease-(--su-ease-out) last:border-b-0", lit === e.id && "bg-muted")}>
          {numbered ? <span className="flex size-6 flex-none items-center justify-center rounded-md bg-muted text-[11.5px] font-medium">{i + 1}</span> : <CategoryTile category={category(e.category)} size="sm" />}
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-[13.5px] font-medium">{e.merchant}</span>
              {e.tag && (
                <Badge tone={e.tag.tone === "danger" ? "danger" : e.tag.tone === "warning" ? "warning" : e.tag.tone === "success" ? "success" : e.tag.tone === "neutral" ? "neutral" : "info"} size="sm">
                  {e.tag.label}
                </Badge>
              )}
            </span>
            <span className="block truncate text-[12px] text-muted-foreground">{meta(e)}</span>
          </span>
          <span className="whitespace-nowrap tabular-nums text-[13.5px] font-medium">{money(Math.abs(e.amount), { currency, locale })}</span>
        </li>
      ))}
    </ol>
  );
}

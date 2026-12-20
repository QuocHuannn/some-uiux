"use client";
/** @registry name="consequences" type="ui" title="Consequences" description="The list that goes inside a confirmation: what the action removes or changes, each line with a count or a before → after, the names of what is affected (the first few, then \"and 12 more\" that expands), and an optional list of what stays. Counts and names are read as sentences by screen readers, and a destructive tone tints the card without lowering contrast." */
/* Adapted from aidankmcalister/sureui (MIT, © 2026 Aidan McAlister) components/ui/sureui/consequences.tsx @4730d30. */

/**
 * Consequences: a subject (what you act on), a title ("Deleting this project removes"), then one row per consequence.
 * A row has a label, a count or a from → to change, the names it covers and a short note. Long name lists fold after
 * `limit` with a toggle that stays in place. `kept` adds a second section for what the action leaves alone, so the reader
 * sees both sides.
 *
 * Changes from the source: the kit card and tokens; counts formatted with the locale; a row whose names outnumber its count
 * shows the names' total, never a smaller number; the toggle is a kit quiet button that keeps focus; a "Stays" section;
 * icons sized by the kit; the destructive tint uses red at fixed contrast instead of mixing with the foreground.
 */

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";

export interface Consequence {
  label: ReactNode;
  /** How many. Ignored when `to` is given. When `names` is longer, the names' length is shown instead. */
  count?: number;
  /** A change: from → to ("Pro → Free"). */
  from?: ReactNode;
  to?: ReactNode;
  /** What exactly is affected; the first `limit` show, the rest fold behind "and N more". */
  names?: string[];
  icon?: ReactNode;
  description?: ReactNode;
}

/** Every visible string. `{count}` is filled in. */
export const CONSEQUENCES_MESSAGES = {
  more: "and {count} more",
  less: "Show fewer",
  kept: "Stays",
  from: "from",
  to: "to",
};
export type ConsequencesMessages = typeof CONSEQUENCES_MESSAGES;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));

export interface ConsequencesProps {
  /** What the action is applied to ("Mill House renovation"). */
  subject?: ReactNode;
  subjectDescription?: ReactNode;
  /** Heading over the list ("Deleting this project removes"). */
  title?: ReactNode;
  items: Consequence[];
  /** What the action leaves alone, under a "Stays" heading. */
  kept?: Consequence[];
  tone?: "neutral" | "destructive";
  /** Names shown before folding. Default 3. */
  limit?: number;
  locale?: string;
  messages?: Partial<ConsequencesMessages>;
  className?: string;
}

function Row({ item, limit, tone, locale, t, muted }: { item: Consequence; limit: number; tone: "neutral" | "destructive"; locale: string; t: ConsequencesMessages; muted?: boolean }) {
  const [open, setOpen] = useState(false);
  const namesId = useId();
  const names = (item.names ?? []).filter((n) => typeof n === "string" && n.length > 0);
  const total = item.to !== undefined ? undefined : Math.max(item.count ?? 0, names.length) || (item.count === 0 ? 0 : undefined);
  const max = Math.max(0, Math.floor(limit));
  const folds = names.length > max + 1;
  const shown = folds && !open ? names.slice(0, max) : names;
  const unnamed = Math.max(0, (total ?? 0) - names.length);
  return (
    <li className={cn("grid gap-x-3 gap-y-0.5 px-4 py-2.5", item.icon ? "grid-cols-[auto_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]")}>
      {item.icon && (
        <span aria-hidden="true" className={cn("row-span-3 flex h-5 items-center [&_svg]:size-4", tone === "destructive" && !muted ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
          {item.icon}
        </span>
      )}
      <span className="min-w-0 leading-5 [overflow-wrap:anywhere]">{item.label}</span>
      {item.to !== undefined ? (
        <span className="row-start-1 flex flex-wrap items-baseline justify-end gap-x-1.5 text-right leading-5" style={{ gridColumnStart: item.icon ? 3 : 2 }}>
          {item.from !== undefined && (
            <>
              <span className="sr-only">, {t.from} </span>
              <span className="text-muted-foreground">{item.from}</span>
              <span aria-hidden="true" className="text-muted-foreground">
                →
              </span>
            </>
          )}
          <span className="sr-only">{item.from !== undefined ? ` ${t.to} ` : ", "}</span>
          <span className="font-medium">{item.to}</span>
        </span>
      ) : (
        total !== undefined && (
          <span className="row-start-1 text-right leading-5 font-medium tabular-nums" style={{ gridColumnStart: item.icon ? 3 : 2 }}>
            <span className="sr-only">, </span>
            {total.toLocaleString(locale)}
          </span>
        )
      )}
      {names.length > 0 && (
        <span id={namesId} className="min-w-0 text-[12px] leading-4 text-pretty text-muted-foreground [overflow-wrap:anywhere]" style={{ gridColumnStart: item.icon ? 2 : 1 }}>
          <span className="sr-only">: </span>
          {shown.map((name, i) => (
            <span key={`${name}-${i}`}>
              {i > 0 && ", "}
              <span className="text-foreground/80">{name}</span>
            </span>
          ))}
          {!folds && unnamed > 0 && ` ${fill(t.more, { count: unnamed.toLocaleString(locale) })}`}
          {folds && (
            <>
              {" "}
              <Button variant="quiet" size="xs" aria-expanded={open} aria-controls={namesId} onClick={() => setOpen((o) => !o)} className="inline-flex h-auto align-baseline font-medium text-foreground underline-offset-4 hover:underline">
                {open ? t.less : fill(t.more, { count: (names.length - max + unnamed).toLocaleString(locale) })}
              </Button>
              {open && unnamed > 0 && <span> {fill(t.more, { count: unnamed.toLocaleString(locale) })}</span>}
            </>
          )}
        </span>
      )}
      {item.description && (
        <span className="text-[12px] leading-4 text-pretty text-muted-foreground" style={{ gridColumnStart: item.icon ? 2 : 1 }}>
          {item.description}
        </span>
      )}
    </li>
  );
}

export function Consequences({ subject, subjectDescription, title, items, kept, tone = "neutral", limit = 3, locale = "en-US", messages, className }: ConsequencesProps) {
  const t = { ...CONSEQUENCES_MESSAGES, ...messages };
  const titleId = useId();
  const keptId = useId();
  const destructive = tone === "destructive";
  return (
    <div data-slot="consequences" data-tone={tone} className={cn("w-full min-w-0 overflow-hidden rounded-xl border bg-card text-[13.5px] text-card-foreground", destructive ? "border-red-500/25 dark:border-red-400/25" : "border-border", className)}>
      {subject && (
        <div className="grid gap-0.5 border-b border-border px-4 py-2.5">
          <div className="leading-5 font-medium [overflow-wrap:anywhere]">{subject}</div>
          {subjectDescription && <div className="text-[12px] leading-4 text-pretty text-muted-foreground">{subjectDescription}</div>}
        </div>
      )}
      {title && (
        <div id={titleId} className={cn("border-b px-4 py-2 font-medium", destructive ? "border-red-500/20 bg-red-500/[0.07] text-red-700 dark:border-red-400/20 dark:bg-red-400/[0.09] dark:text-red-300" : "border-border bg-[color-mix(in_srgb,var(--muted)_55%,transparent)]")}>
          {title}
        </div>
      )}
      <ul aria-labelledby={title ? titleId : undefined} className={cn("divide-y", destructive ? "divide-red-500/15 dark:divide-red-400/15" : "divide-border")}>
        {items.map((item, i) => (
          <Row key={i} item={item} limit={limit} tone={tone} locale={locale} t={t} />
        ))}
      </ul>
      {kept && kept.length > 0 && (
        <>
          <div id={keptId} className="border-y border-border bg-[color-mix(in_srgb,var(--muted)_55%,transparent)] px-4 py-2 text-[12.5px] font-medium text-emerald-700 dark:text-emerald-400">
            {t.kept}
          </div>
          <ul aria-labelledby={keptId} className="divide-y divide-border">
            {kept.map((item, i) => (
              <Row key={i} item={item} limit={limit} tone={tone} locale={locale} t={t} muted />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

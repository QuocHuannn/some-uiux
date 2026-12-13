"use client";
/**
 * Adapted from shadcnblocks/kibo (MIT, © 2023 shadcnblocks) apps/docs/examples/compare.tsx @3d63cdb.
 *
 * An "us vs them" page for a marketing site: a feature-by-feature table against one or two alternatives (named
 * generically, never a real competitor in the demo), grouped by area, with a "show only differences" switch and a short
 * note behind any cell that needs one. Then why teams switch, and how the move works.
 */
import { useId, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ActionButton, SectionHeading } from "../blocks/marketing/section-heading";
import type { MarketingAction } from "../blocks/marketing/marketing-utils";
import { Switch } from "../switch";
import { Tooltip } from "../tooltip";

/** true: included. false: not included. "partial": limited (say how in the note). A string: the value as written ("30 days", "Add-on"). */
export type CompareValue = boolean | "partial" | string;

export interface CompareCell {
  value: CompareValue;
  /** A short explanation, behind a dotted underline (hover or focus): "Only on the Enterprise plan". */
  note?: string;
}

export interface CompareRow {
  feature: string;
  /** One per column, in column order. A bare value or { value, note }. */
  values: (CompareValue | CompareCell)[];
}

export interface CompareGroup {
  /** "Models", "Agents", "Security", "Pricing". Leave out for one flat table. */
  name?: string;
  rows: CompareRow[];
}

export interface CompareColumn {
  name: string;
  /** Your product: its column is tinted. One column at most. */
  ours?: boolean;
}

export interface SwitchReason {
  title: string;
  description: ReactNode;
}

export interface MigrationStep {
  title: string;
  description?: ReactNode;
}

export interface ComparePageProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  /** Two or three columns: yours and one or two alternatives. */
  columns: CompareColumn[];
  groups: CompareGroup[];
  /** Show the "Only differences" switch. Default true. */
  differencesToggle?: boolean;
  /** "Why teams switch": three or four reasons. */
  reasons?: SwitchReason[];
  reasonsTitle?: ReactNode;
  /** "How the move works": steps of the migration. */
  migration?: MigrationStep[];
  migrationTitle?: ReactNode;
  /** Under the migration steps, e.g. "Book a migration call". */
  action?: MarketingAction;
  secondaryAction?: MarketingAction;
  /** A muted line under the table: "Compared with public docs on 1 December 2026." */
  footnote?: ReactNode;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const cellOf = (v: CompareValue | CompareCell): CompareCell => (typeof v === "object" && v !== null ? v : { value: v });

/** Text a cell reads as, for comparing cells and for screen readers. */
export function compareText(value: CompareValue): string {
  if (value === true) return "Included";
  if (value === false) return "Not included";
  if (value === "partial") return "Partly";
  return value;
}

/** Whether a row reads the same in every column (hidden by "Only differences"). */
export function isSameRow(row: CompareRow): boolean {
  const texts = row.values.map((v) => compareText(cellOf(v).value));
  return texts.every((t) => t === texts[0]);
}

function Value({ cell }: { cell: CompareCell }) {
  const { value } = cell;
  const mark =
    value === true ? (
      <span className="inline-flex h-5 items-center gap-2 align-middle">
        <span className="grid size-5 place-items-center rounded-full bg-foreground text-background">
          <svg {...svg} className="size-3">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        </span>
        <span className="sr-only">Included</span>
      </span>
    ) : value === false ? (
      <span className="inline-flex h-5 items-center gap-2 align-middle text-muted-foreground">
        <svg {...svg} className="size-4">
          <path d="M4.5 8h7" />
        </svg>
        <span className="sr-only">Not included</span>
      </span>
    ) : value === "partial" ? (
      <span className="inline-flex h-5 items-center gap-2 align-middle text-muted-foreground">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
          <circle cx="8" cy="8" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 2.25a5.75 5.75 0 0 1 0 11.5z" fill="currentColor" />
        </svg>
        <span className="text-[13px]">Partly</span>
      </span>
    ) : (
      <span className="align-middle">{value}</span>
    );
  if (!cell.note) return mark;
  return (
    <Tooltip content={cell.note} side="top">
      <button type="button" className={cn("cursor-help rounded-sm text-left underline decoration-muted-foreground/60 decoration-dotted underline-offset-4", focusRing)}>
        {mark}
        <span className="sr-only">. {cell.note}</span>
      </button>
    </Tooltip>
  );
}

/** A feature-by-feature comparison against one or two alternatives, why teams switch, and how the move works. */
export function ComparePage({
  eyebrow,
  title,
  lead,
  columns,
  groups,
  differencesToggle = true,
  reasons,
  reasonsTitle = "Why teams switch",
  migration,
  migrationTitle = "How the move works",
  action,
  secondaryAction,
  footnote,
  className,
}: ComparePageProps) {
  const [onlyDiff, setOnlyDiff] = useState(false);
  const tableId = useId();
  const shownGroups = groups.map((g) => ({ ...g, rows: onlyDiff ? g.rows.filter((r) => !isSameRow(r)) : g.rows })).filter((g) => g.rows.length > 0);
  const total = groups.reduce((n, g) => n + g.rows.length, 0);
  const shownCount = shownGroups.reduce((n, g) => n + g.rows.length, 0);
  const oursAt = columns.findIndex((c) => c.ours);
  const tint = (i: number) => i === oursAt && "bg-muted/60";

  return (
    <section data-slot="compare-page" className={cn("@container mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-14 sm:px-6 sm:py-20", className)}>
      <SectionHeading eyebrow={eyebrow} title={title} lead={lead} />

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
        {differencesToggle && (
          <div className="flex items-center justify-between gap-4">
            <p role="status" className="text-[13px] text-muted-foreground tabular-nums">
              {onlyDiff ? `${shownCount} of ${total} features differ` : `${total} features`}
            </p>
            <Switch checked={onlyDiff} onCheckedChange={setOnlyDiff} label="Only differences" />
          </div>
        )}
        <div role="region" aria-labelledby={tableId} tabIndex={0} className={cn("relative hidden overflow-x-auto rounded-xl border bg-card @xl:block", focusRing)}>
          <table className="w-full min-w-[520px] border-collapse text-left text-[14px]">
            <caption id={tableId} className="sr-only">
              Feature comparison: {columns.map((c) => c.name).join(", ")}
            </caption>
            <thead>
              <tr className="border-b">
                <th scope="col" className="w-[40%] px-4 py-3 text-[13px] font-semibold text-muted-foreground sm:px-5">
                  Feature
                </th>
                {columns.map((c, i) => (
                  <th key={c.name} scope="col" className={cn("px-4 py-3 text-[14px] font-semibold sm:px-5", tint(i))}>
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            {shownGroups.map((g, gi) => (
              <tbody key={g.name ?? gi}>
                {g.name && (
                  <tr className="border-b">
                    <th scope="rowgroup" className="px-4 pt-5 pb-2 text-[12px] font-semibold tracking-[0.04em] text-muted-foreground uppercase sm:px-5">
                      {g.name}
                    </th>
                    {/* Empty cells keep your column's tint unbroken through the group header. */}
                    {columns.map((c, i) => (
                      <td key={c.name} aria-hidden="true" className={cn(tint(i))} />
                    ))}
                  </tr>
                )}
                {g.rows.map((r) => (
                  <tr key={r.feature} className="border-b last:border-b-0 [tbody:last-child_&:last-child]:border-b-0">
                    <th scope="row" className="px-4 py-3 font-medium sm:px-5">
                      {r.feature}
                    </th>
                    {columns.map((c, i) => (
                      <td key={c.name} className={cn("px-4 py-3 sm:px-5", tint(i))}>
                        {r.values[i] === undefined ? <span className="text-muted-foreground">—</span> : <Value cell={cellOf(r.values[i])} />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
            {shownGroups.length === 0 && (
              <tbody>
                <tr>
                  <td colSpan={columns.length + 1} className="px-5 py-8 text-center text-muted-foreground">
                    Every feature reads the same in each column.
                  </td>
                </tr>
              </tbody>
            )}
          </table>
        </div>
        {/* Narrow containers: one card per feature with every column's value under it, so no column is off-screen. */}
        <div className="flex flex-col gap-6 @xl:hidden">
          {shownGroups.map((g, gi) => (
            <section key={g.name ?? gi} aria-label={g.name} className="flex flex-col gap-2">
              {g.name && <h3 className="text-[12px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">{g.name}</h3>}
              <ul className="divide-y rounded-xl border bg-card">
                {g.rows.map((r) => (
                  <li key={r.feature} className="flex flex-col gap-2.5 p-4">
                    <span className="text-[14px] leading-5 font-semibold">{r.feature}</span>
                    <dl className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
                      {columns.map((c, i) => (
                        <div key={c.name} className={cn("flex min-w-0 flex-col gap-1 rounded-lg px-2.5 py-2", i === oursAt ? "bg-muted/60" : "border border-dashed")}>
                          <dt className="truncate text-[12px] leading-4 font-medium text-muted-foreground">{c.name}</dt>
                          <dd className="text-[14px] leading-5 break-words">{r.values[i] === undefined ? <span className="text-muted-foreground">—</span> : <Value cell={cellOf(r.values[i])} />}</dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {shownGroups.length === 0 && <p className="rounded-xl border px-5 py-8 text-center text-[14px] text-muted-foreground">Every feature reads the same in each column.</p>}
        </div>
        {footnote && <p className="text-[13px] leading-5 text-muted-foreground">{footnote}</p>}
      </div>

      {reasons && reasons.length > 0 && (
        <div className="flex flex-col gap-8">
          <h2 className="text-center text-[24px] leading-8 font-semibold text-balance">{reasonsTitle}</h2>
          <ol className="grid grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-4">
            {reasons.map((r, i) => (
              <li key={r.title} className="flex flex-col gap-2 rounded-xl border bg-card p-5">
                <span aria-hidden="true" className="text-[13px] font-semibold text-muted-foreground tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="text-[16px] leading-6 font-semibold">{r.title}</h3>
                <p className="text-[14px] leading-6 text-pretty text-muted-foreground">{r.description}</p>
              </li>
            ))}
          </ol>
        </div>
      )}

      {migration && migration.length > 0 && (
        <div className="grid gap-8 rounded-xl border bg-muted/40 p-6 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @4xl:gap-12 sm:p-8">
          <div className="flex flex-col items-start gap-4">
            <h2 className="text-[24px] leading-8 font-semibold text-balance">{migrationTitle}</h2>
            {(action || secondaryAction) && (
              <div className="flex flex-wrap gap-2">
                {action && <ActionButton action={action} size="md" />}
                {secondaryAction && <ActionButton action={secondaryAction} variant="secondary" size="md" />}
              </div>
            )}
          </div>
          <ol className="flex flex-col">
            {migration.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 pb-6 last:pb-0">
                {i < migration.length - 1 && <span aria-hidden="true" className="absolute top-8 bottom-1 left-[13px] w-px bg-border" />}
                <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-full border bg-background text-[13px] font-semibold tabular-nums shadow-xs">
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-col gap-1 pt-0.5">
                  <h3 className="text-[15px] leading-6 font-semibold">{s.title}</h3>
                  {s.description && <p className="text-[14px] leading-6 text-pretty text-muted-foreground">{s.description}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

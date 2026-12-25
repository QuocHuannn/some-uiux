"use client";
/** @registry name="decision-matrix" type="ui" title="Decision Matrix" description="A transposed comparison table: the options you weigh are the columns, the criteria run down in groups, the criteria column stays pinned while the options scroll, each column header swaps its option, columns can be added and removed, and the best value of every comparable row is marked among the options on screen, with an Only differences filter." */
// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/table-comparison/page.tsx @ a934e92.
/**
 * DecisionMatrix: compare a few options side by side. A column is one option and a row is one criterion read across
 * all of them, so comparing is a scan down a column and across a row. The criteria column is sticky, so a scrolled
 * matrix never turns into a grid of anonymous numbers.
 *
 * Every cell is derived: a criterion is an accessor (`value(option)`), so adding an option adds a whole column and
 * adding a criterion a whole row. Rows that say which way is better (`better: "higher" | "lower"`) mark their winner,
 * computed among the columns on screen only (swap a column and every mark updates); ties all win; text and yes/no
 * rows never get a mark. Winners are bold with a check, never colour alone.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Select } from "../select";
import { Switch } from "../switch";
import { addColumn, bestColumns, cleanColumns, groupCriteria, removeColumn, rowIsUniform, setColumn, type MatrixValue } from "./decision-matrix-utils";

export type { MatrixValue } from "./decision-matrix-utils";

export interface DecisionCriterion<T> {
  id: string;
  label: ReactNode;
  /** Rows with the same group sit under one group heading, in the order groups first appear. */
  group?: string;
  /** A short line under the label, such as the unit or how it was measured. */
  hint?: ReactNode;
  /** Reads the criterion off an option. A number can win the row; text and true/false only describe. */
  value: (option: T) => MatrixValue;
  /** How the value is shown. Default: numbers as "7,810", true/false as a check or a dash, text as is. */
  format?: (value: MatrixValue, option: T) => ReactNode;
  /** Which way is better. Left out, the row never marks a winner. */
  better?: "higher" | "lower";
}

export interface DecisionMatrixProps<T> {
  /** Every option that can be compared. The columns pick from these. */
  options: T[];
  getId: (option: T) => string;
  /** Plain text: the column picker's option label and the name in "Remove …". */
  getName: (option: T) => string;
  /** Extra lines under a column's picker, such as a price or a tag line. */
  renderHeader?: (option: T) => ReactNode;
  criteria: DecisionCriterion<T>[];
  /** Ids of the options shown as columns, in order. Default: the first `min(3, maxColumns)` options. */
  defaultColumns?: string[];
  /** Controlled column ids. */
  columns?: string[];
  onColumnsChange?: (columns: string[]) => void;
  /** Most columns on screen. Default 4. */
  maxColumns?: number;
  /** Fewest columns: Remove hides below this. Default 2. */
  minColumns?: number;
  /** Start with best-in-row marks on. Default true. */
  defaultMarkBest?: boolean;
  /** Start with rows that are the same in every column hidden. Default false. */
  defaultDifferencesOnly?: boolean;
  /** The header text of the criteria column. Default "Criteria". */
  criteriaLabel?: ReactNode;
  /** Names the table (its caption) and the scroll region. */
  label: string;
  className?: string;
}

const Plus = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);

const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);

const BestMark = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 flex-none text-emerald-700 dark:text-emerald-400">
    <circle cx="8" cy="8" r="6.25" strokeWidth="1.4" />
    <path d="m5.5 8.25 1.75 1.75 3.25-3.75" />
  </svg>
);

function defaultFormat(v: MatrixValue): ReactNode {
  if (v === null || v === undefined || v === "") {
    return (
      <span className="text-muted-foreground">
        <span aria-hidden="true">–</span>
        <span className="sr-only">Not listed</span>
      </span>
    );
  }
  if (typeof v === "boolean") {
    return v ? (
      <span className="inline-flex items-center gap-1.5">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 text-foreground">
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
        <span className="sr-only">Yes</span>
      </span>
    ) : (
      <span className="text-muted-foreground">
        <span aria-hidden="true">–</span>
        <span className="sr-only">No</span>
      </span>
    );
  }
  return typeof v === "number" ? v.toLocaleString("en-US") : v;
}

/** A comparison table with options in columns and criteria in grouped rows. */
export function DecisionMatrix<T>({
  options,
  getId,
  getName,
  renderHeader,
  criteria,
  defaultColumns,
  columns: columnsProp,
  onColumnsChange,
  maxColumns = 4,
  minColumns = 2,
  defaultMarkBest = true,
  defaultDifferencesOnly = false,
  criteriaLabel = "Criteria",
  label,
  className,
}: DecisionMatrixProps<T>) {
  const ids = options.map(getId);
  const max = Math.max(1, Math.min(maxColumns, ids.length));
  const min = Math.max(1, Math.min(minColumns, max));
  // The first options are compared once they are there, which can be after mount, and stay when others come before them.
  const [own, setOwn] = useState(defaultColumns);
  if (!own && ids.length >= Math.min(3, Math.max(1, maxColumns))) setOwn(ids.slice(0, Math.min(3, max)));
  const columns = cleanColumns(columnsProp ?? own ?? ids.slice(0, Math.min(3, max)), ids).slice(0, max);
  const [markBest, setMarkBest] = useState(defaultMarkBest);
  const [diffOnly, setDiffOnly] = useState(defaultDifferencesOnly);
  const [scrolled, setScrolled] = useState(false);
  const pickers = useRef(new Map<number, HTMLSelectElement>());
  const focusAfter = useRef<number | null>(null);
  const baseId = useId();

  const byId = new Map(options.map((o) => [getId(o), o] as const));
  const shown = columns.map((id) => byId.get(id)).filter((o): o is T => o !== undefined);

  const change = (next: string[]) => {
    if (columnsProp === undefined) setOwn(next);
    onColumnsChange?.(next);
  };

  // After Add or Remove, focus lands on a picker that exists: the new column's, or the one that took the removed column's place.
  useEffect(() => {
    const target = focusAfter.current;
    if (target === null) return;
    focusAfter.current = null;
    pickers.current.get(Math.min(target, columns.length - 1))?.focus();
  });

  const add = () => {
    const next = addColumn(columns, ids, max);
    if (next.length === columns.length) return;
    focusAfter.current = next.length - 1;
    change(next);
  };
  const remove = (at: number) => {
    const next = removeColumn(columns, at, min);
    if (next.length === columns.length) return;
    focusAfter.current = at;
    change(next);
  };

  const groups = groupCriteria(criteria)
    .map((g) => ({
      name: g.name,
      rows: g.items
        .map((c) => ({ c, values: shown.map((o) => c.value(o)) }))
        .filter((r) => !diffOnly || shown.length < 2 || !rowIsUniform(r.values)),
    }))
    .filter((g) => g.rows.length > 0);
  const canAdd = columns.length < max;
  const span = shown.length + 1;

  return (
    <div className={cn("w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card text-card-foreground", className)}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 border-b border-border px-4 py-3">
        <Switch checked={markBest} onCheckedChange={setMarkBest} label="Mark the best" />
        <Switch checked={diffOnly} onCheckedChange={setDiffOnly} label="Only differences" />
        <Button variant="secondary" size="sm" icon={<Plus />} onClick={add} disabled={!canAdd} className="ms-auto">
          Add column
        </Button>
      </div>
      {/* The region scrolls sideways on narrow screens; it is focusable so keyboard users can scroll it too. */}
      <div
        role="region"
        aria-label={label}
        tabIndex={0}
        data-scrolled={scrolled || undefined}
        onScroll={(e) => setScrolled(Math.abs(e.currentTarget.scrollLeft) > 1)}
        className={cn("group/dm relative overflow-x-auto overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset")}
      >
        <table className="w-full border-separate border-spacing-0 text-[13.5px]">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky start-0 z-[2] w-32 min-w-32 border-e border-b border-border bg-card px-4 py-3 text-start align-bottom text-[12px] font-medium text-muted-foreground transition-shadow duration-(--su-dur-fast) group-data-[scrolled]/dm:shadow-[6px_0_8px_-6px_color-mix(in_srgb,var(--foreground)_18%,transparent)] sm:w-48 sm:min-w-48 rtl:group-data-[scrolled]/dm:shadow-[-6px_0_8px_-6px_color-mix(in_srgb,var(--foreground)_18%,transparent)]"
              >
                {criteriaLabel}
              </th>
              {shown.map((o, i) => {
                const id = getId(o);
                return (
                  <th key={id} scope="col" className="min-w-40 border-b border-border px-3 py-3 text-start align-top font-normal">
                    <div className="flex items-center gap-1">
                      <Select
                        ref={(el) => {
                          if (el) pickers.current.set(i, el);
                          else pickers.current.delete(i);
                        }}
                        id={`${baseId}-col-${i}`}
                        size="sm"
                        aria-label={`Column ${i + 1}`}
                        value={id}
                        onChange={(e) => change(setColumn(columns, i, e.target.value))}
                        options={options.map((x) => ({ value: getId(x), label: getName(x), disabled: getId(x) !== id && columns.includes(getId(x)) }))}
                        className="min-w-0 flex-1 [&_select]:font-medium"
                      />
                      {columns.length > min && (
                        <button
                          type="button"
                          onClick={() => remove(i)}
                          aria-label={`Remove ${getName(o)}`}
                          className={cn("grid size-7 flex-none place-items-center rounded-md text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground pointer-coarse:size-9", focusRing)}
                        >
                          <Cross />
                        </button>
                      )}
                    </div>
                    {renderHeader && <div dir="auto" className="mt-2 text-[12.5px] leading-snug text-muted-foreground">{renderHeader(o)}</div>}
                  </th>
                );
              })}
            </tr>
          </thead>
          {groups.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={span} className="px-4 py-8 text-center text-[13px] text-muted-foreground">
                  These columns match on every criterion.
                </td>
              </tr>
            </tbody>
          ) : (
            groups.map((g, gi) => (
              <tbody key={g.name ?? `group-${gi}`}>
                {g.name && (
                  <tr>
                    <th scope="rowgroup" colSpan={span} className="border-b border-border bg-muted/50 p-0 text-start text-[11.5px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
                      {/* The group name rides the pinned edge, so it stays readable while the options scroll. */}
                      <span className="sticky start-0 inline-block px-4 py-1.5">{g.name}</span>
                    </th>
                  </tr>
                )}
                {g.rows.map(({ c, values }) => {
                  const won = markBest ? bestColumns(values, c.better) : new Set<number>();
                  return (
                    <tr key={c.id} className="group/row">
                      <th
                        scope="row"
                        className="sticky start-0 z-[1] border-e border-b border-border bg-card px-4 py-2.5 text-start align-top font-normal transition-shadow duration-(--su-dur-fast) group-hover/row:bg-[color-mix(in_srgb,var(--muted)_45%,var(--card))] group-data-[scrolled]/dm:shadow-[6px_0_8px_-6px_color-mix(in_srgb,var(--foreground)_18%,transparent)] rtl:group-data-[scrolled]/dm:shadow-[-6px_0_8px_-6px_color-mix(in_srgb,var(--foreground)_18%,transparent)]"
                      >
                        <span dir="auto" className="block text-[13px] text-foreground">{c.label}</span>
                        {c.hint && <span dir="auto" className="mt-0.5 block text-[11.5px] leading-snug text-muted-foreground">{c.hint}</span>}
                      </th>
                      {values.map((v, i) => {
                        const best = won.has(i);
                        return (
                          <td key={columns[i]} className="border-b border-border px-3 py-2.5 align-top tabular-nums group-hover/row:bg-[color-mix(in_srgb,var(--muted)_45%,var(--card))]">
                            <span className={cn("inline-flex items-center gap-1.5", best && "font-semibold text-foreground")}>
                              {/* Values keep their own direction, so "1.08 kg" does not flip in a right-to-left page. */}
                              <bdi>{c.format ? c.format(v, shown[i]) : defaultFormat(v)}</bdi>
                              {best && (
                                <>
                                  <BestMark />
                                  <span className="sr-only">, best</span>
                                </>
                              )}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            ))
          )}
        </table>
      </div>
    </div>
  );
}

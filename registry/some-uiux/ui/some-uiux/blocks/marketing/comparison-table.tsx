"use client";
/** @registry name="comparison-table" type="block" title="Comparison table" description="An us-versus-them table for an alternatives page: your column on a tinted band, a frosted sticky header, sections that fold, a switch that keeps only the rows that differ, checks that draw in down your column, and on phones your column beside one alternative picked above." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/blocks/comparison-table/comparison-table.tsx and comparison-table-data.ts via https://uiarc.dev/r/comparison-table.json (fetched 2026-12-15).

/**
 * ComparisonTable: a real table (caption, a column header per product, a row header per feature, a row group per
 * section) laid out on CSS grid with fractional columns, so it never scrolls sideways. Your column (highlight) sits on
 * one continuous band from header to call to action. When the block is narrower than `stackBelow` it shows your column
 * beside one alternative chosen with a segmented control; the swapped header and marks pop in. Rows fold on the kit fold
 * (sections and "only differences", which compares the visible columns), your checks draw in once, staggered, the first
 * time the table scrolls into view, and the call to action can settle into a done label. Reduced motion: all at once.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { FoldCell, FoldChevron, MarkLegend, ValueMark, columnBands, insetRing, readValue, sameValues, useRowPresence, type ComparisonValue } from "./comparison-parts";

export type { ComparisonMark, ComparisonValue } from "./comparison-parts";

export interface ComparisonColumn {
  id: string;
  name: string;
  /** A short line under the name, such as a price. */
  caption?: string;
  /** Your product: the tinted band, filled checks, the call to action, and always shown on phones. */
  highlight?: boolean;
}

export interface ComparisonRow {
  id: string;
  feature: ReactNode;
  /** A muted line under the feature. */
  hint?: ReactNode;
  /** A value per column id: true, false, "partial", a string, or { value, note }. */
  values: Record<string, ComparisonValue>;
}

export interface ComparisonSection {
  id: string;
  title: string;
  rows: ComparisonRow[];
  /** Starts folded when false. Default true. */
  defaultOpen?: boolean;
}

export interface ComparisonCta {
  label: string;
  href?: string;
  onClick?: () => void;
  /** Settles in after a click, such as "Trial started". */
  doneLabel?: string;
}

export interface ComparisonTableProps {
  title?: ReactNode;
  description?: ReactNode;
  columns: ComparisonColumn[];
  sections: ComparisonSection[];
  /** Hide rows where every visible column reads the same (controlled). */
  differencesOnly?: boolean;
  defaultDifferencesOnly?: boolean;
  onDifferencesOnlyChange?: (value: boolean) => void;
  /** The alternative shown beside yours on phones (controlled). */
  compareWith?: string;
  onCompareWithChange?: (id: string) => void;
  /** Sections fold from their header. Default true. */
  collapsible?: boolean;
  /** A button at the foot of your column. */
  cta?: ComparisonCta;
  /** Offset of the sticky header under a fixed site header, px. Default 0. */
  stickyTop?: number;
  /** Caps the table height and scrolls it inside the block, header pinned to the top of the box. */
  maxHeight?: number | string;
  /** Block width (px) below which your column is shown beside one alternative. Default 640. */
  stackBelow?: number;
  /** Table caption for screen readers. Default "Feature comparison: {column names}". */
  caption?: string;
  /** The marks legend at the foot. Default true. */
  legend?: boolean;
  /** A muted line under the table: when and against what you compared. */
  footnote?: ReactNode;
  className?: string;
}

function useControllable<T>(value: T | undefined, initial: T, onChange?: (next: T) => void) {
  const [inner, setInner] = useState(initial);
  const current = value !== undefined ? value : inner;
  const set = (next: T) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  return [current, set] as const;
}

const ROW = "grid grid-cols-(--su-ct-cols)";
const BAND_COLOR = "color-mix(in srgb, var(--foreground) 4.5%, var(--background))";
const BAND = "bg-[color-mix(in_srgb,var(--foreground)_4.5%,var(--background))]";
const LINE = "border-b [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]";
// Your checks draw in once (kit su-m-draw on the tick path), each after its --su-delay.
const DRAW =
  "[&[data-su-draw=wait]_[data-su-own]_[data-su-check]_path]:[stroke-dashoffset:1] [&[data-su-draw=play]_[data-su-own]_[data-su-check]_path]:animate-[su-m-draw_520ms_var(--su-ease-out)_var(--su-delay,0ms)_backwards]";

type DrawState = "still" | "wait" | "play";

function Cell({ column, own, value, swap, drawDelay, shown }: { column: ComparisonColumn; own: boolean; value: ComparisonValue | undefined; swap: boolean; drawDelay?: number; shown: boolean }) {
  return (
    <td role="cell" data-su-own={own || undefined} className={cn(own ? cn(BAND, "border-b border-transparent") : LINE)}>
      <FoldCell shown={shown} className="flex justify-center px-2 py-3.5 @xl:px-3">
        <span key={swap ? column.id : undefined} data-su-m={swap ? "pop" : undefined} className="flex min-w-0 justify-center">
          <ValueMark value={value} strong={own} drawDelay={drawDelay} />
        </span>
      </FoldCell>
    </td>
  );
}

function FeatureRow({ row, visible, own, open, drawFrom, swapKey }: { row: ComparisonRow; visible: ComparisonColumn[]; own: ComparisonColumn; open: boolean; drawFrom: number; swapKey: boolean }) {
  const { mounted, shown } = useRowPresence(open);
  if (!mounted) return null;
  return (
    <tr role="row" className={ROW}>
      <th role="rowheader" scope="row" className={cn("text-left font-normal", LINE)}>
        <FoldCell shown={shown} className="flex flex-col gap-0.5 py-3.5 pe-3">
          <span className="text-pretty break-words text-foreground">{row.feature}</span>
          {row.hint != null && <span className="text-[12.5px] leading-[1.125rem] text-pretty text-muted-foreground">{row.hint}</span>}
        </FoldCell>
      </th>
      {visible.map((c) => {
        const isOwn = c === own;
        return <Cell key={isOwn ? "own" : swapKey ? "other" : c.id} column={c} own={isOwn} value={row.values[c.id]} swap={swapKey && !isOwn} drawDelay={isOwn && readValue(row.values[c.id]).value === true ? 60 + Math.min(drawFrom, 12) * 35 : undefined} shown={shown} />;
      })}
    </tr>
  );
}

function SectionRow({ section, count, visible, own, narrow, open, folded, collapsible, onToggle }: { section: ComparisonSection; count: number; visible: ComparisonColumn[]; own: ComparisonColumn; narrow: boolean; open: boolean; folded: boolean; collapsible: boolean; onToggle: () => void }) {
  const { mounted, shown } = useRowPresence(open);
  if (!mounted) return null;
  const label = (
    <>
      <span className="font-medium">{section.title}</span>
      <span className="text-muted-foreground tabular-nums">{count}</span>
    </>
  );
  // On phones the title spans the row (the feature column is narrow) and the row paints your band behind it instead.
  return (
    <tr role="row" className={cn(ROW, narrow && "[background-image:var(--su-ct-band)] rtl:[background-image:var(--su-ct-band-rtl)]")}>
      <th role="rowheader" scope="rowgroup" className={cn("text-left font-normal", narrow && "col-span-full")}>
        <FoldCell shown={shown} className="pt-5 pb-1.5">
          {collapsible ? (
            <button
              type="button"
              aria-expanded={!folded}
              onClick={onToggle}
              className={cn("flex min-h-8 max-w-full items-center gap-1.5 rounded-md pe-2 text-start text-[12.5px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:text-foreground", insetRing)}
            >
              <FoldChevron open={!folded} />
              {label}
            </button>
          ) : (
            <span className="flex min-h-8 items-center gap-1.5 text-[12.5px] text-muted-foreground">{label}</span>
          )}
        </FoldCell>
      </th>
      {!narrow && visible.map((c) => <td key={c.id} role="cell" className={cn(c === own && BAND)} />)}
    </tr>
  );
}

/** Your product against the alternatives, feature by feature. */
export function ComparisonTable({
  title = "How we compare",
  description,
  columns,
  sections,
  differencesOnly: differencesProp,
  defaultDifferencesOnly = false,
  onDifferencesOnlyChange,
  compareWith: compareProp,
  onCompareWithChange,
  collapsible = true,
  cta,
  stickyTop = 0,
  maxHeight,
  stackBelow = 640,
  caption,
  legend = true,
  footnote,
  className,
}: ComparisonTableProps) {
  const uid = useId();
  const own = columns.find((c) => c.highlight) ?? columns[0]!;
  const others = columns.filter((c) => c !== own);
  const [onlyDiff, setOnlyDiff] = useControllable(differencesProp, defaultDifferencesOnly, onDifferencesOnlyChange);
  const [pickedWith, setCompareWith] = useControllable<string | undefined>(compareProp, undefined, (id) => id !== undefined && onCompareWithChange?.(id));
  const compareWith = pickedWith ?? others[0]?.id ?? own.id;
  // Sections whose fold was turned here; the others follow `defaultOpen`, also when they come after mount.
  const [turned, setTurned] = useState<ReadonlySet<string>>(() => new Set());
  const [ctaDone, setCtaDone] = useState(false);
  const [status, setStatus] = useState("");

  const rootRef = useRef<HTMLElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const measure = () => setNarrow(node.clientWidth < stackBelow);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [stackBelow]);

  // Draw your checks in the first time the table scrolls into view; already in view at mount, or reduced motion: still.
  const [draw, setDraw] = useState<DrawState>("still");
  useEffect(() => {
    const table = tableRef.current;
    if (!table || prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    let first = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (first) {
          first = false;
          if (entry?.isIntersecting) {
            io.disconnect();
            return;
          }
          setDraw("wait");
          return;
        }
        if (entry?.isIntersecting) {
          setDraw("play");
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(table);
    return () => io.disconnect();
  }, []);

  const picked = others.find((c) => c.id === compareWith) ?? others[0];
  const visible = narrow && picked ? [own, picked] : columns;
  const differs = (row: ComparisonRow) => !sameValues(visible.map((c) => row.values[c.id]));
  const total = sections.reduce((n, s) => n + s.rows.length, 0);
  const shownCount = onlyDiff ? sections.reduce((n, s) => n + s.rows.filter(differs).length, 0) : total;

  const toggleDiff = (on: boolean) => {
    setOnlyDiff(on);
    const n = on ? sections.reduce((c, s) => c + s.rows.filter(differs).length, 0) : total;
    setStatus(on ? `Showing ${n} of ${total} rows that differ` : `Showing all ${total} rows`);
  };
  const toggleSection = (id: string) =>
    setTurned((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const cols = visible.length;
  // Narrow: 1.2fr feature column, then yours (always first) and the picked one at 1fr each.
  const bands = columnBands([{ start: 1.2 / 3.2, end: 2.2 / 3.2, color: BAND_COLOR }]);
  const gridVars = {
    "--su-ct-cols": narrow ? `minmax(0, 1.2fr) repeat(${cols}, minmax(0, 1fr))` : `minmax(9rem, 1.6fr) repeat(${cols}, minmax(0, 1fr))`,
    "--su-ct-band": bands.ltr,
    "--su-ct-band-rtl": bands.rtl,
  } as CSSProperties;
  const boxed = maxHeight !== undefined;
  const captionId = `${uid}-caption`;
  let drawIndex = 0;

  const ctaLabel = (
    // SwapText's su-m-text sets display: inline-block; the check is an inline glyph inside it, so a narrow button wraps
    // the label with the check still in front of its first word.
    <SwapText value={ctaDone} className="text-center">
      {ctaDone && cta?.doneLabel ? (
        <>
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" data-su-m="draw" className="me-1.5 inline-block size-3.5 align-[-0.15em]">
            <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="su-m-stroke" />
          </svg>
          {cta.doneLabel}
        </>
      ) : (
        cta?.label
      )}
    </SwapText>
  );
  const ctaClass = buttonClass("primary", "sm", false, cn("h-auto min-h-8 w-full py-1.5 leading-tight text-balance whitespace-normal text-center", narrow && "px-2 text-[12.5px]"));

  return (
    <section ref={rootRef} data-slot="comparison-table" aria-labelledby={`${uid}-title`} className={cn("@container w-full text-[14px] text-foreground", className)}>
      <MotionStyle />
      <header className="flex flex-col gap-4 pb-6 @3xl:flex-row @3xl:items-end @3xl:justify-between">
        <div className="flex max-w-xl min-w-0 flex-col gap-2">
          <h2 id={`${uid}-title`} className="font-heading text-[26px] leading-8 font-semibold tracking-tight text-balance">
            {title}
          </h2>
          {description != null && <p className="text-[15px] leading-6 text-pretty text-muted-foreground">{description}</p>}
        </div>
        <Switch checked={onlyDiff} onCheckedChange={toggleDiff} label="Only differences" className="flex-none" />
      </header>

      {narrow && others.length > 1 && (
        <div className="pb-4">
          <SegmentedControl aria-label={`Compare ${own.name} with`} size="sm" value={picked?.id} onValueChange={setCompareWith} options={others.map((c) => ({ value: c.id, label: c.name }))} className="max-w-full" />
        </div>
      )}

      <div
        role={boxed ? "region" : undefined}
        aria-labelledby={boxed ? captionId : undefined}
        tabIndex={boxed ? 0 : undefined}
        className={cn(boxed && cn("overflow-y-auto overscroll-y-contain", LINE, insetRing))}
        style={boxed ? { maxHeight } : undefined}
      >
        <table ref={tableRef} role="table" aria-labelledby={captionId} data-su-draw={draw} style={gridVars} className={cn("grid w-full", DRAW)}>
          <caption id={captionId} className="sr-only">
            {caption ?? `Feature comparison: ${visible.map((c) => c.name).join(", ")}`}
          </caption>
          <thead role="rowgroup" className="contents">
            <tr role="row" className={cn(ROW, "sticky z-[2] bg-[color-mix(in_srgb,var(--background)_82%,transparent)] backdrop-blur-md", LINE)} style={{ top: boxed ? 0 : stickyTop }}>
              <th role="columnheader" scope="col" className="text-left font-normal">
                <span className="sr-only">Feature</span>
              </th>
              {visible.map((c) => {
                const isOwn = c === own;
                const swap = narrow && !isOwn;
                return (
                  <th key={isOwn ? "own" : swap ? "other" : c.id} role="columnheader" scope="col" className={cn("px-1.5 pt-4 pb-3.5 text-center font-normal @xl:px-3", isOwn && cn(BAND, "rounded-t-2xl"))}>
                    <span key={swap ? c.id : undefined} data-su-m={swap ? "pop" : undefined} className="flex flex-col items-center gap-0.5">
                      <span className={cn("text-[15px] leading-5 tracking-tight text-balance break-words", isOwn ? "font-semibold" : "font-medium")}>{c.name}</span>
                      {c.caption && <span className="text-[12px] leading-4 text-balance text-muted-foreground">{c.caption}</span>}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          {sections.map((s) => {
            const rows = onlyDiff ? s.rows.filter(differs) : s.rows;
            const isFolded = collapsible && (s.defaultOpen === false) !== turned.has(s.id);
            return (
              <tbody key={s.id} role="rowgroup" className="contents">
                <SectionRow section={s} count={rows.length} visible={visible} own={own} narrow={narrow && visible.length === 2} open={rows.length > 0} folded={isFolded} collapsible={collapsible} onToggle={() => toggleSection(s.id)} />
                {s.rows.map((r) => {
                  const open = !isFolded && (!onlyDiff || differs(r));
                  const from = open && readValue(r.values[own.id]).value === true ? drawIndex++ : drawIndex;
                  return <FeatureRow key={r.id} row={r} visible={visible} own={own} open={open} drawFrom={from} swapKey={narrow} />;
                })}
              </tbody>
            );
          })}
          {shownCount === 0 && (
            <tbody role="rowgroup" className="contents">
              <tr role="row" className={ROW}>
                <td role="cell" className="col-span-full py-8 text-center text-muted-foreground">
                  Every row reads the same in these columns.
                </td>
              </tr>
            </tbody>
          )}
          {(legend || cta) && (
            <tfoot role="rowgroup" className="contents">
              <tr role="row" className={ROW}>
                <td role="cell" className="pt-4 pe-3 pb-2 align-top">
                  {legend && <MarkLegend className="flex-col items-start gap-y-2" />}
                </td>
                {visible.map((c) => (
                  <td key={c.id} role="cell" className={cn("px-1.5 pt-4 pb-4 @xl:px-3", c === own && cn(BAND, "rounded-b-2xl"))}>
                    {c === own &&
                      cta &&
                      (cta.href && !cta.onClick ? (
                        <a href={cta.href} className={ctaClass}>
                          {cta.label}
                        </a>
                      ) : (
                        <button
                          type="button"
                          className={ctaClass}
                          onClick={() => {
                            cta.onClick?.();
                            if (!cta.doneLabel) return;
                            setCtaDone(true);
                            setStatus(cta.doneLabel);
                          }}
                        >
                          {ctaLabel}
                        </button>
                      ))}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {footnote != null && <p className="pt-4 text-[12.5px] leading-5 text-pretty text-muted-foreground">{footnote}</p>}
      <p role="status" className="sr-only">
        {status}
      </p>
    </section>
  );
}

export default ComparisonTable;

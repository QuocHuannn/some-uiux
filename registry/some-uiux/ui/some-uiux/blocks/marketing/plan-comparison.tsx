"use client";
/** @registry name="plan-comparison" type="block" title="Plan comparison" description="Your plans side by side in one table people decide in: a billing switch that rolls every price, a select button per plan with a rail that glides to the chosen column, grouped rows that fold, a switch that keeps only the rows that differ, and a sticky header and first column." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/blocks/plan-comparison/plan-comparison.tsx via https://uiarc.dev/r/plan-comparison.json (fetched 2026-12-15).

/**
 * PlanComparison: a real table (caption, column headers per plan, a row header per feature, a row group per area) laid
 * out on CSS grid with explicit roles, so it can restack on phones without losing its semantics. The plan names stick
 * under the page header while the rows scroll; when the plans do not fit the width, the table scrolls inside its own
 * focusable box instead of the page, the feature column sticks to the start and the names stick to the box's top.
 * Below 36rem each feature name sits on its own line above the plan values. Rows fold on the kit fold (groups and the
 * "only differences" filter), prices roll on BillingPrice, and the selection rail glides between columns on the glide
 * spring. Reduced motion: every change is instant.
 */

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SPRING, SwapText, prefersReducedMotion, springEasing } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { BillingPrice, BillingToggle, type BillingToggleOption } from "@/components/ui/some-uiux/billing-toggle/billing-toggle";
import { FoldCell, FoldChevron, MarkLegend, ValueMark, columnBands, insetRing, sameValues, useRowPresence, type ComparisonValue } from "./comparison-parts";

export type { ComparisonMark, ComparisonValue } from "./comparison-parts";

export interface PlanComparisonPlan {
  id: string;
  name: string;
  /** One short line under the name. */
  tagline?: string;
  /** One price for every period, or a price per period id. Omit it to show `priceLabel`. */
  price?: number | Record<string, number>;
  /** Shown instead of a number, such as "Custom" or "Talk to us". */
  priceLabel?: string;
  /** Under the price, such as "per seat / month"; one text or one per period id. */
  unit?: string | Record<string, string>;
  /** A short pill beside the name, such as "Most popular". */
  badge?: string;
  /** Tints the column a little, so it reads as the one to look at first. */
  featured?: boolean;
  /** Label of the select button. Default "Select {name}". */
  selectLabel?: string;
}

export interface PlanComparisonRow {
  id: string;
  label: ReactNode;
  /** A muted line under the label. */
  hint?: ReactNode;
  /** A value per plan id: true, false, "partial", a string, or { value, note }. */
  values: Record<string, ComparisonValue>;
}

export interface PlanComparisonGroup {
  id: string;
  title: string;
  rows: PlanComparisonRow[];
  /** Starts folded when false. Default true. */
  defaultOpen?: boolean;
}

export interface PlanComparisonPeriod extends BillingToggleOption {
  /** A line under the switch while this period is chosen, such as "Billed once a year". */
  note?: string;
}

export interface PlanComparisonProps {
  title?: ReactNode;
  description?: ReactNode;
  plans: PlanComparisonPlan[];
  groups: PlanComparisonGroup[];
  /** Billing periods for the switch. Omit for a single price per plan. */
  periods?: PlanComparisonPeriod[];
  period?: string;
  defaultPeriod?: string;
  onPeriodChange?: (period: string) => void;
  /** Symbol before every price. Default "$". */
  currency?: string;
  /** The chosen plan id (controlled); null for none. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (planId: string | null) => void;
  /** The plan the reader is on now: its button reads `currentLabel` and takes no input. */
  currentPlan?: string;
  currentLabel?: string;
  /** Label of the chosen plan's button. Default "Selected". */
  selectedLabel?: string;
  /** The "Show differences only" switch. Default true. */
  differencesToggle?: boolean;
  defaultDifferencesOnly?: boolean;
  /** Groups fold from their header. Default true. */
  collapsible?: boolean;
  /** Offset of the sticky plan names under a fixed site header, px. Default 0. */
  stickyTop?: number;
  /** Caps the table height and scrolls it inside the block. Applied on its own when the plans do not fit the width. */
  maxHeight?: number | string;
  /** Table caption for screen readers. Default "Plan comparison: {plan names}". */
  caption?: string;
  /** A muted line in the footer, such as currency and tax. */
  footnote?: ReactNode;
  /** The marks legend in the footer. Default true. */
  legend?: boolean;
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

const ROW = "grid grid-cols-(--su-pc-wide) @max-xl:grid-cols-(--su-pc-narrow)";
const STICKY_START = "sticky start-0 z-[1] bg-card in-data-[su-scrolled=true]:shadow-[1px_0_0_var(--border),6px_0_12px_-8px_rgb(0_0_0/0.18)] rtl:in-data-[su-scrolled=true]:shadow-[-1px_0_0_var(--border),-6px_0_12px_-8px_rgb(0_0_0/0.18)]";
// Column tints as variables on the section: dark cards need a stronger mix to read as a band at all.
const TINT_VARS =
  "[--su-pc-selected:color-mix(in_srgb,var(--su-accent,var(--primary))_6%,var(--card))] [--su-pc-featured:color-mix(in_srgb,var(--foreground)_3%,var(--card))] dark:[--su-pc-selected:color-mix(in_srgb,var(--su-accent,var(--primary))_12%,var(--card))] dark:[--su-pc-featured:color-mix(in_srgb,var(--foreground)_7%,var(--card))]";
const SELECTED_COLOR = "var(--su-pc-selected)";
const FEATURED_COLOR = "var(--su-pc-featured)";
const SELECTED_TINT = "bg-(--su-pc-selected)";
const FEATURED_TINT = "bg-(--su-pc-featured)";
// Below 36rem the feature name has its own line, so the row paints the column tints across it (equal columns).
const NARROW_BANDS = "@max-xl:[background-image:var(--su-pc-band)] rtl:@max-xl:[background-image:var(--su-pc-band-rtl)]";

const tintFor = (plan: PlanComparisonPlan, selected: string | null) => (plan.id === selected ? SELECTED_TINT : plan.featured ? FEATURED_TINT : "bg-card");

function FeatureRow({ row, plans, open, selected }: { row: PlanComparisonRow; plans: PlanComparisonPlan[]; open: boolean; selected: string | null }) {
  const { mounted, shown } = useRowPresence(open);
  if (!mounted) return null;
  return (
    <tr role="row" className={cn(ROW, "border-b", NARROW_BANDS)}>
      <th role="rowheader" scope="row" className={cn(STICKY_START, "text-left font-normal @max-xl:col-span-full @max-xl:max-w-[100cqw] @max-xl:justify-self-start @max-xl:bg-transparent @max-xl:shadow-none")}>
        <FoldCell shown={shown} className="flex flex-col gap-0.5 px-6 py-3 @max-xl:px-4 @max-xl:pt-3 @max-xl:pb-0">
          <span className="text-pretty break-words text-foreground">{row.label}</span>
          {row.hint != null && <span className="text-[12.5px] leading-[1.125rem] text-pretty text-muted-foreground">{row.hint}</span>}
        </FoldCell>
      </th>
      {plans.map((p) => (
        <td key={p.id} role="cell" className={cn("transition-[background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", tintFor(p, selected))}>
          <FoldCell shown={shown} className="px-4 py-3 @max-xl:pt-1.5">
            <ValueMark value={row.values[p.id]} align="start" strong={p.id === selected} />
          </FoldCell>
        </td>
      ))}
    </tr>
  );
}

function GroupRow({ id, title, count, noun, open, folded, collapsible, onToggle }: { id: string; title: string; count: number; noun: string; open: boolean; folded: boolean; collapsible: boolean; onToggle: () => void }) {
  const { mounted, shown } = useRowPresence(open);
  if (!mounted) return null;
  const label = (
    <>
      <span className="text-[12px] font-medium tracking-[0.06em] uppercase">{title}</span>
      <span className="text-[12px] text-muted-foreground tabular-nums">
        {count} {noun}
      </span>
    </>
  );
  return (
    <tr role="row" className="grid grid-cols-1 border-b bg-[color-mix(in_srgb,var(--foreground)_2.5%,var(--card))]">
      <th role="rowheader" scope="rowgroup" id={id} className="sticky start-0 max-w-[100cqw] justify-self-start text-left font-normal">
        <FoldCell shown={shown}>
          {collapsible ? (
            <button
              type="button"
              aria-expanded={!folded}
              onClick={onToggle}
              className={cn("flex min-h-10 items-center gap-2 rounded-md px-6 py-2 text-foreground/80 transition-colors duration-(--su-dur-fast) hover:text-foreground @max-xl:px-4", insetRing)}
            >
              <FoldChevron open={!folded} className="text-muted-foreground" />
              {label}
            </button>
          ) : (
            <span className="flex min-h-10 items-center gap-2 px-6 py-2 text-foreground/80 @max-xl:px-4">{label}</span>
          )}
        </FoldCell>
      </th>
    </tr>
  );
}

/** Your plans side by side, with billing, selection, folding groups and only-differences. */
export function PlanComparison({
  title = "Compare plans",
  description,
  plans,
  groups,
  periods,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  currency = "$",
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  currentPlan,
  currentLabel = "Current plan",
  selectedLabel = "Selected",
  differencesToggle = true,
  defaultDifferencesOnly = false,
  collapsible = true,
  stickyTop = 0,
  maxHeight,
  caption,
  footnote,
  legend = true,
  className,
}: PlanComparisonProps) {
  const uid = useId();
  const [pickedPeriod, setPeriod] = useControllable(periodProp, defaultPeriod ?? "", onPeriodChange);
  const period = pickedPeriod || (periods?.[0]?.value ?? "");
  const [selected, setSelected] = useControllable<string | null>(selectedProp, defaultSelected, onSelectedChange);
  const [onlyDiff, setOnlyDiff] = useState(defaultDifferencesOnly);
  // Groups whose fold was turned here; the others follow `defaultOpen`, also when they come after mount.
  const [turned, setTurned] = useState<ReadonlySet<string>>(() => new Set());
  const [status, setStatus] = useState("");

  const differs = (row: PlanComparisonRow) => !sameValues(plans.map((p) => row.values[p.id]));
  const total = groups.reduce((n, g) => n + g.rows.length, 0);
  const shownCount = onlyDiff ? groups.reduce((n, g) => n + g.rows.filter(differs).length, 0) : total;
  const periodOption = periods?.find((o) => o.value === period);

  // Scroll box: when the plans do not fit (or maxHeight is set) the table scrolls inside the block, so the page never
  // scrolls sideways and the names stick to the box. Before the first measure it can only scroll sideways.
  const wrapRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [boxed, setBoxed] = useState<boolean | null>(null);
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const table = tableRef.current;
    if (!wrap || !table) return;
    const measure = () => setBoxed(maxHeight !== undefined || table.offsetWidth > wrap.clientWidth + 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    ro.observe(table);
    return () => ro.disconnect();
  }, [maxHeight]);

  // The selection rail glides from the column it left (measured now, so a resize in between cannot skew it).
  const headRefs = useRef(new Map<string, HTMLTableCellElement>());
  const railRef = useRef<HTMLSpanElement>(null);
  const lastSelected = useRef(selected);
  useLayoutEffect(() => {
    const from = lastSelected.current;
    lastSelected.current = selected;
    const rail = railRef.current;
    if (!rail || from === selected || prefersReducedMotion()) return;
    const prev = from ? headRefs.current.get(from) : undefined;
    const next = selected ? headRefs.current.get(selected) : undefined;
    if (!next) return;
    const { ms, css } = springEasing(SPRING.glide);
    if (!prev) {
      rail.animate([{ transform: "scaleX(0.4)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: ms, easing: css });
      return;
    }
    const dx = prev.offsetLeft - next.offsetLeft;
    const sx = prev.offsetWidth / Math.max(1, next.offsetWidth);
    rail.animate([{ transform: `translateX(${dx}px) scaleX(${sx})` }, { transform: "none" }], { duration: ms, easing: css });
  }, [selected]);

  const choosePeriod = (next: string) => {
    setPeriod(next);
    const label = periods?.find((o) => o.value === next)?.label;
    if (label) setStatus(`${label} prices shown`);
  };
  const choosePlan = (plan: PlanComparisonPlan) => {
    const next = selected === plan.id ? null : plan.id;
    setSelected(next);
    setStatus(next ? `${plan.name} selected` : `${plan.name} no longer selected`);
  };
  const toggleDiff = (on: boolean) => {
    setOnlyDiff(on);
    const n = on ? groups.reduce((c, g) => c + g.rows.filter(differs).length, 0) : total;
    setStatus(on ? `Showing ${n} of ${total} features that differ` : `Showing all ${total} features`);
  };
  const toggleGroup = (id: string) =>
    setTurned((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const n = plans.length;
  const bands = columnBands(
    plans.flatMap((p, i) => (p.id === selected ? [{ start: i / n, end: (i + 1) / n, color: SELECTED_COLOR }] : p.featured ? [{ start: i / n, end: (i + 1) / n, color: FEATURED_COLOR }] : [])),
  );
  const gridVars = {
    "--su-pc-wide": `minmax(10rem, 1.35fr) repeat(${n}, minmax(8.5rem, 1fr))`,
    "--su-pc-narrow": `repeat(${n}, minmax(7.5rem, 1fr))`,
    "--su-pc-min": `${10 + n * 8.5}rem`,
    "--su-pc-min-narrow": `${n * 7.5}rem`,
    "--su-pc-band": bands.ltr,
    "--su-pc-band-rtl": bands.rtl,
  } as CSSProperties;
  const top = boxed ? 0 : stickyTop;
  const scrolls = boxed !== false;
  const captionId = `${uid}-caption`;

  return (
    <section data-slot="plan-comparison" aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border bg-card text-[14px] text-card-foreground", TINT_VARS, className)}>
      <MotionStyle />
      <header className="flex flex-col gap-4 px-4 pt-5 pb-5 @xl:px-6 @xl:pt-6 @3xl:flex-row @3xl:items-end @3xl:justify-between">
        <div className="flex max-w-xl min-w-0 flex-col gap-1.5">
          <h2 id={`${uid}-title`} className="font-heading text-[22px] leading-7 font-semibold tracking-tight text-balance">
            {title}
          </h2>
          {description != null && <p className="leading-6 text-pretty text-muted-foreground">{description}</p>}
        </div>
        {periods && periods.length > 1 && (
          <div className="flex flex-col items-start gap-1.5 @3xl:items-end">
            <BillingToggle value={period} onValueChange={choosePeriod} options={periods} />
            {periodOption?.note && (
              <p className="text-[12.5px] text-muted-foreground">
                <SwapText value={periodOption.note}>{periodOption.note}</SwapText>
              </p>
            )}
          </div>
        )}
      </header>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-4 py-3 @xl:px-6">
        <p className="flex items-baseline gap-2 text-[13px]">
          <span className="font-medium">Compare plans</span>
          <span className="text-muted-foreground tabular-nums">
            <Odometer value={shownCount} /> of {total} features
          </span>
        </p>
        {differencesToggle && <Switch checked={onlyDiff} onCheckedChange={toggleDiff} label="Show differences only" />}
      </div>

      <div
        ref={wrapRef}
        role={scrolls ? "region" : undefined}
        aria-labelledby={scrolls ? captionId : undefined}
        tabIndex={scrolls ? 0 : undefined}
        onScroll={(e) => {
          const el = e.currentTarget;
          el.dataset.suScrolled = String(Math.abs(el.scrollLeft) > 0);
        }}
        // relative: screen-reader-only text inside the cells is clipped with the box. contain: inline-size keeps the table's minimum width out of the block's own, so a flex or grid parent never stretches to it.
        className={cn("relative border-t [contain:inline-size]", scrolls && cn("overflow-auto overscroll-x-contain", insetRing))}
        style={boxed ? { maxHeight: maxHeight ?? "min(72svh, 44rem)" } : undefined}
      >
        <table ref={tableRef} role="table" aria-labelledby={captionId} style={gridVars} className="grid w-full min-w-(--su-pc-min) @max-xl:min-w-(--su-pc-min-narrow)">
          <caption id={captionId} className="sr-only">
            {caption ?? `Plan comparison: ${plans.map((p) => p.name).join(", ")}`}
          </caption>
          <thead role="rowgroup" className="contents">
            <tr role="row" className={cn(ROW, "sticky z-[2] shadow-[0_1px_0_color-mix(in_srgb,var(--foreground)_8%,transparent)]")} style={{ top }}>
              <th role="columnheader" scope="col" className={cn(STICKY_START, "z-[2] text-left align-bottom font-normal @max-xl:sr-only")}>
                <span className="sr-only">Feature</span>
              </th>
              {plans.map((p) => (
                <th
                  key={p.id}
                  ref={(el) => {
                    if (el) headRefs.current.set(p.id, el);
                    else headRefs.current.delete(p.id);
                  }}
                  role="columnheader"
                  scope="col"
                  className={cn("relative text-left font-normal transition-[background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", tintFor(p, selected))}
                >
                  {p.id === selected && <span ref={railRef} aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 origin-left bg-[color:var(--su-accent,var(--primary))]" />}
                  <span className="flex flex-col gap-0.5 px-4 pt-4 pb-2.5">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[15px] leading-5 font-semibold tracking-tight break-words">{p.name}</span>
                      {p.badge && (
                        <span className="rounded-full bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)] px-2 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap text-[color:var(--su-accent,var(--primary))]">
                          {p.badge}
                        </span>
                      )}
                    </span>
                    {p.tagline && <span className="text-[12.5px] leading-[1.125rem] text-pretty text-muted-foreground @max-xl:hidden">{p.tagline}</span>}
                  </span>
                </th>
              ))}
            </tr>
            {/* Four shared rows (tagline on phones, price, unit, button): every column's price and button line up. */}
            <tr role="row" className={cn(ROW, "grid-rows-[auto_auto_auto_1fr] border-b")}>
              <th role="rowheader" scope="row" className={cn(STICKY_START, "row-span-4 px-6 pt-3 pb-4 text-left align-top text-[12.5px] font-normal text-muted-foreground @max-xl:sr-only")}>
                Price
              </th>
              {plans.map((p) => {
                const amount = typeof p.price === "number" ? p.price : p.price?.[period];
                const unit = typeof p.unit === "string" ? p.unit : p.unit?.[period];
                const isCurrent = p.id === currentPlan;
                const isSelected = p.id === selected;
                return (
                  <td
                    key={p.id}
                    role="cell"
                    className={cn("row-span-4 grid grid-rows-subgrid px-4 pt-2 pb-4 transition-[background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", tintFor(p, selected))}
                  >
                    {p.tagline && <span className="row-start-1 hidden pb-2.5 text-[12.5px] leading-[1.125rem] text-pretty text-muted-foreground @max-xl:block">{p.tagline}</span>}
                    <div className="row-start-2 flex min-h-[1.875rem] items-end">
                      {amount !== undefined ? (
                        <BillingPrice amount={amount} currency={currency} />
                      ) : (
                        <span className="text-[22px] leading-[1.625rem] font-semibold tracking-tight">{p.priceLabel ?? "Custom"}</span>
                      )}
                    </div>
                    {unit && (
                      <span className="row-start-3 pt-1 text-[12px] leading-4 text-muted-foreground">
                        <SwapText value={unit}>{unit}</SwapText>
                      </span>
                    )}
                    <div className="row-start-4 self-end pt-3">
                      {isCurrent ? (
                        <Button variant="secondary" size="sm" className="w-full" disabled>
                          {currentLabel}
                        </Button>
                      ) : (
                        <Button variant={isSelected ? "primary" : "secondary"} size="sm" className="w-full" aria-pressed={isSelected} onClick={() => choosePlan(p)}>
                          <span className="block truncate">
                            {isSelected ? (
                              <>
                                {selectedLabel}
                                <span className="sr-only">: {p.name}</span>
                              </>
                            ) : (
                              (p.selectLabel ?? (
                                <>
                                  Select<span className="@max-xl:sr-only"> {p.name}</span>
                                </>
                              ))
                            )}
                          </span>
                        </Button>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          </thead>
          {groups.map((g) => {
            const visibleRows = onlyDiff ? g.rows.filter(differs) : g.rows;
            const isFolded = collapsible && (g.defaultOpen === false) !== turned.has(g.id);
            const showHeader = groups.length > 1 || collapsible;
            return (
              <tbody key={g.id} role="rowgroup" className="contents">
                {showHeader && (
                  <GroupRow
                    id={`${uid}-${g.id}`}
                    title={g.title}
                    count={visibleRows.length}
                    noun={visibleRows.length === 1 ? "feature" : "features"}
                    open={visibleRows.length > 0}
                    folded={isFolded}
                    collapsible={collapsible}
                    onToggle={() => toggleGroup(g.id)}
                  />
                )}
                {g.rows.map((r) => (
                  <FeatureRow key={r.id} row={r} plans={plans} selected={selected} open={!isFolded && (!onlyDiff || differs(r))} />
                ))}
              </tbody>
            );
          })}
          {shownCount === 0 && (
            <tbody role="rowgroup" className="contents">
              <tr role="row" className="grid grid-cols-1 border-b">
                <td role="cell" colSpan={n + 1} className="sticky start-0 max-w-[100cqw] px-6 py-8 text-muted-foreground @max-xl:px-4">
                  Every feature is the same on these plans.
                </td>
              </tr>
            </tbody>
          )}
        </table>
      </div>

      {/* Without a footer a short strip keeps the last row's tint off the card's rounded corners. */}
      {!legend && footnote == null && <div aria-hidden="true" className="h-3" />}
      {(legend || footnote != null) && (
        <footer className="flex flex-col gap-2 px-4 py-4 text-[12.5px] text-muted-foreground @xl:px-6 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          {legend && <MarkLegend />}
          {footnote != null && <p className="text-pretty">{footnote}</p>}
        </footer>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
    </section>
  );
}

export default PlanComparison;

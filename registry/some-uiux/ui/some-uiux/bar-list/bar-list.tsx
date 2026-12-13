"use client";
/** @registry name="bar-list" type="ui" title="Bar List" description="A ranked list of horizontal bars with the name inside each bar and the value beside it: sorted, with an optional share column, a limit with Show all, rows you can select or follow as links, and a tooltip on hover and keyboard focus." */
/* Adapted from tremorlabs/tremor (Apache-2.0, © Tremor Labs) src/components/BarList/BarList.tsx @ca4d588. Modified by some-uiux. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing, localRect } from "@/lib/some-uiux/utils";

export interface BarListItem {
  /** Unique key. Default: the name. */
  key?: string;
  name: string;
  value: number;
  /** Turns the row into a link (web, mail, same-site paths only). */
  href?: string;
  /** A 16px mark before the name: a monogram, a flag, an icon. */
  icon?: ReactNode;
}

export interface BarListProps {
  data: BarListItem[];
  /** Names the list for assistive tech: "Top sources, last 7 days". */
  label: string;
  /** A value as text. Default: grouped integers. */
  format?: (value: number) => string;
  /** Default "descending". "none" keeps the order you pass. */
  sortOrder?: "descending" | "ascending" | "none";
  /** Show each row's share of the total in a third column. Default false. */
  share?: boolean;
  /** Small column headings over the list: { name: "Source", value: "Visitors", share: "Share" }. */
  header?: { name: string; value: string; share?: string };
  /** Show only the first `limit` rows, with a Show all button for the rest. */
  limit?: number;
  /** Any CSS colour for the bars. Default: the first chart colour. */
  color?: string;
  /** Called when a row is pressed (rows become buttons). Rows with an href are links instead. */
  onSelect?: (item: BarListItem) => void;
  /** The key of the selected row: its bar gets stronger and the others step back. null for none. */
  selectedKey?: string | null;
  /** Shown when there is no data. Default "No data". */
  empty?: ReactNode;
  className?: string;
}

const groupFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
const pctFormat = (n: number) => `${n >= 10 || n === 0 ? Math.round(n) : n.toFixed(1)}%`;
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max max-w-64 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** A ranked list of bars. One tab stop: arrow keys move between rows, and the row in focus or under the pointer shows its tooltip. */
export function BarList({
  data,
  label,
  format = groupFormat,
  sortOrder = "descending",
  share = false,
  header,
  limit,
  color = "var(--chart-1, oklch(0.585 0.2 277))",
  onSelect,
  selectedKey = null,
  empty = "No data",
  className,
}: BarListProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [tab, setTab] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const sorted = useMemo(() => (sortOrder === "none" ? data : [...data].sort((a, b) => (sortOrder === "ascending" ? a.value - b.value : b.value - a.value))), [data, sortOrder]);
  const total = useMemo(() => sorted.reduce((s, d) => s + Math.max(0, d.value), 0), [sorted]);
  const max = useMemo(() => Math.max(0, ...sorted.map((d) => d.value)), [sorted]);
  const limited = limit !== undefined && limit > 0 && sorted.length > limit;
  const rows = limited && !expanded ? sorted.slice(0, limit) : sorted;
  const widthOf = (v: number) => (v <= 0 || max <= 0 ? 0 : Math.max((v / max) * 100, 1.5));
  const shareOf = (v: number) => (total > 0 ? (Math.max(0, v) / total) * 100 : 0);

  const tabAt = Math.min(tab, Math.max(0, rows.length - 1));
  const raw = hover ?? focus;
  const active = !hidden && raw !== null && raw < rows.length ? raw : null;
  const activeItem = active === null ? undefined : rows[active];
  // The tooltip keeps the last row while it fades out, so it never shrinks to an empty box.
  const [tipItem, setTipItem] = useState<BarListItem | undefined>(undefined);
  if (activeItem && activeItem !== tipItem) setTipItem(activeItem);

  // Place the tooltip over the end of the active bar, kept inside the list and flipped below when there is no room above.
  useLayoutEffect(() => {
    const el = root.current;
    const tip = tipRef.current;
    if (active === null || !el || !tip) return;
    const bar = el.querySelector<HTMLElement>(`[data-bar="${active}"]`);
    const row = el.querySelector<HTMLElement>(`[data-row="${active}"]`);
    if (!bar || !row) return;
    const b = localRect(bar, el);
    const r = localRect(row, el);
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const x = Math.max(0, Math.min(el.clientWidth - w, b.left + b.width - w / 2));
    // Above the item, or below it when the viewport has no room above.
    const y = el.getBoundingClientRect().top + r.top - h - 6 >= 0 ? r.top - h - 6 : r.bottom + 6;
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, activeItem, share]);

  const focusRow = (i: number) => {
    setTab(i);
    root.current?.querySelector<HTMLElement>(`[data-row="${i}"]`)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLElement>, i: number) => {
    const last = rows.length - 1;
    const next = e.key === "ArrowDown" ? Math.min(last, i + 1) : e.key === "ArrowUp" ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (e.key === "Escape" && !hidden && active !== null) {
      e.preventDefault();
      setHidden(true);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    setHidden(false);
    focusRow(next);
  };

  if (!sorted.length) {
    return (
      <div role="img" aria-label={`${label}: no data`} className={cn("grid min-h-24 place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)}>
        {empty}
      </div>
    );
  }

  const cols = share ? "grid-cols-[minmax(0,1fr)_auto_auto]" : "grid-cols-[minmax(0,1fr)_auto]";
  const span = share ? "col-span-3" : "col-span-2";

  return (
    <div ref={root} data-slot="bar-list" className={cn("relative w-full text-[13px]", className)}>
      <div className={cn("grid gap-x-4", cols)} style={{ "--bl-color": color } as CSSProperties}>
        {header && (
          <div className={cn("mb-2 grid grid-cols-subgrid text-[12px] font-medium text-muted-foreground", span)}>
            <span className="truncate">{header.name}</span>
            <span className="text-right">{header.value}</span>
            {share && <span className="w-10 text-right">{header.share ?? "Share"}</span>}
          </div>
        )}
        <ul
          id={`${uid}-list`}
          role="list"
          aria-label={label}
          className={cn("grid grid-cols-subgrid gap-y-1", span)}
          onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
          onBlur={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            setFocus(null);
            setHover(null);
          }}
        >
          {rows.map((item, i) => {
            const k = item.key ?? item.name;
            const href = safeHref(item.href);
            const selected = selectedKey !== null && selectedKey === k;
            const dim = selectedKey !== null && !selected;
            const on = active === i;
            const rowProps = {
              "data-row": i,
              tabIndex: tabAt === i ? 0 : -1,
              onPointerEnter: () => {
                setHidden(false);
                setHover(i);
              },
              onFocus: (e: FocusEvent<HTMLElement>) => {
                setTab(i);
                setHidden(false);
                // A click focuses the row too; only keyboard focus keeps a tooltip once the pointer leaves.
                setFocus(e.currentTarget.matches(":focus-visible") ? i : null);
              },
              onKeyDown: (e: KeyboardEvent<HTMLElement>) => onKeyDown(e, i),
              className: cn(
                "grid grid-cols-subgrid items-center rounded-md text-left transition-[background-color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                span,
                (onSelect || href) && "cursor-pointer",
                on && "bg-muted/70",
                focusRing,
              ),
            };
            const content = (
              <>
                <span className="relative flex h-8 min-w-0 items-center">
                  <span
                    aria-hidden="true"
                    data-bar={i}
                    className={cn(
                      "absolute inset-y-0 left-0 rounded-md transition-[background-color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                      dim && !on && "opacity-45",
                      selected || on
                        ? "bg-[color-mix(in_oklab,var(--bl-color)_32%,transparent)] dark:bg-[color-mix(in_oklab,var(--bl-color)_46%,transparent)]"
                        : "bg-[color-mix(in_oklab,var(--bl-color)_18%,transparent)] dark:bg-[color-mix(in_oklab,var(--bl-color)_30%,transparent)]",
                    )}
                    style={{ width: `${widthOf(item.value)}%` }}
                  />
                  <span className="relative flex min-w-0 items-center gap-2 px-2.5">
                    {item.icon && (
                      <span aria-hidden="true" className="grid size-4 flex-none place-items-center text-muted-foreground [&_svg]:size-4">
                        {item.icon}
                      </span>
                    )}
                    <span className={cn("truncate transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", selected && "font-medium", dim && !on ? "text-muted-foreground" : "text-foreground")}>{item.name}</span>
                  </span>
                </span>
                <span className={cn("text-right font-medium tabular-nums", dim && !on && "text-muted-foreground")}>{format(item.value)}</span>
                {share && <span className="w-10 text-right text-muted-foreground tabular-nums">{pctFormat(shareOf(item.value))}</span>}
                {!share && <span className="sr-only">, {pctFormat(shareOf(item.value))} of total</span>}
              </>
            );
            return (
              <li key={k} className={cn("grid grid-cols-subgrid", span)}>
                {href ? (
                  <a {...rowProps} href={href} onClick={() => onSelect?.(item)}>
                    {content}
                  </a>
                ) : onSelect ? (
                  <button type="button" {...rowProps} aria-pressed={selected} onClick={() => onSelect(item)}>
                    {content}
                  </button>
                ) : (
                  <div {...rowProps} role="group" aria-label={`${item.name}: ${format(item.value)}, ${pctFormat(shareOf(item.value))} of total`}>
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {limited && (
        <div className="mt-2 flex justify-start">
          <Button
            variant="ghost"
            size="sm"
            className="-ml-0.5"
            aria-expanded={expanded}
            aria-controls={`${uid}-list`}
            onClick={() => {
              setExpanded((v) => !v);
              setHover(null);
            }}
          >
            {expanded ? "Show fewer" : `Show all ${sorted.length}`}
          </Button>
        </div>
      )}

      <div
        ref={tipRef}
        aria-hidden="true"
        className={cn(TIP, active !== null && pos ? "opacity-100" : "opacity-0")}
        style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}
      >
        {tipItem && (
          <>
            <div className="max-w-full truncate font-medium">{tipItem.name}</div>
            <div className="mt-1 flex items-center gap-3">
              <span className="font-medium tabular-nums">{format(tipItem.value)}</span>
              <span className="ml-auto text-muted-foreground tabular-nums">{pctFormat(shareOf(tipItem.value))} of total</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default BarList;

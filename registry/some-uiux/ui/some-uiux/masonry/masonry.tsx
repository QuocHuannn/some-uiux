"use client";
/** @registry name="masonry" type="ui" title="Masonry" description="Cards of different heights in balanced columns from a minimum width or breakpoints, shortest column first or row by row, re-laid out as images load, with Tab order kept in source order." */
// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/masonry.tsx @8385bba.

import { Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { cn, layoutScale } from "@/lib/some-uiux/utils";
import { breakpoints, columnCount, placeItems, samePlan, type MasonryColumns, type MasonryPlan } from "./masonry-utils";

export { breakpoints, columnCount, placeItems, samePlan, type MasonryColumns, type MasonryPlan } from "./masonry-utils";

export interface MasonryProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Each child is one item, in reading order. */
  children?: ReactNode;
  /** Narrowest a column may get, in px: as many columns as fit, stretched to fill. Default 240. */
  columnWidth?: number;
  /** A fixed count, or counts by container width `{ 0: 1, 480: 2, 768: 3 }`. Overrides columnWidth. */
  columns?: MasonryColumns;
  /** Upper limit on the count from columnWidth or breakpoints. */
  maxColumns?: number;
  /** Space between items in px, or `{ row, column }`. Default 16. */
  gap?: number | { row: number; column: number };
  /** Rows read left to right: item i stays in column i mod n unless that leaves a long gap. Default: shortest column first. */
  linear?: boolean;
}

/**
 * Cards of different heights in balanced columns. Each item goes to the shortest column, so the columns end close
 * together; the items stay in the DOM in the order you pass them, so Tab and screen readers follow that order.
 * Re-lays out when the container or any item changes size (an image loading, text wrapping).
 */
export function Masonry({ children, columnWidth = 240, columns, maxColumns, gap = 16, linear = false, className, style, role, ...rest }: MasonryProps) {
  const items = Children.toArray(children);
  const gapX = typeof gap === "number" ? gap : gap.column;
  const gapY = typeof gap === "number" ? gap : gap.row;
  const id = useId();

  const box = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLDivElement | null)[]>([]);
  const [plan, setPlan] = useState<MasonryPlan | null>(null);
  const opts = useRef({ columnWidth, columns, maxColumns, gapX, gapY, linear });
  const count = items.length;
  // Latest options for the observer callbacks; runs before the measuring effect below.
  useLayoutEffect(() => {
    opts.current = { columnWidth, columns, maxColumns, gapX, gapY, linear };
    cells.current.length = count;
  });

  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const width = el.clientWidth;
    // Hidden (display: none, a closed tab): keep the last layout until it shows again.
    if (!(width > 0)) return;
    const o = opts.current;
    const n = columnCount(width, { minColumnWidth: o.columnWidth, columns: o.columns, maxColumns: o.maxColumns, gap: o.gapX });
    const w = Math.max(0, (width - o.gapX * (n - 1)) / n);
    const list = cells.current;
    // Give every item the column width first, then read the heights: one reflow, and heights match what gets placed.
    for (const c of list) c?.style.setProperty("width", `${w}px`);
    // Exact heights: offsetHeight rounds, and half pixels add up down a long column. Divided by the scale, so CSS
    // zoom or a scale transform on an ancestor does not skew them.
    const sy = layoutScale(el).y;
    const heights = list.map((c) => (c ? c.getBoundingClientRect().height / sy : 0));
    const next = placeItems(heights, { width, columns: n, gap: o.gapX, rowGap: o.gapY, linear: o.linear });
    setPlan((prev) => (samePlan(prev, next) ? prev : next));
  }, []);

  const keys = items.map((c, i) => (isValidElement(c) ? String(c.key) : i)).join("|");
  const columnsKey = typeof columns === "object" ? JSON.stringify(columns) : columns;
  // Before paint: the first layout and every change in items or options land in the same frame, so nothing jumps.
  useLayoutEffect(measure, [measure, keys, columnWidth, columnsKey, maxColumns, gapX, gapY, linear]);

  // Container width and item heights (images loading, text wrapping): one re-layout per frame.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    ro.observe(el);
    for (const c of cells.current) if (c) ro.observe(c);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [measure, keys]);

  // Until the first measure (server render, no JS yet) the items sit in a CSS grid with the same column count and
  // widths, so the first real layout only closes the gaps under shorter items.
  const bp = typeof columns === "object" ? breakpoints(columns) : null;
  const cap = maxColumns ? `, calc((100% - ${maxColumns - 1} * ${gapX}px) / ${maxColumns})` : "";
  const tracks = (n: number) => `repeat(${Math.max(1, Math.min(Math.floor(n), maxColumns ?? Infinity))}, minmax(0, 1fr))`;
  const fallback: CSSProperties = {
    display: "grid",
    alignItems: "start",
    columnGap: gapX,
    rowGap: gapY,
    // Breakpoints set the tracks in the <style> below: an inline value would beat its container queries.
    gridTemplateColumns: bp ? undefined : typeof columns === "number" ? tracks(columns) : `repeat(auto-fill, minmax(max(min(${columnWidth}px, 100%)${cap}), 1fr))`,
  };
  const scope = `[data-su-masonry="${id}"] > [data-masonry-box]`;
  const fallbackCss = bp
    ? [
        `${scope} { grid-template-columns: ${tracks(bp.filter(([w]) => w <= 0).at(-1)?.[1] ?? 1)}; }`,
        ...bp.filter(([w]) => w > 0).map(([w, n]) => `@container (min-width: ${w}px) { ${scope} { grid-template-columns: ${tracks(n)}; } }`),
      ].join("\n")
    : "";

  const itemRole = role === "list" ? "listitem" : undefined;

  return (
    <div {...rest} role={role} data-su-masonry={id} className={cn("w-full min-w-0", bp && "[container-type:inline-size]", className)} style={style}>
      {!plan && fallbackCss && <style>{fallbackCss}</style>}
      <div ref={box} data-masonry-box="" className="relative" style={plan ? { height: plan.height } : fallback}>
        {items.map((child, i) => {
          const placed = plan && i < plan.top.length;
          return (
            <div
              key={isValidElement(child) && child.key != null ? child.key : i}
              ref={(el) => void (cells.current[i] = el)}
              data-masonry-item=""
              role={itemRole}
              className={cn("min-w-0", plan && "absolute")}
              style={
                plan
                  ? placed
                    ? { left: plan.left[i], top: plan.top[i], width: plan.columnWidth }
                    : // New since the last layout: measured before paint, never seen at the wrong place.
                      { left: 0, top: 0, width: plan.columnWidth, visibility: "hidden" }
                  : undefined
              }
            >
              {child}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Masonry;

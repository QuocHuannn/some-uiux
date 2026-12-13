"use client";
/** @registry name="overflow-list" type="ui" title="Overflow list" description="Avatars, badges or chips that fit the room they have: it measures the row, shows what fits in one or more lines and folds the rest into a +N button that opens the full list. Avatar stacks overlap with a cut-out gap that works on any background." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/{avatar-group,badge-overflow}.tsx @9e4685e.
 *
 * OverflowList: an inert, invisible copy of every item is measured once per change of items; a ResizeObserver on the list
 * re-fits on every width change. "wrap" lays items out in up to `lines` rows with a gap and keeps room on the last row for
 * the "+N" button; "stack" overlaps them (avatars) and cuts a crescent out of each item where its neighbour sits, a real
 * gap rather than a ring painted in the page colour, so it stays clean on a photo, a gradient or a tinted card. `max` caps
 * the count whatever the width. "+N" is a button that opens a Popover listing the hidden items (Escape and an outside
 * click close it, focus returns). The server and the first render show `max` items (or a few per line), then it fits.
 */

import { useLayoutEffect, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Popover } from "../popover";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface OverflowListProps<T> {
  items: T[];
  /** One item, e.g. an Avatar or a Badge. */
  renderItem: (item: T, index: number) => ReactNode;
  /** The item's name: the accessible name of "+N" lists these, and the default popover row shows it. */
  getLabel: (item: T) => string;
  /** Stable key per item. Default its label. */
  getKey?: (item: T) => string;
  /** "wrap": items in rows with a gap (badges, chips); "stack": overlapping (circular avatars). Default "wrap". */
  variant?: "wrap" | "stack";
  /** "wrap": how many rows to fill before folding. Default 1. */
  lines?: number;
  /** "stack": the item diameter in px (the cut-out follows it). Default 32. */
  itemSize?: number;
  /** "stack": how far each item slides under the previous one, px. Default a quarter of `itemSize`. */
  overlap?: number;
  /** "stack": the gap the cut-out leaves around the item in front, px. Default 2. */
  cutout?: number;
  /** Show at most this many, whatever the room. */
  max?: number;
  /** A row in the popover for a hidden item. Default the item and its label. */
  renderListItem?: (item: T) => ReactNode;
  /** Names the list, e.g. "Reviewers". */
  label?: string;
  /** Size and look of the "+N" button for "wrap": match your badges. Default "md" (22px, like a md Badge). */
  overflowSize?: "sm" | "md";
  className?: string;
}

/** How many of `widths` fit in `lines` rows of `room` px with `gap` between them, keeping room for an `overflow` px button on the last row when some are left out. */
export function fitWrap(widths: number[], room: number, gap: number, overflow: number, lines = 1, total = widths.length): number {
  let line = 1;
  let used = 0;
  for (let i = 0; i < widths.length; i++) {
    const w = widths[i]!;
    const rest = i < total - 1;
    const add = used === 0 ? w : gap + w;
    // On the last line, the next item must still leave room for "+N" if anything follows it.
    const limit = line === lines && rest ? room - gap - overflow : room;
    if (used + add <= limit) {
      used += add;
      continue;
    }
    if (line < lines && w <= room) {
      line++;
      used = w;
      // A new last line still has to fit "+N" after this item.
      if (line === lines && rest && used > room - gap - overflow) return i;
      continue;
    }
    return i;
  }
  return widths.length;
}

/** How many of `count` overlapping items of `size` fit in `room` px with `overlap`, keeping room for an `overflow` px tile when some of `total` are left out. */
export function fitStack(count: number, size: number, overlap: number, overflow: number, room: number, total = count): number {
  const width = (k: number) => (k === 0 ? 0 : size + (k - 1) * (size - overlap));
  if (width(count) + (count < total ? overflow - overlap : 0) <= room) return count;
  for (let k = count - 1; k >= 1; k--) if (width(k) + (overflow - overlap) <= room) return k;
  return 0;
}

/**
 * Never fold a single item: "+1" takes about the room of the item it would hide. When only `max` held it back, show it;
 * when the room did, fold one more so "+2" replaces two.
 */
export function settleCount(fit: number, total: number, max?: number): number {
  const shown = Math.min(fit, total, max ?? Infinity);
  if (total - shown !== 1) return shown;
  return max !== undefined && fit >= max ? total : Math.max(0, shown - 1);
}

/** Accessible list of names: "Ana, Ivo and 3 others" past four. */
export function listLabels(names: string[]): string {
  if (names.length <= 4) return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  return `${names.slice(0, 3).join(", ")} and ${names.length - 3} others`;
}

/** Avatars, badges or chips that fit their room and fold the rest into "+N". */
export function OverflowList<T>({
  items,
  renderItem,
  getLabel,
  getKey,
  variant = "wrap",
  lines = 1,
  itemSize = 32,
  overlap: overlapProp,
  cutout = 2,
  max,
  renderListItem,
  label,
  overflowSize = "md",
  className,
}: OverflowListProps<T>) {
  const stack = variant === "stack";
  const overlap = overlapProp ?? Math.round(itemSize / 4);
  const cap = Math.min(items.length, max ?? Infinity);
  const [fit, setFit] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const keyOf = getKey ?? getLabel;

  useIsoLayoutEffect(() => {
    const el = root.current;
    const m = measure.current;
    if (!el || !m) return;
    const run = () => {
      const room = el.clientWidth;
      const nodes = Array.from(m.children) as HTMLElement[];
      const more = nodes.pop();
      const overflowW = more?.getBoundingClientRect().width ?? 0;
      if (stack) {
        setFit(fitStack(cap, itemSize, overlap, overflowW, room, items.length));
        return;
      }
      const gap = parseFloat(getComputedStyle(m).columnGap) || 0;
      const widths = nodes.slice(0, cap).map((n) => n.getBoundingClientRect().width);
      setFit(fitWrap(widths, room, gap, overflowW, lines, items.length));
    };
    run();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(run);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [items, cap, stack, itemSize, overlap, lines]);

  // Before the first measure (and on the server): `max`, or a few per line.
  const guess = Math.min(cap, max ?? (stack ? 5 : 3 * lines));
  const shown = settleCount(fit ?? guess, items.length, max);
  const hidden = items.slice(shown);
  const hiddenNames = hidden.map(getLabel);

  const mask = (index: number): CSSProperties | undefined => {
    if (!stack || index === 0) return undefined;
    // The previous item's centre, measured from this item's left edge.
    const cx = overlap - itemSize / 2;
    const r = itemSize / 2 + cutout;
    const img = `radial-gradient(circle at ${cx}px 50%, transparent ${r}px, #000 ${r + 0.5}px)`;
    return { maskImage: img, WebkitMaskImage: img };
  };

  const moreButton = (n: number, live: boolean) => (
    <button
      type="button"
      tabIndex={live ? undefined : -1}
      aria-label={live ? `Show ${n} more: ${listLabels(hiddenNames)}` : undefined}
      className={cn(
        "grid flex-none cursor-pointer place-items-center font-medium whitespace-nowrap text-muted-foreground tabular-nums",
        "bg-[color-mix(in_srgb,var(--muted)_85%,transparent)] transition-[background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_10%,var(--muted))] hover:text-foreground aria-expanded:text-foreground",
        stack ? "rounded-full text-[11.5px]" : overflowSize === "sm" ? "h-5 rounded-[6px] px-1.5 text-[11px]" : "h-[22px] rounded-[7px] px-2 text-[12px]",
        focusRing,
      )}
      // In a stack the cut-out bites the tile's left side: nudge the count to the middle of what is left.
      style={stack ? { width: itemSize, height: itemSize, fontSize: itemSize < 28 ? 10.5 : undefined, paddingLeft: live && shown > 0 ? Math.round(overlap / 2) : undefined } : undefined}
    >
      +{n}
    </button>
  );

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      className={cn("relative flex w-full min-w-0 items-center", stack ? "flex-nowrap" : "flex-wrap gap-1.5", fit === null && "overflow-hidden", className)}
    >
      {items.slice(0, shown).map((item, i) => (
        <div
          key={keyOf(item)}
          className={cn("flex flex-none", stack && "rounded-full")}
          style={stack ? { marginLeft: i === 0 ? 0 : -overlap, ...mask(i) } : undefined}
        >
          {renderItem(item, i)}
        </div>
      ))}

      {hidden.length > 0 && (
        <div className="flex flex-none" style={stack ? { marginLeft: shown === 0 ? 0 : -overlap, ...mask(shown) } : undefined}>
          <Popover trigger={moreButton(hidden.length, true)} aria-label={`${hidden.length} more`} className="max-w-[min(20rem,calc(100vw-1rem))] p-1">
            <p className="px-2 pt-1.5 pb-1 text-[12px] font-medium text-muted-foreground">{hidden.length} more</p>
            <ul className="grid">
              {hidden.map((item) => (
                <li key={keyOf(item)} className="flex min-h-8 min-w-0 items-center gap-2.5 rounded-[8px] px-2 py-1 text-[13px]">
                  {renderListItem ? (
                    renderListItem(item)
                  ) : (
                    <>
                      <span aria-hidden="true" className="flex flex-none">
                        {renderItem(item, items.indexOf(item))}
                      </span>
                      <span className="min-w-0 truncate">{getLabel(item)}</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Popover>
        </div>
      )}

      {/* Every item and a wide "+N", measured in a clipped box of no size, so it never widens the page. */}
      <div aria-hidden="true" inert className="pointer-events-none invisible absolute top-0 left-0 size-0 overflow-hidden">
        <div ref={measure} className={cn("flex w-max items-center", !stack && "gap-1.5")}>
          {items.slice(0, cap).map((item, i) => (
            <div key={keyOf(item)} className="flex flex-none">
              {renderItem(item, i)}
            </div>
          ))}
          {moreButton(Math.max(items.length, 99), false)}
        </div>
      </div>
    </div>
  );
}

export default OverflowList;

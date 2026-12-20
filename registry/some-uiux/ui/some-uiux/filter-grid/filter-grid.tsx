"use client";
/** @registry name="filter-grid" type="ui" title="Filter Grid" description="Filter chips over a card grid that rearranges instead of blinking: cards that stay glide to their new cells, cards that leave fade where they stood, new ones settle in, and the grid's height eases to fit. Chips carry their counts, one sliding pill marks the active filter, arrow keys move between chips, focus never falls out of a card that leaves, and the result is announced once." */
/* Adapted from ddoemonn/interior (MIT, © 2026 ozzy) components/interior/filter-grid.tsx @c4ff60a. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion, useFlip, useIndicator, useMotionList } from "@/lib/some-uiux/motion";

export interface FilterGridFilter<T> {
  id: string;
  label: string;
  /** True for the items this filter keeps. */
  match: (item: T) => boolean;
}

export interface FilterGridProps<T> {
  items: readonly T[];
  /** The chips, in order. The first is the default. */
  filters: readonly FilterGridFilter<T>[];
  /** A stable key per item: a card that stays is matched by it and glides. */
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Names the chip group: "Category". */
  label: string;
  /** The active filter id (controlled). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** The narrowest a column gets, in px; the grid fits as many as the width allows. Default 168. */
  minColumnWidth?: number;
  /** Space between cards, in px. Default 12. */
  gap?: number;
  /** Shown when a filter keeps nothing. Default "Nothing here yet". */
  empty?: ReactNode;
  /** Read "Kitchen: 4 of 12 shown" after a change. Default true. */
  announce?: boolean;
  /** Classes for each card cell. Default: a bordered card with padding. */
  itemClassName?: string;
  className?: string;
}

type Box = { left: number; top: number; width: number; height: number };

/**
 * The chips are a radio group with one tab stop; the grid is a list. Moving cards use the shared FLIP glide; a card
 * that leaves is lifted out of the flow at its last cell for its fade, so the others glide into place at once.
 */
export function FilterGrid<T>({ items, filters, getKey, renderItem, label, value, defaultValue, onValueChange, minColumnWidth = 168, gap = 12, empty = "Nothing here yet", announce = true, itemClassName, className }: FilterGridProps<T>) {
  const uid = useId();
  const [own, setOwn] = useState(() => defaultValue ?? filters[0]?.id ?? "");
  const requested = value ?? own;
  const active = filters.find((f) => f.id === requested) ?? filters[0];
  const [changed, setChanged] = useState(false);

  const counts = useMemo(() => filters.map((f) => items.reduce((n, it) => (f.match(it) ? n + 1 : n), 0)), [filters, items]);
  const visible = useMemo(() => (active ? items.filter((it) => active.match(it)) : [...items]), [items, active]);
  const rows = useMotionList(visible, getKey, MOTION.fast);

  const select = (id: string) => {
    if (id === active?.id) return;
    if (value === undefined) setOwn(id);
    setChanged(true);
    onValueChange?.(id);
  };

  /* ── Chips: roving focus and the sliding pill ── */
  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const chipRow = useRef<HTMLDivElement>(null);
  const { ref: pillRef, place: placePill } = useIndicator<HTMLSpanElement>();
  const index = Math.max(0, filters.findIndex((f) => f.id === active?.id));
  const placed = useRef(false);
  useLayoutEffect(() => {
    const place = (instant: boolean) => {
      const chip = chips.current[index];
      if (!chip) return;
      placePill({ x: chip.offsetLeft, y: chip.offsetTop, w: chip.offsetWidth, h: chip.offsetHeight }, instant);
    };
    place(!placed.current);
    const row = chipRow.current;
    // Until now the active chip carried its own fill (the server render and the first paint, before the pill has a
    // size). Written to the element, not through state, so the hand-over lands in this frame; React always renders "off".
    if (!placed.current && row) row.dataset.suPill = "on";
    placed.current = true;
    if (!row || typeof ResizeObserver === "undefined") return;
    // A wrap or a font swap moves the chips: the pill follows at once, without a glide.
    const ro = new ResizeObserver(() => place(true));
    ro.observe(row);
    return () => ro.disconnect();
  }, [index, placePill, counts]);

  const go = (i: number) => {
    const n = filters.length;
    if (!n) return;
    const next = (i + n) % n;
    chips.current[next]?.focus();
    select(filters[next]!.id);
  };
  const onChipKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? filters.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    go(to);
  };

  /* ── Grid: exits lifted out, entrances settle, moves glide ── */
  const grid = useRef<HTMLUListElement>(null);
  const boxes = useRef(new Map<string, Box>());
  const animated = useRef(new Set<string>());
  // The card that last held focus. A card that turns inert as it leaves drops focus to the body without a blur that
  // says where it went, so this is kept until focus really moves elsewhere.
  const focusedKey = useRef<string | null>(null);
  // Runs before useFlip measures, so the cards that stay are measured with the leaving ones already out of the flow.
  useLayoutEffect(() => {
    const root = grid.current;
    if (!root) return;
    const reduced = prefersReducedMotion();
    let focusLost = false;
    for (const el of root.querySelectorAll<HTMLElement>(":scope > [data-key]")) {
      const key = el.dataset.key!;
      const was = animated.current;
      if (el.dataset.exiting !== undefined) {
        // An inert card drops focus as it leaves; the focus tracker below remembers that it was in the grid.
        if (el.contains(document.activeElement) || (focusedKey.current === key && document.activeElement === document.body)) focusLost = true;
        was.delete(`in:${key}`);
        if (was.has(`out:${key}`)) continue;
        was.add(`out:${key}`);
        const box = boxes.current.get(key);
        if (box) Object.assign(el.style, { position: "absolute", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
        if (!reduced && typeof el.animate === "function") el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.97)" }], { duration: MOTION.fast, easing: EASE.out, fill: "forwards" }).finished?.catch(() => {});
        else el.style.opacity = "0";
        continue;
      }
      // A card that comes back (mid-fade or after it left) drops its exit and settles in again.
      const returning = was.delete(`out:${key}`);
      if (returning) {
        el.getAnimations().forEach((a) => a.cancel());
        Object.assign(el.style, { position: "", left: "", top: "", width: "", height: "", opacity: "" });
      }
      if ((el.dataset.entering !== undefined || returning) && !was.has(`in:${key}`)) {
        was.add(`in:${key}`);
        if (!reduced && typeof el.animate === "function") el.animate([{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "none" }], { duration: MOTION.base, delay: MOTION.fast / 2, easing: EASE.out, fill: "backwards" }).finished?.catch(() => {});
      }
    }
    // With reduced motion a leaving card unmounts at once instead of fading: if it held focus, focus fell to the body.
    const gone = focusedKey.current !== null && !root.querySelector(`:scope > [data-key="${CSS.escape(focusedKey.current)}"]`);
    if (gone && (document.activeElement === document.body || document.activeElement === null)) focusLost = true;
    if (gone) focusedKey.current = null;
    // A card that leaves while it holds focus hands it to the grid, so the next Tab continues from here.
    if (focusLost) root.focus({ preventScroll: true });
  });
  useFlip(grid, { selector: ":scope > [data-su-flip]" });
  // Last: remember where each staying card sits, for the next exit.
  useLayoutEffect(() => {
    const root = grid.current;
    if (!root) return;
    const next = new Map<string, Box>();
    for (const el of root.querySelectorAll<HTMLElement>(":scope > [data-su-flip]")) next.set(el.dataset.key!, { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight });
    boxes.current = next;
  });

  // The grid's box eases to its new height, so the page under it does not jump.
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const outer = frame.current;
    const inner = content.current;
    if (!outer || !inner || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      outer.style.height = `${inner.offsetHeight}px`;
    });
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  const spoken = announce && changed && active ? `${active.label}: ${visible.length} of ${items.length} shown` : "";

  return (
    <div className={cn("w-full min-w-0", className)}>
      <div ref={chipRow} role="radiogroup" aria-label={label} data-su-pill="off" className="group/chips relative isolate flex flex-wrap gap-1.5">
        <span ref={pillRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 -z-10 rounded-full bg-foreground shadow-[0_1px_2px_rgb(0_0_0/0.12)]" />
        {filters.map((f, i) => {
          const on = i === index;
          return (
            <button
              key={f.id}
              ref={(el) => {
                chips.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-controls={`${uid}-grid`}
              tabIndex={on ? 0 : -1}
              onClick={() => select(f.id)}
              onKeyDown={(e) => onChipKey(e, i)}
              className={cn(
                "inline-flex h-8 select-none items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[12.5px] font-medium transition-[color,border-color,background-color] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                focusRing,
                on ? "border-transparent text-background group-data-[su-pill=off]/chips:bg-foreground" : "border-border text-foreground hover:bg-muted",
              )}
              style={{ touchAction: "manipulation" }}
            >
              {f.label}
              <span className={cn("tabular-nums text-[11px]", on ? "text-background/75" : "text-muted-foreground")}>
                <span className="sr-only">, </span>
                {counts[i]}
              </span>
            </button>
          );
        })}
      </div>
      <div ref={frame} className="relative -mx-1 mt-1.5 overflow-hidden px-1 py-1 transition-[height] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ boxSizing: "content-box" }}>
        <div ref={content}>
        <ul
          ref={grid}
          id={`${uid}-grid`}
          tabIndex={-1}
          aria-label={active ? `${active.label}, ${visible.length} shown` : undefined}
          onFocus={(e) => (focusedKey.current = (e.target as HTMLElement).closest<HTMLElement>("[data-key]")?.dataset.key ?? null)}
          onBlur={(e) => {
            if (e.relatedTarget) focusedKey.current = null;
          }}
          className="relative grid rounded-xl outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${minColumnWidth}px), 1fr))`, gap }}
        >
          {rows.map((r) => (
            <li
              key={r.key}
              data-key={r.key}
              data-su-flip={r.exiting ? undefined : r.key}
              data-entering={r.entering && !r.exiting ? "" : undefined}
              data-exiting={r.exiting ? "" : undefined}
              aria-hidden={r.exiting || undefined}
              inert={r.exiting || undefined}
              className={cn("min-w-0", r.exiting && "pointer-events-none", itemClassName ?? "rounded-xl border border-border bg-card p-3")}
            >
              {renderItem(r.item)}
            </li>
          ))}
        </ul>
        {visible.length === 0 && <p className="grid min-h-28 place-items-center rounded-xl border border-dashed border-border px-4 text-center text-[13px] text-muted-foreground">{empty}</p>}
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}

export default FilterGrid;

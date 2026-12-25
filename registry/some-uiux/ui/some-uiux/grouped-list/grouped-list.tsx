"use client";
/** @registry name="grouped-list" type="ui" title="Grouped List" description="A grouped, collapsible issue list: sticky headers with counts, a ghost add row per group, a selected row, arrow-key focus across groups, and its own windowing so five thousand rows scroll smoothly." */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import {
  buildRows,
  dropPoints,
  findItem,
  headerIndexAt,
  indexAtOffset,
  placeItem,
  ROW_HEIGHT,
  type GroupedItem,
  type GroupedGroup,
  type GroupedReorder,
  type RowSpec,
} from "./list-utils";

export type { DropPoint, GroupedGroup, GroupedItem, GroupedReorder } from "./list-utils";
export { buildRows, dropPoints, findItem, headerIndexAt, indexAtOffset, placeItem } from "./list-utils";

export interface GroupedRowState {
  selected: boolean;
  /** The row holds the keyboard focus position. */
  active: boolean;
}

export interface GroupedListProps<T extends GroupedItem = GroupedItem> {
  groups: GroupedGroup<T>[];
  /** Draws a row's content; the row keeps selection, focus and hover. */
  renderRow?: (item: T, state: GroupedRowState) => ReactNode;
  /** The highlighted row, for an open drawer. */
  selectedId?: string;
  /** Click or Enter on a row. */
  onSelect?: (item: T, group: GroupedGroup<T>) => void;
  /** Adds a ghost row under each open group. */
  onAdd?: (groupId: string) => void;
  /** Default "Add task". */
  addLabel?: string;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (collapsed: string[]) => void;
  /** Shown when no group has an item and nothing can be added. */
  empty?: ReactNode;
  /** The viewport height in px. Default: fills the parent. */
  height?: number;
  /** The spoken name. Default "Grouped list". */
  label?: string;
  /** The item noun for counts: "4 tasks". Default "task". */
  noun?: string;
  /**
   * Turns on reordering: rows get a grip to drag, and Space lifts the focused row (arrows move it, Space or Enter
   * drops, Escape cancels). Return false to reject the move.
   */
  onReorder?: (move: GroupedReorder<T>) => boolean | void;
  /** Rows may move into other open groups. Default false. */
  reorderAcrossGroups?: boolean;
  className?: string;
}

interface Lift {
  id: string;
  /** Where the row was picked up. */
  from: { group: string; index: number };
  /** Where it would land now. */
  at: { group: string; index: number };
  by: "pointer" | "keyboard";
}

const GripGlyph = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="size-3.5">
    <circle cx="6" cy="4" r="1.1" />
    <circle cx="10" cy="4" r="1.1" />
    <circle cx="6" cy="8" r="1.1" />
    <circle cx="10" cy="8" r="1.1" />
    <circle cx="6" cy="12" r="1.1" />
    <circle cx="10" cy="12" r="1.1" />
  </svg>
);

const OVERSCAN = 8;

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", !open && "-rotate-90")}>
    <path d="M4 6l4 4 4-4" />
  </svg>
);

/** A grouped, collapsible list with sticky headers, counts, ghost add rows, a selected row, arrow-key focus and its own windowing. */
export function GroupedList<T extends GroupedItem = GroupedItem>({
  groups,
  renderRow,
  selectedId,
  onSelect,
  onAdd,
  addLabel = "Add task",
  collapsed: collapsedProp,
  defaultCollapsed = [],
  onCollapsedChange,
  empty,
  height,
  label = "Grouped list",
  noun = "task",
  onReorder,
  reorderAcrossGroups = false,
  className,
}: GroupedListProps<T>) {
  const [own, setOwn] = useState<string[]>(defaultCollapsed);
  const collapsed = collapsedProp ?? own;
  const scroller = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  const [viewport, setViewport] = useState(height ?? 400);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const focusAfter = useRef<string | null>(null);
  const hintId = useId();

  /* ── Reorder ── */
  const [lift, setLift] = useState<Lift | null>(null);
  /** The pointer-dragged row's top, in list coordinates. */
  const [dragY, setDragY] = useState<number | null>(null);
  const [live, setLive] = useState("");
  const justDragged = useRef(0);
  const liftId = lift?.id;
  const atGroup = lift?.at.group;
  const atIndex = lift?.at.index;
  // While a row is lifted the list shows it where it would land; the others glide aside.
  const view = useMemo(
    () => (liftId && atGroup !== undefined && atIndex !== undefined ? placeItem(groups, liftId, atGroup, atIndex) : groups),
    [groups, liftId, atGroup, atIndex],
  );
  const points = useMemo(
    () => (lift ? dropPoints(groups, collapsed, !!onAdd, lift.id, lift.from.group, reorderAcrossGroups) : []),
    // Only the lifted row and where it came from matter here, not where it is now.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groups, collapsed, onAdd, liftId, lift?.from.group, reorderAcrossGroups],
  );

  const { rows, offsets, total } = useMemo(() => buildRows(view, collapsed, !!onAdd), [view, collapsed, onAdd]);
  const hasItems = groups.some((g) => g.items.length > 0 || (g.count ?? 0) > 0);

  const toggle = (id: string) => {
    const next = collapsed.includes(id) ? collapsed.filter((c) => c !== id) : [...collapsed, id];
    if (collapsedProp === undefined) setOwn(next);
    onCollapsedChange?.(next);
  };

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setViewport(el.clientHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [height, hasItems]); // the empty state has no scroller: measure once items come

  const first = Math.max(0, indexAtOffset(offsets, top) - OVERSCAN);
  const last = Math.min(rows.length - 1, indexAtOffset(offsets, top + viewport) + OVERSCAN);

  // The header pinned at the top: the group the scroll position is inside, pushed away by the next header.
  const pinned = useMemo(() => {
    if (rows.length === 0) return null;
    const i = headerIndexAt(rows, offsets, top);
    const row = rows[i];
    if (!row) return null;
    const next = rows.findIndex((r, j) => j > i && r.kind === "header");
    const nextTop = next === -1 ? Infinity : offsets[next];
    const y = Math.max(offsets[i], Math.min(top, nextTop - ROW_HEIGHT.header));
    return { index: i, y };
  }, [rows, offsets, top]);

  const keyIndex = useCallback((key: string) => rows.findIndex((r) => r.key === key), [rows]);
  const tabKey = activeKey && keyIndex(activeKey) !== -1 ? activeKey : (rows[0]?.key ?? null);

  const focusRow = useCallback(
    (index: number) => {
      const row = rows[Math.max(0, Math.min(rows.length - 1, index))];
      const el = scroller.current;
      if (!row || !el) return;
      const i = rows.indexOf(row);
      const y = offsets[i];
      const h = ROW_HEIGHT[row.kind];
      // Keep the row clear of the pinned header.
      if (y - ROW_HEIGHT.header < el.scrollTop) el.scrollTop = Math.max(0, y - ROW_HEIGHT.header);
      else if (y + h > el.scrollTop + el.clientHeight) el.scrollTop = y + h - el.clientHeight;
      setActiveKey(row.key);
      focusAfter.current = row.key;
      setTop(el.scrollTop);
    },
    [rows, offsets],
  );

  useEffect(() => {
    const key = focusAfter.current;
    if (!key) return;
    const el = scroller.current?.querySelector<HTMLElement>(`[data-row-key="${CSS.escape(key)}"]`);
    if (el) {
      el.focus({ preventScroll: true });
      focusAfter.current = null;
    }
  });

  const groupLabel = (id: string) => groups.find((g) => g.id === id)?.label ?? id;
  const itemName = (id: string) => {
    const item = groups.flatMap((g) => g.items).find((i) => i.id === id);
    return typeof item?.title === "string" ? item.title : noun;
  };
  const placeText = (group: string, index: number, count: number) => `${groupLabel(group)}, position ${index + 1} of ${count}`;
  const countIn = (group: string, withItem: boolean, id: string) => {
    const g = groups.find((x) => x.id === group);
    if (!g) return 0;
    const has = g.items.some((i) => i.id === id);
    return g.items.length + (withItem && !has ? 1 : 0) - (!withItem && has ? 1 : 0);
  };

  const startLift = (item: T, by: Lift["by"]) => {
    const at = findItem(groups, item.id);
    if (!at) return null;
    const l: Lift = { id: item.id, from: at, at, by };
    setLift(l);
    setLive(`Lifted ${itemName(item.id)}. ${placeText(at.group, at.index, countIn(at.group, true, item.id))}. Arrow keys move it, Space drops, Escape cancels.`);
    return l;
  };

  const endLift = (l: Lift, commit: boolean) => {
    setLift(null);
    setDragY(null);
    const name = itemName(l.id);
    const moved = l.at.group !== l.from.group || l.at.index !== l.from.index;
    const item = groups.flatMap((g) => g.items).find((i) => i.id === l.id);
    let landed = l.from;
    if (commit && moved && item) {
      if (onReorder?.({ item, from: l.from.group, to: l.at.group, index: l.at.index }) === false) setLive(`${name} can't move there. Back in ${groupLabel(l.from.group)}.`);
      else {
        landed = l.at;
        setLive(`Dropped ${name}. ${placeText(l.at.group, l.at.index, countIn(l.at.group, true, l.id))}.`);
      }
    } else setLive(commit ? `Dropped ${name} where it was.` : `Cancelled. ${name} is back in ${groupLabel(l.from.group)}.`);
    const key = `i:${landed.group}:${l.id}`;
    setActiveKey(key);
    if (l.by === "keyboard") focusAfter.current = key;
  };

  const liftRef = useRef(lift);
  const pointsRef = useRef(points);
  // A release can follow the last move at once, so the row's place is written as soon as it is on screen.
  useLayoutEffect(() => {
    liftRef.current = lift;
    pointsRef.current = points;
  });
  const grab = useRef(0);

  const onGripDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || lift) return;
    e.preventDefault();
    e.stopPropagation();
    const el = scroller.current;
    const i = keyIndex(e.currentTarget.closest<HTMLElement>("[data-row-key]")?.dataset.rowKey ?? "");
    const row = rows[i];
    if (!el || row?.kind !== "item") return;
    grab.current = e.clientY - el.getBoundingClientRect().top + el.scrollTop - offsets[i];
    if (startLift(row.item, "pointer")) setDragY(offsets[i]);
  };

  // A pointer drag follows the pointer anywhere on the page; the nearest landing place wins, and the list scrolls at its edges.
  const pointerLift = lift?.by === "pointer";
  useEffect(() => {
    if (!pointerLift) return;
    const move = (e: PointerEvent) => {
      const el = scroller.current;
      const l = liftRef.current;
      if (!el || !l) return;
      const rect = el.getBoundingClientRect();
      if (e.clientY < rect.top + 28) el.scrollTop -= 10;
      else if (e.clientY > rect.bottom - 28) el.scrollTop += 10;
      const y = e.clientY - rect.top + el.scrollTop - grab.current;
      setDragY(Math.max(0, y));
      let best = pointsRef.current[0];
      for (const p of pointsRef.current) if (Math.abs(p.top - y) < Math.abs(best.top - y)) best = p;
      if (best && (best.group !== l.at.group || best.index !== l.at.index)) setLift({ ...l, at: { group: best.group, index: best.index } });
    };
    const up = () => {
      justDragged.current = performance.now();
      if (liftRef.current) endLift(liftRef.current, true);
    };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || !liftRef.current) return;
      e.preventDefault();
      endLift(liftRef.current, false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key);
    };
    // endLift reads the latest state through the refs above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointerLift]);

  const onLiftedKey = (e: KeyboardEvent<HTMLDivElement>, l: Lift) => {
    e.preventDefault();
    if (e.key === " " || e.key === "Enter") return endLift(l, true);
    if (e.key === "Escape") return endLift(l, false);
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    const i = points.findIndex((p) => p.group === l.at.group && p.index === l.at.index);
    const next = points[i + (e.key === "ArrowUp" ? -1 : 1)];
    if (!next) return;
    setLift({ ...l, at: { group: next.group, index: next.index } });
    const key = `i:${next.group}:${l.id}`;
    setActiveKey(key);
    focusAfter.current = key;
    // Keep the moving row in view.
    const el = scroller.current;
    if (el) {
      if (next.top - ROW_HEIGHT.header < el.scrollTop) el.scrollTop = Math.max(0, next.top - ROW_HEIGHT.header);
      else if (next.top + ROW_HEIGHT.item > el.scrollTop + el.clientHeight) el.scrollTop = next.top + ROW_HEIGHT.item - el.clientHeight;
      setTop(el.scrollTop);
    }
    setLive(placeText(next.group, next.index, countIn(next.group, true, l.id)));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (lift?.by === "keyboard") return onLiftedKey(e, lift);
    if (lift) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-row-key]");
    if (!target) return;
    const i = keyIndex(target.dataset.rowKey ?? "");
    if (i === -1) return;
    const page = Math.max(1, Math.floor(viewport / ROW_HEIGHT.item) - 1);
    const row = rows[i];
    const go = (n: number) => {
      e.preventDefault();
      focusRow(n);
    };
    switch (e.key) {
      case "ArrowDown":
        return go(i + 1);
      case "ArrowUp":
        return go(i - 1);
      case "Home":
        return go(0);
      case "End":
        return go(rows.length - 1);
      case "PageDown":
        return go(i + page);
      case "PageUp":
        return go(i - page);
      case "ArrowRight":
        if (row.kind === "header" && collapsed.includes(row.group.id)) {
          e.preventDefault();
          toggle(row.group.id);
        }
        return;
      case "ArrowLeft":
        if (row.kind === "header" && !collapsed.includes(row.group.id)) {
          e.preventDefault();
          toggle(row.group.id);
        } else if (row.kind !== "header") {
          const h = rows.findIndex((r) => r.kind === "header" && r.group.id === row.group.id);
          if (h !== -1) go(h);
        }
        return;
      case " ":
        if (row.kind === "item" && onReorder) {
          e.preventDefault();
          startLift(row.item, "keyboard");
          return;
        }
        e.preventDefault();
        activate(row);
        return;
      case "Enter":
        e.preventDefault();
        activate(row);
    }
  };

  const activate = (row: RowSpec<T>) => {
    if (row.kind === "header") toggle(row.group.id);
    else if (row.kind === "item") onSelect?.(row.item, row.group);
    else onAdd?.(row.group.id);
  };

  const countOf = (g: GroupedGroup<T>) => g.count ?? g.items.length;

  const renderOne = (index: number, sticky = false) => {
    const row = rows[index];
    const y = sticky && pinned ? pinned.y : offsets[index];
    const base = { position: "absolute", left: 0, right: 0, top: y, height: ROW_HEIGHT[row.kind] } as const;
    const isTab = row.key === tabKey;
    const common = { "data-row-key": row.key, tabIndex: isTab ? 0 : -1, onFocus: () => setActiveKey(row.key), style: base };
    if (row.kind === "header") {
      const open = !collapsed.includes(row.group.id);
      const n = countOf(row.group);
      return (
        <div
          key={row.key}
          role="treeitem"
          aria-level={1}
          // Only items can be selected: without the attribute a group is not read as "not selected".
          aria-selected={undefined}
          aria-expanded={open}
          aria-label={`${row.group.label} ${n} ${n === 1 ? noun : `${noun}s`}`}
          data-kind="header"
          onClick={() => toggle(row.group.id)}
          className={cn("z-10 flex cursor-pointer items-center gap-2 bg-muted px-3 outline-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid", !open && "border-b border-border/50")}
          {...common}
        >
          <Chevron open={open} />
          {row.group.icon && <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center [&>svg]:size-3.5">{row.group.icon}</span>}
          <span className="text-[13px] leading-[19.5px] font-medium text-foreground">{row.group.label}</span>
          <span aria-hidden="true" className="text-[13px] leading-[19.5px] text-muted-foreground tabular-nums">
            {n}
          </span>
        </div>
      );
    }
    if (row.kind === "add") {
      return (
        <div
          key={row.key}
          role="treeitem"
          aria-level={2}
          aria-selected={undefined}
          data-kind="add"
          onClick={() => onAdd?.(row.group.id)}
          className="flex cursor-pointer items-center gap-2 px-3 pl-[34px] text-[13px] leading-[19.5px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:bg-accent/50 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
          {...common}
        >
          <span aria-hidden="true" className="w-[9px] text-[15px] leading-[15px]">+</span>
          {addLabel}
        </div>
      );
    }
    const selected = row.item.id === selectedId;
    const state = { selected, active: row.key === activeKey };
    const lifted = lift?.id === row.item.id ? lift.by : null;
    if (lifted === "pointer") {
      // The slot the dragged row will settle into.
      return (
        <div
          key={row.key}
          aria-hidden="true"
          data-kind="slot"
          className="m-1 rounded-[6px] bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] motion-safe:transition-[top] motion-safe:duration-(--su-dur) motion-safe:ease-(--su-ease-out)"
          style={{ ...base, height: ROW_HEIGHT.item - 8 }}
        />
      );
    }
    return (
      <div
        key={row.key}
        role="treeitem"
        aria-level={2}
        aria-selected={selected}
        aria-setsize={row.group.items.length}
        aria-posinset={row.position}
        aria-describedby={onReorder ? hintId : undefined}
        data-kind="item"
        data-lifted={lifted ? "" : undefined}
        onClick={() => {
          if (performance.now() - justDragged.current < 250) return;
          onSelect?.(row.item, row.group);
        }}
        className={cn(
          "group/row flex cursor-pointer items-center gap-2.5 border-b border-border/50 bg-background px-3 pl-[34px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:bg-accent/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
          selected && "bg-accent hover:bg-accent",
          lift && "motion-safe:transition-[top,background-color,box-shadow] motion-safe:duration-(--su-dur)",
          lifted && "z-20 rounded-[6px] border-transparent shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_10px_24px_-10px_rgb(0_0_0/0.3)]",
        )}
        {...common}
      >
        {onReorder && (
          <span
            aria-hidden="true"
            data-grip=""
            title="Drag to reorder"
            onPointerDown={onGripDown}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "absolute top-1/2 left-2 grid size-5 -translate-y-1/2 cursor-grab touch-none place-items-center rounded-[4px] text-muted-foreground opacity-0 transition-opacity duration-(--su-dur-fast) hover:bg-accent hover:text-foreground active:cursor-grabbing",
              "group-hover/row:opacity-100 group-focus-visible/row:opacity-100 [@media(pointer:coarse)]:opacity-60",
              (selected || lifted) && "opacity-100",
            )}
          >
            <GripGlyph />
          </span>
        )}
        {renderRow ? (
          renderRow(row.item, state)
        ) : (
          <>
            {row.item.leading && <span className="flex shrink-0 items-center gap-2.5">{row.item.leading}</span>}
            <span className="min-w-0 flex-1 truncate text-[13.5px] text-foreground">{row.item.title}</span>
            {row.item.trailing && <span className="flex shrink-0 items-center gap-2.5">{row.item.trailing}</span>}
          </>
        )}
      </div>
    );
  };

  /** The row under the pointer while it is dragged: lifted, following the pointer. */
  const renderDragged = (id: string, y: number) => {
    const i = rows.findIndex((r) => r.kind === "item" && r.item.id === id);
    const row = rows[i];
    if (!row || row.kind !== "item") return null;
    return (
      <div
        aria-hidden="true"
        data-kind="dragged"
        className="pointer-events-none absolute right-1 left-1 z-30 flex cursor-grabbing items-center gap-2.5 rounded-[6px] bg-background px-3 pl-[30px] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_16px_32px_-12px_rgb(0_0_0/0.35),0_4px_10px_-4px_rgb(0_0_0/0.12)]"
        style={{ top: y, height: ROW_HEIGHT.item }}
      >
        <span className="absolute top-1/2 left-1.5 grid size-5 -translate-y-1/2 place-items-center text-foreground">
          <GripGlyph />
        </span>
        {renderRow ? (
          renderRow(row.item, { selected: row.item.id === selectedId, active: true })
        ) : (
          <>
            {row.item.leading && <span className="flex shrink-0 items-center gap-2.5">{row.item.leading}</span>}
            <span className="min-w-0 flex-1 truncate text-[13.5px] text-foreground">{row.item.title}</span>
            {row.item.trailing && <span className="flex shrink-0 items-center gap-2.5">{row.item.trailing}</span>}
          </>
        )}
      </div>
    );
  };

  const visible: number[] = [];
  for (let i = first; i <= last; i++) if (!(pinned && pinned.index === i)) visible.push(i);

  if (!hasItems && !onAdd && empty !== undefined) return <div className={cn("overflow-hidden rounded-[8px] border border-border bg-background", className)}>{empty}</div>;

  return (
    <div className={cn("relative overflow-hidden rounded-[8px] border border-border bg-background", height === undefined && "h-full", className)} style={height === undefined ? undefined : { height: height + 2 }}>
      <div ref={scroller} role="tree" aria-label={label} onKeyDown={onKeyDown} onScroll={(e) => setTop(e.currentTarget.scrollTop)} className="relative h-full overflow-y-auto overscroll-contain" style={height === undefined ? undefined : { height }}>
        <div style={{ height: total, position: "relative" }}>
          {visible.map((i) => renderOne(i))}
          {pinned && renderOne(pinned.index, true)}
          {lift?.by === "pointer" && dragY !== null && renderDragged(lift.id, dragY)}
        </div>
      </div>
      {onReorder && (
        <>
          <p id={hintId} className="sr-only">
            Space lifts the row; the arrow keys move it, Space or Enter drops it and Escape cancels.
          </p>
          <div aria-live="polite" aria-atomic="true" className="sr-only">
            {live}
          </div>
        </>
      )}
    </div>
  );
}

export default GroupedList;

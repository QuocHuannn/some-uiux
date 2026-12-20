"use client";
/* Adapted from kyh/uicapsule (MIT, © 2023 Kaiyu Hsu) content/jiggle-mode/jiggle-mode.tsx @bbef4bc. */

/**
 * JiggleGrid: a grid of app-style tiles with an edit mode. Hold a tile (or press Edit) and every tile starts to wobble
 * and grows a small remove badge; drag a tile and the others glide aside to make room; press Done, Escape or the empty
 * space around the tiles to stop. The keyboard does it all too: arrows move between tiles, Space picks a tile up, the
 * arrows carry it, Space puts it down, Escape cancels the move and Delete removes the focused tile.
 *
 * Changes from the source: any tiles (not a fixed phone home screen), controlled or not, keyboard editing with spoken
 * positions, a long press that can turn straight into a drag, the click after a long press is swallowed, focus kept
 * when a tile is removed, tiles that cannot be removed, the wobble pauses off screen and in a hidden tab, theme tokens,
 * and reduced motion (no wobble or glide; the badges and the Done button still mark edit mode).
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion, useFlip } from "@/lib/some-uiux/motion";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface JiggleItem {
  id: string;
  label: string;
  /** About 28px, drawn in the tile's ink colour. */
  icon: ReactNode;
  /** Classes for the tile's fill and ink, e.g. "bg-chart-1 text-white". Default: a muted tile. */
  tone?: string;
}

export interface JiggleGridProps {
  items?: JiggleItem[];
  defaultItems?: JiggleItem[];
  /** The new order after a move or a removal. */
  onItemsChange?: (items: JiggleItem[]) => void;
  /** A tile pressed outside edit mode. */
  onOpen?: (item: JiggleItem) => void;
  editing?: boolean;
  defaultEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  /** Whether a tile shows a remove badge in edit mode. */
  removable?: (item: JiggleItem) => boolean;
  columns?: number;
  /** Milliseconds a tile must be held to start edit mode. */
  holdMs?: number;
  /** Wobble in degrees; each tile adds up to 60% of its own. */
  angle?: number;
  /** Accessible name of the grid. */
  label?: string;
  /** Line beside the Edit button outside edit mode. Empty hides it. */
  hint?: string;
  editingHint?: string;
  editLabel?: string;
  doneLabel?: string;
  /** Read moves and removals out (polite). */
  announce?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** A stable 0–1 number per id, so each tile wobbles a little differently but the same on every render. */
function seedOf(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + (ch.codePointAt(0) ?? 0)) % 997;
  return h / 997;
}

export function JiggleGrid({
  items: itemsProp,
  defaultItems = [],
  onItemsChange,
  onOpen,
  editing: editingProp,
  defaultEditing = false,
  onEditingChange,
  removable = () => true,
  columns = 4,
  holdMs = 450,
  angle = 2,
  label = "Apps",
  hint = "Hold a tile to rearrange",
  editingHint = "Drag to move",
  editLabel = "Edit",
  doneLabel = "Done",
  announce = true,
  className,
  style,
}: JiggleGridProps) {
  const [ownItems, setOwnItems] = useState(defaultItems);
  const items = itemsProp ?? ownItems;
  const [ownEditing, setOwnEditing] = useState(defaultEditing);
  const editing = editingProp ?? ownEditing;
  const [focusId, setFocusId] = useState<string | null>(null);
  const [carry, setCarry] = useState<{ id: string; from: JiggleItem[] } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const { live, reduced } = useLive(rootRef);
  const ids = useId();
  const n = items.length;
  const current = focusId && items.some((i) => i.id === focusId) ? focusId : (items[0]?.id ?? null);

  useFlip(listRef);

  const commit = useCallback(
    (next: JiggleItem[]) => {
      if (itemsProp === undefined) setOwnItems(next);
      onItemsChange?.(next);
    },
    [itemsProp, onItemsChange],
  );
  const setEditing = useCallback(
    (next: boolean) => {
      if (editingProp === undefined) setOwnEditing(next);
      onEditingChange?.(next);
      if (!next) setCarry(null);
    },
    [editingProp, onEditingChange],
  );
  const say = (text: string) => announce && setSaid((s) => (s === text ? `${text}\u00a0` : text));

  const tileEl = (id: string) => listRef.current?.querySelector<HTMLButtonElement>(`[data-su-jiggle-tile="${CSS.escape(id)}"]`);
  const focusTile = (id: string | null | undefined) => {
    if (!id) return;
    setFocusId(id);
    requestAnimationFrame(() => tileEl(id)?.focus());
  };

  // The latest order, for handlers that finish after a render (a drag, a removal's shrink).
  const orderRef = useRef(items);
  orderRef.current = items;

  /* ── Removing ── */
  // Tiles shrinking away: a second press on the same badge is ignored while its tile leaves.
  const removing = useRef(new Set<string>());
  const remove = (item: JiggleItem) => {
    if (!removable(item) || removing.current.has(item.id)) return;
    const at = items.findIndex((i) => i.id === item.id);
    if (at < 0) return;
    const hadFocus = listRef.current?.querySelector(`[data-su-flip="${CSS.escape(item.id)}"]`)?.contains(document.activeElement);
    removing.current.add(item.id);
    const finish = () => {
      removing.current.delete(item.id);
      // From the order as it is now: another tile may have gone (or moved) while this one shrank.
      const latest = orderRef.current;
      const from = latest.findIndex((i) => i.id === item.id);
      if (from < 0) return;
      const next = latest.filter((i) => i.id !== item.id);
      orderRef.current = next;
      commit(next);
      say(`Removed ${item.label}.`);
      if (hadFocus || current === item.id) {
        const to = next[Math.min(from, next.length - 1)];
        if (to) focusTile(to.id);
        else requestAnimationFrame(() => doneRef.current?.focus());
      }
    };
    const cell = listRef.current?.querySelector<HTMLElement>(`[data-su-flip="${CSS.escape(item.id)}"] [data-su-jiggle-body]`);
    if (!cell || prefersReducedMotion() || typeof cell.animate !== "function") return finish();
    cell.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0.3)", opacity: 0 }], { duration: MOTION.base, easing: EASE.out, fill: "forwards" }).onfinish = finish;
  };

  /* ── Pointer: long press, drag ── */
  const press = useRef<{ id: string; pointer: number; x0: number; y0: number; timer?: ReturnType<typeof setTimeout>; armed: boolean; live: boolean; slots: DOMRect[]; start: number; grab: { x: number; y: number }; last: { x: number; y: number }; unlisten: () => void } | null>(null);
  // The click a browser sends after a long press or a drag is not a press on the tile; it arrives within a moment.
  const swallowUntil = useRef(0);
  const placeDragged = useCallback(() => {
    const p = press.current;
    if (!p?.live) return;
    const idx = orderRef.current.findIndex((i) => i.id === p.id);
    const el = listRef.current?.querySelector<HTMLElement>(`[data-su-jiggle-cell="${CSS.escape(p.id)}"] [data-su-jiggle-body]`);
    const from = p.slots[p.start];
    const to = p.slots[idx];
    if (!el || !from || !to) return;
    el.style.transform = `translate(${from.left - to.left + p.last.x - p.grab.x}px, ${from.top - to.top + p.last.y - p.grab.y}px) scale(1.12)`;
  }, []);
  // After a reorder renders, the dragged tile is in a new cell: redraw it under the finger before paint.
  useLayoutEffect(placeDragged, [items, placeDragged]);

  const cancelPress = () => {
    const p = press.current;
    if (p?.timer) clearTimeout(p.timer);
    p?.unlisten();
  };
  useEffect(() => () => cancelPress(), []);

  // A finger that is carrying a tile must not scroll the page (touch-action was decided when it went down).
  useEffect(() => {
    const ul = listRef.current;
    if (!ul) return;
    const block = (e: TouchEvent) => {
      if (press.current?.armed || press.current?.live) e.preventDefault();
    };
    ul.addEventListener("touchmove", block, { passive: false });
    return () => ul.removeEventListener("touchmove", block);
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, item: JiggleItem) => {
    if (e.button > 0 || press.current) return;
    const slots = [...(listRef.current?.querySelectorAll<HTMLElement>(":scope > li") ?? [])].map((li) => li.getBoundingClientRect());
    const start = items.findIndex((i) => i.id === item.id);
    // The press is followed on the window, not through pointer capture: a reorder moves the tile's node in the DOM,
    // which drops capture, and a release outside the grid would then never end the drag.
    const move = (ev: PointerEvent) => pointer.current.move(ev);
    const end = (ev: PointerEvent) => pointer.current.end(ev);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    const unlisten = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    // Capture still keeps the click that follows on the tile while its node stays put.
    e.currentTarget.setPointerCapture?.(e.pointerId);
    press.current = { id: item.id, pointer: e.pointerId, x0: e.clientX, y0: e.clientY, armed: editing, live: false, slots, start, grab: { x: e.clientX, y: e.clientY }, last: { x: e.clientX, y: e.clientY }, unlisten };
    if (!editing) {
      press.current.timer = setTimeout(() => {
        const p = press.current;
        if (!p) return;
        p.armed = true;
        swallowUntil.current = Number.POSITIVE_INFINITY;
        setEditing(true);
        setFocusId(item.id);
      }, holdMs);
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    const p = press.current;
    if (!p || p.pointer !== e.pointerId) return;
    const dist = Math.hypot(e.clientX - p.x0, e.clientY - p.y0);
    if (!p.armed) {
      if (dist > 8) {
        cancelPress();
        press.current = null;
      }
      return;
    }
    p.last = { x: e.clientX, y: e.clientY };
    if (!p.live) {
      if (dist < 6) return;
      p.live = true;
      setDragId(p.id);
    }
    // The slot under the finger, by the nearest cell centre.
    let best = -1;
    let bestD = Infinity;
    p.slots.forEach((r, i) => {
      if (i >= orderRef.current.length) return;
      const d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
      if (d < bestD) [best, bestD] = [i, d];
    });
    const now = orderRef.current.findIndex((i) => i.id === p.id);
    if (best >= 0 && best !== now) {
      const next = orderRef.current.filter((i) => i.id !== p.id);
      next.splice(best, 0, orderRef.current[now]!);
      orderRef.current = next;
      commit(next);
    }
    placeDragged();
  };
  const endPress = (e: PointerEvent) => {
    const p = press.current;
    if (!p || p.pointer !== e.pointerId) return;
    cancelPress();
    press.current = null;
    if (p.armed && swallowUntil.current === Number.POSITIVE_INFINITY) swallowUntil.current = performance.now() + 400;
    if (!p.live) return;
    swallowUntil.current = performance.now() + 400;
    setDragId(null);
    const el = listRef.current?.querySelector<HTMLElement>(`[data-su-jiggle-cell="${CSS.escape(p.id)}"] [data-su-jiggle-body]`);
    if (!el) return;
    const from = el.style.transform;
    el.style.transform = "";
    if (from && !prefersReducedMotion() && typeof el.animate === "function") el.animate([{ transform: from }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide });
    const at = orderRef.current.findIndex((i) => i.id === p.id);
    const item = orderRef.current[at];
    if (item && at !== p.start) say(`${item.label} moved to position ${at + 1} of ${orderRef.current.length}.`);
  };
  // The window listeners call the handlers of the latest render.
  const pointer = useRef({ move: onPointerMove, end: endPress });
  pointer.current = { move: onPointerMove, end: endPress };

  /* ── Keyboard ── */
  const onTileKeyDown = (e: KeyboardEvent<HTMLButtonElement>, item: JiggleItem) => {
    const at = items.findIndex((i) => i.id === item.id);
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" ? columns : e.key === "ArrowUp" ? -columns : 0;
    const rtl = rootRef.current ? getComputedStyle(rootRef.current).direction === "rtl" : false;
    const delta = rtl && Math.abs(step) === 1 ? -step : step;
    if (carry && carry.id === item.id) {
      if (delta) {
        e.preventDefault();
        const to = Math.max(0, Math.min(n - 1, at + delta));
        if (to === at) return;
        const next = items.filter((i) => i.id !== item.id);
        next.splice(to, 0, item);
        commit(next);
        say(`${item.label}, position ${to + 1} of ${n}.`);
        focusTile(item.id);
        return;
      }
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setCarry(null);
        say(`${item.label} dropped at position ${at + 1} of ${n}.`);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        commit(carry.from);
        setCarry(null);
        const back = carry.from.findIndex((i) => i.id === item.id);
        say(`Move cancelled. ${item.label} is back at position ${back + 1}.`);
        focusTile(item.id);
        return;
      }
      if (e.key === "Tab") setCarry(null);
      return;
    }
    if (delta || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const to = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : Math.max(0, Math.min(n - 1, at + delta));
      focusTile(items[to]?.id);
      return;
    }
    if (!editing) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setCarry({ id: item.id, from: items });
      say(`Picked up ${item.label}, position ${at + 1} of ${n}. Arrow keys move it, Space drops it, Escape cancels.`);
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && removable(item)) {
      e.preventDefault();
      remove(item);
    }
  };

  const onRootKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && editing && !carry && !e.defaultPrevented) {
      e.preventDefault();
      setEditing(false);
    }
  };

  return (
    <div
      ref={rootRef}
      data-slot="jiggle-grid"
      data-live={live ? "true" : "false"}
      data-editing={editing ? "" : undefined}
      onKeyDown={onRootKeyDown}
      onClick={(e) => {
        // A press on the empty space around the tiles ends edit mode.
        // The click that ends a drag released over the gaps is not such a press.
        if (performance.now() < swallowUntil.current) return;
        if (editing && !dragId && (e.target === e.currentTarget || e.target === listRef.current)) setEditing(false);
      }}
      className={cn("flex w-full flex-col gap-3 rounded-[28px] border border-border bg-muted/40 p-4 select-none", className)}
      style={style}
    >
      <div className="flex min-h-8 items-center justify-between gap-3 px-1">
        <p className="min-w-0 truncate text-[13px] text-muted-foreground">{editing ? editingHint : hint}</p>
        <button
          ref={doneRef}
          type="button"
          onClick={() => {
            const next = !editing;
            setEditing(next);
            if (next) focusTile(current);
          }}
          className={cn("shrink-0 rounded-full px-3.5 py-1 text-[13px] font-semibold transition-colors", editing ? "bg-primary text-primary-foreground" : "bg-foreground/8 text-foreground hover:bg-foreground/12", focusRing)}
        >
          {editing ? doneLabel : editLabel}
        </button>
      </div>
      <ul ref={listRef} aria-label={label} className="grid gap-x-2 gap-y-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const seed = seedOf(item.id);
          const lifted = dragId === item.id || carry?.id === item.id;
          const wobble = editing && !reduced && !lifted;
          const canRemove = editing && removable(item) && !lifted;
          return (
            <li key={item.id} data-su-flip={dragId === item.id ? undefined : item.id} data-su-jiggle-cell={item.id} className={cn("relative flex flex-col items-center", lifted ? "z-30" : "z-10")}>
              <div data-su-jiggle-body="" className="relative flex flex-col items-center gap-1.5" style={{ transition: dragId === item.id ? "none" : `transform ${MOTION.base}ms ${EASE.out}`, transform: carry?.id === item.id ? "scale(1.12)" : undefined }}>
                <span
                  className="relative block"
                  style={
                    wobble
                      ? {
                          animation: `su-jiggle ${Math.round(260 + seed * 100)}ms ease-in-out ${-Math.round(seed * 400)}ms infinite`,
                          animationPlayState: live ? "running" : "paused",
                          transformOrigin: "50% 60%",
                          ["--su-jiggle-angle" as string]: `${(angle * (1 + seed * 0.6)).toFixed(2)}deg`,
                        }
                      : undefined
                  }
                >
                  <button
                    type="button"
                    data-su-jiggle-tile={item.id}
                    tabIndex={item.id === current ? 0 : -1}
                    aria-describedby={`${ids}-${editing ? "edit" : "use"}`}
                    aria-pressed={carry?.id === item.id ? true : undefined}
                    onFocus={() => setFocusId(item.id)}
                    onClick={() => {
                      if (performance.now() < swallowUntil.current) {
                        swallowUntil.current = 0;
                        return;
                      }
                      if (!editing) onOpen?.(item);
                    }}
                    onKeyDown={(e) => onTileKeyDown(e, item)}
                    onPointerDown={(e) => onPointerDown(e, item)}
                    onContextMenu={(e) => e.preventDefault()}
                    className={cn(
                      "grid size-14 place-items-center rounded-[18px] shadow-sm ring-1 ring-foreground/10 transition-[box-shadow,scale] duration-150 [-webkit-touch-callout:none] [&_svg]:size-7",
                      item.tone ?? "bg-card text-foreground",
                      editing ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-pointer touch-manipulation active:scale-90",
                      lifted && "shadow-xl ring-2 ring-ring",
                      focusRing,
                    )}
                  >
                    <span aria-hidden="true" className="contents">
                      {item.icon}
                    </span>
                    <span className="sr-only">{item.label}</span>
                  </button>
                  {canRemove ? (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={`Remove ${item.label}`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(item);
                      }}
                      className="absolute -top-1.5 -start-1.5 z-10 grid size-6 place-items-center rounded-full bg-background text-foreground shadow-md ring-1 ring-foreground/15 motion-safe:animate-[su-jiggle-badge_280ms_cubic-bezier(0.34,1.56,0.64,1)]"
                    >
                      <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M3 6h6" />
                      </svg>
                    </button>
                  ) : null}
                </span>
                <span aria-hidden="true" className="max-w-full truncate px-0.5 text-[11.5px] font-medium text-foreground">
                  {item.label}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {n === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Nothing here yet.</p> : null}
      <p id={`${ids}-use`} hidden>
        Arrow keys move between tiles.
      </p>
      <p id={`${ids}-edit`} hidden>
        Space picks the tile up, then the arrow keys move it and Space drops it. Delete removes it. Escape leaves edit mode.
      </p>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

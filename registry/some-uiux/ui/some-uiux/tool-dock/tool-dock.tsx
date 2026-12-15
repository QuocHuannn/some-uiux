"use client";

/**
 * Tool Dock: a floating bar of tools that stay chosen, such as the pointer, pen and shapes of a canvas or whiteboard
 * editor. One selection tint glides to the chosen tool, a label glides above whatever the mouse or the keyboard
 * is on, related tools share one slot and grow a tray out of the dock, and the order can be dragged or moved with
 * Alt and the arrow keys.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, localRect } from "@/lib/some-uiux/utils";
import { EASE, MOTION, MotionStyle, Odometer, createSpring, prefersReducedMotion, useIndicator, type SpringHandle } from "@/lib/some-uiux/motion";

export interface ToolDockItem {
  id: string;
  label: string;
  icon: ReactNode;
  /** Display-only key hint ("V"); handle the key on the page. */
  shortcut?: string;
  /** A count that rolls on change and leaves at 0. */
  badge?: number;
  /** What a screen reader hears after the count. Default "new". */
  badgeLabel?: string;
  disabled?: boolean;
  /** Turns the entry into a group: one slot showing its chosen member, with a tray of the members. Groups do not nest. */
  items?: ToolDockItem[];
}

export interface ToolDockMove {
  type: "move";
  id: string;
  index: number;
}

export interface ToolDockProps {
  items: ToolDockItem[];
  /** Id of the selected tool or group member. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string) => void;
  /** Turns on reordering (drag a slot sideways, or Alt with the arrow keys). Receives the next order and what moved. */
  onItemsChange?: (items: ToolDockItem[], change: ToolDockMove) => void;
  /** Accessible name of the toolbar. Default "Tools". */
  label?: string;
  className?: string;
}

const FIRST_HINT_DELAY = 360;
const HINT_WARM = 420;
/** Room each side of an attached tray for its curved join, past the dock's own corner. */
const JOIN = 22;

const nameOf = (item: ToolDockItem) => {
  const parts = [item.label];
  if (item.shortcut) parts.push(item.shortcut);
  if (item.badge) parts.push(`${item.badge} ${item.badgeLabel ?? "new"}`);
  return parts.join(", ");
};

/** The member a group shows: the selected one, else the one chosen last, else the first. */
function shownMember(group: ToolDockItem, value: string | null, remembered: Record<string, string>): ToolDockItem {
  const members = group.items ?? [];
  return members.find((m) => m.id === value) ?? members.find((m) => m.id === remembered[group.id]) ?? members[0] ?? group;
}

/** The icon a group slot shows: when another member is picked, the new icon comes in from a slight blur (not on mount). */
function Glyph({ id, children }: { id: string; children: ReactNode }) {
  const [initial] = useState(id);
  const [changed, setChanged] = useState(false);
  if (id !== initial && !changed) setChanged(true);
  return (
    <span key={id} aria-hidden="true" className={cn("inline-flex size-5 [&>svg]:size-full", changed && "animate-[su-tool-dock-swap_var(--su-dur-slow)_var(--su-ease-out)] motion-reduce:animate-none")}>
      {children}
    </span>
  );
}

/** A count in the slot's corner: rolls on change, scales away at 0 (keeping the last number while it leaves). */
function Badge({ count }: { count: number }) {
  const [last, setLast] = useState(count);
  if (count > 0 && count !== last) setLast(count);
  const n = count > 0 ? count : last;
  return (
    <span
      aria-hidden="true"
      data-on={count > 0 ? "" : undefined}
      className="pointer-events-none absolute top-0.5 right-0.5 z-[3] flex h-4 min-w-4 scale-50 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-background tabular-nums opacity-0 shadow-[0_0_0_2px_var(--popover)] transition-[scale,opacity] duration-(--su-dur-slow) ease-(--su-ease-pop) data-[on]:scale-100 data-[on]:opacity-100 motion-reduce:transition-opacity"
    >
      <Odometer value={Math.min(n, 99)} format={(v) => (n > 99 ? "99+" : String(Math.round(v)))} />
    </span>
  );
}

const SLOT =
  "relative inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-[10px] text-muted-foreground select-none outline-none " +
  "transition-[scale,color,background-color] duration-(--su-dur-slow) ease-(--su-ease-pop) active:scale-[.9] active:duration-(--su-dur-fast) active:ease-(--su-ease-out) motion-reduce:transition-colors motion-reduce:active:scale-100 " +
  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring " +
  "[@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] " +
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent";

export function ToolDock({ items, value: valueProp, defaultValue = null, onValueChange, onItemsChange, label = "Tools", className }: ToolDockProps) {
  const uid = useId();
  const trayId = `${uid}-tray`;
  const [valueState, setValueState] = useState<string | null>(defaultValue);
  const value = valueProp !== undefined ? valueProp : valueState;
  const [remembered, setRemembered] = useState<Record<string, string>>({});
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [trayGroup, setTrayGroup] = useState<string | null>(null);
  const [stop, setStop] = useState<string | null>(null);
  const [trayStop, setTrayStop] = useState<string | null>(null);
  const [hint, setHint] = useState<{ text: string; shortcut?: string } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const hintEl = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLButtonElement>());
  const members = useRef(new Map<string, HTMLButtonElement>());
  const { ref: tintRef, place: placeIndicator } = useIndicator<HTMLSpanElement>();
  /** Reorder: every slot's drawn left edge before a move, the drag in progress, and each slot's drag offset. */
  const before = useRef<Map<string, number> | null>(null);
  const drag = useRef<{ id: string; pointerId: number; x0: number; from: number; to: number; moved: boolean; dx: number } | null>(null);
  const shifts = useRef(new Map<string, number>());
  const swallowClick = useRef(false);
  /** The group slot under a press: the tray's blur leaves closing to that slot's click (Safari does not focus buttons on press). */
  const pressingGroup = useRef<string | null>(null);

  const reorder = !!onItemsChange;
  const tabStop = stop && items.some((i) => i.id === stop) ? stop : (items.find((i) => i.id === value || i.items?.some((m) => m.id === value)) ?? items[0])?.id;
  const holder = items.find((i) => i.id === value || i.items?.some((m) => m.id === value))?.id ?? null;
  const trayItem = items.find((i) => i.id === trayGroup && i.items?.length);

  const choose = (id: string) => {
    if (valueProp === undefined) setValueState(id);
    onValueChange?.(id);
  };

  /* ── Selection tint ── */
  const placeTint = (instant: boolean) => {
    const el = holder ? nodes.current.get(holder) : undefined;
    const tint = tintRef.current;
    if (!tint) return;
    tint.style.opacity = el ? "1" : "0";
    if (el) placeIndicator({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }, instant);
  };
  const placed = useRef(false);
  const placeLatest = useRef(placeTint);
  useLayoutEffect(() => {
    placeLatest.current = placeTint;
    if (drag.current?.moved) return;
    placeTint(!placed.current);
    placed.current = true;
  });
  useEffect(() => {
    const el = bar.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => placeLatest.current(true));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ── Gliding label ── */
  const springs = useRef<{ x: SpringHandle; y: SpringHandle } | null>(null);
  const hintTimer = useRef(0);
  const warmTimer = useRef(0);
  const warm = useRef(false);
  const hintShown = useRef(false);
  const paintHint = useRef(() => {});
  useEffect(() => {
    // The label is centred over its slot but kept inside the dock, so a long name near an end never pokes past it.
    const paint = () => {
      const el = hintEl.current;
      const r = root.current;
      if (!el || !r || !springs.current) return;
      const w = el.offsetWidth;
      const rw = r.offsetWidth;
      const x = w <= rw ? Math.min(Math.max(springs.current.x.value, w / 2), rw - w / 2) : rw / 2;
      el.style.transform = `translate3d(${x}px, ${springs.current.y.value}px, 0) translate(-50%, -100%)`;
    };
    paintHint.current = paint;
    springs.current = { x: createSpring(0, { onUpdate: paint }), y: createSpring(0, { onUpdate: paint }) };
    const s = springs.current;
    return () => {
      s.x.stop();
      s.y.stop();
      window.clearTimeout(hintTimer.current);
      window.clearTimeout(warmTimer.current);
    };
  }, []);
  // A new name changes the label's width: clamp again once it is drawn.
  useLayoutEffect(() => paintHint.current(), [hint]);
  const showHint = (el: HTMLElement, item: ToolDockItem, now: boolean) => {
    window.clearTimeout(hintTimer.current);
    const apply = () => {
      const r = root.current;
      const s = springs.current;
      if (!r || !s || !el.isConnected) return;
      const box = localRect(el, r);
      const x = box.left + box.width / 2;
      const y = box.top - 8;
      if (hintShown.current) {
        s.x.set(x);
        s.y.set(y);
      } else {
        s.x.jump(x);
        s.y.jump(y);
      }
      hintShown.current = true;
      setHint({ text: item.label, shortcut: item.shortcut });
    };
    if (now || hintShown.current || warm.current) apply();
    else hintTimer.current = window.setTimeout(apply, FIRST_HINT_DELAY);
  };
  /** Blur: keep the label when focus moves on within the dock (it glides there), hide it otherwise. */
  const onSlotBlur = (e: { relatedTarget: EventTarget | null }) => {
    const next = e.relatedTarget as Node | null;
    if (!next || !root.current?.contains(next)) hideHint();
  };
  const hideHint = () => {
    window.clearTimeout(hintTimer.current);
    if (hintShown.current) {
      // Stay warm for a moment: the next slot the mouse reaches labels itself at once.
      warm.current = true;
      window.clearTimeout(warmTimer.current);
      warmTimer.current = window.setTimeout(() => (warm.current = false), HINT_WARM);
    }
    hintShown.current = false;
    setHint(null);
  };
  const isKeyboardFocus = (el: HTMLElement) => {
    try {
      return el.matches(":focus-visible");
    } catch {
      return false;
    }
  };

  /* ── Tray ── */
  const openTray = (groupId: string) => {
    setOpenGroup(groupId);
    setTrayGroup(groupId);
    hideHint();
  };
  const closeTray = (focusGroup: boolean) => {
    const g = openGroup;
    setOpenGroup(null);
    hideHint();
    if (focusGroup && g) nodes.current.get(g)?.focus();
  };
  // Place the tray over its group: centred, kept inside the dock with room for the curved joins, or floating free above
  // the middle of the dock when it is wider than the dock allows.
  useLayoutEffect(() => {
    const t = tray.current;
    const r = root.current;
    const g = trayGroup ? nodes.current.get(trayGroup) : undefined;
    if (!t || !r || !g) return;
    const box = localRect(g, r);
    const w = t.offsetWidth;
    const rootW = r.offsetWidth;
    const attached = rootW - JOIN * 2 >= w;
    const left = attached ? Math.min(Math.max(box.left + box.width / 2 - w / 2, JOIN), rootW - JOIN - w) : (rootW - w) / 2;
    t.style.left = `${left}px`;
    t.toggleAttribute("data-attached", attached);
  });
  // A press anywhere outside closes the tray.
  useEffect(() => {
    if (!openGroup) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpenGroup(null);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [openGroup]);

  /* ── Reorder: drag and Alt+arrows, both played as FLIP from where each slot was drawn ── */
  const snapshot = () => {
    const m = new Map<string, number>();
    nodes.current.forEach((el, id) => m.set(id, el.getBoundingClientRect().left));
    return m;
  };
  const commitMove = (id: string, to: number) => {
    const from = items.findIndex((i) => i.id === id);
    if (!onItemsChange || from < 0 || to === from) return false;
    const next = items.slice();
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    before.current = snapshot();
    onItemsChange(next, { type: "move", id, index: to });
    // A parent that ignores the change leaves the old order: put every slot back.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (before.current) settleSlots();
      }),
    );
    return true;
  };
  const settleSlots = () => {
    const was = before.current;
    before.current = null;
    if (!was) return;
    const reduced = prefersReducedMotion();
    shifts.current.clear();
    nodes.current.forEach((el) => (el.style.transform = ""));
    nodes.current.forEach((el, id) => {
      const from = was.get(id);
      if (from === undefined) return;
      const dx = from - el.getBoundingClientRect().left;
      if (!dx || reduced || typeof el.animate !== "function") return;
      el.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide }).finished?.catch(() => {});
    });
  };
  const order = items.map((i) => i.id).join("\u0000");
  useLayoutEffect(() => {
    if (before.current) settleSlots();
  }, [order]);

  const slotStep = () => {
    const a = nodes.current.get(items[0]?.id ?? "");
    const b = nodes.current.get(items[1]?.id ?? "");
    return a && b ? b.offsetLeft - a.offsetLeft : 44;
  };
  const onSlotPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    // A drag that ended without a click (touch) must not eat the next press.
    swallowClick.current = false;
    if (!reorder || e.button !== 0) return;
    drag.current = { id, pointerId: e.pointerId, x0: e.clientX, from: items.findIndex((i) => i.id === id), to: -1, moved: false, dx: 0 };
  };
  const onSlotPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const dx = e.clientX - d.x0;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setOpenGroup(null);
      hideHint();
      setDragging(d.id);
    }
    const step = slotStep() * (rtl ? -1 : 1);
    const n = items.length;
    const first = nodes.current.get(items[0]!.id);
    const last = nodes.current.get(items[n - 1]!.id);
    const self = nodes.current.get(d.id)!;
    // Keep the dragged slot within the dock.
    const lo = rtl ? last!.offsetLeft - self.offsetLeft : first!.offsetLeft - self.offsetLeft;
    const hi = rtl ? first!.offsetLeft - self.offsetLeft : last!.offsetLeft - self.offsetLeft;
    d.dx = Math.min(Math.max(dx, lo), hi);
    d.to = Math.min(Math.max(d.from + Math.round(d.dx / step), 0), n - 1);
    self.style.transform = `translateX(${d.dx}px)`;
    shifts.current.set(d.id, d.dx);
    items.forEach((it, i) => {
      if (it.id === d.id) return;
      const el = nodes.current.get(it.id);
      if (!el) return;
      const shift = d.to > d.from && i > d.from && i <= d.to ? -step : d.to < d.from && i < d.from && i >= d.to ? step : 0;
      shifts.current.set(it.id, shift);
      el.style.transform = shift ? `translateX(${shift}px)` : "";
    });
    // The tint rides with whatever holds the selection: under the hand at once, or gliding beside a neighbour that steps aside.
    const tint = holder ? nodes.current.get(holder) : undefined;
    if (tint && holder) placeIndicator({ x: tint.offsetLeft + (shifts.current.get(holder) ?? 0), y: tint.offsetTop, w: tint.offsetWidth, h: tint.offsetHeight }, tint === self);
  };
  const endDrag = (e: ReactPointerEvent<HTMLButtonElement>, cancel: boolean) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    swallowClick.current = true;
    setDragging(null);
    if (cancel || d.to < 0 || !commitMove(d.id, d.to)) {
      before.current = snapshot();
      settleSlots();
      placeTint(false);
    }
  };

  /* ── Keyboard ── */
  const focusBar = (id: string | undefined) => {
    if (!id) return;
    setStop(id);
    nodes.current.get(id)?.focus();
  };
  const onBarKeyDown = (e: KeyboardEvent<HTMLButtonElement>, item: ToolDockItem, index: number) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const n = items.length;
    if (e.altKey && reorder && (e.key === fwd || e.key === back)) {
      e.preventDefault();
      const to = Math.min(Math.max(index + (e.key === fwd ? 1 : -1), 0), n - 1);
      commitMove(item.id, to);
      return;
    }
    if (e.key === fwd || e.key === back) {
      e.preventDefault();
      focusBar(items[(index + (e.key === fwd ? 1 : -1) + n) % n]?.id);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      focusBar(items[e.key === "Home" ? 0 : n - 1]?.id);
    } else if (e.key === "ArrowUp" && item.items?.length && !item.disabled) {
      e.preventDefault();
      const m = shownMember(item, value, remembered);
      openTray(item.id);
      setTrayStop(m.id);
      requestAnimationFrame(() => members.current.get(m.id)?.focus());
    } else if (e.key === "Escape" && openGroup) {
      e.preventDefault();
      closeTray(true);
    }
  };
  const onTrayKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const group = trayItem;
    if (!group?.items) return;
    const list = group.items;
    const at = list.findIndex((m) => members.current.get(m.id) === document.activeElement);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const move = (to: number) => {
      const m = list[(to + list.length) % list.length];
      if (!m) return;
      setTrayStop(m.id);
      members.current.get(m.id)?.focus();
    };
    if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      e.preventDefault();
      move(at + 1);
    } else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      e.preventDefault();
      move(at - 1);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      move(e.key === "Home" ? 0 : list.length - 1);
    } else if (e.key === "Escape" || e.key === "ArrowDown") {
      e.preventDefault();
      closeTray(true);
    }
  };

  return (
    <div ref={root} className={cn("relative inline-flex max-w-full min-w-0 [filter:drop-shadow(0_10px_24px_rgb(0_0_0/0.12))_drop-shadow(0_1px_2px_rgb(0_0_0/0.06))] dark:[filter:drop-shadow(0_12px_28px_rgb(0_0_0/0.5))]", className)}>
      <MotionStyle />
      <div
        ref={bar}
        role="toolbar"
        aria-label={label}
        aria-orientation="horizontal"
        onPointerLeave={(e) => e.pointerType === "mouse" && hideHint()}
        // A dock that scrolls sideways would leave the tray and the label behind: fold them instead.
        onScroll={() => {
          if (openGroup) setOpenGroup(null);
          if (hintShown.current) hideHint();
        }}
        className="relative isolate flex max-w-full items-center gap-1 overflow-x-auto overscroll-x-contain rounded-[14px] border border-border bg-popover p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <span
          ref={tintRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-0 rounded-[10px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)] opacity-0 transition-opacity duration-(--su-dur-fast) dark:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_16%,transparent)]"
        />
        {items.map((item, index) => {
          const group = !!item.items?.length;
          const shown = group ? shownMember(item, value, remembered) : item;
          const selected = group ? item.id === holder : item.id === value;
          const open = openGroup === item.id;
          const name = group ? `${item.label}: ${nameOf(shown)}${selected ? ", selected" : ""}` : nameOf(item);
          return (
            <button
              key={item.id}
              ref={(n) => {
                if (n) nodes.current.set(item.id, n);
                else nodes.current.delete(item.id);
              }}
              type="button"
              aria-label={name}
              aria-pressed={group ? undefined : selected}
              aria-expanded={group ? open : undefined}
              aria-controls={group ? trayId : undefined}
              aria-disabled={item.disabled || undefined}
              tabIndex={tabStop === item.id ? 0 : -1}
              data-selected={selected ? "" : undefined}
              data-dragging={dragging === item.id ? "" : undefined}
              onKeyDown={(e) => onBarKeyDown(e, item, index)}
              onFocus={(e) => {
                setStop(item.id);
                if (isKeyboardFocus(e.currentTarget) && !openGroup) showHint(e.currentTarget, group ? { ...shown, label: `${item.label}: ${shown.label}` } : item, true);
              }}
              onBlur={onSlotBlur}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse" && !openGroup && !drag.current?.moved) showHint(e.currentTarget, group ? { ...shown, label: `${item.label}: ${shown.label}` } : item, false);
              }}
              onPointerDown={(e) => {
                pressingGroup.current = group ? item.id : null;
                onSlotPointerDown(e, item.id);
              }}
              onPointerMove={onSlotPointerMove}
              onPointerUp={(e) => endDrag(e, false)}
              onPointerCancel={(e) => endDrag(e, true)}
              onClick={() => {
                pressingGroup.current = null;
                if (swallowClick.current) {
                  swallowClick.current = false;
                  return;
                }
                if (item.disabled) return;
                if (group) {
                  if (shown.id !== value) choose(shown.id);
                  if (open) closeTray(false);
                  else {
                    openTray(item.id);
                    setTrayStop(shown.id);
                  }
                } else {
                  choose(item.id);
                  if (openGroup) setOpenGroup(null);
                }
              }}
              className={cn(SLOT, reorder ? "touch-pan-y" : "touch-manipulation", "z-[1] data-[selected]:text-foreground data-[dragging]:z-[4] data-[dragging]:cursor-grabbing data-[dragging]:bg-popover data-[dragging]:shadow-[0_0_0_1px_var(--border),0_6px_16px_-6px_rgb(0_0_0/0.3)]")}
            >
              {group ? (
                <>
                  <Glyph id={shown.id}>{shown.icon}</Glyph>
                  {/* A small corner mark says the slot holds more tools. */}
                  <svg aria-hidden="true" viewBox="0 0 6 6" className="absolute right-1.5 bottom-1.5 size-1.5 fill-current opacity-60">
                    <path d="M6 0v6H0z" />
                  </svg>
                </>
              ) : (
                <span aria-hidden="true" className="inline-flex size-5 [&>svg]:size-full">
                  {item.icon}
                </span>
              )}
              {item.badge !== undefined && <Badge count={item.badge} />}
            </button>
          );
        })}
      </div>

      {trayItem && (
        <div
          ref={tray}
          id={trayId}
          role="group"
          aria-label={trayItem.label}
          inert={!openGroup}
          data-open={openGroup ? "" : undefined}
          onKeyDown={onTrayKeyDown}
          onBlur={(e) => {
            const next = e.relatedTarget as Node | null;
            if (!next || !e.currentTarget.contains(next)) {
              hideHint();
              // Moving to the group's own slot is handled by its click (which toggles the tray).
              if (next !== nodes.current.get(trayItem.id) && pressingGroup.current !== trayItem.id) setOpenGroup(null);
            }
          }}
          onPointerLeave={(e) => e.pointerType === "mouse" && hideHint()}
          className={cn(
            "absolute bottom-[calc(100%-1px)] z-[2] flex origin-bottom gap-1 rounded-t-[14px] border border-b-0 border-border bg-popover p-1 pb-[5px]",
            "not-data-[attached]:mb-[7px] not-data-[attached]:rounded-[14px] not-data-[attached]:border-b not-data-[attached]:pb-1",
            "pointer-events-none translate-y-1.5 scale-[.94] opacity-0 transition-[translate,scale,opacity] duration-(--su-dur-fast) ease-(--su-ease-out)",
            "data-[open]:pointer-events-auto data-[open]:translate-y-0 data-[open]:scale-100 data-[open]:opacity-100 data-[open]:duration-(--su-dur-pop) data-[open]:ease-(--su-ease-pop)",
            "motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:transition-opacity motion-reduce:duration-(--su-dur-fast)",
          )}
        >
          {/* The curved joins where the tray meets the dock (only when attached). */}
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 -left-[9px] hidden size-2.5 bg-[radial-gradient(circle_at_0_0,transparent_9px,var(--border)_9px,var(--border)_10px,var(--popover)_10px)] [[data-attached]>&]:block" />
          <span aria-hidden="true" className="pointer-events-none absolute -right-[9px] bottom-0 hidden size-2.5 bg-[radial-gradient(circle_at_100%_0,transparent_9px,var(--border)_9px,var(--border)_10px,var(--popover)_10px)] [[data-attached]>&]:block" />
          {trayItem.items!.map((m, i) => {
            const selected = m.id === value;
            const stopId = trayStop && trayItem.items!.some((x) => x.id === trayStop) ? trayStop : (trayItem.items!.find((x) => x.id === value) ?? trayItem.items![0])?.id;
            return (
              <button
                key={m.id}
                ref={(n) => {
                  if (n) members.current.set(m.id, n);
                  else members.current.delete(m.id);
                }}
                type="button"
                aria-label={nameOf(m)}
                aria-pressed={selected}
                aria-disabled={m.disabled || undefined}
                tabIndex={stopId === m.id ? 0 : -1}
                data-selected={selected ? "" : undefined}
                style={{ animationDelay: `${i * 28}ms` }}
                onFocus={(e) => {
                  setTrayStop(m.id);
                  if (isKeyboardFocus(e.currentTarget)) showHint(e.currentTarget, m, true);
                }}
                onBlur={onSlotBlur}
                onPointerEnter={(e) => e.pointerType === "mouse" && showHint(e.currentTarget, m, false)}
                onClick={() => {
                  if (m.disabled) return;
                  setRemembered((r) => ({ ...r, [trayItem.id]: m.id }));
                  choose(m.id);
                  closeTray(true);
                }}
                className={cn(
                  SLOT,
                  "data-[selected]:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)] data-[selected]:text-foreground dark:data-[selected]:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_16%,transparent)]",
                  "[[data-open]_&]:animate-[su-tool-dock-rise_var(--su-dur-slow)_var(--su-ease-out)_backwards] motion-reduce:[[data-open]_&]:animate-none",
                )}
              >
                <span aria-hidden="true" className="inline-flex size-5 [&>svg]:size-full">
                  {m.icon}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div
        ref={hintEl}
        aria-hidden="true"
        data-on={hint ? "" : undefined}
        className="pointer-events-none absolute top-0 left-0 z-[5] flex w-max max-w-[min(15rem,calc(100vw-2rem))] items-center gap-1.5 rounded-[8px] bg-foreground px-2 py-1 text-[12px] leading-4 font-medium text-background opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) data-[on]:opacity-100"
      >
        <span className="min-w-0 text-balance">{hint?.text}</span>
        {hint?.shortcut && <kbd className="flex-none rounded-[4px] bg-[color-mix(in_srgb,var(--background)_18%,transparent)] px-1 font-sans text-[10.5px] leading-[16px] font-medium">{hint.shortcut}</kbd>}
      </div>
    </div>
  );
}

export default ToolDock;

"use client";
/** @registry name="swipe-actions" type="ui" title="Swipe Actions" description="A list whose rows reveal actions on a horizontal swipe, the way a mail inbox does: the row follows the finger or pointer with a rubber band past its last stop, a release or flick opens or closes it, and a long swipe commits the outermost action. Every row also has a More actions menu with the same actions, so keyboard and screen reader users never need the gesture." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/swipe-actions/swipe-actions.tsx via https://uiarc.dev/r/swipe-actions.json (fetched 2026-12-15).

/**
 * SwipeActions + SwipeActionsRow. A drag is read once it travels 8px: mostly vertical goes to the page (touch-action
 * pan-y), mostly horizontal takes the row (pointer capture). Past the actions' resting width the row resists (kit
 * rubberBand); with `fullSwipe` it can go on, and past the commit line (56% of the row, at least the actions plus 48px)
 * the outermost action stretches over the row (a light haptic tick on touch). Release uses kit decideRelease: open or
 * closed by distance or a flick from the last 80ms; a full swipe commits unless flicked back. The row springs home or
 * open carrying the release speed (SPRING.glide), so it can be caught mid-flight. Only one row stays open; a press
 * elsewhere or Escape puts it away, and a tap on an open row closes it instead of acting on what is under it.
 * Committing slides the row out in its direction and collapses it, then `onSelect` runs (at once with reduced motion);
 * `keepRow` actions spring home instead. If the list keeps the item, the row comes back. The menu is the accessible
 * path: the revealed buttons stay out of the tab order; after a menu action that removes the row, focus moves to the
 * next row's menu button. Rows added later (an undo) fold in.
 */

import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type MouseEvent, type PointerEvent, type ReactNode, type SetStateAction } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION, MotionStyle, SPRING, createSpring, decideRelease, prefersReducedMotion, releaseVelocity, rubberBand, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button, type ButtonProps } from "../button";
import { Dropdown, type DropdownItem } from "../dropdown";
import { Tooltip } from "../tooltip";

export interface SwipeAction {
  label: string;
  icon: ReactNode;
  /** Fill of the revealed action. Pair "danger" with a label that names the destructive result. Default "neutral". */
  tone?: "neutral" | "accent" | "danger";
  /** Runs for a full swipe, a tap on the revealed action, or the menu. Remove the item here unless `keepRow`. */
  onSelect: () => void;
  /** The row springs home after the action instead of leaving (Mark as unread, Pin). */
  keepRow?: boolean;
}

export interface SwipeActionsProps {
  /** Names the list. */
  label: string;
  children: ReactNode;
  className?: string;
}

export interface SwipeActionsRowProps {
  /** Names the row in its menu button, e.g. the message subject. */
  label: string;
  /** Actions under the left edge (revealed by swiping right), outermost first. */
  leading?: SwipeAction[];
  /** Actions under the right edge (revealed by swiping left), outermost last. */
  trailing?: SwipeAction[];
  /** A long swipe commits the outermost action without a tap. Default true. */
  fullSwipe?: boolean;
  children: ReactNode;
  className?: string;
}

type Side = "leading" | "trailing";
interface Group {
  openId: string | null;
  setOpenId: Dispatch<SetStateAction<string | null>>;
  rows: Map<string, HTMLElement>;
}
interface Drag {
  pointer: number;
  type: string;
  startX: number;
  startY: number;
  origin: number;
  locked: "x" | "y" | null;
  samples: { x: number; t: number }[];
}

/** Width of one action while a row rests open. */
const ACTION = 76;
/** Movement before a press is read as a swipe or handed to the page as a scroll. */
const SLOP = 8;
/** Release speed (px/ms) that counts as a flick. */
const FLICK = 0.9;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const sideOf = (v: number): Side | null => (v > 0 ? "leading" : v < 0 ? "trailing" : null);

const GroupContext = createContext<Group>({ openId: null, setOpenId: () => {}, rows: new Map() });

export function SwipeActions({ label, children, className }: SwipeActionsProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [rows] = useState(() => new Map<string, HTMLElement>());
  const list = useRef<HTMLUListElement>(null);
  // Marks the list as mounted, so rows that arrive later (an undo) fold in and the first rows do not.
  useEffect(() => {
    if (list.current) list.current.dataset.ready = "";
  }, []);
  useEffect(() => {
    if (!openId) return;
    const onDown = (e: globalThis.PointerEvent) => {
      const row = rows.get(openId);
      if (row && e.target instanceof Node && row.contains(e.target)) return;
      setOpenId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenId(null);
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [openId, rows]);
  const group = useMemo(() => ({ openId, setOpenId, rows }), [openId, rows]);
  return (
    <GroupContext.Provider value={group}>
      <MotionStyle />
      <div className={cn("overflow-hidden rounded-[14px] bg-card shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)] has-[ul:empty]:hidden", className)}>
        <ul ref={list} aria-label={label} tabIndex={-1} className="m-0 -mb-px list-none p-0 outline-none">
          {children}
        </ul>
      </div>
    </GroupContext.Provider>
  );
}

/** The row's menu trigger. Menu hands its ref and handlers here; the tooltip sits to the left, clear of the row's text. */
function MoreButton(props: ButtonProps) {
  return (
    <Tooltip content="More actions" side="left">
      <Button
        variant="ghost"
        size="sm"
        data-swipe-more=""
        className="flex-none"
        icon={
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <circle cx="3.5" cy="8" r="1.3" />
            <circle cx="8" cy="8" r="1.3" />
            <circle cx="12.5" cy="8" r="1.3" />
          </svg>
        }
        {...props}
      />
    </Tooltip>
  );
}

const LAYER: Record<NonNullable<SwipeAction["tone"]>, string> = {
  neutral: "bg-[color-mix(in_srgb,var(--foreground)_18%,var(--card))] text-foreground",
  accent: "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))]",
  danger: "bg-red-600 text-white dark:bg-red-500",
};

export function SwipeActionsRow({ label, leading = [], trailing = [], fullSwipe = true, children, className }: SwipeActionsRowProps) {
  const { openId, setOpenId, rows } = useContext(GroupContext);
  const id = useId();
  const rowRef = useRef<HTMLLIElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const width = useRef(0);
  const drag = useRef<Drag | null>(null);
  const armed = useRef(false);
  const covering = useRef<{ side: Side; index: number } | null>(null);
  const leaving = useRef(false);
  const swallowClick = useRef(false);
  const [phase, setPhase] = useState<"rest" | "leaving" | "gone">("rest");

  const actionsOf = (side: Side) => (side === "leading" ? leading : trailing);
  const openWidth = (side: Side) => actionsOf(side).length * ACTION;
  const outermost = (side: Side) => (side === "leading" ? 0 : trailing.length - 1);
  const canCommit = (side: Side) => fullSwipe && actionsOf(side).length > 0;
  const commitLine = (side: Side) => Math.max(openWidth(side) + 48, width.current * 0.56);

  const painter = useRef(() => {});
  const springs = useRef<{ xs: SpringHandle; cs: SpringHandle } | null>(null);
  /** Writes the row's offset and every action layer from the two springs' values. Transform and opacity only. */
  const paint = () => {
    const sp = springs.current;
    if (!sp) return;
    const x = sp.xs.value;
    const cover = sp.cs.value;
    if (contentRef.current) contentRef.current.style.transform = x ? `translate3d(${x}px,0,0)` : "";
    for (const side of ["leading", "trailing"] as const) {
      const list = actionsOf(side);
      const n = list.length;
      const d = side === "leading" ? 1 : -1;
      const revealed = Math.max(0, x * d);
      const share = revealed / Math.max(1, n);
      const c = covering.current?.side === side ? covering.current : null;
      const coverRank = c ? (side === "leading" ? n - 1 - c.index : c.index) : null;
      list.forEach((_, index) => {
        const layer = rowRef.current?.querySelector<HTMLElement>(`[data-layer="${side}-${index}"]`);
        if (!layer) return;
        const refs = { layer, glyph: layer.querySelector<HTMLElement>("[data-glyph]"), icon: layer.querySelector<HTMLElement>("[data-icon]"), text: layer.querySelector<HTMLElement>("[data-text]") };
        const rank = side === "leading" ? n - 1 - index : index;
        const base = ((n - rank) * revealed) / n;
        const inset = coverRank === rank ? base + cover * (revealed - base) : coverRank !== null && rank > coverRank ? base * (1 - cover) : base;
        refs.layer.style.transform = `translate3d(${d * inset}px,0,0)`;
        const own = (from: number, span: number) => clamp01((share - ACTION * from) / (ACTION * span));
        const mixCover = (v: number) => (coverRank === rank ? Math.max(v, cover) : coverRank === null ? v : v * (1 - cover));
        const iconOn = mixCover(own(0.25, 0.55));
        const textOn = mixCover(own(0.72, 0.24));
        const glyphX = -d * (coverRank === rank ? share / 2 + cover * (ACTION / 2 - share / 2) : share / 2);
        if (refs.glyph) refs.glyph.style.transform = `translate3d(${glyphX}px,0,0)`;
        if (refs.icon) {
          refs.icon.style.opacity = String(iconOn);
          refs.icon.style.transform = `scale(${0.6 + 0.4 * iconOn})`;
        }
        if (refs.text) refs.text.style.opacity = String(textOn);
      });
    }
  };

  // The row's offset (px) and how far the chosen action covers the row (0 to 1); both paint through the latest paint().
  useLayoutEffect(() => {
    painter.current = paint;
  });
  useLayoutEffect(() => {
    const s = {
      xs: createSpring(0, { config: SPRING.glide, onUpdate: () => painter.current() }),
      cs: createSpring(0, { config: SPRING.glide, onUpdate: () => painter.current() }),
    };
    springs.current = s;
    return () => {
      s.xs.stop();
      s.cs.stop();
    };
  }, []);
  // Handlers run after mount, when the springs exist.
  const xs = () => springs.current!.xs;
  const cs = () => springs.current!.cs;

  const stretch = (to: number) => cs().set(to);

  /** Springs the row to a stop, carrying the release speed (px/ms). */
  const settle = (target: number, velocity = 0) => {
    if (armed.current || (target !== 0 && cs().value !== 0)) stretch(0);
    armed.current = false;
    const from = xs().value;
    // Heading home, the spring may not carry the row past zero, or the opposite actions would flash.
    const toward = target === 0 && Math.sign(velocity) === -Math.sign(from);
    const v = (toward ? Math.sign(velocity) * Math.min(Math.abs(velocity), Math.abs(from) * 0.012) : velocity) * 1000;
    xs().set(target, { velocity: v });
    if (target === 0) {
      cs().jump(0);
      covering.current = null;
      setOpenId((cur) => (cur === id ? null : cur));
    } else setOpenId(id);
  };

  /** The chosen action stretches over the row while the row leaves in its direction; the list then closes the gap. */
  const commit = (side: Side, index: number, velocity = 0) => {
    const action = actionsOf(side)[index];
    if (!action || leaving.current) return;
    const d = side === "leading" ? 1 : -1;
    armed.current = false;
    covering.current = { side, index };
    if (action.keepRow) {
      stretch(1);
      action.onSelect();
      window.setTimeout(() => settle(0, velocity), prefersReducedMotion() ? 0 : MOTION.base);
      return;
    }
    leaving.current = true;
    setOpenId((cur) => (cur === id ? null : cur));
    if (prefersReducedMotion()) {
      finishLeave(action);
      return;
    }
    stretch(1);
    xs().set(d * (width.current + 2), { velocity: Math.sign(velocity) === d ? velocity * 1000 : undefined });
    window.setTimeout(() => setPhase("leaving"), MOTION.base);
    window.setTimeout(() => finishLeave(action), MOTION.base + MOTION.glide);
  };

  /** Hands focus on if it was in this row, runs the action, and brings the row back if the list kept the item. */
  const finishLeave = (action: SwipeAction) => {
    const row = rowRef.current;
    if (row?.contains(document.activeElement)) {
      const staying = (step: "nextElementSibling" | "previousElementSibling") => {
        let node = row[step];
        while (node instanceof HTMLElement && node.dataset.leaving !== undefined) node = node[step];
        return node;
      };
      const next = staying("nextElementSibling") ?? staying("previousElementSibling");
      (next?.querySelector<HTMLElement>("[data-swipe-more]") ?? row.parentElement)?.focus({ preventScroll: true });
    }
    setPhase("gone");
    action.onSelect();
    // A list that keeps the item gets its row back instead of an empty band.
    window.setTimeout(() => {
      if (!rowRef.current || !leaving.current) return;
      leaving.current = false;
      covering.current = null;
      setPhase("rest");
      xs().jump(0);
      cs().jump(0);
    }, 600);
  };

  const arm = (value: number, pointerType: string) => {
    const side = sideOf(value);
    if (!side) {
      if (armed.current) {
        armed.current = false;
        stretch(0);
      }
      return;
    }
    const line = commitLine(side);
    const next = canCommit(side) && Math.abs(value) > (armed.current ? line - 20 : line);
    if (next === armed.current) return;
    armed.current = next;
    if (next) {
      covering.current = { side, index: outermost(side) };
      if (pointerType === "touch") navigator.vibrate?.(8);
    }
    stretch(next ? 1 : 0);
  };

  /** The offset for a raw drag: free up to the last stop, then rubber-banded. */
  const constrain = (raw: number) => {
    const side = sideOf(raw);
    if (!side || actionsOf(side).length === 0) return side ? Math.sign(raw) * rubberBand(Math.abs(raw), 24) : 0;
    const limit = canCommit(side) ? width.current || 320 : openWidth(side);
    const dist = Math.abs(raw);
    return Math.sign(raw) * (dist <= limit ? dist : limit + rubberBand(dist - limit));
  };

  const release = (velocity: number) => {
    const value = xs().value;
    const side = sideOf(value);
    if (!side || actionsOf(side).length === 0) return settle(0, velocity);
    const d = side === "leading" ? 1 : -1;
    const outward = velocity * d;
    if (canCommit(side)) {
      const flungFull = decideRelease({ offset: value, velocity, size: width.current, threshold: 0.56, flickSpeed: FLICK, flickMin: (openWidth(side) + 16) / Math.max(1, width.current) }) === d;
      // A flick back toward home cancels an armed full swipe.
      if ((armed.current && outward > -FLICK) || (flungFull && Math.abs(value) > openWidth(side))) return commit(side, outermost(side), velocity);
    }
    const open = decideRelease({ offset: value, velocity, size: openWidth(side), threshold: 0.5 }) === d && outward > -FLICK / 2;
    settle(open ? d * openWidth(side) : 0, velocity);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    if (leaving.current || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    if ((e.target as HTMLElement).closest("[data-swipe-more]")) return;
    // Catch the row mid-flight: the next move retargets from wherever it is now.
    const at = xs().value;
    xs().jump(at);
    drag.current = { pointer: e.pointerId, type: e.pointerType, startX: e.clientX, startY: e.clientY, origin: at, locked: null, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const cur = drag.current;
    if (!cur || cur.pointer !== e.pointerId || cur.locked === "y") return;
    if (!cur.locked) {
      const dx = e.clientX - cur.startX;
      const dy = e.clientY - cur.startY;
      if (Math.hypot(dx, dy) < SLOP) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        cur.locked = "y";
        return;
      }
      // Measure from here, so crossing the slop never jumps the row.
      cur.locked = "x";
      cur.startX = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
      rowRef.current?.setAttribute("data-dragging", "");
      setOpenId(id);
    }
    const value = constrain(cur.origin + e.clientX - cur.startX);
    xs().jump(value);
    cur.samples.push({ x: e.clientX, t: e.timeStamp });
    if (cur.samples.length > 12) cur.samples.shift();
    arm(value, cur.type);
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const cur = drag.current;
    if (!cur || cur.pointer !== e.pointerId) return;
    drag.current = null;
    if (cur.locked === "x") {
      swallowClick.current = true;
      rowRef.current?.removeAttribute("data-dragging");
      cur.samples.push({ x: e.clientX, t: e.timeStamp });
      release(e.type === "pointercancel" ? 0 : releaseVelocity(cur.samples, e.timeStamp));
      return;
    }
    // A tap on an open row closes it instead of acting on what is underneath.
    if (cur.locked === null && Math.abs(xs().value) > 0.5) {
      swallowClick.current = true;
      settle(0);
    }
  };

  const onClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  // A row that arrives after the list is mounted (an undo) folds in; the first rows do not.
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (row?.parentElement?.dataset.ready !== undefined) row.dataset.entering = "";
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    rows.set(id, row);
    width.current = row.offsetWidth;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) width.current = entry.contentRect.width;
    });
    ro.observe(row);
    return () => {
      ro.disconnect();
      rows.delete(id);
      setOpenId((cur) => (cur === id ? null : cur));
    };
  }, [id, rows, setOpenId]);

  // Another row opened, or someone pressed outside: put this one away.
  const closeIfOther = useRef(() => {});
  useLayoutEffect(() => {
    closeIfOther.current = () => {
      if (openId !== id && !leaving.current && drag.current?.locked !== "x" && xs().value !== 0) settle(0);
    };
  });
  useEffect(() => {
    closeIfOther.current();
  }, [openId]);

  const menuItems: DropdownItem[] = [
    ...leading.map((a, i) => ({ id: `leading-${i}`, label: a.label, icon: a.icon, danger: a.tone === "danger" })),
    ...trailing.map((a, i) => ({ id: `trailing-${i}`, label: a.label, icon: a.icon, danger: a.tone === "danger" })),
  ];

  return (
    <li
      ref={rowRef}
      data-leaving={phase !== "rest" ? "" : undefined}
      data-exiting={phase !== "rest" ? "" : undefined}
      className={cn("su-m-row relative", phase === "gone" && "hidden", className)}
      style={{ "--su-swipe-action": `${ACTION}px` } as CSSProperties}
    >
      <div className="relative isolate overflow-hidden">
        {(["leading", "trailing"] as const).map((side) =>
          actionsOf(side).map((action, index) => {
            const n = actionsOf(side).length;
            const rank = side === "leading" ? n - 1 - index : index;
            const key = `${side}-${index}`;
            return (
              // The menu is the accessible path, so the revealed copy stays out of the tab order and the accessibility tree.
              <button
                key={key}
                data-layer={key}
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={() => commit(side, index)}
                className={cn("absolute inset-y-0 w-full cursor-pointer outline-none", side === "trailing" ? "left-full" : "right-full", LAYER[action.tone ?? "neutral"])}
                style={{ zIndex: rank + 1 }}
              >
                <span data-glyph="" className={cn("absolute inset-y-0 w-0", side === "trailing" ? "left-0" : "right-0")}>
                  <span className="absolute inset-y-0 left-[calc(var(--su-swipe-action)/-2)] flex w-(--su-swipe-action) flex-col items-center justify-center gap-1">
                    <span data-icon="" className="grid place-items-center opacity-0 [&_svg]:size-5">
                      {action.icon}
                    </span>
                    <span data-text="" className="text-[11.5px] leading-tight font-medium whitespace-nowrap opacity-0">
                      {action.label}
                    </span>
                  </span>
                </span>
              </button>
            );
          }),
        )}
        <div
          ref={contentRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClickCapture={onClickCapture}
          className={cn(
            "relative z-10 flex min-h-16 touch-pan-y items-center gap-2 bg-card py-3 ps-4 pe-2 select-none [-webkit-touch-callout:none]",
            "after:pointer-events-none after:absolute after:start-4 after:end-0 after:bottom-0 after:h-px after:bg-border",
            "pointer-fine:cursor-grab in-data-[dragging]:cursor-grabbing",
          )}
        >
          <div className="min-w-0 flex-1">{children}</div>
          {menuItems.length > 0 && (
            <Dropdown
              aria-label={`Actions for ${label}`}
              items={menuItems}
              align="end"
              onSelect={(item) => {
                const [side, i] = item.id.split("-") as [Side, string];
                commit(side, Number(i));
              }}
              trigger={<MoreButton aria-label={`More actions for ${label}`} />}
            />
          )}
        </div>
      </div>
    </li>
  );
}

export default SwipeActions;

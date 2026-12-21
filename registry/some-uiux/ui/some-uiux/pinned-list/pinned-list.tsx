"use client";
/** @registry name="pinned-list" type="ui" title="Pinned List" description="A list where pinning a row lifts it out of the flow and glides it up into a pinned group at the top, landing with a small settle, while the rows below close the gap. Unpinning sends it back to its place. One Tab stop with arrow keys, P to pin, a cap on how many can be pinned, and a polite announcement for each change." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/pinned-list/index.tsx @dae24ee. */

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion, useFlip } from "@/lib/some-uiux/motion";

export interface PinnedListItem {
  id: string;
  title: string;
  /** A second line under the title. */
  meta?: string;
  /** A small glyph before the title (decorative). */
  icon?: ReactNode;
}

export interface PinnedListProps {
  items: readonly PinnedListItem[];
  /** Pinned ids, in pin order (controlled). */
  pinned?: readonly string[];
  /** Pinned ids at first render (uncontrolled). */
  defaultPinned?: readonly string[];
  onPinnedChange?: (ids: string[]) => void;
  /** How many rows may be pinned at once. */
  maxPinned?: number;
  /** Accessible name of the list. */
  label?: string;
  /** Shown in the pinned group while nothing is pinned. */
  emptyText?: ReactNode;
  /** Replaces the default title, meta and icon inside a row. */
  renderItem?: (item: PinnedListItem, pinned: boolean) => ReactNode;
  /** Read each pin, unpin and refusal politely. Turn off when several lists share a page and you announce yourself. */
  announce?: boolean;
  className?: string;
}

const PinGlyph = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
    <path d="M10.2 2.2 13.8 5.8 11.6 7.2 9.4 11.4 4.6 6.6 8.8 4.4Z" />
    <path d="M7 9 2.6 13.4" fill="none" />
  </svg>
);

// A squash that stays at or under 1, so a landing row never pokes out of a scroller's clip.
const LAND: Keyframe[] = [
  { transform: "scale(1)", offset: 0 },
  { transform: "scale(0.985)", offset: 0.3 },
  { transform: "scale(0.997)", offset: 0.62 },
  { transform: "scale(1)", offset: 1 },
];

export function PinnedList({
  items,
  pinned: pinnedProp,
  defaultPinned = [],
  onPinnedChange,
  maxPinned = 5,
  label = "Pinnable items",
  emptyText = "Pin a row to keep it here.",
  renderItem,
  announce = true,
  className,
}: PinnedListProps) {
  const [own, setOwn] = useState<readonly string[]>(defaultPinned);
  const source = pinnedProp ?? own;
  const known = new Set(items.map((i) => i.id));
  const pinned = [...new Set(source)].filter((id) => known.has(id));
  const pinnedItems = pinned.map((id) => items.find((i) => i.id === id)!);
  const rest = items.filter((i) => !pinned.includes(i.id));
  const ordered = [...pinnedItems, ...rest];
  const full = pinned.length >= maxPinned;

  const [focusId, setFocusId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const refocus = useRef<string | null>(null);
  const land = useRef<string | null>(null);

  // The roving stop falls back to the first row when its row is gone.
  const active = focusId && ordered.some((i) => i.id === focusId) ? focusId : (ordered[0]?.id ?? null);

  useFlip(list);

  // A row that changes group is moved in the DOM, which drops focus: hand it back. Then play the landing squash.
  useLayoutEffect(() => {
    const id = refocus.current;
    refocus.current = null;
    if (id) rows.current.get(id)?.focus({ preventScroll: true });
    const hit = land.current;
    land.current = null;
    const el = hit ? rows.current.get(hit) : null;
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
    // Lands as the glide arrives.
    el.animate(LAND, { duration: 340, delay: MOTION.glide * 0.45, easing: EASE.out }).finished?.catch(() => {});
  });

  const say = (text: string) => {
    if (!announce) return;
    // A repeated sentence gets a trailing no-break space so it is read again.
    setMessage((m) => (m === text ? `${text}\u00a0` : text));
  };

  const toggle = (item: PinnedListItem) => {
    if (rows.current.get(item.id) === document.activeElement) refocus.current = item.id;
    setFocusId(item.id);
    let next: string[];
    if (pinned.includes(item.id)) {
      next = pinned.filter((id) => id !== item.id);
      say(`Unpinned ${item.title}. ${next.length} of ${maxPinned} pinned.`);
    } else if (full) {
      say(`${maxPinned} of ${maxPinned} pinned. Unpin one to pin ${item.title}.`);
      return;
    } else {
      next = [...pinned, item.id];
      land.current = item.id;
      say(`Pinned ${item.title}. ${next.length} of ${maxPinned} pinned.`);
    }
    if (pinnedProp === undefined) setOwn(next);
    onPinnedChange?.(next);
  };

  const move = (index: number) => {
    const n = ordered.length;
    if (!n) return;
    const item = ordered[((index % n) + n) % n]!;
    setFocusId(item.id);
    rows.current.get(item.id)?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, index: number, item: PinnedListItem) => {
    const k = e.key;
    if (k === "ArrowDown") move(index + 1);
    else if (k === "ArrowUp") move(index - 1);
    else if (k === "Home") move(0);
    else if (k === "End") move(ordered.length - 1);
    else if ((k === "p" || k === "P") && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) toggle(item);
    else return;
    e.preventDefault();
  };

  // Clear the last sentence after a while so a later, identical one is read again.
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const row = (item: PinnedListItem, index: number, isPinned: boolean) => {
    const blocked = !isPinned && full;
    return (
      <li key={item.id} data-su-flip={item.id} className={cn("relative list-none", isPinned && "z-[1]")}>
        <button
          ref={(el) => {
            if (el) rows.current.set(item.id, el);
            else rows.current.delete(item.id);
          }}
          type="button"
          tabIndex={active === item.id ? 0 : -1}
          aria-pressed={isPinned}
          aria-disabled={blocked || undefined}
          aria-label={`Pin ${item.title}`}
          onClick={() => toggle(item)}
          onKeyDown={(e) => onKey(e, index, item)}
          onFocus={() => setFocusId(item.id)}
          className={cn(
            "group/pin relative flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition-[background-color,border-color,box-shadow,opacity] duration-(--su-dur) ease-(--su-ease-out)",
            focusRing,
            isPinned ? "border-border bg-card shadow-[0_1px_3px_rgb(0_0_0/0.07)] dark:border-foreground/15 dark:bg-foreground/[0.06] dark:shadow-none" : "border-border/60 bg-transparent hover:border-border hover:bg-muted/40",
            blocked && "cursor-default opacity-60 hover:border-border/60 hover:bg-transparent",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-y-0 start-0 my-auto h-5 w-[3px] rounded-e-full bg-primary transition-[transform,opacity] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
              isPinned ? "scale-y-100 opacity-100" : "scale-y-[0.2] opacity-0",
            )}
          />
          <span className="min-w-0 flex-1">
            {renderItem ? (
              renderItem(item, isPinned)
            ) : (
              <span className="flex items-center gap-2.5">
                {item.icon ? (
                  <span aria-hidden="true" className={cn("grid size-4 flex-none place-items-center transition-colors duration-(--su-dur)", isPinned ? "text-foreground" : "text-muted-foreground")}>
                    {item.icon}
                  </span>
                ) : null}
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium leading-5 text-foreground">{item.title}</span>
                  {item.meta ? <span className="block truncate text-[12px] leading-4 text-muted-foreground">{item.meta}</span> : null}
                </span>
              </span>
            )}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "grid size-8 flex-none place-items-center rounded-full transition-colors duration-(--su-dur)",
              isPinned ? "text-foreground" : "text-muted-foreground group-hover/pin:bg-muted group-hover/pin:text-foreground",
              blocked && "group-hover/pin:bg-transparent group-hover/pin:text-muted-foreground",
            )}
          >
            <span className={cn("grid transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", isPinned && "-rotate-45")}>
              <PinGlyph on={isPinned} />
            </span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className={cn("flex flex-col", className)}>
      {/* One list, so a row that changes group is moved inside its parent and glides instead of being rebuilt. */}
      <ul ref={list} aria-label={label} className="flex flex-col gap-2 p-1">
        {pinnedItems.length === 0 ? (
          <li data-su-flip="su-pin-empty" className="list-none rounded-xl border border-dashed border-border px-3 py-3 text-[13px] text-muted-foreground">
            {emptyText}
          </li>
        ) : null}
        {pinnedItems.map((item, i) => row(item, i, true))}
        {pinnedItems.length > 0 && rest.length > 0 ? <li aria-hidden="true" data-su-flip="su-pin-rule" className="my-1 list-none border-t border-border" /> : null}
        {rest.map((item, i) => row(item, pinnedItems.length + i, false))}
      </ul>
      {announce ? (
        <span role="status" className="sr-only">
          {message}
        </span>
      ) : null}
    </div>
  );
}

export default PinnedList;

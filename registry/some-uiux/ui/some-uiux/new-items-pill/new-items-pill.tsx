"use client";
/** @registry name="new-items-pill" type="ui" title="New Items Pill" description="A “3 new” pill for a live feed that never yanks the reader: items that arrive while someone reads further down are added above without moving what they are looking at, a pill counts them, and pressing it glides back to the newest and focuses the list. Works for newest-first feeds (top) and logs that grow at the bottom." */
/* Adapted from ddoemonn/interior (MIT, © 2026 ozzy) components/interior/new-items-pill.tsx @c4ff60a. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, MotionStyle, Odometer, prefersReducedMotion, useMotionList } from "@/lib/some-uiux/motion";

/** Where the newest items appear: at the top of a newest-first feed, or at the bottom of a log. */
export type NewItemsAnchor = "top" | "bottom";

export interface UseNewItemsOptions {
  /**
   * How many items have arrived so far: the list length, or a running total when the list drops old items to stay
   * short (a list capped at 60 keeps its length while new items still arrive). A rise while the reader is away from
   * the anchor counts as unread.
   */
  count: number;
  anchor?: NewItemsAnchor;
  /** How close to the anchor edge, in px, still counts as reading the newest. Default 24. */
  threshold?: number;
  /** Where the list opens: at the newest (`"anchor"`, so a log opens at its tail) or at a scroll offset in px, such as a restored position. Read once on mount. Default "anchor". */
  startAt?: "anchor" | number;
}

export interface UseNewItems<T extends HTMLElement> {
  /** Spread on the scroll container (it needs a fixed height and overflow-y auto). Put the items in one wrapper inside it, so a row that changes height is noticed. */
  scrollProps: { ref: RefObject<T | null>; tabIndex: number; style: CSSProperties };
  /** Items that arrived while the reader was away from the anchor. */
  unread: number;
  /** True while the reader is at the anchor edge, where new items show as they come. */
  pinned: boolean;
  /** Glide to the newest, focus the list and clear the count. Returns how many items were unread. */
  jump: () => number;
}

/**
 * The scroll side of a live feed. At the anchor edge new items show as they come; away from it, the reader's place is
 * held exactly (the list grows on the far side of what they read) and the new items are counted instead.
 */
export function useNewItems<T extends HTMLElement = HTMLDivElement>({ count, anchor = "top", threshold = 24, startAt = "anchor" }: UseNewItemsOptions): UseNewItems<T> {
  const ref = useRef<T | null>(null);
  const start = useRef<"anchor" | number | null>(startAt);
  const pinnedRef = useRef(true);
  const prevCount = useRef(count);
  // The row at the top of the view and its offset from the box's top edge: what the reader is looking at. Rows that
  // come or go anywhere else (new ones above, old ones dropped off a capped list, a row that opens) leave it in place.
  const anchorRow = useRef<{ node: Element; top: number } | null>(null);
  // Distance from the scroll position to the bottom of the content: the fallback when that row itself is gone.
  const fromEnd = useRef(0);
  const jumping = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unreadRef = useRef(0);
  const [unread, setUnread] = useState(0);
  const [pinned, setPinned] = useState(true);

  const setPin = useCallback((next: boolean) => {
    if (next === pinnedRef.current) return;
    pinnedRef.current = next;
    setPinned(next);
    if (next) {
      unreadRef.current = 0;
      setUnread(0);
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (start.current !== null) {
      el.scrollTop = start.current === "anchor" ? (anchor === "bottom" ? el.scrollHeight : 0) : start.current;
      start.current = null;
    }
    const atAnchor = () => (anchor === "bottom" ? el.scrollHeight - el.scrollTop - el.clientHeight <= threshold : el.scrollTop <= threshold);
    const onScroll = () => {
      fromEnd.current = el.scrollHeight - el.scrollTop;
      remember(el);
      const at = atAnchor();
      // While a jump glides home, the passing positions do not count as reading away from the newest.
      if (jumping.current && !at) return;
      if (jumping.current) {
        clearTimeout(jumping.current);
        jumping.current = null;
      }
      setPin(at);
    };
    // Any input of the reader's own ends a jump early: their scroll wins.
    const cancelJump = () => {
      if (!jumping.current) return;
      clearTimeout(jumping.current);
      jumping.current = null;
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", cancelJump, { passive: true });
    el.addEventListener("touchstart", cancelJump, { passive: true });
    el.addEventListener("keydown", cancelJump);
    // Content that changes height (an entrance, an image, a row that opens) keeps the reader's place too.
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => hold(el));
    for (const child of Array.from(el.children)) ro?.observe(child);
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", cancelJump);
      el.removeEventListener("touchstart", cancelJump);
      el.removeEventListener("keydown", cancelJump);
      ro?.disconnect();
      clearTimeout(jumping.current ?? undefined);
    };
    // `hold` reads only refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, threshold, setPin]);

  /** Notes the first row whose bottom is below the box's top edge (a binary search: rows stack in order). */
  function remember(el: T) {
    const rows = el.children.length === 1 ? el.children[0]!.children : el.children;
    const edge = el.getBoundingClientRect().top;
    let lo = 0;
    let hi = rows.length - 1;
    let found: Element | null = null;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const row = rows[mid]!;
      if (row.getBoundingClientRect().bottom > edge) {
        found = row;
        hi = mid - 1;
      } else lo = mid + 1;
    }
    anchorRow.current = found ? { node: found, top: found.getBoundingClientRect().top - edge } : null;
  }

  function hold(el: T) {
    if (pinnedRef.current) {
      if (anchor === "bottom" && !jumping.current) el.scrollTop = el.scrollHeight;
    } else {
      const row = anchorRow.current;
      if (row && row.node.isConnected && el.contains(row.node)) {
        const drift = row.node.getBoundingClientRect().top - el.getBoundingClientRect().top - row.top;
        if (Math.abs(drift) >= 0.5) el.scrollTop += drift;
      } else if (anchor === "top") {
        const target = el.scrollHeight - fromEnd.current;
        if (Math.abs(target - el.scrollTop) >= 1) el.scrollTop = target;
      }
    }
    fromEnd.current = el.scrollHeight - el.scrollTop;
    remember(el);
  }

  useLayoutEffect(() => {
    const el = ref.current;
    const added = count - prevCount.current;
    prevCount.current = count;
    if (!el || added <= 0) return;
    hold(el);
    if (pinnedRef.current) return;
    unreadRef.current += added;
    setUnread(unreadRef.current);
    // `hold` reads only refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  const jump = useCallback(() => {
    const el = ref.current;
    const caught = unreadRef.current;
    if (!el) return caught;
    unreadRef.current = 0;
    setUnread(0);
    pinnedRef.current = true;
    setPinned(true);
    // The pill goes away under the pointer or focus: the list takes focus, so the next arrow key scrolls it.
    el.focus({ preventScroll: true });
    const reduced = prefersReducedMotion();
    el.scrollTo({ top: anchor === "bottom" ? el.scrollHeight : 0, behavior: reduced ? "auto" : "smooth" });
    if (!reduced) {
      clearTimeout(jumping.current ?? undefined);
      jumping.current = setTimeout(() => (jumping.current = null), 1200);
    }
    return caught;
  }, [anchor]);

  return { scrollProps: { ref, tabIndex: 0, style: { overflowAnchor: "none" } }, unread, pinned, jump };
}

export interface NewItemsPillProps {
  /** Unread items; the pill shows while it is above 0. */
  count: number;
  /** Usually `() => jump()` from useNewItems. */
  onJump: () => void;
  /** Which edge the pill sits on and points to. Match the hook's anchor. Default "top". */
  anchor?: NewItemsAnchor;
  /** The words after the number. Default "new item" / "new items". */
  noun?: (count: number) => string;
  /** Above this the pill reads "99+". Default 99. */
  max?: number;
  /** Read the count out (politely, after a short pause so a burst is one sentence). Default true. */
  announce?: boolean;
  className?: string;
}

const defaultNoun = (n: number) => (n === 1 ? "new item" : "new items");

/**
 * The pill itself. Place it inside a `relative` box that also holds the scroll container: it floats over the list's
 * anchor edge and leaves it alone otherwise.
 */
export function NewItemsPill({ count, onJump, anchor = "top", noun = defaultNoun, max = 99, announce = true, className }: NewItemsPillProps) {
  const rows = useMotionList(count > 0 ? [{ key: "pill", count }] : [], (r) => r.key, MOTION.fast);
  const row = rows[0];
  const shownCount = row ? row.item.count : 0;
  const button = useRef<HTMLButtonElement>(null);
  const [spoken, setSpoken] = useState("");

  const phrase = (n: number) => (n > max ? `${max}+ ${noun(n)}` : `${n} ${noun(n)}`);

  useEffect(() => {
    if (!announce) return;
    const t = setTimeout(() => setSpoken(count > 0 ? phrase(count) : ""), count > 0 ? 700 : 0);
    return () => clearTimeout(t);
    // `phrase` follows `max` and `noun`, which the reader cannot hear change on their own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, announce]);

  // The entrance: the pill drops in from its edge on the pop curve, once per appearance.
  const appeared = row && !row.exiting;
  useLayoutEffect(() => {
    const el = button.current;
    if (!appeared || !el || prefersReducedMotion() || typeof el.animate !== "function") return;
    const off = anchor === "bottom" ? 10 : -10;
    const a = el.animate([{ opacity: 0, transform: `translateY(${off}px) scale(0.94)` }, { opacity: 1, transform: "none" }], { duration: MOTION.pop, easing: EASE.pop });
    a.finished?.catch(() => {});
    return () => a.cancel();
  }, [appeared, anchor]);

  const number = shownCount > max ? `${max}+` : null;

  return (
    <div className={cn("pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3", anchor === "bottom" ? "bottom-3" : "top-3", className)}>
      <MotionStyle />
      {row && (
        <button
          ref={button}
          type="button"
          onClick={row.exiting ? undefined : onJump}
          tabIndex={row.exiting ? -1 : undefined}
          aria-hidden={row.exiting || undefined}
          aria-label={`${phrase(shownCount)}, show ${shownCount === 1 ? "it" : "them"}`}
          className={cn(
            "pointer-events-auto inline-flex h-8 select-none items-center gap-1.5 rounded-full border border-border bg-popover pl-2.5 pr-3 text-[12.5px] font-medium text-popover-foreground shadow-[0_6px_20px_-6px_rgb(0_0_0/0.25),0_1px_2px_rgb(0_0_0/0.06)] transition-[background-color,opacity,transform] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted active:scale-[0.97] motion-reduce:transition-none",
            focusRing,
            row.exiting && "pointer-events-none scale-[0.96] opacity-0",
          )}
          style={{ touchAction: "manipulation" }}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-3.5 text-[var(--su-accent,var(--primary))]", anchor === "bottom" && "rotate-180")}>
            <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
          </svg>
          <span aria-hidden="true" className="inline-flex items-baseline gap-1 tabular-nums">
            {number ?? <Odometer value={shownCount} />}
            <span>{noun(shownCount)}</span>
          </span>
        </button>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {spoken}
      </span>
    </div>
  );
}

export default NewItemsPill;

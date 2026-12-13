"use client";
/** @registry name="scroll-spy" type="ui" title="Scroll Spy" description="A table of contents that marks the section in view as you scroll a container or the page, scrolls to a section on click under a sticky header, and lights the last item at the end. Vertical or horizontal, with a sliding indicator." */
// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/scroll-spy.tsx @8385bba, with the end-of-scroll rule of keenthemes/reui (MIT, © 2025 Keenthemes Inc) registry-reui/bases/radix/reui/scrollspy.tsx @067aa0d.

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { fadeEdges, fadeMask, pickActive, revealDelta, scrollTarget } from "./scroll-spy-utils";

export { activationLine, fadeEdges, fadeMask, pickActive, revealDelta, scrollTarget, type SpyMetrics } from "./scroll-spy-utils";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** A section the spy may focus after a click gets tabindex -1; it must not draw a ring around the whole section. */
const STYLE = "[data-su-spy-target]:focus{outline:none}";

/** Keys that scroll the scroller: pressing one hands control back from a click to the reader. */
const SCROLL_KEYS: Record<string, true> = { ArrowUp: true, ArrowDown: true, PageUp: true, PageDown: true, Home: true, End: true, " ": true };

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type ScrollSpyContainer = RefObject<HTMLElement | null> | HTMLElement | null;

export interface UseScrollSpyOptions {
  /** The element that scrolls: a ref or an element. Leave out for the page (window). */
  container?: ScrollSpyContainer;
  /** Height of a sticky header over the top of the scroller, in px. Sections scroll in under it and count as read below it. Default 0. */
  offset?: number;
  /** Keep the URL hash on the active section (history.replaceState, no new history entries) and open at the section the hash names. Default false. */
  hash?: boolean;
  /** The active section changed: on scroll or on a click. */
  onActiveChange?: (id: string) => void;
}

/**
 * The section in view among `ids` (element ids inside the scroller), and a `scrollTo(id)` that scrolls one in under the
 * sticky header. For a nav of your own; `ScrollSpy` is this hook with a nav.
 */
export function useScrollSpy(ids: string[], { container, offset = 0, hash = false, onActiveChange }: UseScrollSpyOptions = {}) {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);
  const key = ids.join("\u0000");
  const onChange = useRef(onActiveChange);
  const scrollToRef = useRef<(id: string, focus?: boolean) => void>(() => {});
  // Survive re-subscribing (a new offset, container or id list): no repeated onActiveChange, and the hash is
  // followed once, not again every time the offset changes.
  const lastRef = useRef<string | null>(null);
  const hashRead = useRef(false);
  useIsoLayoutEffect(() => {
    onChange.current = onActiveChange;
  });

  useEffect(() => {
    const list = key ? key.split("\u0000") : [];
    const el = container && "current" in container ? container.current : (container ?? null);
    const target: HTMLElement | Window = el ?? window;
    const doc = document.documentElement;
    let raf = 0;
    // A click scrolls to its section and holds it active until the reader scrolls on their own.
    let lock: string | null = null;
    let settled = true;
    let settleTimer = 0;

    const metrics = () =>
      el
        ? { top: el.getBoundingClientRect().top + el.clientTop, scrollTop: el.scrollTop, viewport: el.clientHeight, maxScroll: el.scrollHeight - el.clientHeight }
        : { top: 0, scrollTop: window.scrollY, viewport: doc.clientHeight, maxScroll: doc.scrollHeight - doc.clientHeight };
    const sections = () => {
      const out: { id: string; node: HTMLElement }[] = [];
      for (const id of list) {
        const node = document.getElementById(id);
        if (node && (!el || el.contains(node))) out.push({ id, node });
      }
      return out;
    };
    const commit = (id: string) => {
      if (id === lastRef.current) return;
      lastRef.current = id;
      setActive(id);
      onChange.current?.(id);
      if (hash) window.history.replaceState(window.history.state, "", `#${encodeURIComponent(id)}`);
    };
    const compute = () => {
      raf = 0;
      if (lock) return;
      const secs = sections();
      if (!secs.length) return;
      const m = metrics();
      const i = pickActive(
        secs.map((s) => s.node.getBoundingClientRect().top - m.top),
        { scrollTop: m.scrollTop, maxScroll: m.maxScroll, viewport: m.viewport, offset },
      );
      const hit = secs[i];
      if (hit) commit(hit.id);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(compute);
    };
    const settleSoon = () => {
      settled = false;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        settled = true;
      }, 150);
    };
    const release = () => {
      if (!lock) return;
      lock = null;
      schedule();
    };

    const onScroll = () => {
      // The scroll a click started keeps going: wait until it rests. Any scroll after that is the reader's.
      if (lock) {
        if (settled) release();
        else settleSoon();
        return;
      }
      schedule();
    };
    const onKey = (e: KeyboardEvent) => {
      if (SCROLL_KEYS[e.key]) release();
    };

    scrollToRef.current = (id, focus = true) => {
      const node = sections().find((s) => s.id === id)?.node;
      if (!node) return;
      const m = metrics();
      const top = scrollTarget(node.getBoundingClientRect().top - m.top + m.scrollTop, offset, m.maxScroll);
      lock = id;
      settleSoon();
      target.scrollTo({ top, behavior: reduced() ? "auto" : "smooth" });
      commit(id);
      if (focus) {
        // Like following a link: the next Tab continues from the section, not from the nav.
        if (!node.hasAttribute("tabindex") && !node.matches("a[href],button,input,select,textarea,[contenteditable]")) {
          node.setAttribute("tabindex", "-1");
          node.setAttribute("data-su-spy-target", "");
        }
        node.focus({ preventScroll: true });
      }
    };

    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(schedule, { root: el, rootMargin: `${-offset}px 0px 0px 0px`, threshold: [0, 0.25, 0.5, 0.75, 1] });
    for (const s of sections()) io?.observe(s.node);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    ro?.observe(el ?? doc);
    target.addEventListener("scroll", onScroll, { passive: true });
    target.addEventListener("wheel", release, { passive: true });
    target.addEventListener("touchstart", release, { passive: true });
    target.addEventListener("keydown", onKey as EventListener);
    // A drag on the scroller's own scrollbar.
    el?.addEventListener("pointerdown", release);

    let fromHash = "";
    if (hash && !hashRead.current) {
      hashRead.current = true;
      try {
        fromHash = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        // A malformed escape in the URL: ignore the hash.
      }
    }
    if (fromHash && list.includes(fromHash)) {
      const m = metrics();
      const node = document.getElementById(fromHash);
      if (node) {
        lock = fromHash;
        settleSoon();
        target.scrollTo({ top: scrollTarget(node.getBoundingClientRect().top - m.top + m.scrollTop, offset, m.maxScroll), behavior: "auto" });
        commit(fromHash);
      }
    } else schedule();

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
      io?.disconnect();
      ro?.disconnect();
      target.removeEventListener("scroll", onScroll);
      target.removeEventListener("wheel", release);
      target.removeEventListener("touchstart", release);
      target.removeEventListener("keydown", onKey as EventListener);
      el?.removeEventListener("pointerdown", release);
      scrollToRef.current = () => {};
    };
  }, [key, container, offset, hash]);

  const scrollTo = useCallback((id: string, focus?: boolean) => scrollToRef.current(id, focus), []);
  return { active: active !== null && ids.includes(active) ? active : (ids[0] ?? null), scrollTo };
}

export interface ScrollSpyItem {
  /** The id of the section element in the scroller. */
  id: string;
  label: ReactNode;
  /** Nesting depth, 1 to 3: deeper items are indented (vertical only). Default 1. */
  level?: number;
}

export interface ScrollSpyProps extends UseScrollSpyOptions {
  items: ScrollSpyItem[];
  /** "vertical" (default): a list beside the content, like a table of contents. "horizontal": a bar of tabs above it that scrolls sideways when it does not fit. */
  orientation?: "vertical" | "horizontal";
  /** Name of the nav for screen readers when there is no `title`. Default "On this page". */
  label?: string;
  /** A small heading above a vertical list; it also names the nav. */
  title?: ReactNode;
  /** Cap the height of a vertical list (px or any CSS length): it scrolls inside and keeps the active item in view. */
  maxHeight?: number | string;
  className?: string;
}

type Bar = { x: number; y: number; w: number; h: number; instant: boolean };

/**
 * Scroll Spy: a nav of links to the sections of a scroller (or the page). The link of the section in view gets
 * aria-current="location" and a sliding bar; a click scrolls its section in under the sticky header (instantly with
 * reduced motion) and moves focus there. The end of the scroll always lights the last item.
 */
export function ScrollSpy({ items, orientation = "vertical", label = "On this page", title, maxHeight, className, ...options }: ScrollSpyProps) {
  const ids = items.map((i) => i.id);
  const { active, scrollTo } = useScrollSpy(ids, options);
  const horizontal = orientation === "horizontal";
  const titleId = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState<Bar | null>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const [rtl, setRtl] = useState(false);

  const activeLink = () => (active ? (listRef.current?.querySelector<HTMLElement>(`[data-spy-id="${CSS.escape(active)}"]`) ?? null) : null);

  const measure = useCallback(() => {
    const a = activeLink();
    if (a) {
      const next = horizontal
        ? (() => {
            const inset = Math.min(8, a.offsetWidth / 4);
            return { x: a.offsetLeft + inset, y: a.offsetTop + a.offsetHeight - 2, w: a.offsetWidth - 2 * inset, h: 2 };
          })()
        : (() => {
            const inset = Math.min(4, a.offsetHeight / 4);
            return { x: 0, y: a.offsetTop + inset, w: 2, h: a.offsetHeight - 2 * inset };
          })();
      setBar((p) => (p && p.x === next.x && p.y === next.y && p.w === next.w && p.h === next.h ? p : { ...next, instant: !p }));
    } else setBar(null);
    const v = viewport.current;
    if (v) {
      // Right to left, scrollLeft runs from 0 down to negative values.
      const e = horizontal ? fadeEdges(Math.abs(v.scrollLeft), v.clientWidth, v.scrollWidth) : fadeEdges(v.scrollTop, v.clientHeight, v.scrollHeight);
      const r = horizontal && getComputedStyle(v).direction === "rtl";
      setRtl((p) => (p === r ? p : r));
      setEdges((p) => (p.start === e.start && p.end === e.end ? p : e));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, horizontal]);

  useIsoLayoutEffect(() => {
    measure();
  }, [measure, items]);

  // Wrapped labels, web fonts and a resized nav move the links.
  useIsoLayoutEffect(() => {
    const l = listRef.current;
    if (!l || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(l);
    if (viewport.current) ro.observe(viewport.current);
    return () => ro.disconnect();
  }, [measure]);

  // Keep the active link in view when the nav itself scrolls (a horizontal bar, or a capped vertical list). The nav only, never the page.
  useIsoLayoutEffect(() => {
    const v = viewport.current;
    const a = activeLink();
    if (!v || !a) return;
    if (horizontal ? v.scrollWidth <= v.clientWidth : v.scrollHeight <= v.clientHeight) return;
    const ar = a.getBoundingClientRect();
    const vr = v.getBoundingClientRect();
    const d = horizontal ? revealDelta(ar.left, ar.right, vr.left, vr.right) : revealDelta(ar.top, ar.bottom, vr.top, vr.bottom);
    if (d) v.scrollBy({ [horizontal ? "left" : "top"]: d, behavior: reduced() ? "auto" : "smooth" });
  }, [active, horizontal]);

  const onLink = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    // Ctrl, Cmd, Shift or a middle click: the browser's (open the anchor in a new tab or window).
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    scrollTo(id);
  };

  if (items.length === 0) return null;

  const barStyle: CSSProperties | undefined = bar
    ? { transform: horizontal ? `translate(${bar.x}px, ${bar.y}px) scaleX(${bar.w})` : `translate(${bar.x}px, ${bar.y}px) scaleY(${bar.h})` }
    : undefined;
  const mask = fadeMask(edges, horizontal ? (rtl ? "left" : "right") : "bottom");

  return (
    <nav aria-label={title ? undefined : label} aria-labelledby={title ? titleId : undefined} data-orientation={orientation} className={cn("min-w-0", horizontal ? "w-full" : "flex flex-col", className)}>
      <style href="su-scroll-spy" precedence="default">
        {STYLE}
      </style>
      {title && (
        <p id={titleId} className="mb-2 text-[12.5px] font-medium text-foreground">
          {title}
        </p>
      )}
      <div
        ref={viewport}
        onScroll={measure}
        style={{ maxHeight: horizontal ? undefined : maxHeight, maskImage: mask, WebkitMaskImage: mask }}
        className={cn(
          "min-h-0 min-w-0",
          horizontal ? "overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : maxHeight !== undefined && "overflow-y-auto overscroll-contain [scrollbar-width:thin]",
        )}
      >
        {/* The indicator sits beside the list, not in it: a <ul> may only hold <li>s. Links measure against this wrapper. */}
        <div className={cn("relative", horizontal ? "w-max min-w-full" : "border-s border-border")}>
          <span
            aria-hidden="true"
            style={barStyle}
            className={cn(
              "pointer-events-none absolute top-0 rounded-none bg-foreground will-change-transform",
              // Vertical: on the line at the list's start edge (left, or right in RTL), covering it.
              horizontal ? "left-0 h-0.5 w-px origin-top-left" : "-start-px h-px w-0.5 origin-top",
              bar ? "opacity-100" : "opacity-0",
              !bar?.instant && "transition-[transform,opacity] duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none",
            )}
          />
          <ul ref={listRef} className={cn("m-0 list-none p-0", horizontal ? "flex min-w-full gap-0.5 shadow-[inset_0_-1px_0_var(--border)]" : "flex flex-col")}>
            {items.map((item) => {
              const current = item.id === active;
              const level = Math.min(3, Math.max(1, item.level ?? 1));
              return (
                <li key={item.id} className={cn("flex", horizontal && "flex-none")}>
                  <a
                    href={`#${item.id}`}
                    data-spy-id={item.id}
                    aria-current={current ? "location" : undefined}
                    onClick={(e) => onLink(e, item.id)}
                    style={horizontal ? undefined : { paddingInlineStart: 12 + (level - 1) * 12 }}
                    className={cn(
                      "min-w-0 flex-1 rounded-[6px] no-underline transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                      "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      horizontal ? "inline-flex h-9 items-center px-3 text-[13px] font-medium whitespace-nowrap" : "block py-1.5 pr-2 text-[13px] leading-[18px] [overflow-wrap:anywhere]",
                      current ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </nav>
  );
}

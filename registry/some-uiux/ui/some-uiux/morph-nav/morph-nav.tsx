"use client";
/** @registry name="morph-nav" type="ui" title="Morph Nav" description="A site navigation bar drawn as one continuous surface: a highlight glides between the items, a section with links grows the bar into its panel and springs to each panel's size as neighbours slide in from the side, and search grows out of the bar itself. A compact state for scrolled pages, one menu below a container width, a brand button and one primary action." */

/**
 * MorphNav: a site header bar for landing and product pages, drawn as a single surface. The bar holds the brand, the
 * sections, a search button and a call to action. A section with links (or an aside) opens its panel by growing the
 * same surface downward: its size follows a spring that overshoots slightly on the way out and settles flat on the
 * way back, and stepping to an adjacent section brings its panel in from the side it sits on as the old one exits.
 * Search swaps the bar for a combobox in the same surface (the bar fades and blurs away). `compact` tightens the bar;
 * below `collapseBelow` px of its own width, or whenever the sections do not fit, they fold into one menu.
 *
 * Mouse hover opens a panel after a 60ms rest and leaving the surface closes it after 180ms; touch and pen open on tap.
 * Keyboard: Left and Right walk the sections (wrapping; an open panel follows), Home and End, Down, Enter or Space open
 * a panel and focus its first link, Up and Down walk the panel, Escape closes and returns focus, and focus leaving the
 * nav closes everything. The surface size is written straight to the element from a spring, never through React
 * state. Reduced motion: every change lands at once and only short fades remain.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type HTMLAttributes, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, isSettled, prefersReducedMotion, stepSpring, useIndicator, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";

export interface MorphNavLink {
  label: string;
  description?: string;
  icon?: ReactNode;
  /** A link; without it the entry is a button that only calls onNavigate. */
  href?: string;
}

export interface MorphNavItem {
  /** Unique key, matched by `current`. */
  value: string;
  label: string;
  /** A plain item: a link in the bar. Ignored when the item has links or an aside. */
  href?: string;
  /** Destinations in this section's panel. */
  links?: MorphNavLink[];
  /** Link columns in the panel. Default: 2 with more than three links, else 1. */
  columns?: 1 | 2;
  /** A card beside the links (a launch, a story). A click on a link or button inside closes the panel. */
  aside?: ReactNode;
  /** A quiet row under the links. A click on a link or button inside closes the panel. */
  footer?: ReactNode;
}

export interface MorphNavSearchEntry {
  label: string;
  description?: string;
  /** Shown at the end of the row, e.g. the section it lives in. */
  group?: string;
  icon?: ReactNode;
  href?: string;
  /** Extra words that should find this entry. */
  keywords?: string;
}

export interface MorphNavDestination {
  label: string;
  href?: string;
  /** The section value of a bar item or panel link, or the group of a search entry. */
  section?: string;
}

export interface MorphNavAction {
  label: string;
  /** Runs on press, with or without a link. */
  onClick?: () => void;
  /** Renders it as a link. */
  href?: string;
  /** A small glyph before the label. */
  icon?: ReactNode;
}

export interface MorphNavProps {
  items: MorphNavItem[];
  /** The brand button at the start. Its name is hidden (still its accessible name) when compact or collapsed. */
  brand?: { name: string; mark: ReactNode; href?: string };
  /** A single call to action pinned after search, e.g. "Book a demo". */
  action?: MorphNavAction;
  /** Search entries. Leave it out to hide search. */
  search?: { items: MorphNavSearchEntry[]; placeholder?: string; label?: string };
  /** The section the visitor is in now, by its value: it gets a dot and aria-current. */
  current?: string;
  /** A tighter bar, e.g. once the page scrolls. */
  compact?: boolean;
  /** Below this width of its own (px) the items fold into one menu. They also fold whenever they do not fit. */
  collapseBelow?: number;
  /** Label of the folded menu. */
  menuLabel?: string;
  /** Every destination: panel links, plain items, search results and the brand. Call event.preventDefault() to route on the client. */
  onNavigate?: (destination: MorphNavDestination, event: ReactMouseEvent<HTMLElement>) => void;
  /** Accessible name of the nav landmark. */
  label?: string;
  className?: string;
}

/* ── Search ranking ── */

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Suggested entries (the first five) for an empty query; otherwise up to `max` matches, label matches first. */
export function rankMorphNavSearch(entries: MorphNavSearchEntry[], query: string, max = 6): MorphNavSearchEntry[] {
  const q = fold(query.trim());
  if (!q) return entries.slice(0, 5);
  const words = q.split(/\s+/);
  const scored: { e: MorphNavSearchEntry; s: number; i: number }[] = [];
  entries.forEach((e, i) => {
    const label = fold(e.label);
    const hay = `${label} ${fold([e.description, e.keywords, e.group].filter(Boolean).join(" "))}`;
    if (!words.every((w) => hay.includes(w))) return;
    const s = label.startsWith(q) ? 4 : label.split(/[\s/-]+/).some((w) => w.startsWith(q)) ? 3 : label.includes(q) ? 2 : 1;
    scored.push({ e, s, i });
  });
  return scored
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, max)
    .map((x) => x.e);
}

/* ── Surface size spring ── */

/** Grows with a little bounce (damping ratio 0.75), shrinks without one (about 1.05). */
const GROW: SpringConfig = { stiffness: 400, damping: 30 };
const SHRINK: SpringConfig = { stiffness: 400, damping: 42 };

interface SizeDriver {
  set(w: number, h: number, instant?: boolean): void;
  stop(): void;
}

/** Width and height on one frame loop, each picking the grow or shrink spring by its direction. */
function createSizeDriver(paint: (w: number, h: number) => void): SizeDriver {
  let w: SpringState = { x: 0, v: 0 };
  let h: SpringState = { x: 0, v: 0 };
  let tw = 0;
  let th = 0;
  let cw = SHRINK;
  let ch = SHRINK;
  let raf = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = now - last;
    last = now;
    w = stepSpring(w, tw, dt, cw);
    h = stepSpring(h, th, dt, ch);
    if (isSettled(w, tw, cw) && isSettled(h, th, ch)) {
      raf = 0;
      w = { x: tw, v: 0 };
      h = { x: th, v: 0 };
      paint(tw, th);
      return;
    }
    paint(w.x, h.x);
    raf = requestAnimationFrame(tick);
  };
  return {
    set(nw, nh, instant) {
      if (instant || prefersReducedMotion()) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        tw = nw;
        th = nh;
        w = { x: nw, v: 0 };
        h = { x: nh, v: 0 };
        paint(nw, nh);
        return;
      }
      if (nw !== tw) cw = nw > w.x ? GROW : SHRINK;
      if (nh !== th) ch = nh > h.x ? GROW : SHRINK;
      tw = nw;
      th = nh;
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

/* ── Panes (panel content entering and leaving) ── */

type PaneMotion = "first" | "from-left" | "from-right" | "to-left" | "to-right" | "close";

function paneAnimation(motion: PaneMotion, reduced: boolean): { frames: Keyframe[]; duration: number; delay: number } {
  const leaving = motion === "to-left" || motion === "to-right" || motion === "close";
  if (reduced) return { frames: leaving ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], duration: leaving ? 100 : 140, delay: 0 };
  switch (motion) {
    case "first":
      return { frames: [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], duration: 240, delay: 40 };
    case "from-right":
    case "from-left":
      return { frames: [{ opacity: 0, transform: `translateX(${motion === "from-right" ? 28 : -28}px)` }, { opacity: 1, transform: "none" }], duration: 300, delay: 0 };
    case "to-left":
    case "to-right":
      return { frames: [{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${motion === "to-left" ? -28 : 28}px)` }], duration: 180, delay: 0 };
    default:
      return { frames: [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-4px)" }], duration: 120, delay: 0 };
  }
}

/** One panel's content. It plays its entrance (or exit) once on mount; an exit calls onGone when done. */
function Pane({ motion, onGone, paneRef, className, style, children, ...rest }: { motion: PaneMotion; onGone?: () => void; paneRef?: (el: HTMLDivElement | null) => void; className?: string; style?: CSSProperties; children: ReactNode } & Omit<HTMLAttributes<HTMLDivElement>, "style" | "className" | "children">) {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") {
      onGone?.();
      return;
    }
    const { frames, duration, delay } = paneAnimation(motion, prefersReducedMotion());
    const a = el.animate(frames, { duration, delay, easing: EASE.out, fill: onGone ? "forwards" : "backwards" });
    if (onGone) a.onfinish = () => onGone();
    a.finished?.catch(() => {});
    return () => a.cancel();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- plays once per mount; a pane is remounted for each change
  return (
    <div
      {...rest}
      ref={(el) => {
        ref.current = el;
        paneRef?.(el);
      }}
      className={className}
      style={style}
    >
      {children}
    </div>
  );
}

/* ── Glyphs ── */

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("flex-none opacity-60 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}>
    <path d="M3 4.5 6 7.5 9 4.5" />
  </svg>
);

const SearchGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className={className}>
    <circle cx="7.25" cy="7.25" r="4.5" />
    <path d="m10.5 10.5 3 3" />
  </svg>
);

const CloseGlyph = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="m4 4 8 8M12 4l-8 8" />
  </svg>
);

const EnterGlyph = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12.5 3.5v4a2 2 0 0 1-2 2h-7M6 7 3.5 9.5 6 12" />
  </svg>
);

/* ── MorphNav ── */

const MENU = "\u0000menu";
const HOVER_OPEN_MS = 60;
const HOVER_CLOSE_MS = 180;
const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])";

const hasPanel = (it: MorphNavItem) => !!(it.links?.length || it.aside);

export function MorphNav({ items, brand, action, search, current, compact = false, collapseBelow = 720, menuLabel = "Menu", onNavigate, label = "Main", className }: MorphNavProps) {
  const uid = useId();
  const navRef = useRef<HTMLElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const panelEl = useRef<HTMLDivElement | null>(null);
  const driver = useRef<SizeDriver | null>(null);
  const placed = useRef(false);
  const refitRef = useRef<() => void>(() => {});
  const pendingFocus = useRef<(() => HTMLElement | null | undefined) | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const openedAt = useRef(0);
  const lastPointer = useRef("mouse");
  const hoverEl = useRef<HTMLElement | null>(null);
  const { ref: hlRef, place: placeHl } = useIndicator<HTMLSpanElement>();
  const hlWrap = useRef<HTMLSpanElement>(null);
  const hlShown = useRef(false);

  const [size, setSize] = useState<{ nav: number; need: number } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const openRef = useRef<string | null>(null);
  const [enter, setEnter] = useState<PaneMotion>("first");
  const [leaving, setLeaving] = useState<{ value: string; motion: PaneMotion } | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const collapsed = !!size && (size.nav < collapseBelow || size.need > size.nav);
  const navW = size?.nav ?? 0;
  const order = collapsed ? [MENU] : items.map((it) => it.value);
  const openValid = open && order.includes(open) && (open === MENU || items.some((it) => it.value === open && hasPanel(it))) ? open : null;
  const results = search ? rankMorphNavSearch(search.items, query) : [];
  const activeIndex = results.length ? Math.min(active, results.length - 1) : -1;

  const ids = {
    trigger: (v: string) => `${uid}-t-${order.indexOf(v)}`,
    panel: (v: string) => `${uid}-p-${order.indexOf(v)}`,
    list: `${uid}-results`,
    head: `${uid}-results-head`,
    option: (i: number) => `${uid}-o-${i}`,
  };

  /* Opening, switching and closing panels. The previous panel stays mounted while it plays its exit. */
  const go = (next: string | null) => {
    const prev = openRef.current && order.includes(openRef.current) ? openRef.current : null;
    openRef.current = next;
    if (prev === next) return;
    if (prev && next) {
      const forward = order.indexOf(next) > order.indexOf(prev);
      setLeaving({ value: prev, motion: forward ? "to-left" : "to-right" });
      setEnter(forward ? "from-right" : "from-left");
    } else if (prev) {
      setLeaving({ value: prev, motion: "close" });
    } else {
      setLeaving(null);
      setEnter("first");
    }
    setOpen(next);
  };

  const tops = () => [...(listRef.current?.querySelectorAll<HTMLElement>("[data-su-top]") ?? [])];
  const triggerOf = (v: string | null) => (v ? tops()[order.indexOf(v)] : undefined);
  const panelFocusables = () => [...(panelEl.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];

  /* Highlight: follows the hovered item, the keyboard-focused item, or rests on the open trigger. */
  const showHl = (el: HTMLElement | null | undefined) => {
    const wrap = hlWrap.current;
    if (!wrap) return;
    if (!el) {
      wrap.style.opacity = "0";
      hlShown.current = false;
      return;
    }
    placeHl({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }, !hlShown.current);
    wrap.style.opacity = "1";
    hlShown.current = true;
  };
  // Blur runs before the next focus: re-rest on the next frame so a move between items glides instead of hiding.
  const restHlLater = () => requestAnimationFrame(() => restHl());
  const restHl = () => {
    const focused = document.activeElement as HTMLElement | null;
    const keyboard = focused && tops().includes(focused) && focused.matches(":focus-visible") ? focused : null;
    showHl(hoverEl.current ?? triggerOf(openRef.current) ?? keyboard);
  };

  const closeSearch = (restore: boolean) => {
    setSearching(false);
    setQuery("");
    setActive(0);
    if (restore) pendingFocus.current = () => searchButtonRef.current;
  };
  const openSearch = () => {
    clearTimeout(hoverTimer.current);
    go(null);
    setSearching(true);
    pendingFocus.current = () => inputRef.current;
  };
  const closeAll = () => {
    clearTimeout(hoverTimer.current);
    go(null);
    if (searching) closeSearch(false);
  };

  /* Size the surface: the bar, the bar and the open panel, or the search pane; never wider than the nav. */
  const refit = () => {
    const nav = navRef.current;
    const bar = barRef.current;
    const surface = surfaceRef.current;
    if (!nav || !bar || !surface) return;
    driver.current ??= createSizeDriver((w, h) => {
      const s = surfaceRef.current;
      if (!s) return;
      s.style.width = `${w}px`;
      s.style.height = `${h}px`;
    });
    const room = nav.clientWidth;
    const barH = bar.offsetHeight;
    let w = bar.offsetWidth;
    let h = barH;
    const s = searchRef.current;
    const p = panelEl.current;
    if (searching && s) {
      w = s.offsetWidth;
      h = s.offsetHeight;
    } else if (openValid && p) {
      w = Math.max(w, p.offsetWidth);
      h = barH + p.offsetHeight;
    }
    nav.style.height = `${barH}px`;
    surface.style.setProperty("--su-mnav-bar", `${barH}px`);
    surface.style.borderRadius = `${searching || openValid ? (compact ? 18 : 22) : barH / 2}px`;
    driver.current.set(Math.min(w, room), h, !placed.current);
    placed.current = true;
  };

  // Every render: refit to the new state (cheap reads of a few boxes) and hand pending focus to its element.
  useLayoutEffect(() => {
    refitRef.current = refit;
    refit();
    const f = pendingFocus.current;
    if (f) {
      pendingFocus.current = null;
      f()?.focus();
    }
  });

  // The nav's own width and the width the expanded bar needs (from a hidden copy): collapse when it does not fit.
  useLayoutEffect(() => {
    const nav = navRef.current;
    const m = measureRef.current;
    if (!nav || !m || typeof ResizeObserver === "undefined") return;
    const read = () =>
      setSize((prev) => {
        const next = { nav: nav.clientWidth, need: Math.ceil(m.offsetWidth) };
        return prev && prev.nav === next.nav && prev.need === next.need ? prev : next;
      });
    const ro = new ResizeObserver(read);
    ro.observe(nav);
    ro.observe(m);
    return () => ro.disconnect();
  }, []);

  // The bar, the open panel and the search pane can change size on their own (fonts, results): refit then.
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => refitRef.current());
    for (const el of [barRef.current, searchRef.current, panelEl.current]) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [openValid, searching, collapsed]);

  // The highlight rests on the open trigger; a new layout (compact, collapsed) puts it in place at once.
  const layoutKey = `${compact}-${collapsed}-${items.length}`;
  const lastLayout = useRef(layoutKey);
  useLayoutEffect(() => {
    if (lastLayout.current !== layoutKey) {
      lastLayout.current = layoutKey;
      hlShown.current = false;
      hoverEl.current = null;
    }
    restHl();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-placed when the open panel or the layout changes
  }, [openValid, layoutKey]);

  // A press outside closes; Escape closes a panel opened by hover while focus is elsewhere on the page.
  useEffect(() => {
    if (!openValid && !searching) return;
    const onDown = (e: PointerEvent) => {
      if (navRef.current?.contains(e.target as Node)) return;
      clearTimeout(hoverTimer.current);
      openRef.current = null;
      setLeaving(null);
      setOpen(null);
      setSearching(false);
      setQuery("");
      setActive(0);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || navRef.current?.contains(document.activeElement)) return;
      clearTimeout(hoverTimer.current);
      openRef.current = null;
      setLeaving(null);
      setOpen(null);
      setSearching(false);
      setQuery("");
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openValid, searching]);

  useEffect(
    () => () => {
      clearTimeout(hoverTimer.current);
      driver.current?.stop();
    },
    [],
  );

  /* Pointer: hover intent for a mouse only; touch and pen open on tap. */
  const onSurfaceDown = (e: ReactPointerEvent) => {
    lastPointer.current = e.pointerType;
  };
  const onSurfaceEnter = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse") clearTimeout(hoverTimer.current);
  };
  const onSurfaceLeave = (e: ReactPointerEvent) => {
    if (e.pointerType !== "mouse" || searching) return;
    clearTimeout(hoverTimer.current);
    if (openRef.current) hoverTimer.current = setTimeout(() => go(null), HOVER_CLOSE_MS);
  };
  const onTopEnter = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const value = e.currentTarget.dataset.suValue!;
    const panel = e.currentTarget.dataset.suPanel !== undefined;
    hoverEl.current = e.currentTarget;
    showHl(e.currentTarget);
    clearTimeout(hoverTimer.current);
    if (!panel) {
      if (openRef.current) go(null);
      return;
    }
    if (openRef.current) {
      go(value);
      return;
    }
    hoverTimer.current = setTimeout(() => {
      openedAt.current = performance.now();
      go(value);
    }, HOVER_OPEN_MS);
  };
  const onListLeave = (e: ReactPointerEvent) => {
    if (e.pointerType !== "mouse") return;
    hoverEl.current = null;
    if (!openRef.current) clearTimeout(hoverTimer.current);
    restHl();
  };
  const onTriggerClick = (e: ReactMouseEvent<HTMLElement>) => {
    const value = e.currentTarget.dataset.suValue!;
    clearTimeout(hoverTimer.current);
    if (openRef.current === value) {
      // A click right after hover opened it keeps it open instead of shutting it again.
      if (lastPointer.current === "mouse" && e.timeStamp - openedAt.current < 400) {
        openedAt.current = -Infinity;
        return;
      }
      go(null);
    } else {
      // Only a hover open guards against the click that follows it; a click open closes on the next click.
      openedAt.current = -Infinity;
      go(value);
    }
  };

  /* Keyboard on the bar's items. */
  const onTopKey = (e: KeyboardEvent<HTMLElement>) => {
    const value = e.currentTarget.dataset.suValue!;
    const panel = e.currentTarget.dataset.suPanel !== undefined;
    const list = tops();
    const index = list.indexOf(e.currentTarget);
    const n = list.length;
    const rtl = navRef.current ? getComputedStyle(navRef.current).direction === "rtl" : false;
    const step = (j: number) => {
      e.preventDefault();
      const to = ((j % n) + n) % n;
      if (openRef.current) {
        const v = order[to];
        const it = items.find((x) => x.value === v);
        go(v === MENU || (it && hasPanel(it)) ? v! : null);
      }
      list[to]?.focus();
    };
    switch (e.key) {
      case "ArrowRight":
        return step(index + (rtl ? -1 : 1));
      case "ArrowLeft":
        return step(index + (rtl ? 1 : -1));
      case "Home":
        return step(0);
      case "End":
        return step(n - 1);
      case "ArrowDown":
      case "Enter":
      case " ":
        if (!panel) return;
        e.preventDefault();
        clearTimeout(hoverTimer.current);
        if (openRef.current !== value) go(value);
        pendingFocus.current = () => panelFocusables()[0];
        // Already open: the layout effect does not run without a render, so focus now.
        if (openValid === value) panelFocusables()[0]?.focus();
        return;
      case "Escape":
        if (!openRef.current) return;
        e.preventDefault();
        go(null);
        return;
      case "Tab":
        // Tab from an open trigger goes into its panel, as if the panel followed it in the page.
        if (!e.shiftKey && panel && openValid === value) {
          const first = panelFocusables()[0];
          if (first) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
    }
  };

  /* Keyboard inside a panel. */
  const onPanelKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const trigger = triggerOf(openRef.current);
    const f = panelFocusables();
    const at = f.indexOf(document.activeElement as HTMLElement);
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        go(null);
        trigger?.focus();
        return;
      case "ArrowDown":
        e.preventDefault();
        f[Math.min(at + 1, f.length - 1)]?.focus();
        return;
      case "ArrowUp":
        e.preventDefault();
        if (at <= 0) trigger?.focus();
        else f[at - 1]?.focus();
        return;
      case "Home":
        e.preventDefault();
        f[0]?.focus();
        return;
      case "End":
        e.preventDefault();
        f[f.length - 1]?.focus();
        return;
      case "Tab": {
        if (e.shiftKey && at === 0) {
          e.preventDefault();
          trigger?.focus();
          return;
        }
        if (!e.shiftKey && at === f.length - 1 && trigger) {
          // Past the last link: on to the bar control after the trigger, and the panel closes.
          const bar = [...(barRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
          const next = bar[bar.indexOf(trigger) + 1];
          if (next) {
            e.preventDefault();
            go(null);
            next.focus();
          }
        }
        return;
      }
    }
  };

  /* Focus leaving the nav closes everything. */
  const onNavBlur = (e: FocusEvent<HTMLElement>) => {
    const to = e.relatedTarget as Node | null;
    if (to && !navRef.current?.contains(to)) closeAll();
  };

  /* Destinations. */
  // Every destination element carries its label (and section) in data attributes; href is read from the element.
  const destOf = (el: HTMLElement): MorphNavDestination => ({ label: el.dataset.suLabel ?? "", href: el.getAttribute("href") ?? undefined, section: el.dataset.suSection });
  const onBrandClick = (e: ReactMouseEvent<HTMLElement>) => onNavigate?.(destOf(e.currentTarget), e);
  const onPlainClick = (e: ReactMouseEvent<HTMLElement>) => {
    onNavigate?.(destOf(e.currentTarget), e);
    closeAll();
  };
  const onLinkClick = (e: ReactMouseEvent<HTMLElement>) => {
    const keyboard = e.detail === 0;
    const trigger = triggerOf(openRef.current);
    onNavigate?.(destOf(e.currentTarget), e);
    clearTimeout(hoverTimer.current);
    go(null);
    if (keyboard) pendingFocus.current = () => trigger;
  };
  // A link or button inside an aside or footer closes the panel.
  const onExtraClick = (e: ReactMouseEvent<HTMLElement>) => {
    if (!(e.target as Element).closest?.("a[href], button")) return;
    const keyboard = e.detail === 0;
    const trigger = triggerOf(openRef.current);
    clearTimeout(hoverTimer.current);
    go(null);
    if (keyboard) pendingFocus.current = () => trigger;
  };

  const onOptionClick = (e: ReactMouseEvent<HTMLElement>) => {
    onNavigate?.(destOf(e.currentTarget), e);
    closeSearch(true);
  };
  const onOptionMove = (e: ReactPointerEvent<HTMLElement>) => {
    const i = Number(e.currentTarget.dataset.suIndex);
    if (e.pointerType === "mouse" && i !== activeIndex) setActive(i);
  };
  // Focus moving to another bar control (Tab, Shift+Tab, a tap) closes the open panel; arrows open the next one first.
  const onBarFocus = (e: FocusEvent<HTMLElement>) => {
    if (openRef.current && e.target !== triggerOf(openRef.current)) go(null);
  };
  // A press on a result keeps focus in the input.
  const keepFocus = (e: ReactMouseEvent) => e.preventDefault();
  const onTopFocus = (e: FocusEvent<HTMLElement>) => {
    if (e.currentTarget.matches(":focus-visible")) showHl(e.currentTarget);
  };
  const onTopBlur = (e: FocusEvent<HTMLElement>) => {
    if (!tops().includes(e.relatedTarget as HTMLElement)) restHlLater();
  };

  /* Search keyboard. */
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const n = results.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (n) setActive((((activeIndex < 0 ? -1 : activeIndex) + (e.key === "ArrowDown" ? 1 : -1)) % n + n) % n);
    } else if (e.key === "Enter") {
      if (activeIndex < 0) return;
      e.preventDefault();
      document.getElementById(ids.option(activeIndex))?.click();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeSearch(true);
    }
  };

  /* ── Render ── */

  const sz = compact
    ? { bar: "gap-0.5 p-1.5", item: "h-8 px-3 text-[13.5px] pointer-coarse:h-10", icon: "size-8 pointer-coarse:size-10", action: "h-8 px-3.5 text-[13px] pointer-coarse:h-10", brand: "h-8 pl-1 pr-2 pointer-coarse:h-10", mark: "size-6", input: "h-11 pointer-coarse:h-[52px]", dot: "bottom-0.5" }
    : { bar: "gap-1 p-2", item: "h-10 px-3.5 text-[14px] pointer-coarse:h-11", icon: "size-10 pointer-coarse:size-11", action: "h-10 px-4 text-[14px] pointer-coarse:h-11", brand: "h-10 pl-1.5 pr-2.5 pointer-coarse:h-11", mark: "size-7", input: "h-14 pointer-coarse:h-[60px]", dot: "bottom-1" };
  const itemBase = cn("relative inline-flex flex-none items-center gap-1 whitespace-nowrap rounded-full text-foreground/75 transition-colors duration-150 hover:text-foreground", sz.item, focusRing);

  const renderBrand = (live: boolean) => {
    if (!brand) return null;
    const hideName = compact || (live && collapsed);
    const inner = (
      <>
        <span aria-hidden="true" className={cn("grid flex-none place-items-center [&>svg]:size-full", sz.mark)}>
          {brand.mark}
        </span>
        <span className={cn("whitespace-nowrap text-[15px] font-semibold tracking-tight", hideName && "sr-only")}>{brand.name}</span>
      </>
    );
    const cls = cn("inline-flex flex-none items-center gap-2 rounded-full text-foreground", sz.brand, hideName && "px-1.5 pointer-coarse:px-2", focusRing);
    if (!live) return <span className={cls}>{inner}</span>;
    return brand.href ? (
      <a href={brand.href} className={cls} data-su-label={brand.name} onClick={onBrandClick}>
        {inner}
      </a>
    ) : (
      <button type="button" className={cls} data-su-label={brand.name} onClick={onBrandClick}>
        {inner}
      </button>
    );
  };

  const renderAction = (live: boolean) => {
    if (!action) return null;
    const cls = cn("inline-flex min-w-0 items-center justify-center gap-1.5 rounded-full bg-primary font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90 [&_svg]:size-4 [&_svg]:flex-none", sz.action, live ? "shrink" : "flex-none", focusRing);
    const inner = (
      <>
        {action.icon}
        <span className="truncate">{action.label}</span>
      </>
    );
    if (!live) return <span className={cls}>{inner}</span>;
    return action.href ? (
      <a href={action.href} className={cls} onClick={() => action.onClick?.()}>
        {inner}
      </a>
    ) : (
      <button type="button" className={cls} onClick={() => action.onClick?.()}>
        {inner}
      </button>
    );
  };

  const searchButtonCls = cn("grid flex-none place-items-center rounded-full text-foreground/75 transition-colors duration-150 hover:bg-foreground/[0.06] hover:text-foreground dark:hover:bg-foreground/10", sz.icon, focusRing);

  const renderTop = (it: MorphNavItem) => {
    const panel = hasPanel(it);
    const isOpen = openValid === it.value;
    const isCurrent = current === it.value;
    const dot = isCurrent ? <span aria-hidden="true" className={cn("absolute left-1/2 size-1 -translate-x-1/2 rounded-full bg-primary", sz.dot)} /> : null;
    if (panel) {
      return (
        <button
          type="button"
          data-su-top=""
          data-su-value={it.value}
          data-su-panel=""
          id={ids.trigger(it.value)}
          aria-expanded={isOpen}
          aria-controls={isOpen ? ids.panel(it.value) : undefined}
          aria-current={isCurrent ? "true" : undefined}
          onClick={onTriggerClick}
          onPointerEnter={onTopEnter}
          onKeyDown={onTopKey}
          onFocus={onTopFocus}
          onBlur={onTopBlur}
          className={cn(itemBase, (isOpen || isCurrent) && "text-foreground")}
        >
          {it.label}
          <Chevron open={isOpen} />
          {dot}
        </button>
      );
    }
    const shared = { "data-su-top": "", "data-su-value": it.value, "data-su-label": it.label, "data-su-section": it.value, "aria-current": isCurrent ? ("page" as const) : undefined, className: cn(itemBase, isCurrent && "text-foreground") };
    return it.href ? (
      <a href={it.href} {...shared} onClick={onPlainClick} onPointerEnter={onTopEnter} onKeyDown={onTopKey} onFocus={onTopFocus} onBlur={onTopBlur}>
        {it.label}
        {dot}
      </a>
    ) : (
      <button type="button" {...shared} onClick={onPlainClick} onPointerEnter={onTopEnter} onKeyDown={onTopKey} onFocus={onTopFocus} onBlur={onTopBlur}>
        {it.label}
        {dot}
      </button>
    );
  };

  const linkCls = cn("group flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition-colors duration-150 hover:bg-foreground/[0.045] dark:hover:bg-foreground/[0.07]", focusRing, "focus-visible:-outline-offset-2");

  // iconSlot: some links in this panel have icons, so one without keeps an empty slot and the labels stay aligned.
  const renderLink = (link: MorphNavLink, section: string, key: number, dense = false, iconSlot = false) => {
    const inner = dense ? (
      <span className="line-clamp-2 min-w-0 text-[14px] leading-5 text-foreground">{link.label}</span>
    ) : (
      <>
        {link.icon ? <span className="grid size-8 flex-none place-items-center rounded-lg bg-background text-muted-foreground ring-1 ring-border transition-colors duration-150 group-hover:text-foreground [&_svg]:size-4">{link.icon}</span> : iconSlot && <span aria-hidden="true" className="size-8 flex-none" />}
        <span className="min-w-0 py-px">
          <span className="block text-[13.5px] font-medium leading-5 text-foreground">{link.label}</span>
          {link.description && <span className="block text-[12.5px] leading-[18px] text-muted-foreground">{link.description}</span>}
        </span>
      </>
    );
    const cls = cn(linkCls, dense && "min-h-9 items-center px-2.5 py-2 pointer-coarse:min-h-11");
    return (
      <li key={key}>
        {link.href ? (
          <a href={link.href} className={cls} data-su-label={link.label} data-su-section={section} onClick={onLinkClick}>
            {inner}
          </a>
        ) : (
          <button type="button" className={cls} data-su-label={link.label} data-su-section={section} onClick={onLinkClick}>
            {inner}
          </button>
        )}
      </li>
    );
  };

  const renderPanelBody = (value: string) => {
    if (value === MENU) {
      const sections = items.filter((it) => it.links?.length);
      const plain = items.filter((it) => !it.links?.length);
      const two = Math.min(navW, 480) >= 340;
      return (
        <div className="grid max-h-[min(60vh,26rem)] gap-x-2 gap-y-3 overflow-y-auto overscroll-contain p-2 pt-3" style={{ width: Math.min(navW, 480), gridTemplateColumns: two ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)" }}>
          {sections.map((it, si) => (
            <div key={it.value} role="group" aria-labelledby={`${uid}-g-${si}`} className="min-w-0">
              <p id={`${uid}-g-${si}`} className={cn("px-2.5 pb-1 text-[12px] font-medium leading-4", current === it.value ? "text-foreground" : "text-muted-foreground")}>
                {it.label}
              </p>
              <ul>{it.links!.map((l, i) => renderLink(l, it.value, i, true))}</ul>
            </div>
          ))}
          {plain.length > 0 && (
            <ul className={cn("min-w-0", sections.length > 0 && "pt-5")}>
              {plain.map((it) => (
                <li key={it.value}>
                  {it.href ? (
                    <a href={it.href} aria-current={current === it.value ? "page" : undefined} className={cn(linkCls, "min-h-9 items-center gap-2 px-2.5 py-2 pointer-coarse:min-h-11")} data-su-label={it.label} data-su-section={it.value} onClick={onLinkClick}>
                      <span className="line-clamp-2 min-w-0 text-[14px] leading-5 text-foreground">{it.label}</span>
                      {current === it.value && <span aria-hidden="true" className="size-1 flex-none rounded-full bg-primary" />}
                    </a>
                  ) : (
                    <button type="button" aria-current={current === it.value ? "page" : undefined} className={cn(linkCls, "min-h-9 items-center gap-2 px-2.5 py-2 pointer-coarse:min-h-11")} data-su-label={it.label} data-su-section={it.value} onClick={onLinkClick}>
                      <span className="line-clamp-2 min-w-0 text-[14px] leading-5 text-foreground">{it.label}</span>
                      {current === it.value && <span aria-hidden="true" className="size-1 flex-none rounded-full bg-primary" />}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }
    const it = items.find((x) => x.value === value);
    if (!it) return null;
    const links = it.links ?? [];
    const cols = it.columns ?? (links.length > 3 ? 2 : 1);
    return (
      <>
        <div className="flex max-h-[min(60vh,26rem)] gap-2 overflow-y-auto overscroll-contain p-2 pt-3">
          {links.length > 0 && <ul className="grid min-w-0 content-start gap-0.5" style={{ gridTemplateColumns: cols === 2 ? "repeat(2, minmax(0, 15rem))" : "minmax(0, 16rem)" }}>{links.map((l, i) => renderLink(l, it.value, i, false, links.some((x) => x.icon)))}</ul>}
          {it.aside && (
            <div className="w-60 min-w-0 flex-none p-1" onClick={onExtraClick}>
              {it.aside}
            </div>
          )}
        </div>
        {it.footer && (
          <div className="mx-2 mb-2 border-t border-border px-2.5 pt-2.5 pb-1 text-[12.5px] text-muted-foreground" onClick={onExtraClick}>
            {it.footer}
          </div>
        )}
      </>
    );
  };

  const leaveValid = leaving && leaving.value !== openValid && (leaving.value === MENU ? collapsed : !collapsed && items.some((x) => x.value === leaving.value)) ? leaving : null;
  const paneBase = "absolute left-1/2 top-0 w-max -translate-x-1/2";

  return (
    <nav ref={navRef} aria-label={label} onBlur={onNavBlur} className={cn("relative isolate z-30 w-full", !size && "invisible", className)}>
      {/* The expanded bar's width, measured from a hidden copy so it can fold and unfold as room changes. */}
      <div aria-hidden="true" inert className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden">
        <div ref={measureRef} className={cn("absolute left-0 top-0 flex w-max items-center", sz.bar)}>
          {renderBrand(false)}
          <span className="flex items-center">
            {items.map((it) => (
              <span key={it.value} className={cn(itemBase)}>
                {it.label}
                {hasPanel(it) && <Chevron open={false} />}
              </span>
            ))}
          </span>
          {search && <span className={searchButtonCls} />}
          {renderAction(false)}
        </div>
      </div>

      <div
        ref={surfaceRef}
        onPointerDown={onSurfaceDown}
        onPointerEnter={onSurfaceEnter}
        onPointerLeave={onSurfaceLeave}
        className={cn(
          "absolute left-1/2 top-0 max-w-full -translate-x-1/2 overflow-hidden bg-card/85 shadow-[0_10px_32px_-14px_rgb(0_0_0/0.28),0_2px_6px_-2px_rgb(0_0_0/0.06)] ring-1 ring-border backdrop-blur-[22px] transition-[border-radius] duration-300 ease-out motion-reduce:transition-none dark:shadow-[0_12px_36px_-14px_rgb(0_0_0/0.75)]",
          "contrast-more:bg-card contrast-more:backdrop-blur-none [@media(prefers-reduced-transparency:reduce)]:bg-card [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
        )}
      >
        {/* The bar. It fades and blurs away while search holds the surface. */}
        <div
          ref={barRef}
          inert={searching}
          onFocus={onBarFocus}
          style={{ maxWidth: navW || undefined }}
          className={cn("absolute left-1/2 top-0 flex w-max -translate-x-1/2 items-center duration-200 ease-out", sz.bar, searching ? "invisible opacity-0 transition-[opacity,filter,scale,visibility]" : "transition-[opacity,filter,scale]", searching && "motion-safe:scale-[0.97] motion-safe:blur-[3px]")}
        >
          {renderBrand(true)}
          <div className="relative flex-none" onPointerLeave={onListLeave}>
            <span ref={hlWrap} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 motion-reduce:transition-none">
              <span ref={hlRef} className="absolute left-0 top-0 rounded-full bg-foreground/[0.06] dark:bg-foreground/10" />
            </span>
            <ul ref={listRef} className="relative flex items-center">
              {collapsed ? (
                <li>
                  <button
                    type="button"
                    data-su-top=""
                    data-su-value={MENU}
                    data-su-panel=""
                    id={ids.trigger(MENU)}
                    aria-expanded={openValid === MENU}
                    aria-controls={openValid === MENU ? ids.panel(MENU) : undefined}
                    onClick={onTriggerClick}
                    onPointerEnter={onTopEnter}
                    onKeyDown={onTopKey}
                    onFocus={onTopFocus}
                    onBlur={onTopBlur}
                    className={cn(itemBase, openValid === MENU && "text-foreground")}
                  >
                    {menuLabel}
                    <Chevron open={openValid === MENU} />
                  </button>
                </li>
              ) : (
                items.map((it) => <li key={it.value}>{renderTop(it)}</li>)
              )}
            </ul>
          </div>
          {search && (
            <button ref={searchButtonRef} type="button" aria-label={search.label ?? "Search"} aria-expanded={searching} onClick={openSearch} className={searchButtonCls}>
              <SearchGlyph />
            </button>
          )}
          {renderAction(true)}
        </div>

        {/* Panels, under the bar. Only the open one is mounted, plus the one leaving. */}
        <div className="absolute inset-x-0 top-[var(--su-mnav-bar)]" inert={searching}>
          <span aria-hidden="true" className="absolute inset-x-3 top-0 h-px bg-border" />
          {openValid && (
            <Pane
              key={`open-${openValid}`}
              motion={enter}
              paneRef={(el) => {
                panelEl.current = el;
              }}
              id={ids.panel(openValid)}
              role="region"
              aria-labelledby={ids.trigger(openValid)}
              onKeyDown={onPanelKey}
              className={paneBase}
              style={{ maxWidth: navW || undefined }}
            >
              {renderPanelBody(openValid)}
            </Pane>
          )}
          {leaveValid && (
            <Pane key={`leave-${leaveValid.value}`} motion={leaveValid.motion} onGone={() => setLeaving((l) => (l?.value === leaveValid.value ? null : l))} aria-hidden="true" inert className={cn(paneBase, "pointer-events-none")} style={{ maxWidth: navW || undefined }}>
              {renderPanelBody(leaveValid.value)}
            </Pane>
          )}
        </div>

        {/* Search grows out of the same surface. */}
        {search && (
          <div
            ref={searchRef}
            inert={!searching}
            style={{ width: navW ? Math.min(560, navW) : 560, transitionDelay: searching ? "75ms" : undefined }}
            className={cn("absolute left-1/2 top-0 -translate-x-1/2 duration-200 ease-out", searching ? "visible opacity-100 transition-[opacity,filter,scale]" : "invisible opacity-0 transition-[opacity,filter,scale,visibility] motion-safe:scale-[1.02] motion-safe:blur-[3px]")}
          >
            <div className={cn("flex items-center gap-2 pl-4 pr-2", sz.input)}>
              <SearchGlyph className="flex-none text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded={searching && results.length > 0}
                aria-controls={ids.list}
                aria-autocomplete="list"
                aria-activedescendant={searching && activeIndex >= 0 ? ids.option(activeIndex) : undefined}
                aria-label={search.label ?? "Search"}
                placeholder={search.placeholder ?? "Search"}
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onSearchKey}
                className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button type="button" aria-label="Close search" onClick={() => closeSearch(true)} className={cn("grid size-8 flex-none place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:size-10", focusRing)}>
                <CloseGlyph />
              </button>
            </div>
            <div className="mx-3 h-px bg-border" />
            <div className="p-2">
              <p id={ids.head} hidden={!query.trim() && results.length === 0} className="px-2.5 pt-1 pb-1.5 text-[12px] font-medium text-muted-foreground">
                {query.trim() ? (results.length ? `${results.length} result${results.length === 1 ? "" : "s"}` : "No results") : "Suggested"}
              </p>
              {results.length === 0 && <p className="px-2.5 pt-1 pb-3 text-[13px] text-muted-foreground">{query.trim() ? <>Nothing matches “{query.trim()}”. Try a shorter word.</> : "Type to search."}</p>}
              <div id={ids.list} role="listbox" aria-labelledby={ids.head} hidden={results.length === 0}>
                {results.map((r, i) => {
                  const on = i === activeIndex;
                  const body = (
                    <>
                      <span className="grid size-8 flex-none place-items-center rounded-lg bg-background text-muted-foreground ring-1 ring-border [&_svg]:size-4">{r.icon ?? <SearchGlyph />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium leading-5 text-foreground">{r.label}</span>
                        {r.description && <span className="block truncate text-[12.5px] leading-[18px] text-muted-foreground">{r.description}</span>}
                      </span>
                      {r.group && <span className="hidden flex-none text-[12px] text-muted-foreground min-[420px]:block">{r.group}</span>}
                      <span aria-hidden="true" className={cn("flex-none text-muted-foreground transition-opacity duration-150", on ? "opacity-100" : "opacity-0")}>
                        <EnterGlyph />
                      </span>
                    </>
                  );
                  const props = {
                    id: ids.option(i),
                    role: "option",
                    "aria-selected": on,
                    tabIndex: -1,
                    "data-su-index": i,
                    "data-su-label": r.label,
                    "data-su-section": r.group,
                    className: cn("flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left", on && "bg-foreground/[0.06] dark:bg-foreground/10"),
                  };
                  return r.href ? (
                    <a key={`${r.label}-${i}`} href={r.href} {...props} onPointerMove={onOptionMove} onMouseDown={keepFocus} onClick={onOptionClick}>
                      {body}
                    </a>
                  ) : (
                    <div key={`${r.label}-${i}`} {...props} onPointerMove={onOptionMove} onMouseDown={keepFocus} onClick={onOptionClick}>
                      {body}
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="sr-only" aria-live="polite">
              {searching ? (query.trim() ? (results.length ? `${results.length} result${results.length === 1 ? "" : "s"} available` : "No results") : results.length ? `${results.length} suggestions` : "") : ""}
            </p>
          </div>
        )}
      </div>
    </nav>
  );
}


"use client";
/** @registry name="toc-progress" type="ui" title="TOC Progress" description="Article contents that track reading: a hairline steps sideways with the heading hierarchy, an accent stroke and dot advance with the scroll, a header counts down the minutes remaining, and entries glide the article to their section." */
/**
 * TOC Progress: article contents that double as a progress meter. A hairline track steps sideways with heading depth,
 * an accent stroke advances along it (spring-smoothed) with a dot at its leading end, and the header shows how many
 * minutes remain. Tracks either the window or a scrolling element.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, Odometer, SwapText, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { buildLine, estimateMinutes, lengthAt, pointAt, readShare, readingPosition, type LinePath } from "./toc-progress-utils";

export { buildLine, lengthAt, pointAt, readShare, readingPosition, type LinePath, type ReadMetrics, type Row } from "./toc-progress-utils";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const STYLE = "[data-su-toc-target]:focus{outline:none}";
const SCROLL_KEYS: Record<string, true> = { ArrowUp: true, ArrowDown: true, PageUp: true, PageDown: true, Home: true, End: true, " ": true };
/** x of each lane's line, and the label indent per level. */
const LANE_X = [5, 17, 29];
const LABEL_PAD = [20, 32, 44];

export interface TocProgressItem {
  /** id of the heading element in the article. */
  id: string;
  label: ReactNode;
  /** Heading depth, 1 (default) to 3; deeper entries and their stretch of track sit further right. */
  level?: 1 | 2 | 3;
}

export type TocProgressContainer = RefObject<HTMLElement | null> | HTMLElement | null;

export interface TocProgressProps {
  items: TocProgressItem[];
  /** What scrolls. Omitted: the closest overflow-auto parent of the first heading, else the window. */
  scrollContainer?: TocProgressContainer;
  /** px below the scroller's top edge where a heading is treated as reached; jumps land headings on that line. Default 24. */
  offset?: number;
  /** The current heading, controlled. The line keeps following the scroll either way. */
  activeId?: string;
  /** The marker reached a new heading. */
  onActiveChange?: (id: string) => void;
  /** A heading in the list was chosen, before the article scrolls. */
  onNavigate?: (id: string) => void;
  /** Reading time of the whole article in minutes. Default: an estimate from the article's words at 230 a minute. */
  readingTime?: number;
  /** Heading above the list; it names the nav. Pass "" to hide it. Default "On this page". */
  title?: string;
  /** Minutes left beside the title, ending on Finished. Default true. */
  showTimeLeft?: boolean;
  /** Accessible name of the nav when there is no title. Default "On this page". */
  label?: string;
  /** The header becomes a button that folds the list, showing the current heading while folded; choosing a heading folds it again. For phones and narrow panels. */
  collapsible?: boolean;
  /** Folded on first render when collapsible. Default true. */
  defaultCollapsed?: boolean;
  /** Caps the list's height; it scrolls inside and keeps the current heading in view. */
  maxHeight?: number | string;
  className?: string;
  style?: CSSProperties;
}

const reduced = prefersReducedMotion;

function resolve(c: TocProgressContainer | undefined): HTMLElement | null | undefined {
  if (c === undefined) return undefined;
  if (c === null || c instanceof HTMLElement) return c;
  return c.current;
}

/** Nearest ancestor that scrolls vertically, or null for the page. */
function scrollParent(node: HTMLElement | null): HTMLElement | null {
  for (let p = node?.parentElement ?? null; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if (o === "auto" || o === "scroll" || o === "overlay") return p;
  }
  return null;
}

export function TocProgress({
  items,
  scrollContainer,
  offset = 24,
  activeId,
  onActiveChange,
  onNavigate,
  readingTime,
  title = "On this page",
  showTimeLeft = true,
  label = "On this page",
  collapsible = false,
  defaultCollapsed = true,
  maxHeight,
  className,
  style,
}: TocProgressProps) {
  const titleId = useId();
  const listId = useId();
  const [open, setOpen] = useState(!collapsible || !defaultCollapsed);
  const [collapsibleFor, setCollapsibleFor] = useState(collapsible);
  // Becoming collapsible (a layout switch to a narrow screen) starts folded again, as on first render.
  if (collapsibleFor !== collapsible) {
    setCollapsibleFor(collapsible);
    if (collapsible) setOpen(!defaultCollapsed);
  }
  const expanded = !collapsible || open;
  const [current, setCurrent] = useState(0);
  const [line, setLine] = useState<{ d: string; height: number } | null>(null);
  const [left, setLeft] = useState<{ minutes: number; done: boolean } | null>(null);
  const [fade, setFade] = useState({ start: false, end: false });

  const box = useRef<HTMLDivElement>(null);
  const listBox = useRef<HTMLDivElement>(null);
  const fill = useRef<SVGPathElement>(null);
  const marker = useRef<SVGCircleElement>(null);
  const path = useRef<LinePath | null>(null);
  const spring = useRef<SpringHandle | null>(null);
  const shownIdx = useRef(-1);
  const onChange = useRef(onActiveChange);
  const navigate = useRef<(i: number) => void>(() => {});

  useIsoLayoutEffect(() => {
    onChange.current = onActiveChange;
  });

  const controlled = activeId !== undefined ? items.findIndex((i) => i.id === activeId) : -1;
  const active = controlled >= 0 ? controlled : current;

  /** Draw the fill and the marker for a reading position; tell React only when the heading changes. */
  const draw = (pos: number) => {
    const p = path.current;
    if (p && fill.current && marker.current) {
      const len = lengthAt(p.anchors, pos);
      fill.current.style.strokeDashoffset = String(p.total - len);
      const pt = pointAt(p.points, len);
      marker.current.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
    }
    const idx = Math.max(0, Math.min(items.length - 1, Math.floor(pos + 0.001)));
    if (idx !== shownIdx.current) {
      shownIdx.current = idx;
      setCurrent(idx);
      const id = items[idx]?.id;
      if (id) onChange.current?.(id);
    }
  };
  const drawRef = useRef(draw);
  useIsoLayoutEffect(() => {
    drawRef.current = draw;
  });

  // The line: rebuilt from the rows' measured boxes whenever the list resizes (wrapping labels, fonts, width).
  const itemsKey = items.map((i) => `${i.id}:${i.level ?? 1}`).join("|");
  useIsoLayoutEffect(() => {
    const el = box.current;
    if (!el || !expanded) return;
    const measure = () => {
      // Hidden (a sidebar on a narrow window), every row measures 0: the line it had still fits when it shows again.
      if (!el.offsetHeight) return;
      const rows = [...el.querySelectorAll<HTMLElement>(":scope > ol > li")].map((li, i) => ({ top: li.offsetTop, height: li.offsetHeight, lane: Math.min(2, Math.max(0, (items[i]?.level ?? 1) - 1)) }));
      const p = buildLine(rows, (lane) => LANE_X[lane]!);
      path.current = p;
      setLine((prev) => (prev && prev.d === p.d && prev.height === el.offsetHeight ? prev : { d: p.d, height: el.offsetHeight }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [itemsKey, expanded]);

  // After a new line is drawn, put the fill and marker back where the reading position is.
  useIsoLayoutEffect(() => {
    if (!line || !fill.current) return;
    fill.current.style.strokeDasharray = `${path.current?.total ?? 0} ${(path.current?.total ?? 0) + 1}`;
    drawRef.current(spring.current?.value ?? 0);
  }, [line, expanded]);

  // The reading engine: scroll position → reading position (on a spring) and minutes left.
  useEffect(() => {
    if (!items.length) return;
    const first = document.getElementById(items[0]!.id);
    const given = resolve(scrollContainer);
    const el = given === undefined ? scrollParent(first) : given;
    const doc = document.documentElement;
    const target: HTMLElement | Window = el ?? window;
    let docTops: number[] = [];
    let span = { top: 0, bottom: Infinity };
    let total = readingTime ?? 0;
    let raf = 0;
    let pin: { idx: number; dir: number; settled: boolean } | null = null;
    let settleTimer = 0;
    let initial = true;

    const metrics = () =>
      el
        ? { top: el.getBoundingClientRect().top + el.clientTop, scrollTop: el.scrollTop, viewport: el.clientHeight, maxScroll: el.scrollHeight - el.clientHeight }
        : { top: 0, scrollTop: window.scrollY, viewport: doc.clientHeight, maxScroll: doc.scrollHeight - doc.clientHeight };
    const headings = () => items.map((i) => document.getElementById(i.id));

    const measure = () => {
      const m = metrics();
      let last = 0;
      docTops = headings().map((h) => (h ? (last = h.getBoundingClientRect().top - m.top + m.scrollTop) : last));
      const article = first?.closest("article") ?? first?.parentElement ?? el ?? document.body;
      const rect = article.getBoundingClientRect();
      span = { top: rect.top - m.top + m.scrollTop, bottom: rect.bottom - m.top + m.scrollTop };
      if (readingTime === undefined) total = estimateMinutes(article.textContent ?? "");
      update();
    };

    const update = () => {
      raf = 0;
      const m = metrics();
      let pos = readingPosition(
        docTops.map((t) => t - m.scrollTop),
        { scrollTop: m.scrollTop, maxScroll: m.maxScroll, viewport: m.viewport, offset },
      );
      if (pin) pos = pin.settled ? pin.idx : pin.dir > 0 ? Math.min(pos, pin.idx) : Math.max(pos, pin.idx);
      // The first reading lands at once: a page opened mid-article should not glide down from the top.
      if (initial) spring.current?.jump(pos);
      else spring.current?.set(pos);
      initial = false;
      const share = readShare(m.scrollTop, m.maxScroll, span.top - offset, span.bottom - m.viewport);
      const done = share >= 0.995;
      const minutes = Math.max(1, Math.ceil(total * (1 - share) - 0.05));
      setLeft((prev) => (prev && prev.done === done && prev.minutes === minutes ? prev : { minutes, done }));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const settleSoon = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        if (pin) pin.settled = true;
        schedule();
      }, 160);
    };
    const onScroll = () => {
      // Once a jump has landed, any further scrolling (scrollbar, find in page, an anchor, code) is the reader's again.
      if (pin?.settled) pin = null;
      if (pin) settleSoon();
      schedule();
    };
    const release = () => {
      if (!pin) return;
      pin = null;
      schedule();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (SCROLL_KEYS[e.key] && !box.current?.contains(e.target as Node)) release();
    };

    spring.current?.stop();
    spring.current = createSpring(spring.current?.value ?? 0, { config: { stiffness: 260, damping: 32.25 }, onUpdate: (v) => drawRef.current(v) });

    navigate.current = (i: number) => {
      const h = document.getElementById(items[i]!.id);
      if (!h) return;
      const m = metrics();
      const top = Math.round(Math.min(Math.max(0, m.maxScroll), Math.max(0, h.getBoundingClientRect().top - m.top + m.scrollTop - offset)));
      pin = { idx: i, dir: Math.sign(i - (spring.current?.value ?? 0)) || 1, settled: false };
      const behavior: ScrollBehavior = reduced() ? "auto" : "smooth";
      if (el) el.scrollTo({ top, behavior });
      else window.scrollTo({ top, behavior });
      settleSoon();
      if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
      h.setAttribute("data-su-toc-target", "");
      h.focus({ preventScroll: true });
      schedule();
    };

    measure();
    target.addEventListener("scroll", onScroll, { passive: true });
    target.addEventListener("wheel", release, { passive: true });
    target.addEventListener("touchstart", release, { passive: true });
    (el ?? window).addEventListener("keydown", onKey as EventListener);
    el?.addEventListener("pointerdown", release);
    window.addEventListener("resize", measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el ?? doc);
    const article = first?.closest("article") ?? first?.parentElement;
    if (article) ro.observe(article);
    let alive = true;
    document.fonts?.ready
      .then(() => {
        if (alive) measure();
      })
      .catch(() => {});

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
      target.removeEventListener("scroll", onScroll);
      target.removeEventListener("wheel", release);
      target.removeEventListener("touchstart", release);
      (el ?? window).removeEventListener("keydown", onKey as EventListener);
      el?.removeEventListener("pointerdown", release);
      window.removeEventListener("resize", measure);
      ro.disconnect();
      spring.current?.stop();
    };
  }, [itemsKey, scrollContainer, offset, readingTime]); // eslint-disable-line react-hooks/exhaustive-deps

  // A capped list keeps the current heading in view by scrolling itself, never the page.
  useEffect(() => {
    const wrap = listBox.current;
    if (maxHeight === undefined || !wrap || !expanded) return;
    const row = wrap.querySelectorAll<HTMLElement>("ol > li")[active];
    if (!row) return;
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    const pad = 24;
    let next = wrap.scrollTop;
    if (top - pad < wrap.scrollTop) next = top - pad;
    else if (bottom + pad > wrap.scrollTop + wrap.clientHeight) next = bottom + pad - wrap.clientHeight;
    if (next !== wrap.scrollTop) wrap.scrollTo({ top: Math.max(0, next), behavior: reduced() ? "auto" : "smooth" });
  }, [active, maxHeight, expanded]);

  // A capped list fades whichever end hides rows.
  const edges = () => {
    const wrap = listBox.current;
    if (!wrap || maxHeight === undefined) return;
    const next = { start: wrap.scrollTop > 1, end: wrap.scrollTop + wrap.clientHeight < wrap.scrollHeight - 1 };
    setFade((f) => (f.start === next.start && f.end === next.end ? f : next));
  };
  useEffect(edges, [line, maxHeight, expanded]);

  const choose = (e: MouseEvent<HTMLAnchorElement>, i: number) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate?.(items[i]!.id);
    navigate.current(i);
    if (collapsible) setOpen(false);
  };

  const onListKey = (e: KeyboardEvent<HTMLOListElement>) => {
    const links = [...e.currentTarget.querySelectorAll<HTMLAnchorElement>("a")];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? links.length - 1 : null;
    if (to === null || at < 0) return;
    e.preventDefault();
    links[Math.max(0, Math.min(links.length - 1, to))]?.focus();
  };

  const name = title || label;
  const timeLeft =
    showTimeLeft && left ? (
      <span className="shrink-0 text-[12px] leading-5 text-muted-foreground tabular-nums">
        <SwapText value={left.done}>
          {left.done ? (
            <span className="inline-flex items-center gap-1">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
              Finished
            </span>
          ) : (
            <>
              <Odometer value={left.minutes} /> min left
            </>
          )}
        </SwapText>
      </span>
    ) : null;

  return (
    <nav aria-labelledby={title ? titleId : undefined} aria-label={title ? undefined : name} className={cn("min-w-0", className)} style={style}>
      <style href="su-toc-progress" precedence="default">
        {STYLE}
      </style>
      {collapsible ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((o) => !o)}
          className={cn("flex w-full min-w-0 items-center gap-2 rounded-[8px] py-1.5 text-left", focusRing)}
        >
          <span className="min-w-0 flex-1">
            <span id={titleId} className="block text-[13px] leading-5 font-medium text-foreground">
              {name}
            </span>
            {!open && items[active] && <span className="block truncate text-[12.5px] leading-5 text-muted-foreground">{items[active]!.label}</span>}
          </span>
          {timeLeft}
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
      ) : title || timeLeft ? (
        <div className="mb-2 flex min-w-0 items-baseline justify-between gap-3">
          {title ? (
            <p id={titleId} className="min-w-0 text-[13px] leading-5 font-medium text-foreground">
              {title}
            </p>
          ) : (
            <span />
          )}
          {timeLeft}
        </div>
      ) : null}
      <Fold open={expanded}>
        <div
          ref={listBox}
          id={listId}
          onScroll={maxHeight !== undefined ? edges : undefined}
          className={cn(maxHeight !== undefined && "overflow-y-auto overscroll-contain", collapsible && "pt-1.5 pb-1")}
          style={
            maxHeight !== undefined
              ? {
                  maxHeight,
                  maskImage: fade.start || fade.end ? `linear-gradient(to bottom, ${fade.start ? "transparent" : "#000"}, #000 20px, #000 calc(100% - 20px), ${fade.end ? "transparent" : "#000"})` : undefined,
                }
              : undefined
          }
        >
          <div ref={box} className="relative">
            {line && (
              <svg aria-hidden="true" width={40} height={line.height} className="pointer-events-none absolute top-0 left-0 overflow-visible">
                <path d={line.d} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="stroke-border" />
                <path ref={fill} d={line.d} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="stroke-[var(--su-toc-accent,var(--primary))]" />
                <circle ref={marker} r={3.5} cx={0} cy={0} strokeWidth={2} className="fill-[var(--su-toc-accent,var(--primary))] stroke-[var(--su-toc-surface,var(--card))]" />
              </svg>
            )}
            <ol className="relative grid" onKeyDown={onListKey}>
              {items.map((item, i) => {
                const level = Math.min(3, Math.max(1, item.level ?? 1));
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={i === active ? "location" : undefined}
                      onClick={(e) => choose(e, i)}
                      className={cn(
                        "block rounded-[6px] py-[5px] pr-2 pl-2 text-[13px] leading-[18px] break-words transition-colors duration-[240ms] hover:text-foreground focus-visible:bg-muted motion-reduce:transition-none",
                        focusRing,
                        "focus-visible:outline-offset-0",
                        i === active ? "text-foreground" : i < active ? "text-foreground/70" : "text-muted-foreground",
                      )}
                      style={{ marginLeft: LABEL_PAD[level - 1]! - 8 }}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </Fold>
    </nav>
  );
}

export default TocProgress;

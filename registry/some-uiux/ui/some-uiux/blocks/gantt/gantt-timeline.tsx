"use client";
/** @registry name="gantt-timeline" type="block" title="Gantt Timeline" description="Work items as bars on a day grid, grouped in phases, with today, weekends and the dependencies between them. Drag a bar or its ends, or use the arrow keys; a link a move breaks turns red. A proposal shows the old dates beside the new ones and changes nothing on its own." */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FocusEvent as ReactFocusEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import {
  applyChanges,
  barBox,
  brokenDeps,
  depEdges,
  formatDay,
  formatRange,
  fromDay,
  keyAction,
  lateDays,
  moveSpan,
  resizeSpan,
  snapDays,
  spanDays,
  toDay,
  type GanttChange,
  type GanttEdit,
  type GanttGroup,
  type GanttItem,
  type GanttOwner,
  type GanttRange,
} from "./gantt-timeline-utils";

export * from "./gantt-timeline-utils";

export interface GanttExpanded {
  /** The item the row sits under. */
  id: string;
  /** What goes in the list pane of that row. Without it `content` spans the list and the grid. */
  list?: ReactNode;
  /** What goes in the grid pane: details, subtasks, a proposal. Stays in view while the grid scrolls. */
  content: ReactNode;
}

export interface GanttTimelineProps {
  items: GanttItem[];
  /** The days shown, end included. */
  range: GanttRange;
  /** The pill, the line, and what counts as late. */
  today: string;
  groups?: GanttGroup[];
  /** A drag, a resize or a key changed an item. Put the changed item back in `items` to keep it. */
  onItemChange?: (next: GanttItem, edit: GanttEdit) => void;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  expanded?: GanttExpanded;
  /** Proposed dates: ghosts at the old ones, rings and chips at the new ones. Make them with `knockOn`. */
  proposal?: GanttChange[];
  /** Enter on a bar. */
  onOpen?: (item: GanttItem) => void;
  /** Esc with nothing to cancel. */
  onEscape?: () => void;
  /** D on one bar, then D or Enter on another: `to` now waits on `from`. */
  onLinkCreate?: (from: string, to: string) => void;
  /** "fit" fills the width (never below `minDayWidth`); a number is a set width that scrolls. From 26px the header shows every day. */
  dayWidth?: "fit" | number;
  minDayWidth?: number;
  listWidth?: number;
  /** Puts the id over the title and drops the ID and Days columns, for a phone. */
  compact?: boolean;
  readOnly?: boolean;
  /** Weekend days, 0 = Sunday. */
  weekend?: number[];
  /** The day to scroll to on mount. */
  scrollTo?: string;
  locale?: string;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (ids: string[]) => void;
  "aria-label"?: string;
  className?: string;
}

const ROW = 36;
const HEAD = 50;
const BAR_H = 20;
const HATCH =
  "bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--foreground)_6%,transparent)_0_1px,transparent_1px_6px)] bg-foreground/[0.02]";
const TIP =
  "pointer-events-none absolute top-1/2 z-30 ml-2 -translate-y-1/2 rounded-md bg-foreground px-2 py-1 text-[12px] whitespace-nowrap text-background opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-hover/bar:opacity-100 group-has-[:focus-visible]/bar:opacity-100 motion-reduce:transition-none";
const TILE = "inline-flex flex-none items-center justify-center rounded-[6px] bg-foreground/[0.05] ring-1 ring-foreground/[0.06] ring-inset";

type Tone = "planned" | "progress" | "late" | "done";

function toneOf(item: GanttItem, late: number): Tone {
  if (item.status === "done") return "done";
  if (late > 0 || item.status === "waiting") return "late";
  if (item.status === "in_progress" || item.status === "running") return "progress";
  return "planned";
}

const TONE_CLASS: Record<Tone, string> = {
  planned: "bg-foreground/[0.05] ring-foreground/15",
  progress: "bg-sky-500/12 ring-sky-500/35",
  late: "bg-amber-500/14 ring-amber-500/45",
  done: "bg-emerald-500/12 ring-emerald-500/35",
};

const STATE_LABEL: Record<NonNullable<GanttItem["status"]>, string> = {
  planned: "Planned",
  in_progress: "In progress",
  running: "Running",
  waiting: "Waiting",
  done: "Done",
};

const pct = (p: number) => Math.round(p * 100);
const ownerLabel = (o?: GanttOwner) => o?.name ?? "Unassigned";

interface Drag {
  id: string;
  kind: "move" | "start" | "end";
  days: number;
}

type Row =
  | { type: "group"; key: string; y: number; group: GanttGroup; items: GanttItem[] }
  | { type: "item"; key: string; y: number; item: GanttItem }
  | { type: "expanded"; key: string; y: number; h: number };

function Owner({ owner }: { owner?: GanttOwner }) {
  if (!owner) return <span aria-hidden="true" className="relative inline-block flex-none rounded-full border border-dashed border-foreground/40" style={{ width: 16, height: 16 }} />;
  const icon = owner.icon ?? (owner.kind === "agent" ? modelIcon(owner.model ?? owner.name) : null);
  if (owner.kind === "agent" || (!owner.src && icon)) {
    return (
      <span aria-hidden="true" className="relative inline-flex flex-none items-center justify-center overflow-hidden rounded-full bg-background ring-1 ring-foreground/10" style={{ width: 16, height: 16 }}>
        <span className="flex size-[68%] items-center justify-center [&>*]:size-full">
          {icon ?? <span className="text-[8px] font-semibold">{owner.name.charAt(0)}</span>}
        </span>
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="relative inline-flex flex-none items-center justify-center overflow-hidden rounded-full bg-muted text-[8px] font-semibold text-muted-foreground ring-1 ring-foreground/10" style={{ width: 16, height: 16, ...(owner.hue ? { color: owner.hue } : null) }}>
      {owner.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" loading="lazy" decoding="async" className="size-full object-cover" src={owner.src} />
      ) : (
        owner.name
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w.charAt(0))
          .join("")
      )}
    </span>
  );
}

const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="relative ml-auto size-3 flex-none text-emerald-600 dark:text-emerald-400">
    <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Elbow from a bar's end to the left edge of the one that waits on it. */
function elbow(x1: number, y1: number, tip: number, y2: number): string {
  const exit = x1 + 6;
  if (tip - 10 >= exit) return `M${x1} ${y1}H${exit}V${y2}H${tip - 4}`;
  const mid = y1 + (y2 > y1 ? ROW / 2 : -ROW / 2);
  return `M${x1} ${y1}H${exit}V${mid}H${tip - 10}V${y2}H${tip - 4}`;
}

export function GanttTimeline({
  items,
  range,
  today,
  groups,
  onItemChange,
  selected: selectedProp,
  onSelect,
  expanded,
  proposal,
  onOpen,
  onEscape,
  onLinkCreate,
  dayWidth = "fit",
  minDayWidth = 14,
  listWidth = 332,
  compact = false,
  readOnly = false,
  weekend = [6, 0],
  scrollTo,
  locale = "en-US",
  collapsed: collapsedProp,
  defaultCollapsed,
  onCollapsedChange,
  "aria-label": ariaLabel = "Timeline",
  className,
}: GanttTimelineProps) {
  const rootId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const expRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, left: 0 });
  const [expH, setExpH] = useState(0);
  const [selInner, setSelInner] = useState<string | null>(null);
  const [colInner, setColInner] = useState<string[]>(defaultCollapsed ?? []);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<(Drag & { x0: number; item: GanttItem }) | null>(null);

  const selected = selectedProp !== undefined ? selectedProp : selInner;
  const collapsed = collapsedProp ?? colInner;
  const select = useCallback(
    (id: string | null) => {
      if (selectedProp === undefined) setSelInner(id);
      onSelect?.(id);
    },
    [selectedProp, onSelect],
  );
  const toggleGroup = (id: string) => {
    const next = collapsed.includes(id) ? collapsed.filter((c) => c !== id) : [...collapsed, id];
    if (collapsedProp === undefined) setColInner(next);
    onCollapsedChange?.(next);
  };

  // Scroll position and viewport, for "fit" and for the off-screen date hints.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setBox((b) => (b.w === el.clientWidth && b.left === el.scrollLeft ? b : { w: el.clientWidth, left: el.scrollLeft }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rangeStart = toDay(range.start);
  const days = Math.max(toDay(range.end) - rangeStart + 1, 1);
  const viewW = Math.max(box.w - listWidth, 0);
  const dw = dayWidth === "fit" ? Math.max(minDayWidth, viewW > 0 ? viewW / days : minDayWidth) : dayWidth;
  const gridW = days * dw;
  const wide = dw >= 26;

  // Scroll to a day on mount.
  const scrolled = useRef(false);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || scrolled.current || !scrollTo || box.w === 0) return;
    scrolled.current = true;
    el.scrollLeft = Math.max(0, (toDay(scrollTo) - rangeStart) * dw);
    setBox((b) => ({ ...b, left: el.scrollLeft }));
  }, [scrollTo, box.w, rangeStart, dw]);

  // The live (dragged) and proposed state of every item.
  const dragged = useMemo(() => {
    if (!drag) return items;
    return items.map((i) => {
      if (i.id !== drag.id) return i;
      const span = drag.kind === "move" ? moveSpan(i, drag.days) : resizeSpan(i, drag.kind, drag.days);
      return { ...i, start: span.start, end: i.milestone ? span.start : span.end };
    });
  }, [items, drag]);
  const eff = useMemo(() => applyChanges(dragged, proposal), [dragged, proposal]);
  const proposed = useMemo(() => new Map((proposal ?? []).map((c) => [c.id, c])), [proposal]);
  const originals = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const broken = useMemo(() => brokenDeps(eff), [eff]);
  const byId = useMemo(() => new Map(eff.map((i) => [i.id, i])), [eff]);

  // Expanded row height.
  useLayoutEffect(() => {
    const el = expRef.current;
    if (!el) {
      setExpH(0);
      return;
    }
    const measure = () => setExpH(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded?.id, expanded?.content, expanded?.list]);

  // Rows: a row per phase, per item and one for the expanded content.
  const { rows, bodyH, centers } = useMemo(() => {
    const out: Row[] = [];
    const ys = new Map<string, number>();
    let y = 0;
    const pushItem = (item: GanttItem) => {
      out.push({ type: "item", key: item.id, y, item });
      ys.set(item.id, y + ROW / 2);
      y += ROW;
      if (expanded && expanded.id === item.id) {
        const h = expH || 120;
        out.push({ type: "expanded", key: `exp-${item.id}`, y, h });
        y += h;
      }
    };
    const known = new Set((groups ?? []).map((g) => g.id));
    for (const item of eff) if (!item.group || !known.has(item.group)) pushItem(item);
    for (const group of groups ?? []) {
      const members = eff.filter((i) => i.group === group.id);
      out.push({ type: "group", key: `g-${group.id}`, y, group, items: members });
      y += ROW;
      if (!collapsed.includes(group.id)) for (const item of members) pushItem(item);
    }
    return { rows: out, bodyH: y, centers: ys };
  }, [eff, groups, collapsed, expanded, expH]);

  const visibleIds = useMemo(() => rows.flatMap((r) => (r.type === "item" ? [r.item.id] : [])), [rows]);
  const tabId = focusId && visibleIds.includes(focusId) ? focusId : selected && visibleIds.includes(selected) ? selected : visibleIds[0];

  const left = (day: number) => (day - rangeStart) * dw;
  const todayDay = toDay(today);
  const todayCenter = left(todayDay) + dw / 2;
  const hasToday = todayDay >= rangeStart && todayDay < rangeStart + days;
  const weekendSet = useMemo(() => new Set(weekend), [weekend]);

  const geometry = useCallback(
    (item: GanttItem) => {
      if (item.milestone) {
        const c = left(toDay(item.start)) + dw / 2;
        return { left: c - 7, width: 14, right: c + 7, tip: c - 8 };
      }
      const b = barBox(item, range.start, dw);
      return { left: b.left, width: b.width, right: b.left + b.width, tip: b.left - 1 };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [range.start, dw],
  );

  const focusBar = (id: string) => {
    const el = scroller.current?.querySelector<HTMLElement>(`[data-gantt-bar="${CSS.escape(id)}"]`);
    el?.focus({ preventScroll: false });
  };

  const reveal = (item: GanttItem) => {
    const el = scroller.current;
    if (!el) return;
    const g = geometry(item);
    const lo = el.scrollLeft;
    const hi = lo + viewW;
    if (g.right < lo + 8 || g.left > hi - 8) el.scrollTo({ left: Math.max(0, g.left - 40), behavior: "auto" });
  };

  // Keyboard focus on a bar: scroll the grid so the bar and its 2px offset ring clear the sticky label column
  // (the browser's own focus scroll ignores the sticky column, so a bar half under it stays obscured). Wider than
  // the view: align its start. Mouse focus is not :focus-visible and leaves the scroll alone, so drags don't jump.
  // A milestone is a 14px square turned 45°, so its ring reaches ~16px from the centre, past g.left/g.right.
  const revealFocused = (e: ReactFocusEvent<HTMLElement>, item: GanttItem) => {
    const el = scroller.current;
    if (!el || viewW === 0 || !e.currentTarget.matches(":focus-visible")) return;
    const g = geometry(item);
    const pad = item.milestone ? 10 : 6;
    const lo = el.scrollLeft;
    const to = g.left - pad < lo || g.width + 2 * pad > viewW ? g.left - pad : g.right + pad > lo + viewW ? g.right + pad - viewW : lo;
    if (to !== lo) el.scrollTo({ left: Math.max(0, to), behavior: "auto" });
  };

  const commit = (item: GanttItem, kind: Drag["kind"], dayDelta: number, via: GanttEdit["via"]) => {
    if (!dayDelta) return;
    const span = kind === "move" ? moveSpan(item, dayDelta) : resizeSpan(item, kind, dayDelta);
    const next = { ...item, start: span.start, end: item.milestone ? span.start : span.end };
    onItemChange?.(next, { kind: kind === "move" ? "move" : "resize", edge: kind === "move" ? undefined : kind, days: dayDelta, via });
    setLive(`${item.id} ${formatRange(next.start, next.end, locale)}`);
  };

  const startDrag = (e: ReactPointerEvent<HTMLElement>, item: GanttItem, kind: Drag["kind"]) => {
    if (e.button !== 0) return;
    select(item.id);
    setFocusId(item.id);
    if (readOnly || proposed.has(item.id)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: item.id, kind, days: 0, x0: e.clientX, item };
  };
  const moveDrag = (e: ReactPointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d) return;
    let n = snapDays((e.clientX - d.x0) / dw, 1);
    const len = spanDays(d.item);
    if (d.kind === "start") n = Math.min(n, len - 1);
    if (d.kind === "end") n = Math.max(n, -(len - 1));
    if (d.item.milestone && d.kind !== "move") n = 0;
    if (n === d.days && drag) return;
    d.days = n;
    setDrag(n === 0 ? null : { id: d.id, kind: d.kind, days: n });
  };
  const endDrag = (e: ReactPointerEvent<HTMLElement>, cancel = false) => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDrag(null);
    if (!cancel) commit(d.item, d.kind, d.days, "pointer");
  };

  const onBarKeyDown = (e: KeyboardEvent<HTMLElement>, item: GanttItem) => {
    const act = keyAction(e);
    if (!act) return;
    if (act.type === "escape") {
      if (dragRef.current) {
        dragRef.current = null;
        setDrag(null);
        e.preventDefault();
      } else if (linkFrom) {
        setLinkFrom(null);
        setLive("Link cancelled");
        e.preventDefault();
      } else {
        onEscape?.();
      }
      return;
    }
    e.preventDefault();
    switch (act.type) {
      case "move":
        if (!readOnly && !proposed.has(item.id)) commit(item, "move", act.days, "keyboard");
        break;
      case "resize":
        if (!readOnly && !item.milestone && !proposed.has(item.id)) commit(item, "end", act.days, "keyboard");
        break;
      case "focus": {
        const i = visibleIds.indexOf(item.id);
        const to = act.to === "prev" ? i - 1 : act.to === "next" ? i + 1 : act.to === "first" ? 0 : visibleIds.length - 1;
        const id = visibleIds[Math.max(0, Math.min(to, visibleIds.length - 1))];
        if (id) {
          setFocusId(id);
          focusBar(id);
        }
        break;
      }
      case "open":
        if (linkFrom && linkFrom !== item.id) finishLink(item);
        else onOpen?.(item);
        break;
      case "link":
        if (!linkFrom) {
          if (readOnly) break;
          setLinkFrom(item.id);
          setLive(`Linking from ${item.id}. Go to the item that waits on it and press D or Enter. Escape cancels.`);
        } else if (linkFrom === item.id) {
          setLinkFrom(null);
          setLive("Link cancelled");
        } else finishLink(item);
        break;
    }
  };
  const finishLink = (to: GanttItem) => {
    if (!linkFrom) return;
    onLinkCreate?.(linkFrom, to.id);
    setLive(`${to.id} now waits on ${linkFrom}`);
    setLinkFrom(null);
    select(to.id);
  };

  // Esc anywhere cancels a pointer drag.
  useEffect(() => {
    if (!drag) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      dragRef.current = null;
      setDrag(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drag]);

  const dayCells = useMemo(() => Array.from({ length: days }, (_, i) => rangeStart + i), [days, rangeStart]);
  const dow = (d: number) => new Date(d * 86_400_000).getUTCDay();
  const month = (d: number, opt: Intl.DateTimeFormatOptions) => dateText(new Intl.DateTimeFormat(locale, { ...opt, timeZone: "UTC" }), new Date(d * 86_400_000));
  const monthStarts = dayCells.filter((d, i) => i === 0 || new Date(d * 86_400_000).getUTCDate() === 1);
  const mondays = dayCells.filter((d) => dow(d) === 1);
  const edgeList = depEdges(eff).filter((e) => centers.has(e.from) && centers.has(e.to));
  const proposalIds = new Set(proposed.keys());
  const leftDay = rangeStart + Math.floor(box.left / dw);
  const cornerMonth = month(Math.min(Math.max(leftDay, rangeStart), rangeStart + days - 1), { month: "short", year: "numeric" });

  return (
    <section aria-label={ariaLabel} className={cn("relative overflow-hidden rounded-2xl bg-card text-[13px] ring-1 ring-foreground/10", className)}>
      <div
        ref={scroller}
        className="overflow-x-auto overscroll-x-contain"
        onScroll={(e) => {
          const l = e.currentTarget.scrollLeft;
          setBox((b) => (b.left === l ? b : { ...b, left: l }));
        }}
      >
        <div className="relative" style={{ width: listWidth + gridW }}>
          {/* Header */}
          <div className="flex border-b border-foreground/8" style={{ height: HEAD }}>
            <div className="sticky left-0 z-30 flex flex-none items-center gap-3 border-r border-foreground/8 bg-card px-4 text-[12px] text-muted-foreground" style={{ width: listWidth }}>
              {compact ? (
                <span className="font-medium text-foreground">{cornerMonth}</span>
              ) : (
                <>
                  <span className="min-w-0 flex-1">Work item</span>
                  <span className="w-14">ID</span>
                  <span className="w-8 text-right">Days</span>
                </>
              )}
            </div>
            <div aria-hidden="true" className="relative flex-none" style={{ width: gridW }}>
              {monthStarts.map((d, i) => (
                <span
                  key={d}
                  className={cn("absolute top-0 flex h-6 items-end pl-1.5 text-[12px] font-medium text-foreground", i > 0 && "border-l border-foreground/10")}
                  style={{ left: left(d), height: wide ? 18 : 24 }}
                >
                  {wide ? month(d, { month: "short", year: "numeric" }) : i === 0 || new Date(d * 86_400_000).getUTCMonth() === 0 ? month(d, { month: "long", year: "numeric" }) : month(d, { month: "long" })}
                </span>
              ))}
              {wide
                ? dayCells.map((d) => (
                    <span key={d} className="absolute flex flex-col items-center text-[11px] leading-4 text-muted-foreground" style={{ left: left(d), width: dw, top: 18 }}>
                      <span>{month(d, { weekday: "narrow" })}</span>
                      <span className={cn("mt-0.5 rounded-full px-1 text-[13px] tabular-nums text-foreground", d === todayDay && "bg-foreground font-semibold text-background")}>{new Date(d * 86_400_000).getUTCDate()}</span>
                    </span>
                  ))
                : mondays.map((d) => (
                    <span key={d} className="absolute bottom-0 flex h-[26px] items-center border-l border-foreground/10 pl-1.5 text-[11px] text-muted-foreground tabular-nums" style={{ left: left(d) }}>
                      {new Date(d * 86_400_000).getUTCDate()}
                    </span>
                  ))}
              {hasToday && !wide && (
                <span className="absolute bottom-1 z-10 -translate-x-1/2 rounded-full bg-foreground px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-background" style={{ left: todayCenter }}>
                  {month(todayDay, { weekday: "short" })} {new Date(todayDay * 86_400_000).getUTCDate()}
                </span>
              )}
            </div>
          </div>

          {/* Weekends, week lines, today */}
          <div aria-hidden="true" className="pointer-events-none absolute" style={{ left: listWidth, top: HEAD, width: gridW, height: bodyH }}>
            {dayCells.filter((d) => weekendSet.has(dow(d))).map((d) => (
              <span key={d} className={cn("absolute inset-y-0", HATCH)} style={{ left: left(d), width: dw }} />
            ))}
            {!wide && mondays.map((d) => <span key={d} className="absolute inset-y-0 w-px bg-foreground/8" style={{ left: left(d) }} />)}
            {hasToday && <span className="absolute inset-y-0 z-[1] w-px bg-foreground/80" style={{ left: todayCenter }} />}
          </div>

          {/* Dependencies */}
          <svg aria-hidden="true" className="pointer-events-none absolute overflow-visible" width={gridW} height={bodyH} style={{ left: listWidth, top: HEAD }}>
            {edgeList.map(({ from, to }) => {
              const a = byId.get(from)!;
              const b = byId.get(to)!;
              const ga = geometry(a);
              const gb = geometry(b);
              const y1 = centers.get(from)!;
              const y2 = centers.get(to)!;
              const isBroken = broken.has(`${from}>${to}`);
              const inked = proposalIds.size > 0 && (proposalIds.has(from) || proposalIds.has(to));
              const dim = proposalIds.size > 0 && !inked;
              return (
                <g key={`${from}>${to}`} className={isBroken ? "text-red-500" : inked ? "text-foreground" : dim ? "text-foreground/25" : "text-foreground/45"}>
                  <path d={elbow(ga.right, y1, gb.tip, y2)} fill="none" stroke="currentColor" strokeWidth={isBroken || inked ? 1.5 : 1} strokeLinejoin="round" />
                  <path d={`M${gb.tip} ${y2}L${gb.tip - 5} ${y2 - 3.5}L${gb.tip - 5} ${y2 + 3.5}Z`} fill="currentColor" />
                </g>
              );
            })}
          </svg>

          <div role="list" aria-label={`${ariaLabel} items`}>
            {rows.map((row) => {
              if (row.type === "group") return renderGroup(row);
              if (row.type === "expanded") {
                return (
                  <div key={row.key} role="listitem" className="border-t border-foreground/[0.04]" style={{ height: row.h }}>
                    <div ref={expRef} className="flex w-full">
                      {expanded?.list ? (
                        <>
                          <div className="sticky left-0 z-20 flex-none border-r border-foreground/8 bg-card" style={{ width: listWidth }}>
                            {expanded.list}
                          </div>
                          <div className="relative flex-none" style={{ width: gridW }}>
                            <div className="sticky z-[3]" style={{ left: listWidth, width: viewW || undefined }}>
                              {expanded.content}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="sticky left-0 z-20 bg-card" style={{ width: box.w || undefined }}>
                          {expanded?.content}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }
              return renderItem(row.item);
            })}
          </div>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {live}
      </p>
    </section>
  );

  function renderGroup(row: Extract<Row, { type: "group" }>) {
    const { group, items: members } = row;
    const open = !collapsed.includes(group.id);
    const done = members.filter((m) => m.status === "done").length;
    const lo = members.length ? Math.min(...members.map((m) => toDay(m.start))) : 0;
    const hi = members.length ? Math.max(...members.map((m) => toDay(m.milestone ? m.start : m.end))) : 0;
    const span = members.length ? barBox({ start: fromDay(lo), end: fromDay(hi) }, range.start, dw) : null;
    return (
      <div key={row.key} role="listitem" className="flex border-t border-foreground/8 bg-foreground/[0.015] first:border-t-0" style={{ height: ROW }}>
        <div
          className="sticky left-0 z-20 flex flex-none items-center gap-2 border-r border-foreground/8 bg-card bg-[linear-gradient(color-mix(in_srgb,var(--foreground)_1.5%,transparent),color-mix(in_srgb,var(--foreground)_1.5%,transparent))] px-2"
          style={{ width: listWidth }}
        >
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${rootId}-${group.id}`}
            onClick={() => toggleGroup(group.id)}
            className={cn("flex items-center gap-1.5 rounded-md px-1 py-1 text-left font-semibold text-foreground", compact ? "flex-none" : "min-w-0 flex-1", focusRing)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", !open && "-rotate-90")}>
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {group.icon != null && !compact && (
              <span aria-hidden="true" className={cn(TILE, "ml-0.5")} style={{ width: 20, height: 20, fontSize: 11, lineHeight: 1 }}>
                {group.icon}
              </span>
            )}
            <span className={compact ? "whitespace-nowrap" : "truncate"}>{group.title}</span>
            <span className="font-normal text-muted-foreground tabular-nums">{members.length}</span>
          </button>
          {!compact && (
            <span className="flex-none pr-2 text-[12px] text-muted-foreground tabular-nums">
              {done} of {members.length} done
            </span>
          )}
        </div>
        <div aria-hidden="true" id={`${rootId}-${group.id}`} className="relative flex-none" style={{ width: gridW }}>
          {span && <span className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-foreground/12" style={{ left: span.left, width: span.width }} />}
        </div>
      </div>
    );
  }

  function renderItem(item: GanttItem) {
    const orig = originals.get(item.id) ?? item;
    const change = proposed.get(item.id);
    const late = lateDays(item, today);
    const tone = toneOf(item, late);
    const isSel = selected === item.id;
    const isDragging = drag?.id === item.id;
    const g = geometry(item);
    const y = ROW;
    const brokenFrom = (item.deps ?? []).filter((d) => broken.has(`${d}>${item.id}`));
    const range1 = item.milestone ? formatDay(item.start, locale) : formatRange(item.start, item.end, locale);
    const len = item.milestone ? 0 : spanDays(item);
    const shift = change ? toDay(item.end) - toDay(orig.end) || toDay(item.start) - toDay(orig.start) : 0;
    const stateText = item.milestone ? "Milestone" : late > 0 ? `${late} ${late === 1 ? "day" : "days"} over` : item.status === "running" ? `Running${item.progress != null ? `, ${pct(item.progress)}%` : ""}` : STATE_LABEL[item.status ?? "planned"];
    const label = [`${item.id} ${item.title}`, range1, stateText, ownerLabel(item.owner), ...brokenFrom.map((d) => `starts before ${d} ends`), ...(item.note ? [item.note] : []), ...(change ? [`proposed ${shift > 0 ? "+" : ""}${shift}d`] : [])].join(", ");
    const hidden = g.right <= box.left;
    const beyond = g.left >= box.left + viewW && viewW > 0;
    const showProgress = (item.status === "in_progress" || item.status === "running") && item.progress != null;
    const editable = !readOnly && !proposed.has(item.id);
    const textW = (s: string) => s.length * 6.4 + 8;

    // What goes after the bar.
    let tail: ReactNode = null;
    let tailLeft = g.right + 8;
    if (item.milestone) {
      tailLeft = g.left + 7 + 10;
      tail = <span className="text-foreground">{formatDay(item.start, locale)}</span>;
    } else {
      const parts: ReactNode[] = [];
      let ownerText = item.owner ? (item.owner.kind === "agent" ? item.owner.name : "") : "Unassigned";
      if (ownerText && g.right + 8 + textW(ownerText) > gridW - 4 && ownerText.includes(" · ")) ownerText = ownerText.split(" · ")[0]!;
      if (late > 0) {
        tailLeft = barBox({ start: fromDay(toDay(item.end) + 1), end: today }, range.start, dw).left + barBox({ start: fromDay(toDay(item.end) + 1), end: today }, range.start, dw).width + 10;
      }
      if (ownerText) parts.push(<span key="o" className="text-muted-foreground">{ownerText}</span>);
      if (item.note) parts.push(<span key="n" className="text-muted-foreground">{item.note}</span>);
      if (brokenFrom.length) parts.push(<span key="b" className="font-medium text-red-600 dark:text-red-400">Starts before {brokenFrom.join(", ")} ends</span>);
      if (item.status === "running" && item.progress != null) parts.push(<span key="r" className="text-sky-700 dark:text-sky-300">Running {pct(item.progress)}%</span>);
      if (late > 0) parts.push(<span key="l" className="font-medium text-red-600 dark:text-red-400">{late}d over</span>);
      // late first when it stands alone, otherwise after the owner
      tail = parts.length ? parts.length === 1 ? parts[0] : <span className="flex items-center gap-1.5">{parts}</span> : null;
    }
    const proposedChip = change && shift !== 0 ? `${shift > 0 ? "+" : ""}${shift}d` : null;
    const tipText = isDragging && drag!.kind === "move" ? `${range1} · ${drag!.days > 0 ? "+" : ""}${drag!.days}d` : item.milestone ? range1 : `${range1} · ${len} ${len === 1 ? "day" : "days"}`;
    const overrun = late > 0 && !change ? barBox({ start: fromDay(toDay(item.end) + 1), end: today }, range.start, dw) : null;
    const ghost = change || isDragging ? orig : null;
    const ghostBox = ghost ? (item.milestone ? { left: geometry(ghost).left, width: 14 } : barBox(ghost, range.start, dw)) : null;
    const activeLink = linkFrom === item.id;

    return (
      <div key={item.id} role="listitem" className={cn("group/row flex border-t border-foreground/[0.04]", isSel && "bg-foreground/[0.03]")} style={{ height: y }}>
        <div className={cn("sticky left-0 z-20 flex flex-none items-center gap-2.5 border-r border-foreground/8 bg-card px-4", isSel && "shadow-[inset_2px_0_0_var(--foreground)]")} style={{ width: listWidth }}>
          {compact ? (
            <button type="button" onClick={() => { select(item.id); setFocusId(item.id); reveal(item); }} className={cn("flex min-w-0 flex-1 flex-col items-start rounded-md text-left", focusRing)}>
              <span className="font-mono text-[11px] leading-4 text-muted-foreground">{item.id}</span>
              <span className="w-full truncate leading-5 text-foreground">{item.title}</span>
            </button>
          ) : (
            <>
              {item.icon != null && (
                <span aria-hidden="true" className={TILE} style={{ width: 24, height: 24, fontSize: 13, lineHeight: 1 }}>
                  {item.icon}
                </span>
              )}
              <button type="button" onClick={() => { select(item.id); setFocusId(item.id); reveal(item); }} className={cn("min-w-0 flex-1 truncate rounded-md text-left text-foreground", focusRing)}>
                {item.title}
              </button>
              <span className="w-14 flex-none font-mono text-[11px] text-muted-foreground">{item.id}</span>
              <span className="w-8 flex-none text-right text-muted-foreground tabular-nums">{item.milestone ? "-" : `${len}d`}</span>
            </>
          )}
        </div>
        <div className={cn("relative flex-none", !item.milestone && undefined)} style={{ width: gridW }}>
          {ghostBox && <span aria-hidden="true" className="absolute rounded-md border border-dashed border-foreground/35" style={{ left: ghostBox.left, width: ghostBox.width, top: (ROW - BAR_H) / 2 - 0, height: BAR_H }} />}
          {overrun && <span aria-hidden="true" className="absolute rounded-md border border-dashed border-red-500/70 bg-red-500/8" style={{ left: overrun.left, width: overrun.width, top: 8, height: BAR_H }} />}
          {isDragging && g.width > 0 && (
            <>
              <span aria-hidden="true" className="absolute -inset-y-px w-px border-l border-dashed border-foreground/40" style={{ left: g.left - 2 }} />
              <span aria-hidden="true" className="absolute -inset-y-px w-px border-l border-dashed border-foreground/40" style={{ left: g.right + 2 }} />
            </>
          )}
          {/* A bar starting on the first day can't scroll clear of the sticky column; its ring paints above it while focused. */}
          <div className="group/bar absolute has-[:focus-visible]:z-30" style={item.milestone ? { left: g.left, top: 11 } : { left: g.left, width: g.width, top: 8, height: BAR_H }}>
            <button
              type="button"
              data-gantt-bar={item.id}
              tabIndex={tabId === item.id ? 0 : -1}
              aria-label={label}
              aria-pressed={isSel}
              aria-keyshortcuts="ArrowLeft ArrowRight Shift+ArrowLeft Shift+ArrowRight Enter D Escape"
              onFocus={(e) => {
                setFocusId(item.id);
                revealFocused(e, item);
              }}
              onKeyDown={(e) => onBarKeyDown(e, item)}
              onPointerDown={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - r.left;
                const kind: Drag["kind"] = !item.milestone && isSel && x <= 5 ? "start" : !item.milestone && isSel && x >= r.width - 5 ? "end" : "move";
                startDrag(e, item, kind);
              }}
              onPointerMove={moveDrag}
              onPointerUp={(e) => endDrag(e)}
              onPointerCancel={(e) => endDrag(e, true)}
              className={cn(
                "relative touch-none select-none",
                focusRing,
                item.milestone
                  ? cn("block size-[14px] rotate-45 rounded-[3px] bg-foreground", isSel && "ring-2 ring-foreground ring-offset-2 ring-offset-card")
                  : cn(
                      "flex size-full items-center overflow-hidden rounded-md px-[3px] ring-inset transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                      change || isSel ? "bg-card ring-2 ring-foreground" : cn("ring-1", TONE_CLASS[tone], "hover:ring-foreground/40"),
                      isDragging && "shadow-[0_6px_16px_-6px_rgb(0_0_0/0.35)]",
                      activeLink && "outline-2 outline-offset-2 outline-dashed outline-foreground",
                      editable && "cursor-grab active:cursor-grabbing",
                    ),
              )}
            >
              {!item.milestone && (
                <>
                  {showProgress && !change && <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-sky-500/30" style={{ width: `${pct(item.progress!)}%` }} />}
                  <Owner owner={item.owner} />
                  {tone === "done" && !change && <Check />}
                  {item.status === "running" && !change && <span aria-hidden="true" className="relative mr-0.5 ml-auto size-2 flex-none rounded-full bg-sky-500 ring-2 ring-background" />}
                </>
              )}
            </button>
            {isSel && editable && !item.milestone && (
              <>
                <span aria-hidden="true" className="absolute top-1/2 -left-[3px] h-[14px] w-[6px] -translate-y-1/2 cursor-ew-resize touch-none rounded-[2px] bg-foreground" onPointerDown={(e) => startDrag(e, item, "start")} onPointerMove={moveDrag} onPointerUp={(e) => endDrag(e)} onPointerCancel={(e) => endDrag(e, true)} />
                <span aria-hidden="true" className="absolute top-1/2 -right-[3px] h-[14px] w-[6px] -translate-y-1/2 cursor-ew-resize touch-none rounded-[2px] bg-foreground" onPointerDown={(e) => startDrag(e, item, "end")} onPointerMove={moveDrag} onPointerUp={(e) => endDrag(e)} onPointerCancel={(e) => endDrag(e, true)} />
              </>
            )}
            <span aria-hidden="true" className={cn(TIP, isDragging && "opacity-100")} style={{ left: item.milestone ? 14 : "100%" }}>
              {tipText}
            </span>
          </div>
          {proposedChip && (
            <span className="absolute top-1/2 -translate-y-1/2 rounded-md bg-foreground/8 px-1.5 py-0.5 text-[11px] font-medium text-foreground tabular-nums" style={{ left: g.right + 8 }}>
              {proposedChip}
            </span>
          )}
          {tail && !hidden && !proposedChip && (
            <span className="absolute top-1/2 z-[2] -mx-1 -translate-y-1/2 rounded-sm bg-card px-1 text-[12px] whitespace-nowrap" style={{ left: tailLeft }}>
              {tail}
            </span>
          )}
          {hidden && (
            <span aria-hidden="true" className="absolute top-1/2 z-10 -translate-y-1/2 text-[12px] whitespace-nowrap text-muted-foreground" style={{ left: box.left + 6 }}>
              ← {formatDay(item.milestone ? item.start : item.end, locale)}
            </span>
          )}
          {beyond && (
            <span aria-hidden="true" className="absolute top-1/2 z-10 -translate-y-1/2 text-[12px] whitespace-nowrap text-muted-foreground" style={{ left: box.left + viewW - 6, transform: "translate(-100%, -50%)" }}>
              {formatDay(item.start, locale)} →
            </span>
          )}
        </div>
      </div>
    );
  }
}

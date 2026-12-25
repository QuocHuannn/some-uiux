"use client";
/* Event Calendar: day, week, month and agenda views for scheduled work. Drag across empty time, or click it, to book a slot; drag an event to move
   it, drag its top or bottom edge to resize it. Everything snaps, nothing animates while the pointer moves, and a change you reject settles back.
   Time zones and clock changes use Intl through the calendar's zone helpers: no date library. The component never edits `events`: you do. */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { localZone, zoneLabel } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { FALLBACK_COLOR, MIN, STATUS_DOT, STATUS_WORD, addDays, cronWords, dayKey, dayMinutes, dayStart, diffDays, fmtAgenda, fmtHour, fmtLong, fmtMonth, fmtMonthShort, fmtTime, fmtWeekday, formatDuration, isLocked, monthWeeks, placeOverlaps, sameDay, snapTo, startOfWeek, ymdOf, type CalendarEvent, type CalendarSource, type CalendarView, type ChangeKind, type CreateSource, type EventDraft, type Ymd } from "./event-calendar-utils";

export type { CalendarEvent, CalendarSource, CalendarView, ChangeKind, CreateSource, EventDraft, EventStatus } from "./event-calendar-utils";
export { cronWords, placeOverlaps, snapTo } from "./event-calendar-utils";

/** What onEventChange may return: nothing or true accepts, false (or a rejection) puts the block back. */
export type ChangeResult = void | boolean | Promise<void | boolean>;

export interface CreateRenderContext {
  draft: EventDraft;
  source: CreateSource;
  /** The event being edited, when the card was opened with Edit. */
  editing?: CalendarEvent;
  save: (draft: EventDraft) => void;
  cancel: () => void;
}

export interface EventCalendarProps {
  events: CalendarEvent[];
  view?: CalendarView;
  defaultView?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
  /** Month cells show titles ("chips") or dots. Default "chips". */
  monthDensity?: "chips" | "dots";
  /** Below this container width (not the viewport) it opens on Day with a week strip, Week reads as the agenda, Month shows dots and quick-create is a bottom sheet. 0 turns it off. Default 640. */
  agendaBelow?: number;
  /** Any instant in the day or week. Default now. */
  date?: Date;
  defaultDate?: Date;
  onDateChange?: (date: Date) => void;
  /** IANA zone the grid is read in. Default the viewer's. */
  timeZone?: string;
  locale?: string;
  /** 0 Sunday to 6 Saturday. Default 1. */
  weekStartsOn?: number;
  /** Minutes one step of dragging, resizing and the keyboard is. Default 15. */
  snap?: 5 | 10 | 15 | 30;
  /** Minutes an event made with a click lasts. Default 30. */
  defaultDuration?: number;
  /** Pixels per hour. Default 48. */
  hourHeight?: number;
  /** Height of the calendar, in pixels. Default 560. */
  height?: number;
  /** The hour in view when it opens. Default 8. */
  scrollToHour?: number;
  /** Fill the Calendar select of the quick-create card and set event colours. */
  calendars?: CalendarSource[];
  /** Fill the Agent select of the quick-create card. */
  agents?: string[];
  /** The card was saved. `source` is how it was started. */
  onCreate?: (draft: EventDraft, source: CreateSource) => void;
  /** A move or resize was dropped. Return false (or reject) to put it back. */
  onEventChange?: (event: CalendarEvent, next: { start: Date; end: Date }, kind: ChangeKind) => ChangeResult;
  /** Tapping an event opens its detail card. false turns it off. Default true. */
  detail?: boolean;
  /** Replaces the body of the detail card. */
  renderDetail?: (event: CalendarEvent, close: () => void) => ReactNode;
  onEventUpdate?: (event: CalendarEvent, draft: EventDraft) => void;
  onEventDuplicate?: (event: CalendarEvent) => void;
  onEventDelete?: (event: CalendarEvent) => void;
  onEventRestore?: (event: CalendarEvent) => void;
  onRunNow?: (event: CalendarEvent) => void;
  onOpenTrace?: (event: CalendarEvent) => void;
  /** A click or Enter on an event. */
  onEventOpen?: (event: CalendarEvent) => void;
  /** Replaces the body of the quick-create card. */
  renderCreate?: (ctx: CreateRenderContext) => ReactNode;
  /** Pins the clock (tests, demos). */
  now?: Date;
  className?: string;
}

const LABEL_W = 48;
const CARD_W = 304;
const HOLD_MS = 250;
const MOVE_PX = 4;

/** How a tentative event (an invitation not answered yet) reads to a screen reader and in the agenda. */
const TENTATIVE = "not answered yet";

/** A dot or colour: the event's own, its calendar's, red when a run failed. */
function colorOf(e: CalendarEvent, sources: CalendarSource[]) {
  if (e.status === "failed") return "var(--color-red-500, #ef4444)";
  return e.color ?? sources.find((s) => s.id === e.calendarId)?.color ?? FALLBACK_COLOR;
}
const tint = (c: string, pct: number, over = "var(--background)") => `color-mix(in srgb, ${c} ${pct}%, ${over})`;
/** The map without one key. */
function without<T>(map: Record<string, T>, id: string) {
  const rest = { ...map };
  delete rest[id];
  return rest;
}

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d={dir === "left" ? "M9.5 3.5L5 8l4.5 4.5" : "M6.5 3.5L11 8l-4.5 4.5"} />
  </svg>
);
const Lock = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5.5a2.5 2.5 0 0 1 5 0V7" />
  </svg>
);

/** A status dot that pops when the status changes (and is still the first time). */
function StatusMark({ status, className }: { status?: CalendarEvent["status"]; className?: string }) {
  const prev = useRef(status);
  const [pops, setPops] = useState(0);
  useEffect(() => {
    if (prev.current !== status) {
      prev.current = status;
      setPops((n) => n + 1);
    }
  }, [status]);
  if (!status) return null;
  return <span key={pops} aria-hidden="true" className={cn("size-1.5 flex-none rounded-full motion-reduce:animate-none", pops > 0 && "animate-[su-pop_180ms_var(--su-ease-out)]", className)} style={{ background: STATUS_DOT[status] }} />;
}

interface Gesture {
  kind: "event" | "create" | "chip";
  id?: string;
  mode?: ChangeKind;
  x: number;
  y: number;
  pointerId: number;
  touch: boolean;
  armed: boolean;
  timer?: ReturnType<typeof setTimeout>;
  /** create: the minute and column the press began at. */
  col: number;
  min: number;
  startedAt?: { start: Date; end: Date };
  anchorEl?: HTMLElement | null;
}

interface Drag {
  id: string;
  kind: ChangeKind;
  start: Date;
  end: Date;
}

type Panel = { type: "detail"; id: string; anchor: DOMRect } | { type: "create"; draft: EventDraft; source: CreateSource; anchor: DOMRect; editing?: CalendarEvent };

export function EventCalendar({
  events,
  view: viewProp,
  defaultView,
  onViewChange,
  monthDensity = "chips",
  agendaBelow = 640,
  date: dateProp,
  defaultDate,
  onDateChange,
  timeZone,
  locale,
  weekStartsOn = 1,
  snap = 15,
  defaultDuration = 30,
  hourHeight = 48,
  height = 560,
  scrollToHour = 8,
  calendars = [],
  agents = [],
  onCreate,
  onEventChange,
  detail = true,
  renderDetail,
  onEventUpdate,
  onEventDuplicate,
  onEventDelete,
  onEventRestore,
  onRunNow,
  onOpenTrace,
  onEventOpen,
  renderCreate,
  now: nowProp,
  className,
}: EventCalendarProps) {
  const tz = timeZone ?? localZone();
  const helpId = useId();
  const root = useRef<HTMLElement>(null);
  const gridEl = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [{ width, height: rootH }, setSize] = useState({ width: 0, height: 0 });
  const narrow = agendaBelow > 0 && width > 0 && width < agendaBelow;

  /* The clock: pinned, or the real one each 30 seconds. The real one starts after mount, so the server render matches:
     until then there is no today mark and no now line. */
  const [tick, setTick] = useState<number | null>(null);
  useEffect(() => {
    if (nowProp) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setTick(Date.now());
    const t = setInterval(() => setTick(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [nowProp]);
  const now = nowProp ?? (tick === null ? null : new Date(tick));
  const today = now ? ymdOf(now, tz) : null;
  const isTodayYmd = (d: Ymd) => !!today && sameDay(d, today);

  /* View and date: controlled or kept. */
  const [ownView, setOwnView] = useState<CalendarView>(defaultView ?? "week");
  const view = viewProp ?? ownView;
  const setView = (v: CalendarView) => {
    if (viewProp === undefined) setOwnView(v);
    onViewChange?.(v);
  };
  // Narrow on first sight and no view asked for: open on one day.
  const [opened, setOpened] = useState(false);
  if (width > 0 && !opened) {
    setOpened(true);
    if (narrow && viewProp === undefined && defaultView === undefined) setOwnView("day");
  }
  // Without a date, default date or pinned clock the calendar opens on now, read after mount; until then the grid waits.
  const [ownDate, setOwnDate] = useState<Date | null>(defaultDate ?? nowProp ?? null);
  useEffect(() => {
    if (ownDate) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- new Date() is read after mount so the server render matches
    setOwnDate(new Date());
  }, [ownDate]);
  const date = dateProp ?? ownDate;
  const setDate = (d: Date) => {
    if (dateProp === undefined) setOwnDate(d);
    onDateChange?.(d);
  };
  const eff: CalendarView = narrow && view === "week" ? "agenda" : view;
  const density = narrow ? "dots" : monthDensity;
  const anchor = date ? ymdOf(date, tz) : null;

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const keep = (width: number, height: number) => setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
    const box = el.getBoundingClientRect();
    keep(box.width, box.height);
    const ro = new ResizeObserver(([entry]) => entry && keep(entry.contentRect.width, el.getBoundingClientRect().height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* What is on screen. */
  const days: Ymd[] = useMemo(() => (!anchor ? [] : eff === "day" ? [anchor] : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(anchor, weekStartsOn), i))), [eff, anchor?.y, anchor?.m, anchor?.d, weekStartsOn]); // eslint-disable-line react-hooks/exhaustive-deps
  const gridMinutes = days.length ? Math.max(...days.map((d) => dayMinutes(tz, d))) : 24 * 60;
  const gridH = (gridMinutes * hourHeight) / 60;

  /* Drag state, and the changes waiting on your answer. */
  const [drag, setDrag] = useState<Drag | null>(null);
  const [lifted, setLifted] = useState<Drag | null>(null);
  const [pending, setPending] = useState<Record<string, { start: Date; end: Date }>>({});
  const [settling, setSettling] = useState<Record<string, true>>({});
  const [select, setSelect] = useState<{ col: number; from: number; to: number } | null>(null);
  const [cursor, setCursor] = useState<{ col: number; min: number } | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [undo, setUndo] = useState<CalendarEvent | null>(null);
  const [said, setSaid] = useState("");
  const gesture = useRef<Gesture | null>(null);
  const live = drag ?? lifted;

  const shown = useMemo(
    () =>
      events.map((e) => {
        const o = live && live.id === e.id ? live : pending[e.id];
        return o ? { ...e, start: o.start, end: o.end } : e;
      }),
    [events, live, pending],
  );
  const byId = useCallback((id: string) => events.find((e) => e.id === id), [events]);

  const say = (s: string) => setSaid(s);
  const describe = (title: string, start: Date, end: Date) => `${title}, ${fmtTime(start, tz, locale)} to ${fmtTime(end, tz, locale)}, ${fmtLong(start, tz, locale)}`;

  /* Scroll to the hour when the grid opens: once there is a date, which can come after mount. */
  const hasDate = !!anchor;
  useLayoutEffect(() => {
    if (hasDate && scroller.current && (eff === "day" || eff === "week")) scroller.current.scrollTop = scrollToHour * hourHeight;
  }, [hasDate, eff, scrollToHour, hourHeight]);

  /* Close cards on a press outside, and on Escape. */
  useEffect(() => {
    if (!panel) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (t?.closest("[data-ec-panel]") || t?.closest("[data-ev]")) return;
      setPanel(null);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [panel]);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(t);
  }, [undo]);

  /* Touch: once a drag is armed, stop the page from scrolling under the finger. */
  useEffect(() => {
    const el = gridEl.current;
    if (!el) return;
    const block = (e: TouchEvent) => {
      if (gesture.current?.armed) e.preventDefault();
    };
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, [eff]);

  /* ── Geometry ── */
  const rectOf = (el: Element | null | undefined) => {
    const r = el?.getBoundingClientRect();
    const base = root.current?.getBoundingClientRect();
    return r && base ? new DOMRect(r.left - base.left, r.top - base.top, r.width, r.height) : new DOMRect(8, 8, 0, 0);
  };
  const at = (cx: number, cy: number) => {
    const r = gridEl.current!.getBoundingClientRect();
    const colW = (r.width - LABEL_W) / days.length;
    const col = Math.min(days.length - 1, Math.max(0, Math.floor((cx - r.left - LABEL_W) / colW)));
    const min = Math.min(dayMinutes(tz, days[col]!), Math.max(0, ((cy - r.top) / hourHeight) * 60));
    return { col, min };
  };
  const instant = (col: number, min: number) => new Date(dayStart(tz, days[col]!).getTime() + min * MIN);
  const minutesOf = (t: Date, d: Ymd) => (t.getTime() - dayStart(tz, d).getTime()) / MIN;

  /* ── Commit a move or resize ── */
  const commit = (ev: CalendarEvent, next: { start: Date; end: Date }, kind: ChangeKind) => {
    if (next.start.getTime() === ev.start.getTime() && next.end.getTime() === ev.end.getTime()) return;
    setPending((p) => ({ ...p, [ev.id]: next }));
    let result: ChangeResult;
    try {
      result = onEventChange?.(ev, next, kind);
    } catch {
      result = false;
    }
    void Promise.resolve(result).then(
      (r) => r !== false && onEventChange !== undefined,
      () => false,
    ).then((ok) => {
      setPending((p) => without(p, ev.id));
      if (ok) return say(`${ev.title} ${kind === "move" ? "moved" : "resized"}: ${describe(ev.title, next.start, next.end)}`);
      setSettling((s) => ({ ...s, [ev.id]: true }));
      setTimeout(() => setSettling((s) => without(s, ev.id)), 220);
      say(`The change was not accepted. ${describe(ev.title, ev.start, ev.end)}`);
    });
  };

  /* ── Pointer: time grid ── */
  const onGridPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || gesture.current) return;
    const t = e.target as HTMLElement;
    const evEl = t.closest<HTMLElement>("[data-ev]");
    const p = at(e.clientX, e.clientY);
    const touch = e.pointerType === "touch";
    const g: Gesture = { kind: evEl ? "event" : "create", x: e.clientX, y: e.clientY, pointerId: e.pointerId, touch, armed: false, col: p.col, min: p.min, anchorEl: evEl };
    if (evEl) {
      const ev = byId(evEl.dataset.ev!);
      if (!ev) return;
      g.id = ev.id;
      const handle = t.closest<HTMLElement>("[data-handle]")?.dataset.handle;
      g.mode = handle === "top" ? "resize-start" : handle === "bottom" ? "resize-end" : "move";
      g.startedAt = { start: ev.start, end: ev.end };
    } else if (touch) {
      // A swipe over empty time still scrolls; a tap books.
    }
    if (touch && evEl && !isLocked(byId(evEl.dataset.ev!)!)) g.timer = setTimeout(() => {
      if (gesture.current === g) g.armed = true;
    }, HOLD_MS);
    gesture.current = g;
    if (!touch) gridEl.current?.setPointerCapture(e.pointerId);
  };

  const onGridPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dist = Math.hypot(e.clientX - g.x, e.clientY - g.y);
    if (!g.armed) {
      if (g.touch) {
        if (dist > 8) {
          clearTimeout(g.timer);
          gesture.current = null;
        }
        return;
      }
      if (dist < MOVE_PX) return;
      if (g.kind === "event" && isLocked(byId(g.id!)!)) return;
      g.armed = true;
      setPanel(null);
    }
    // Dragging near the top or bottom edge scrolls the grid.
    const sr = scroller.current?.getBoundingClientRect();
    if (sr && scroller.current) {
      if (e.clientY < sr.top + 24) scroller.current.scrollTop -= 12;
      else if (e.clientY > sr.bottom - 24) scroller.current.scrollTop += 12;
    }
    const p = at(e.clientX, e.clientY);
    if (g.kind === "create") {
      const a = snapTo(g.min, snap, "floor");
      const b = snapTo(p.min, snap, "round");
      const col = g.col;
      const from = Math.min(a, b);
      const to = Math.max(Math.max(a, b), from + snap);
      setSelect({ col, from, to: Math.min(to, dayMinutes(tz, days[col]!)) });
      return;
    }
    const orig = g.startedAt!;
    const origDay = ymdOf(orig.start, tz);
    const dayAtDown = days[g.col]!;
    const dMin = snapTo(p.min - g.min, snap);
    if (g.mode === "move") {
      const dCol = p.col - g.col;
      const day = addDays(origDay, dCol + (diffDays(origDay, dayAtDown) === 0 ? 0 : 0));
      const startMin = Math.max(0, minutesOf(orig.start, origDay) + dMin);
      const dur = (orig.end.getTime() - orig.start.getTime()) / MIN;
      const dm = dayMinutes(tz, day);
      const s = Math.min(startMin, Math.max(0, dm - dur));
      const start = new Date(dayStart(tz, day).getTime() + s * MIN);
      setDrag({ id: g.id!, kind: "move", start, end: new Date(start.getTime() + dur * MIN) });
    } else if (g.mode === "resize-end") {
      const endMin = Math.min(dayMinutes(tz, origDay), minutesOf(orig.end, origDay) + dMin);
      const end = new Date(Math.max(orig.start.getTime() + snap * MIN, dayStart(tz, origDay).getTime() + endMin * MIN));
      setDrag({ id: g.id!, kind: "resize-end", start: orig.start, end });
    } else {
      const startMin = Math.max(0, minutesOf(orig.start, origDay) + dMin);
      const start = new Date(Math.min(orig.end.getTime() - snap * MIN, dayStart(tz, origDay).getTime() + startMin * MIN));
      setDrag({ id: g.id!, kind: "resize-start", start, end: orig.end });
    }
  };

  const endGesture = (e: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    clearTimeout(g.timer);
    gesture.current = null;
    if (gridEl.current?.hasPointerCapture(e.pointerId)) gridEl.current.releasePointerCapture(e.pointerId);
    const d = drag;
    setDrag(null);
    if (cancelled) return setSelect(null);
    if (g.kind === "event") {
      const ev = byId(g.id!);
      if (!ev) return;
      if (g.armed && d) return commit(ev, { start: d.start, end: d.end }, d.kind);
      if (!g.armed) openDetail(ev, g.anchorEl ?? null);
      return;
    }
    // Create: a drag, or a click.
    const sel = select;
    setSelect(null);
    const col = g.col;
    const day = days[col]!;
    if (g.armed && sel) {
      const start = instant(col, sel.from);
      return openCreate({ title: "", start, end: instant(col, sel.to) }, "drag", rectFor(col, sel.from, sel.to));
    }
    const from = Math.min(snapTo(g.min, snap, "floor"), Math.max(0, dayMinutes(tz, day) - defaultDuration));
    openCreate({ title: "", start: instant(col, from), end: instant(col, from + defaultDuration) }, "click", rectFor(col, from, from + defaultDuration));
  };

  /** Where a slot sits, in root coordinates, for placing a card beside it. */
  const rectFor = (col: number, from: number, to: number) => {
    const gr = rectOf(gridEl.current);
    const colW = (gr.width - LABEL_W) / days.length;
    return new DOMRect(gr.left + LABEL_W + col * colW, gr.top + (from * hourHeight) / 60, colW, ((to - from) * hourHeight) / 60);
  };

  const defaults = (start: Date, end: Date): EventDraft => ({ title: "", start, end, calendarId: calendars[0]?.id });
  const openCreate = (draft: EventDraft, source: CreateSource, anchorRect: DOMRect, editing?: CalendarEvent) => {
    setPanel({ type: "create", draft: { ...defaults(draft.start, draft.end), ...draft }, source, anchor: anchorRect, editing });
  };
  const openDetail = (ev: CalendarEvent, el: HTMLElement | null) => {
    onEventOpen?.(ev);
    if (detail) setPanel({ type: "detail", id: ev.id, anchor: rectOf(el) });
  };

  /* ── Keyboard: the grid ── */
  const onGridKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const arrows = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
    if (arrows.includes(e.key)) {
      e.preventDefault();
      const cur = cursor ?? { col: Math.max(0, days.findIndex(isTodayYmd)), min: snapTo(scrollToHour * 60, snap) };
      const next = { ...cur };
      if (e.key === "ArrowUp") next.min = Math.max(0, cur.min - snap);
      if (e.key === "ArrowDown") next.min = Math.min(dayMinutes(tz, days[cur.col]!) - snap, cur.min + snap);
      if (e.key === "ArrowLeft") next.col = Math.max(0, cur.col - 1);
      if (e.key === "ArrowRight") next.col = Math.min(days.length - 1, cur.col + 1);
      setCursor(next);
      say(`${fmtLong(instant(next.col, next.min), tz, locale)}, ${fmtTime(instant(next.col, next.min), tz, locale)}`);
      // Keep the cursor in view.
      const sc = scroller.current;
      const y = (next.min * hourHeight) / 60;
      if (sc && (y < sc.scrollTop || y + hourHeight / 4 > sc.scrollTop + sc.clientHeight)) sc.scrollTop = Math.max(0, y - sc.clientHeight / 2);
    } else if (e.key === "Enter" && cursor) {
      e.preventDefault();
      openCreate({ title: "", start: instant(cursor.col, cursor.min), end: instant(cursor.col, cursor.min + defaultDuration) }, "keyboard", rectFor(cursor.col, cursor.min, cursor.min + defaultDuration));
    } else if (e.key === "Escape") setCursor(null);
  };

  /* ── Keyboard: an event ── */
  const onEventKeyDown = (e: ReactKeyboardEvent<HTMLElement>, ev: CalendarEvent) => {
    const cur = lifted && lifted.id === ev.id ? lifted : null;
    if (!cur) {
      if (e.key === "Enter") {
        e.preventDefault();
        return openDetail(ev, e.currentTarget);
      }
      if (e.key === " " || e.key.toLowerCase() === "m") {
        e.preventDefault();
        if (isLocked(ev)) return say(`${ev.title} is a finished run and can't be moved`);
        setLifted({ id: ev.id, kind: "move", start: ev.start, end: ev.end });
        say(`${describe(ev.title, ev.start, ev.end)}. Picked up. Arrow keys move it, Shift and Up or Down resize it, Enter drops it, Escape cancels.`);
      }
      return;
    }
    const step = snap * MIN;
    let next: Drag | null = null;
    if (e.key === "Escape") {
      e.preventDefault();
      setLifted(null);
      return say(`Cancelled. ${describe(ev.title, ev.start, ev.end)}`);
    }
    if (e.key === "Enter") {
      e.preventDefault();
      setLifted(null);
      // The block on screen already carries the lifted times: compare with, and report, the event as it was.
      return commit(byId(ev.id) ?? ev, { start: cur.start, end: cur.end }, cur.kind);
    }
    const sign = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    const side = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!sign && !side) return;
    e.preventDefault();
    const dur = cur.end.getTime() - cur.start.getTime();
    if (e.shiftKey && sign) {
      if (e.altKey) {
        const start = new Date(Math.min(cur.end.getTime() - step, cur.start.getTime() + sign * step));
        next = { ...cur, kind: "resize-start", start };
      } else {
        const end = new Date(Math.max(cur.start.getTime() + step, cur.end.getTime() + sign * step));
        next = { ...cur, kind: "resize-end", end };
      }
    } else if (sign) {
      const start = new Date(cur.start.getTime() + sign * step);
      next = { ...cur, kind: "move", start, end: new Date(start.getTime() + dur) };
    } else {
      const day = addDays(ymdOf(cur.start, tz), side);
      const start = new Date(dayStart(tz, day).getTime() + (cur.start.getTime() - dayStart(tz, ymdOf(cur.start, tz)).getTime()));
      next = { ...cur, kind: "move", start, end: new Date(start.getTime() + dur) };
    }
    setLifted(next);
    say(describe(ev.title, next.start, next.end));
  };

  /* ── Month: chips ── */
  const moveByDays = (ev: CalendarEvent, n: number) => {
    const from = ymdOf(ev.start, tz);
    const shift = dayStart(tz, addDays(from, n)).getTime() - dayStart(tz, from).getTime();
    const dur = ev.end.getTime() - ev.start.getTime();
    const start = new Date(ev.start.getTime() + shift);
    commit(ev, { start, end: new Date(start.getTime() + dur) }, "move");
  };
  /** Lets go of the chip being held, without a move. */
  const dropChip = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => dropChip.current?.(), []);
  const onChipPointerDown = (e: ReactPointerEvent<HTMLElement>, ev: CalendarEvent) => {
    if (e.button !== 0 || gesture.current) return;
    const touch = e.pointerType === "touch";
    const g: Gesture = { kind: "chip", id: ev.id, mode: "move", x: e.clientX, y: e.clientY, pointerId: e.pointerId, touch, armed: false, col: 0, min: 0, anchorEl: e.currentTarget };
    if (touch && !isLocked(ev)) g.timer = setTimeout(() => (g.armed = true), HOLD_MS);
    gesture.current = g;
    const stop = () => {
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      document.removeEventListener("pointermove", move);
      clearTimeout(g.timer);
      gesture.current = null;
    };
    const up = (u: PointerEvent) => {
      stop();
      setHoverDay(null);
      if (u.type === "pointercancel") return;
      if (!g.armed) return openDetail(ev, g.anchorEl ?? null);
      const cell = document.elementFromPoint(u.clientX, u.clientY)?.closest<HTMLElement>("[data-day]");
      const key = cell?.dataset.day;
      if (!key) return;
      const [y, m, d] = key.split("-").map(Number);
      const n = diffDays(ymdOf(ev.start, tz), { y: y!, m: m!, d: d! });
      if (n !== 0 && !isLocked(ev)) moveByDays(ev, n);
    };
    const move = (m: PointerEvent) => {
      if (!g.armed && !g.touch && Math.hypot(m.clientX - g.x, m.clientY - g.y) > MOVE_PX && !isLocked(ev)) g.armed = true;
      if (g.armed) setHoverDay(document.elementFromPoint(m.clientX, m.clientY)?.closest<HTMLElement>("[data-day]")?.dataset.day ?? null);
    };
    dropChip.current = stop;
    document.addEventListener("pointerup", up);
    // The page took the touch for a scroll: nothing is moved.
    document.addEventListener("pointercancel", up);
    document.addEventListener("pointermove", move);
  };
  const [hoverDay, setHoverDay] = useState<string | null>(null);
  const onChipKeyDown = (e: ReactKeyboardEvent<HTMLElement>, ev: CalendarEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      return openDetail(ev, e.currentTarget);
    }
    if (!e.altKey || isLocked(ev)) return;
    const n = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" ? -7 : e.key === "ArrowDown" ? 7 : 0;
    if (!n) return;
    e.preventDefault();
    moveByDays(ev, n);
  };
  const bookDay = (d: Ymd, el: HTMLElement) => {
    const start = new Date(dayStart(tz, d).getTime() + 9 * 60 * MIN);
    openCreate({ title: "", start, end: new Date(start.getTime() + defaultDuration * MIN) }, "click", rectOf(el));
  };

  /* ── Header ── */
  const unit = eff === "day" ? "day" : eff === "month" ? "month" : "week";
  const shiftDate = (dir: 1 | -1) => {
    if (!anchor) return;
    if (eff === "month") {
      const t = { y: anchor.y, m: anchor.m + dir, d: 1 };
      const nd = addDays(t, 0);
      const last = addDays({ y: nd.y, m: nd.m + 1, d: 1 }, -1).d;
      const keep = { ...nd, d: Math.min(anchor.d, last) };
      return setDate(new Date(dayStart(tz, keep).getTime() + 12 * 60 * MIN));
    }
    const n = eff === "day" ? 1 : 7;
    setDate(new Date(dayStart(tz, addDays(anchor, dir * n)).getTime() + 12 * 60 * MIN));
  };
  const title = (() => {
    if (!anchor) return "\u00a0";
    if (eff === "day") return fmtLong(dayStart(tz, anchor), tz, locale);
    const first = dayStart(tz, eff === "month" ? { ...anchor, d: 1 } : days[0]!);
    const last = dayStart(tz, days[6] ?? anchor);
    if (eff !== "month" && days[0] && days[6] && days[0].m !== days[6].m) return `${fmtMonthShort(first, tz, locale)} – ${fmtMonth(last, tz, locale)}`;
    return fmtMonth(first, tz, locale);
  })();
  const zoneText = now ? zoneLabel(tz, now, locale) : "";
  const offset = /\(([^)]+)\)/.exec(zoneText)?.[1] ?? tz;

  /* ── Events of a day ── */
  const timed = (d: Ymd) => {
    const s = dayStart(tz, d).getTime();
    const e = dayStart(tz, addDays(d, 1)).getTime();
    return shown.filter((x) => !x.allDay && x.start.getTime() < e && x.end.getTime() > s);
  };
  const allDayOf = (d: Ymd) => {
    const s = dayStart(tz, d).getTime();
    const e = dayStart(tz, addDays(d, 1)).getTime();
    return shown.filter((x) => x.allDay && x.start.getTime() < e && x.end.getTime() > s);
  };
  const anyOf = (d: Ymd) => [...allDayOf(d), ...timed(d)].sort((a, b) => Number(!!b.allDay) - Number(!!a.allDay) || a.start.getTime() - b.start.getTime());

  const selected = panel?.type === "detail" ? panel.id : undefined;

  /* ── Time grid ── */
  const hours = Array.from({ length: Math.ceil(gridMinutes / 60) }, (_, i) => i);
  const cols = `${LABEL_W}px repeat(${days.length}, minmax(0, 1fr))`;
  const nowCol = days.findIndex(isTodayYmd);
  const first = days[0] ? dayStart(tz, days[0]).getTime() : 0;
  const timeGrid = days[0] && (eff === "day" || eff === "week") && (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid border-b border-border" style={{ gridTemplateColumns: cols }}>
        <div />
        {days.map((d) => {
          const t = dayStart(tz, d);
          const isToday = isTodayYmd(d);
          return (
            <div key={dayKey(d)} className="flex flex-col items-center gap-0.5 border-l border-border py-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">{fmtWeekday(new Date(t.getTime() + 12 * 60 * MIN), tz, locale)}</span>
              <span className={cn("grid size-7 place-items-center rounded-full text-[13.5px] font-semibold tabular-nums", isToday && "bg-primary text-primary-foreground")} aria-label={`${fmtLong(new Date(t.getTime() + 12 * 60 * MIN), tz, locale)}${isToday ? ", today" : ""}`}>
                {d.d}
              </span>
            </div>
          );
        })}
        <div className="px-2 py-1 text-right text-[11px] text-muted-foreground">all day</div>
        {days.map((d) => (
          <div key={dayKey(d)} className="flex min-h-7 flex-col gap-0.5 border-l border-border p-0.5">
            {allDayOf(d).map((ev) => (
              <button key={ev.id} type="button" data-ev={ev.id} aria-label={ev.tentative ? `${ev.title}, ${TENTATIVE}` : undefined} onClick={(e) => openDetail(ev, e.currentTarget)} className={cn("truncate rounded-[5px] px-1.5 py-0.5 text-left text-[11.5px] font-medium", ev.tentative && "border border-dashed", focusRing)} style={{ background: tint(colorOf(ev, calendars), ev.tentative ? 6 : 16), borderColor: ev.tentative ? colorOf(ev, calendars) : undefined, color: "var(--foreground)" }}>
                {ev.title}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div
          ref={gridEl}
          role="group"
          aria-roledescription="time grid"
          aria-label={`${title}, time grid`}
          aria-describedby={helpId}
          tabIndex={0}
          onPointerDown={onGridPointerDown}
          onPointerMove={onGridPointerMove}
          onPointerUp={(e) => endGesture(e)}
          onPointerCancel={(e) => endGesture(e, true)}
          onKeyDown={onGridKeyDown}
          className={cn("relative grid touch-pan-y select-none outline-none", "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring")}
          style={{ height: gridH, gridTemplateColumns: cols }}
        >
          <div className="relative">
            {hours.map((i) => (
              <div key={i} className="absolute right-1.5 -translate-y-1/2 whitespace-nowrap text-[11px] leading-none text-muted-foreground tabular-nums" aria-hidden="true" style={{ top: (i * hourHeight) }}>
                {i === 0 ? "" : fmtHour(new Date(first + i * 60 * MIN), tz, locale)}
              </div>
            ))}
          </div>
          {days.map((d, col) => {
            const dm = dayMinutes(tz, d);
            const ds = dayStart(tz, d).getTime();
            const placed = placeOverlaps(timed(d).map((ev) => ({ ev, start: Math.max(ev.start.getTime(), ds), end: Math.min(ev.end.getTime(), ds + dm * MIN) })));
            return (
              <div key={dayKey(d)} data-slotarea="" data-col={col} role="group" aria-label={fmtLong(new Date(ds + 12 * 60 * MIN), tz, locale)} className="relative border-l border-border">
                {hours.map((i) => (
                  <div key={i} aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-border/60" style={{ top: i * hourHeight }} />
                ))}
                {dm < gridMinutes && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bg-muted/60" style={{ top: (dm * hourHeight) / 60, bottom: 0, backgroundImage: "repeating-linear-gradient(135deg, transparent 0 5px, color-mix(in srgb, var(--foreground) 6%, transparent) 5px 6px)" }} />}
                {placed.map(({ item, col: c, cols: n }) => {
                  const ev = item.ev;
                  const top = ((item.start - ds) / MIN) * hourHeight / 60;
                  const h = Math.max(16, ((item.end - item.start) / MIN) * hourHeight / 60 - 1);
                  const color = colorOf(ev, calendars);
                  const locked = isLocked(ev);
                  const isSel = selected === ev.id;
                  const active = live?.id === ev.id;
                  const tall = h >= 40;
                  const sub = [fmtTime(ev.start, tz, locale), ev.agent].filter(Boolean).join(" · ");
                  return (
                    <div
                      key={ev.id}
                      data-ev={ev.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${ev.title}, ${[ev.kind, ev.status, ev.tentative && TENTATIVE].filter(Boolean).join(", ")}${ev.kind || ev.status || ev.tentative ? ", " : ""}${fmtLong(ev.start, tz, locale)}, ${fmtTime(ev.start, tz, locale)} to ${fmtTime(ev.end, tz, locale)}`}
                      aria-roledescription="event"
                      aria-pressed={lifted?.id === ev.id ? true : undefined}
                      data-status={ev.status}
                      onKeyDown={(e) => onEventKeyDown(e, ev)}
                      className={cn(
                        "group absolute overflow-hidden rounded-[7px] px-1.5 py-1 text-left text-[11.5px] leading-tight outline-none [animation:su-fade-in_120ms_var(--su-ease-out)_both] motion-reduce:[animation:none]",
                        "transition-[background-color,color,opacity,outline-color] duration-(--su-dur-fast) ease-(--su-ease-out)",
                        settling[ev.id] && "transition-[top,height,left,width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                        locked ? "cursor-not-allowed" : active ? "cursor-grabbing" : "cursor-grab",
                        active && "z-20 shadow-lg",
                        focusRing,
                      )}
                      style={
                        {
                          top,
                          height: h,
                          left: `calc(${(c / n) * 100}% + 2px)`,
                          width: `calc(${100 / n}% - 4px)`,
                          "--ec": color,
                          background: isSel || active ? color : tint(color, ev.tentative ? 6 : 15),
                          boxShadow: ev.tentative && !(isSel || active) ? undefined : `inset 0 0 0 1px ${tint(color, isSel || active ? 100 : 40)}`,
                          border: ev.tentative && !(isSel || active) ? `1px dashed ${color}` : undefined,
                          color: isSel || active ? "white" : undefined,
                          touchAction: "none",
                        } as CSSProperties
                      }
                    >
                      {locked && <Lock className="pointer-events-none absolute top-1 right-1 size-3 text-muted-foreground opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-hover:opacity-100 group-focus-visible:opacity-100" />}
                      {!locked && <span data-handle="top" aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 cursor-ns-resize" />}
                      <span className={cn("flex items-start gap-1 font-medium", isSel || active ? "text-white" : "text-foreground")}>
                        {ev.status && <StatusMark status={ev.status} className="mt-[3px]" />}
                        <span className={cn("min-w-0", tall ? "line-clamp-2" : "truncate")}>{ev.title}</span>
                      </span>
                      {tall && <span className={cn("block truncate tabular-nums", isSel || active ? "text-white/85" : "text-foreground/80")}>{sub}</span>}
                      {!locked && <span data-handle="bottom" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize" style={{ touchAction: "none" }} />}
                    </div>
                  );
                })}
                {select?.col === col && <Ghost from={select.from} to={select.to} hh={hourHeight} title="" color={colorOf({ id: "", title: "", start: new Date(ds + select.from * MIN), end: new Date(ds + select.to * MIN), calendarId: calendars[0]?.id }, calendars)} label={`${fmtTime(new Date(ds + select.from * MIN), tz, locale)} - ${fmtTime(new Date(ds + select.to * MIN), tz, locale)}`} />}
                {panel?.type === "create" && sameDay(ymdOf(panel.draft.start, tz), d) && !panel.editing && (
                  <Ghost
                    from={minutesOf(panel.draft.start, d)}
                    to={minutesOf(panel.draft.end, d)}
                    hh={hourHeight}
                    title={panel.draft.title || "New event"}
                    color={colorOf({ id: "", title: "", start: panel.draft.start, end: panel.draft.end, calendarId: panel.draft.calendarId }, calendars)}
                    label={`${fmtTime(panel.draft.start, tz, locale)} - ${fmtTime(panel.draft.end, tz, locale)}`}
                  />
                )}
                {cursor?.col === col && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0.5 rounded-[5px] ring-2 ring-ring" style={{ top: (cursor.min * hourHeight) / 60, height: (snap * hourHeight) / 60 }} />}
                {nowCol === col && now && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-10 h-px bg-red-500" style={{ top: (((now.getTime() - ds) / MIN) * hourHeight) / 60 }}>
                    <span className="absolute -top-[2.5px] -left-1 size-1.5 rounded-full bg-red-500" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  /* ── Month ── */
  const weeks = anchor && eff === "month" ? monthWeeks(anchor, weekStartsOn) : [];
  const month = anchor && weeks[0] && (
    <div>
      <div className="grid grid-cols-7 border-b border-border">
        {weeks[0].map((d) => (
          <div key={dayKey(d)} className="py-1.5 text-center text-[11.5px] font-medium text-muted-foreground">
            {fmtWeekday(new Date(dayStart(tz, d).getTime() + 12 * 60 * MIN), tz, locale)}
          </div>
        ))}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} className="grid grid-cols-7">
          {week.map((d) => {
            const evs = anyOf(d);
            const inMonth = d.m === anchor.m;
            const isToday = isTodayYmd(d);
            const limit = density === "dots" ? 99 : 3;
            const key = dayKey(d);
            return (
              <div
                key={key}
                data-day={key}
                role="gridcell"
                onClick={(e) => e.target === e.currentTarget && bookDay(d, e.currentTarget)}
                className={cn("min-h-[92px] border-t border-l border-border p-1 first:border-l-0 [&:nth-child(7n+1)]:border-l-0", !inMonth && "bg-muted/30", hoverDay === key && "bg-muted/60")}
                style={{ minHeight: density === "dots" ? 64 : 92 }}
              >
                <div className="flex pb-1" onClick={(e) => e.target === e.currentTarget && bookDay(d, e.currentTarget)}>
                  <span className={cn("grid size-6 place-items-center rounded-full text-[12.5px] font-medium tabular-nums", isToday ? "bg-primary text-primary-foreground" : inMonth ? "text-foreground" : "text-muted-foreground")}>{d.d}</span>
                </div>
                {density === "dots" ? (
                  <div className="flex flex-wrap gap-1 px-1">
                    {evs.map((ev) => (
                      <button key={ev.id} type="button" data-ev={ev.id} aria-label={`${ev.title}, ${ev.tentative ? `${TENTATIVE}, ` : ""}${fmtTime(ev.start, tz, locale)}`} onPointerDown={(e) => onChipPointerDown(e, ev)} onKeyDown={(e) => onChipKeyDown(e, ev)} className={cn("size-2 rounded-full", focusRing)} style={{ background: colorOf(ev, calendars) }} />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    {evs.slice(0, limit).map((ev) => {
                      const color = colorOf(ev, calendars);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          data-ev={ev.id}
                          aria-label={`${ev.title}, ${ev.tentative ? `${TENTATIVE}, ` : ""}${ev.allDay ? "all day" : fmtTime(ev.start, tz, locale)}, ${fmtLong(ev.start, tz, locale)}`}
                          onPointerDown={(e) => onChipPointerDown(e, ev)}
                          onKeyDown={(e) => onChipKeyDown(e, ev)}
                          className={cn("flex min-w-0 items-center gap-1 rounded-[5px] px-1.5 py-0.5 text-left text-[11.5px] font-medium", ev.tentative && "border border-dashed", isLocked(ev) ? "cursor-pointer" : "cursor-grab", focusRing)}
                          style={{ background: tint(color, ev.tentative ? 6 : 16), boxShadow: ev.tentative ? undefined : `inset 0 0 0 1px ${tint(color, 40)}`, borderColor: ev.tentative ? color : undefined, touchAction: "none" }}
                        >
                          {ev.status && <StatusMark status={ev.status} />}
                          <span className="min-w-0 flex-1 truncate">{ev.title}</span>
                          {!ev.allDay && <span className="flex-none text-[11px] font-normal tabular-nums text-muted-foreground">{fmtTime(ev.start, tz, locale)}</span>}
                        </button>
                      );
                    })}
                    {evs.length > limit && (
                      <button type="button" onClick={() => { setDate(new Date(dayStart(tz, d).getTime() + 12 * 60 * MIN)); setView("day"); }} className={cn("self-start rounded px-1.5 text-[11.5px] text-muted-foreground hover:text-foreground", focusRing)}>
                        +{evs.length - limit} more
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );

  /* ── Agenda ── */
  const agenda = anchor && eff === "agenda" && (
    <div className="min-h-0 flex-1 overflow-y-auto" style={{ maxHeight: height }}>
      {days.map((d) => {
        const evs = anyOf(d);
        const t = new Date(dayStart(tz, d).getTime() + 12 * 60 * MIN);
        return (
          <section key={dayKey(d)} aria-label={fmtAgenda(t, tz, locale)} className="border-b border-border last:border-b-0">
            <header className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-2">
              <h3 className={cn("text-[13px] font-semibold", isTodayYmd(d) && "text-primary")}>{fmtAgenda(t, tz, locale)}</h3>
              <button type="button" aria-label={`Add an event on ${fmtLong(t, tz, locale)}`} onClick={(e) => bookDay(d, e.currentTarget)} className={cn("grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5">
                  <path d="M8 3.5v9M3.5 8h9" />
                </svg>
              </button>
            </header>
            {evs.length === 0 ? (
              <p className="px-3 py-3 text-[12.5px] text-muted-foreground">No events</p>
            ) : (
              <ul>
                {evs.map((ev) => (
                  <li key={ev.id}>
                    <button type="button" data-ev={ev.id} onClick={(e) => openDetail(ev, e.currentTarget)} className={cn("flex w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-muted/40", focusRing)}>
                      <span aria-hidden="true" className="mt-[7px] size-2 flex-none rounded-full" style={{ background: colorOf(ev, calendars) }} />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium">{ev.title}</span>
                        <span className="flex flex-wrap items-center gap-x-1 text-[12.5px] text-muted-foreground tabular-nums">
                          {ev.allDay ? "All day" : `${fmtTime(ev.start, tz, locale)} - ${fmtTime(ev.end, tz, locale)}`}
                          {ev.agent ? ` · ${ev.agent}` : ""}
                          {ev.tentative ? ` · ${TENTATIVE}` : ""}
                          {ev.status === "failed" || ev.status === "running" ? (
                            <>
                              {" · "}
                              <StatusMark status={ev.status} />
                              <span>{STATUS_WORD[ev.status]}</span>
                            </>
                          ) : null}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );

  /* ── Cards ── */
  const place = (a: DOMRect, h: number): CSSProperties => {
    const rw = width || 600;
    const rh = rootH || 600;
    if (narrow) return { left: 0, right: 0, bottom: 0 };
    let x = a.right + 8;
    if (x + CARD_W > rw - 4) x = a.left - CARD_W - 8;
    if (x < 4) x = Math.max(4, Math.min(rw - CARD_W - 4, a.left + 8));
    const y = Math.max(4, Math.min(a.top, rh - h - 4));
    return { left: x, top: y, width: CARD_W };
  };
  const close = () => setPanel(null);

  const detailEvent = panel?.type === "detail" ? events.find((e) => e.id === panel.id) : undefined;
  const calName = (e: CalendarEvent) => calendars.find((c) => c.id === e.calendarId)?.name;

  return (
    <section ref={root} aria-label="Event calendar" className={cn("relative flex min-w-0 flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <div className="flex items-center gap-1">
          <button type="button" aria-label={`Previous ${unit}`} onClick={() => shiftDate(-1)} className={cn("grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] px-0 text-[13px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}>
            <Chevron dir="left" />
          </button>
          <button type="button" onClick={() => setDate(now ?? new Date())} className={cn("grid h-8 cursor-pointer place-items-center rounded-[8px] px-2.5 text-[13px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}>
            Today
          </button>
          <button type="button" aria-label={`Next ${unit}`} onClick={() => shiftDate(1)} className={cn("grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] px-0 text-[13px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}>
            <Chevron dir="right" />
          </button>
        </div>
        <h2 aria-live="polite" className="min-w-0 flex-1 text-[15px] font-semibold tracking-tight">
          <span className="block truncate">{title}</span>
        </h2>
        <span className="hidden text-[12px] text-muted-foreground sm:inline">{zoneText}</span>
        <div role="group" aria-label="View" className="flex rounded-[9px] bg-muted p-0.5">
          {(["day", "week", "month", "agenda"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={eff === v}
              onClick={() => setView(v)}
              className={cn(
                "h-7 cursor-pointer rounded-[7px] px-2.5 text-[12.5px] font-medium capitalize transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                eff === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                focusRing,
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {narrow && eff === "day" && anchor && (
        <div role="group" aria-label="Week" className="grid grid-cols-7 gap-1">
          {Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(anchor, weekStartsOn), i)).map((d) => {
            const t = new Date(dayStart(tz, d).getTime() + 12 * 60 * MIN);
            const isSel = sameDay(d, anchor);
            return (
              <button key={dayKey(d)} type="button" aria-pressed={isSel} onClick={() => setDate(t)} className={cn("flex flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] text-muted-foreground", isSel && "bg-muted text-foreground", focusRing)}>
                <span>{fmtWeekday(t, tz, locale).slice(0, 1)}</span>
                <span className={cn("grid size-6 place-items-center rounded-full text-[12.5px] font-semibold tabular-nums", isTodayYmd(d) && "bg-primary text-primary-foreground")}>{d.d}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className={cn("flex flex-col overflow-hidden rounded-xl border border-border bg-background")} style={!anchor || eff === "day" || eff === "week" ? { height } : undefined} aria-busy={!anchor || undefined}>
        {timeGrid || month || agenda || null}
      </div>

      <p id={helpId} className="sr-only">
        Arrow keys move over empty time, Enter opens the card there to book a slot. On an event: Space picks it up, arrow keys move it, Shift and arrow keys resize it, Enter drops it, Escape cancels.
      </p>
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>

      {panel?.type === "detail" && detailEvent && (
        <div data-ec-panel="" data-detail="" role="dialog" aria-label={`${detailEvent.title}, details`} tabIndex={-1} onKeyDown={(e) => e.key === "Escape" && close()} className={cn("absolute z-30 rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-[0_12px_32px_-8px_rgb(0_0_0/.25)] [animation:su-pop_120ms_var(--su-ease-out)] motion-reduce:[animation:none]", narrow && "rounded-b-none")} style={place(panel.anchor, 260)}>
          {renderDetail ? (
            renderDetail(detailEvent, close)
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <span aria-hidden="true" className="mt-[7px] size-2.5 flex-none rounded-full" style={{ background: colorOf(detailEvent, calendars) }} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px] leading-5 font-semibold">{detailEvent.title}</span>
                  {calName(detailEvent) && <span className="text-[12.5px] text-muted-foreground">{calName(detailEvent)}</span>}
                </div>
                <button type="button" aria-label="Close details" onClick={close} className={cn("grid size-6 flex-none place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="size-3.5">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>
              <div className="flex flex-col gap-0.5 text-[13px]">
                <span>{fmtLong(detailEvent.start, tz, locale)}</span>
                <span className="text-muted-foreground">{detailEvent.allDay ? "All day" : `${fmtTime(detailEvent.start, tz, locale)} - ${fmtTime(detailEvent.end, tz, locale)} (${offset})`}</span>
                {detailEvent.cron && <span className="text-muted-foreground">{cronWords(detailEvent.cron)}</span>}
              </div>
              {detailEvent.agent && (
                <div className="flex items-center gap-2 text-[13px]">
                  <span aria-hidden="true" className="grid size-5 place-items-center rounded-full border border-border bg-muted/40 text-[9px] font-semibold text-muted-foreground">
                    {detailEvent.agent.slice(0, 2).toUpperCase()}
                  </span>
                  {detailEvent.agent}
                </div>
              )}
              {detailEvent.status && (
                <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-[13px]">
                  <StatusMark status={detailEvent.status} className="size-2" />
                  <span className="font-medium">{STATUS_WORD[detailEvent.status]}</span>
                  {detailEvent.durationMs !== undefined && <span className="text-muted-foreground tabular-nums">{formatDuration(detailEvent.durationMs)}</span>}
                  {detailEvent.cost !== undefined && <span className="text-muted-foreground tabular-nums">${detailEvent.cost.toFixed(2)}</span>}
                  {onOpenTrace && (detailEvent.status === "done" || detailEvent.status === "failed") && (
                    <button type="button" onClick={() => onOpenTrace(detailEvent)} className={cn("ml-auto rounded px-1 text-[13px] font-medium", focusRing)}>
                      Open trace
                    </button>
                  )}
                </div>
              )}
              {(() => {
                const locked = isLocked(detailEvent);
                const run = onRunNow && detailEvent.kind === "run";
                const any = onEventUpdate || onEventDuplicate || onEventDelete;
                if (!run && !any) return null;
                return (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {run && (
                        <Button size="sm" onClick={() => onRunNow(detailEvent)}>
                          Run now
                        </Button>
                      )}
                      {onEventUpdate && (
                        <Button size="sm" variant="secondary" disabled={locked} onClick={() => openCreate({ title: detailEvent.title, start: detailEvent.start, end: detailEvent.end, calendarId: detailEvent.calendarId, agent: detailEvent.agent }, "click", panel.anchor, detailEvent)}>
                          Edit
                        </Button>
                      )}
                      {onEventDuplicate && (
                        <Button size="sm" variant="secondary" disabled={locked} onClick={() => { onEventDuplicate(detailEvent); close(); }}>
                          Duplicate
                        </Button>
                      )}
                      {onEventDelete && (
                        <Button size="sm" variant="destructive" disabled={locked} onClick={() => { onEventDelete(detailEvent); close(); if (onEventRestore) setUndo(detailEvent); }}>
                          Delete
                        </Button>
                      )}
                    </div>
                    {locked && any && <p className="text-[12px] text-muted-foreground">A finished run can&apos;t be changed.</p>}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {panel?.type === "create" && (
        <CreateCard
          key={panel.editing?.id ?? `${panel.draft.start.getTime()}`}
          panel={panel}
          style={place(panel.anchor, 300)}
          narrow={narrow}
          tz={tz}
          locale={locale}
          snap={snap}
          calendars={calendars}
          agents={agents}
          renderCreate={renderCreate}
          onChange={(draft) => setPanel((p) => (p && p.type === "create" ? { ...p, draft } : p))}
          onCancel={close}
          onSave={(draft) => {
            if (panel.editing) onEventUpdate?.(panel.editing, draft);
            else onCreate?.(draft, panel.source);
            close();
          }}
        />
      )}

      {undo && onEventRestore && (
        <div role="status" className="absolute inset-x-0 bottom-3 z-30 mx-auto flex w-fit max-w-full items-center gap-3 rounded-xl border border-border bg-popover px-3 py-2 text-[13px] shadow-lg">
          <span className="truncate">&ldquo;{undo.title}&rdquo; deleted</span>
          <button type="button" onClick={() => { onEventRestore(undo); setUndo(null); }} className={cn("rounded px-1 font-medium text-primary", focusRing)}>
            Undo
          </button>
        </div>
      )}
    </section>
  );
}

/** The dashed block that shows where a new event will go. */
function Ghost({ from, to, hh, title, color, label }: { from: number; to: number; hh: number; title: string; color: string; label: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0.5 z-10 overflow-hidden rounded-[7px] border border-dashed px-1.5 py-1 text-[11.5px] leading-tight" style={{ top: (from * hh) / 60, height: Math.max(16, ((to - from) * hh) / 60 - 1), background: tint(color, 22), borderColor: color }}>
      {title && <span className="block truncate font-medium text-foreground">{title}</span>}
      {(to - from) * hh / 60 >= 36 && <span className="block truncate tabular-nums text-muted-foreground">{label}</span>}
    </div>
  );
}

/** The quick-create card: title, date, start and end, calendar and agent. Also the Edit card of an existing event. */
function CreateCard({
  panel,
  style,
  narrow,
  tz,
  locale,
  snap,
  calendars,
  agents,
  renderCreate,
  onChange,
  onCancel,
  onSave,
}: {
  panel: Extract<Panel, { type: "create" }>;
  style: CSSProperties;
  narrow: boolean;
  tz: string;
  locale?: string;
  snap: number;
  calendars: CalendarSource[];
  agents: string[];
  renderCreate?: EventCalendarProps["renderCreate"];
  onChange: (d: EventDraft) => void;
  onCancel: () => void;
  onSave: (d: EventDraft) => void;
}) {
  const { draft } = panel;
  const day = ymdOf(draft.start, tz);
  const ds = dayStart(tz, day).getTime();
  const dm = dayMinutes(tz, day);
  const startMin = Math.round((draft.start.getTime() - ds) / MIN);
  const endMin = Math.round((draft.end.getTime() - ds) / MIN);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);

  const times = (from: number, to: number, current: number) => {
    const out: { value: string; label: string }[] = [];
    const set = new Set<number>();
    for (let m = from; m <= to; m += snap) set.add(m);
    set.add(current);
    for (const m of [...set].sort((a, b) => a - b)) out.push({ value: String(m), label: m >= dm ? fmtTime(new Date(ds + dm * MIN), tz, locale) : fmtTime(new Date(ds + m * MIN), tz, locale) });
    return out;
  };
  const setStart = (m: number) => {
    const dur = endMin - startMin;
    const s = Math.min(m, dm - snap);
    onChange({ ...draft, start: new Date(ds + s * MIN), end: new Date(ds + Math.min(dm, s + Math.max(snap, dur)) * MIN) });
  };
  const body = renderCreate ? (
    renderCreate({ draft, source: panel.source, editing: panel.editing, save: onSave, cancel: onCancel })
  ) : (
    <form
      aria-label={panel.editing ? "Edit event" : "New event"}
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...draft, title: draft.title.trim() || (panel.editing ? panel.editing.title : "New event") });
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <Input ref={input} size="md" placeholder="Add a title" aria-label="Title" value={draft.title} onChange={(e) => onChange({ ...draft, title: e.target.value })} />
      <p className="px-0.5 text-[12px] text-muted-foreground">{fmtLong(draft.start, tz, locale)}</p>
      <div className="flex items-center gap-2">
        <Select className="min-w-0 flex-1" aria-label="Start time" value={String(startMin)} onChange={(e) => setStart(Number(e.target.value))} options={times(0, dm - snap, startMin)} />
        <span className="text-[13px] text-muted-foreground">to</span>
        <Select className="min-w-0 flex-1" aria-label="End time" value={String(endMin)} onChange={(e) => onChange({ ...draft, end: new Date(ds + Number(e.target.value) * MIN) })} options={times(startMin + snap, dm, endMin)} />
      </div>
      {calendars.length > 0 && (
        <Select
          aria-label="Calendar"
          value={draft.calendarId ?? calendars[0]!.id}
          onChange={(e) => onChange({ ...draft, calendarId: e.target.value })}
          icon={<span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: calendars.find((c) => c.id === (draft.calendarId ?? calendars[0]!.id))?.color }} />}
          options={calendars.map((c) => ({ value: c.id, label: c.name }))}
        />
      )}
      {agents.length > 0 && <Select aria-label="Agent" value={draft.agent ?? ""} onChange={(e) => onChange({ ...draft, agent: e.target.value || undefined })} options={[{ value: "", label: "No agent" }, ...agents.map((a) => ({ value: a, label: a }))]} />}
      <div className="mt-1 flex items-center justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm">
          Save
        </Button>
      </div>
    </form>
  );
  return (
    <div data-ec-panel="" role={renderCreate ? "dialog" : undefined} aria-label={renderCreate ? "New event" : undefined} className={cn("absolute z-30 rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-[0_12px_32px_-8px_rgb(0_0_0/.25)] [animation:su-pop_120ms_var(--su-ease-out)] motion-reduce:[animation:none]", narrow && "rounded-b-none")} style={style}>
      {body}
    </div>
  );
}

export default EventCalendar;

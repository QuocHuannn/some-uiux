"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { AddToCalendar, type CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { localZone, zoneLabel, zoneOffset } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { ResponsiveDialog } from "@/components/ui/some-uiux/responsive-dialog/responsive-dialog";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { dayIn, filterSessions, findClashes, findRushes, hasTime, layoutDay, programmeDay, programmeDays, sessionSpan, timedSessions, type ScheduleRoom, type ScheduleSession, type ScheduleSpeaker, type ScheduleTrack, type Span } from "./event-schedule-utils";

export * from "./event-schedule-utils";

export interface EventScheduleProps {
  sessions: readonly ScheduleSession[];
  /** In the order the columns stand in. */
  rooms: readonly ScheduleRoom[];
  tracks?: readonly ScheduleTrack[];
  speakers?: readonly ScheduleSpeaker[];
  /** IANA zone of the venue. The times in `sessions` are on its clock. */
  timeZone: string;
  /** Names the programme for screen readers. */
  label: string;
  title?: ReactNode;
  /** Ids of the sessions in the visitor's own plan. Pass it with onStarredChange, or leave it out and the component keeps them. */
  starred?: readonly string[];
  /** The plan at first. One that arrives after the page is taken up as long as nothing was starred. */
  defaultStarred?: readonly string[];
  onStarredChange?: (ids: string[]) => void;
  /** Minutes from one room to another. Less time than that between two starred sessions is said. Default 0: not checked. */
  walkMinutes?: number;
  /** The hour a programme day begins. 5 keeps a set at 01:30 with the evening before. Default 0. */
  dayStart?: number;
  /** Added to the room in calendar entries, such as the address. */
  venue?: string;
  /** The visitor's zone. Default the one of the browser. */
  visitorZone?: string;
  /** The time it is. Default the clock, read after mount. */
  now?: Date | number;
  /** For the names of days. Default "en-GB". */
  locale?: string;
  /** Default "h23". */
  hourCycle?: "h23" | "h12";
  /** Shown under a session's description: a stream, slides, a feedback form. */
  renderExtra?: (session: ScheduleSession) => ReactNode;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const NONE: never[] = [];
const COLORS = ["var(--chart-1)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-2)"];
/** Narrowest column of a room, width of the time axis, and the width the grid begins at. */
const ROOM = 148;
const AXIS = { h23: 56, h12: 76 };
const GRID_FROM = 640;
/** Pixels a minute takes at least. */
const PX = 1.5;
const quote = (s: string) => `“${s}”`;
const minutes = (n: number) => (n === 1 ? "1 minute" : `${n} minutes`);

const Star = ({ on }: { on: boolean }) => (
  <svg {...S} className="size-4">
    <path d="m8 2.25 1.75 3.6 3.95.55-2.87 2.77.7 3.93L8 11.23 4.47 13.1l.7-3.93L2.3 6.4l3.95-.55z" className={cn("transition-[fill] duration-(--su-dur-fast) motion-reduce:transition-none", on ? "fill-current" : "fill-transparent")} />
  </svg>
);

/** The clock, after mount, every half minute. */
function useNow(fixed: Date | number | undefined): number | undefined {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    if (fixed !== undefined) return;
    const read = () => setNow(Date.now());
    const first = setTimeout(read, 0);
    const every = setInterval(read, 30000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [fixed]);
  return fixed !== undefined ? Number(fixed) : now;
}

export function EventSchedule({
  sessions: given,
  rooms,
  tracks = NONE,
  speakers = NONE,
  timeZone,
  label,
  title,
  starred: starredProp,
  defaultStarred = NONE,
  onStarredChange,
  walkMinutes = 0,
  dayStart = 0,
  venue,
  visitorZone,
  now: nowProp,
  locale = "en-GB",
  hourCycle = "h23",
  renderExtra,
  className,
}: EventScheduleProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const now = useNow(nowProp);
  const [browserZone, setBrowserZone] = useState<string>();
  useEffect(() => {
    const t = setTimeout(() => setBrowserZone(localZone()), 0);
    return () => clearTimeout(t);
  }, []);
  const mine = visitorZone ?? browserZone;

  /* ── The programme ── */
  const sessions = useMemo(() => timedSessions(given), [given]);
  const untimed = given.filter((s) => !hasTime(s)).map((s) => quote(s.title));
  const byId = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const spans = useMemo(() => new Map(sessions.map((s) => [s.id, sessionSpan(s, timeZone)])), [sessions, timeZone]);
  const days = useMemo(() => programmeDays(sessions, dayStart), [sessions, dayStart]);
  const people = useMemo(() => new Map(speakers.map((p) => [p.id, p])), [speakers]);
  const roomName = (s: ScheduleSession) => rooms.find((r) => r.id === s.room)?.name;
  const trackOf = (s: ScheduleSession) => {
    const i = tracks.findIndex((t) => t.id === s.track);
    return i < 0 ? undefined : { name: tracks[i]!.name, color: tracks[i]!.color ?? COLORS[i % COLORS.length]! };
  };

  /* ── The visitor's plan ── */
  const [own, setOwn] = useState<{ ids: readonly string[]; from: readonly string[]; touched: boolean }>({ ids: defaultStarred, from: defaultStarred, touched: false });
  if (starredProp === undefined && !own.touched && own.from !== defaultStarred) setOwn({ ids: defaultStarred, from: defaultStarred, touched: false });
  const starred = starredProp ?? own.ids;
  const plan = useMemo(() => sessions.filter((s) => starred.includes(s.id)).sort((a, b) => spans.get(a.id)!.from - spans.get(b.id)!.from), [sessions, starred, spans]);
  const clashes = useMemo(() => findClashes(plan, timeZone), [plan, timeZone]);
  const rushes = useMemo(() => findRushes(plan.filter((s) => rooms.some((r) => r.id === s.room)), timeZone, walkMinutes), [plan, rooms, timeZone, walkMinutes]);
  const [said, setSaid] = useState("");
  const star = (s: ScheduleSession, on: boolean) => {
    const next = on ? [...starred.filter((id) => id !== s.id), s.id] : starred.filter((id) => id !== s.id);
    if (starredProp === undefined) setOwn((o) => ({ ...o, ids: next, touched: true }));
    onStarredChange?.(next);
    const hits = on ? findClashes([...plan, s], timeZone).filter((c) => c.a === s.id || c.b === s.id) : NONE;
    setSaid(on ? [`${s.title} is in your plan.`, ...hits.map((c) => `It overlaps ${quote(byId.get(c.a === s.id ? c.b : c.a)!.title)} by ${minutes(c.minutes)}.`)].join(" ") : `${s.title} is out of your plan.`);
  };

  /* ── What is shown ── */
  const [view, setView] = useState("all");
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [inMine, setInMine] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const running = now === undefined ? NONE : sessions.filter((s) => !s.cancelled && spans.get(s.id)!.from <= now && now < spans.get(s.id)!.to);
  // Opens on the day it is, until somebody picks one.
  const today = useMemo(() => {
    if (now === undefined) return undefined;
    return days.find((d) => {
      const list = sessions.filter((s) => programmeDay(s.start, dayStart) === d).map((s) => spans.get(s.id)!);
      return dayIn(now, timeZone) === d || (Math.min(...list.map((x) => x.from)) <= now && now < Math.max(...list.map((x) => x.to)));
    });
  }, [now, days, sessions, spans, dayStart, timeZone]);
  const day = pickedDay && days.includes(pickedDay) ? pickedDay : (today ?? days[0]);

  const filtering = picked.length > 0 || text.trim() !== "";
  const matched = useMemo(() => filterSessions(sessions, { tracks: picked, text, speakers: people }), [sessions, picked, text, people]);
  const onDay = (list: readonly ScheduleSession[], d: string | undefined) => list.filter((s) => programmeDay(s.start, dayStart) === d);
  const count = (list: readonly ScheduleSession[]) => list.filter((s) => s.kind !== "break").length;
  const shown = onDay(matched, day).sort((a, b) => spans.get(a.id)!.from - spans.get(b.id)!.from || rooms.findIndex((r) => r.id === a.room) - rooms.findIndex((r) => r.id === b.room));

  /* ── Times ── */
  const zone = inMine && mine ? mine : timeZone;
  const otherZone = !!mine && sessions.some((s) => zoneOffset(spans.get(s.id)!.from, mine) !== zoneOffset(spans.get(s.id)!.from, timeZone));
  const format = useMemo(() => {
    const clock = new Intl.DateTimeFormat(locale, { hour: hourCycle === "h23" ? "2-digit" : "numeric", minute: "2-digit", hourCycle, timeZone: zone });
    const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: zone });
    // The server and the browser may write different kinds of spaces.
    const time = (t: number) => clock.format(t).replace(/\s/g, " ");
    /** "09:30–10:15", with the weekday where the clock is already on another day than the programme. */
    const range = (span: Span, d: string) => {
      const a = time(span.from);
      const b = time(span.to);
      const half = / ?[ap]\.?m\.?$/i.exec(a)?.[0];
      const from = half && b.endsWith(half) ? a.slice(0, -half.length) : a;
      return `${dayIn(span.from, zone) === d ? "" : `${weekday.format(span.from)} `}${from}–${b}`;
    };
    const dayName = (d: string, long: boolean) => dateText(new Intl.DateTimeFormat(locale, { weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short", timeZone: "UTC" }), Date.parse(d));
    return { time, range, dayName };
  }, [locale, hourCycle, zone]);
  /** Kept left to right on a page that reads the other way: 09:30–10:15 must not turn round. */
  const ltr = (range: string) => <bdi dir="ltr">{range}</bdi>;
  // A session that is leaving is drawn a moment longer than it is in the list.
  const timesOf = (s: ScheduleSession) => format.range(spans.get(s.id) ?? sessionSpan(s, timeZone), programmeDay(s.start, dayStart));

  const eventOf = (s: ScheduleSession): CalendarEvent => ({ id: s.id, title: s.title, start: s.start, end: s.end, timeZone, location: [roomName(s), venue].filter(Boolean).join(", ") || undefined, description: [(s.speakers ?? []).map((id) => people.get(id)?.name).filter(Boolean).join(", "), s.description].filter(Boolean).join("\n\n") || undefined, cancelled: s.cancelled });

  /* ── One tab stop for the sessions, arrows between them. The star of the session in focus is the next stop. ── */
  const mark = (stop: HTMLElement) => {
    const cell = stop.closest("[data-session]");
    root.current?.querySelectorAll('[data-stop][tabindex="0"],[data-star][tabindex="0"]').forEach((el) => !cell?.contains(el) && el.setAttribute("tabindex", "-1"));
    cell?.querySelectorAll("[data-stop],[data-star]").forEach((el) => el.setAttribute("tabindex", "0"));
  };
  useEffect(() => {
    const first = root.current?.querySelector<HTMLElement>("[data-stop]");
    if (first && !root.current?.querySelector('[data-stop][tabindex="0"]')) mark(first);
  });
  const onKeyDown = (e: KeyboardEvent) => {
    const from = (e.target as HTMLElement).closest<HTMLElement>("[data-session]");
    if (!from || e.altKey || e.ctrlKey || e.metaKey) return;
    const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!dir) return;
    e.preventDefault();
    const at = from.getBoundingClientRect();
    let best: HTMLElement | null = null;
    let least = Infinity;
    for (const el of root.current?.querySelectorAll<HTMLElement>("[data-stop]") ?? []) {
      const r = el.closest("[data-session]")!.getBoundingClientRect();
      if (el.closest("[data-session]") === from) continue;
      // How far the edges are apart in the direction, and how much the two miss each other across it.
      const along = dir[0] ? (dir[0] > 0 ? r.left - at.right : at.left - r.right) : dir[1]! > 0 ? r.top - at.bottom : at.top - r.bottom;
      if (along < -4) continue;
      const aside = dir[0] ? Math.max(0, r.top - at.bottom, at.top - r.bottom) + Math.abs(r.top - at.top) * 0.1 : Math.max(0, r.left - at.right, at.left - r.right) * 4 + Math.abs(r.left - at.left) * 0.1;
      if (dir[0] && Math.max(r.top - at.bottom, at.top - r.bottom) > 0) continue;
      if (along + aside < least) {
        least = along + aside;
        best = el;
      }
    }
    best?.focus();
  };

  /* ── One session ── */
  const notes = (s: ScheduleSession) => {
    if (!starred.includes(s.id)) return NONE;
    return [
      ...clashes.flatMap((c) => (c.a === s.id || c.b === s.id ? [`Overlaps ${quote(byId.get(c.a === s.id ? c.b : c.a)!.title)} by ${minutes(c.minutes)}`] : [])),
      ...rushes.flatMap((r) => (r.b === s.id ? [`${r.gap ? minutes(r.gap) : "No time"} to get here from ${roomName(byId.get(r.a)!)}`] : [])),
    ];
  };
  const starButton = (s: ScheduleSession, where: string) => {
    const on = starred.includes(s.id);
    if (s.kind === "break" || (s.cancelled && !on)) return null;
    return (
      <button
        type="button"
        data-star=""
        tabIndex={-1}
        aria-pressed={on}
        aria-label={`${s.title} in my plan`}
        onClick={(e) => {
          if (on && view === "plan") {
            // The row goes away: on to the next star, or back to the switch.
            const all = [...(root.current?.querySelectorAll<HTMLElement>("[data-star]") ?? [])];
            const i = all.indexOf(e.currentTarget);
            const next = all[i + 1] ?? all[i - 1];
            if (next) next.focus();
            else root.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus();
          }
          star(s, !on);
        }}
        className={cn("grid size-7 flex-none cursor-pointer place-items-center rounded-md transition-colors duration-(--su-dur-fast) pointer-coarse:size-10", on ? "text-(--su-accent,var(--primary))" : "text-muted-foreground hover:text-foreground", focusRing, "focus-visible:-outline-offset-2", where)}
      >
        <Star on={on} />
      </button>
    );
  };
  const live = (s: ScheduleSession) =>
    running.includes(s) && (
      <span className="inline-flex flex-none items-center gap-1.5 font-medium text-red-700 dark:text-red-300">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-red-500" />
        On now
      </span>
    );
  const body = (s: ScheduleSession, grid: boolean) => {
    const track = trackOf(s);
    const names = (s.speakers ?? []).map((id) => people.get(id)?.name).filter(Boolean);
    const room = roomName(s);
    return (
      <>
        <span className={cn("block text-[13.5px] leading-snug font-medium text-pretty [overflow-wrap:anywhere]", !grid && "text-[14px]", s.cancelled && "text-muted-foreground line-through")}>{s.title}</span>
        {names.length > 0 && <span className="mt-0.5 block text-[12.5px] leading-snug text-muted-foreground">{names.join(", ")}</span>}
        {((track && tracks.length > 1) || room) && (
          <span className={cn("mt-1 flex flex-wrap items-center gap-x-3 text-[12px] text-muted-foreground", grid && !track && "sr-only")}>
            {room && <span className={cn(grid && "sr-only")}>{room}</span>}
            {track && tracks.length > 1 && (
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2 flex-none rounded-full" style={{ background: track.color }} />
                {track.name}
              </span>
            )}
          </span>
        )}
        {s.cancelled && <span className="mt-1 block text-[12.5px] font-medium text-red-700 dark:text-red-300">Cancelled</span>}
        {s.notice && <span className="mt-1 block text-[12.5px] leading-snug text-foreground">{s.notice}</span>}
        {notes(s).map((n) => (
          <span key={n} className="mt-1 block text-[12.5px] leading-snug [overflow-wrap:anywhere] text-amber-700 dark:text-amber-300">
            {n}
          </span>
        ))}
      </>
    );
  };
  const listRow = (s: ScheduleSession) => {
    const time = timesOf(s);
    if (s.kind === "break")
      return (
        <div data-session={s.id} className="flex gap-3 bg-[color-mix(in_srgb,var(--muted)_45%,transparent)] px-4 py-2.5 text-[13px] text-muted-foreground">
          <span className="w-24 flex-none tabular-nums">{ltr(time)}</span>
          <span className="min-w-0">{s.title}</span>
        </div>
      );
    return (
      <div data-session={s.id} className="relative">
        <button type="button" data-stop="" tabIndex={-1} aria-haspopup="dialog" onClick={() => setOpenId(s.id)} className={cn("flex w-full cursor-pointer gap-x-3 gap-y-1 py-3 ps-4 pe-14 text-start hover:bg-[color-mix(in_srgb,var(--muted)_45%,transparent)] @max-md:flex-col", focusRing, "focus-visible:-outline-offset-2")}>
          <span className="flex flex-none items-center gap-2 text-[12.5px] text-muted-foreground tabular-nums @md:w-24 @md:flex-col @md:items-start @md:gap-1 @md:pt-px">
            {ltr(time)}
            {live(s)}
          </span>
          <span className="block min-w-0 flex-1">{body(s, false)}</span>
        </button>
        {starButton(s, "absolute end-2.5 top-2")}
      </div>
    );
  };
  const nowLine = (
    <span className="flex items-center gap-2 px-4 text-[11.5px] font-medium text-red-700 tabular-nums dark:text-red-300">
      {now !== undefined && format.time(now)}
      <span className="h-px flex-1 bg-red-500" />
    </span>
  );

  /* ── The day as a grid ── */
  const gridWide = width >= GRID_FROM;
  const grid = useMemo(() => layoutDay(shown, rooms, timeZone), [shown, rooms, timeZone]);
  const drawGrid = () => {
    const lanesOf = (c: { from: number; to: number }) => c.to - c.from;
    const total = grid.columns.length;
    const scrolls = AXIS[hourCycle] + total * ROOM > width;
    const columns = `${AXIS[hourCycle]}px ${grid.columns.map((c) => `repeat(${lanesOf(c)}, minmax(${scrolls ? ROOM / lanesOf(c) : 0}px, ${1 / lanesOf(c)}fr))`).join(" ")}`;
    const rows = grid.busy.map((b, i) => `minmax(${Math.round(Math.max(20, Math.min(b ? Infinity : 32, ((grid.times[i + 1]! - grid.times[i]!) / 60000) * PX)))}px, auto)`).join(" ");
    const starts = new Set(shown.map((s) => spans.get(s.id)!.from));
    const at = now === undefined ? -1 : grid.times.findIndex((t, i) => t <= now && now < (grid.times[i + 1] ?? -Infinity));
    const nowTop = at < 0 ? 0 : `${((now! - grid.times[at]!) / (grid.times[at + 1]! - grid.times[at]!)) * 100}%`;
    const named = grid.columns.some((c) => c.room);
    return (
      <div className={cn(scrolls && "su-scroll overflow-x-auto overscroll-x-contain")} {...(scrolls && { role: "group", "aria-label": `${label}, rooms side by side` })}>
        {named && (
          <div className={cn("z-20 grid border-b border-border bg-card", !scrolls && "sticky top-(--su-sticky-top,0px)")} style={{ gridTemplateColumns: columns, minWidth: scrolls ? "max-content" : undefined }}>
            <span className={cn("bg-card", scrolls && "sticky start-0 z-10")} />
            {grid.columns.map((c) => {
              const room = rooms.find((r) => r.id === c.room);
              return (
                <div key={c.room ?? ""} className="min-w-0 px-2 py-2" style={{ gridColumn: `${c.from + 1} / ${c.to + 1}` }}>
                  <p className="text-[13px] leading-snug font-semibold [overflow-wrap:anywhere]">{room?.name ?? "Everywhere"}</p>
                  {room?.note && <p className="text-[12px] leading-snug text-muted-foreground">{room.note}</p>}
                </div>
              );
            })}
          </div>
        )}
        <ol aria-label={day ? format.dayName(day, true) : undefined} className="relative grid gap-y-1 py-2 pe-1.5" style={{ gridTemplateColumns: columns, gridTemplateRows: rows, minWidth: scrolls ? "max-content" : undefined }}>
          {at >= 0 && (
            <li aria-hidden="true" className="pointer-events-none relative" style={{ gridColumn: "2 / -1", gridRow: at + 1 }}>
              <span className="absolute inset-x-0 h-px bg-red-500" style={{ top: nowTop }} />
            </li>
          )}
          {grid.columns.slice(1).map((c) => (
            <li key={`line-${c.from}`} aria-hidden="true" className="-my-2 border-s border-[color-mix(in_srgb,var(--border)_60%,transparent)]" style={{ gridColumn: c.from + 1, gridRow: "1 / -1" }} />
          ))}
          {grid.times.map((t, i) =>
            // The clock of now takes the place of the hour it covers.
            starts.has(t) && !(at === i && now! - t < 12 * 60000) ? (
              <li key={t} aria-hidden="true" className={cn("z-10 ps-3 pt-2 text-[12px] leading-4 whitespace-nowrap text-muted-foreground tabular-nums", scrolls && "sticky start-0 bg-card")} style={{ gridColumn: 1, gridRow: i + 1 }}>
                {format.time(t)}
              </li>
            ) : null,
          )}
          {shown.map((s) => {
            const cell = grid.cells.get(s.id)!;
            const place: CSSProperties = { gridRow: `${cell.row[0]} / ${cell.row[1]}`, gridColumn: `${cell.column[0] + 1} / ${cell.column[1] + 1}` };
            const time = timesOf(s);
            if (s.kind === "break")
              return (
                <li key={s.id} data-session={s.id} className="mx-0.5 flex min-w-0 flex-wrap items-center gap-x-3 rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-[color-mix(in_srgb,var(--muted)_60%,transparent)] px-3 py-1.5 text-[12.5px] text-muted-foreground" style={place}>
                  <span className="font-medium text-foreground">{s.title}</span>
                  <span className="tabular-nums">{ltr(time)}</span>
                </li>
              );
            const on = starred.includes(s.id);
            return (
              <li key={s.id} data-session={s.id} className="relative mx-0.5 min-w-0" style={place}>
                <button
                  type="button"
                  data-stop=""
                  tabIndex={-1}
                  aria-haspopup="dialog"
                  onClick={() => setOpenId(s.id)}
                  className={cn(
                    "flex h-full w-full cursor-pointer flex-col items-start rounded-[min(8px,calc(var(--radius,1rem)*99))] px-3 pt-1.5 pb-2.5 text-start transition-[background-color,box-shadow] duration-(--su-dur-fast) motion-reduce:transition-none",
                    on ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_5%,var(--card))] shadow-[inset_0_0_0_1.5px_var(--su-accent,var(--primary))]" : "bg-card shadow-[inset_0_0_0_1px_var(--border)] hover:bg-[color-mix(in_srgb,var(--muted)_45%,var(--card))]",
                    focusRing,
                    "focus-visible:outline-offset-1",
                  )}
                >
                  <span className="mb-0.5 flex min-h-5 flex-wrap items-center gap-x-2 pe-6 text-[12px] text-muted-foreground tabular-nums">
                    {ltr(time)}
                    {live(s)}
                  </span>
                  {body(s, true)}
                </button>
                {starButton(s, "absolute end-1 top-0.5 pointer-coarse:-end-0.5 pointer-coarse:-top-1")}
              </li>
            );
          })}
          {/* The line runs behind the sessions, so it crosses no words, and nicks the edge of those that are on. */}
          {at >= 0 &&
            grid.columns.map((c, i) => (
              <li key={`now-${c.from}`} aria-hidden="true" className="pointer-events-none relative z-10" style={{ gridColumn: `${c.from + 1} / ${c.to + 1}`, gridRow: at + 1 }}>
                <span className={cn("absolute start-0 h-px w-2.5 bg-red-500", i === 0 && "-start-1")} style={{ top: nowTop }} />
              </li>
            ))}
          {at >= 0 && (
            <li aria-hidden="true" className="pointer-events-none relative z-10" style={{ gridColumn: 1, gridRow: at + 1 }}>
              <span className="absolute start-1.5 -translate-y-1/2 rounded bg-red-600 px-1 text-[11px] leading-4 font-medium whitespace-nowrap text-white tabular-nums" style={{ top: nowTop }}>
                {format.time(now!)}
              </span>
            </li>
          )}
        </ol>
      </div>
    );
  };
  // The line goes above the first session that has not begun, on the day it is.
  const nextUp = now !== undefined && day === today ? shown.find((s) => spans.get(s.id)!.from > now) : undefined;

  const goTo = (d: string) => {
    setPickedDay(d);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(d)}"]`)?.focus());
  };
  const clear = () => {
    setText("");
    setPicked([]);
    search.current?.focus();
  };
  const elsewhere = days.filter((d) => d !== day).map((d) => ({ d, n: count(onDay(matched, d)) })).filter((x) => x.n);

  const opened = openId ? byId.get(openId) : undefined;
  // The dialog gives the focus back to the session. One taken out of the plan meanwhile is gone, so it goes to the switch.
  const showing = !!opened;
  useEffect(() => {
    const el = root.current;
    if (!showing) return;
    return () => {
      const at = document.activeElement;
      if (at === document.body || at?.closest("dialog:not([open])")) el?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus({ preventScroll: true });
    };
  }, [showing]);
  // Kept while the dialog closes, so it does not go blank on the way out.
  const [last, setLast] = useState(opened);
  if (opened && opened !== last) setLast(opened);
  const session = opened ?? last;
  const inPlan = !!session && starred.includes(session.id);

  if (!sessions.length)
    return (
      <section ref={root} data-slot="event-schedule" aria-label={label} className={cn("w-full min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}>
        <Empty size="md" title="The programme is not out yet" description={untimed.length ? `Without a time so far: ${untimed.join(", ")}.` : "Sessions show here as soon as they are set."} />
      </section>
    );

  return (
    <section ref={root} data-slot="event-schedule" aria-label={label} onKeyDown={onKeyDown} onFocus={(e) => (e.target as HTMLElement).matches("[data-stop],[data-star]") && mark(e.target as HTMLElement)} className={cn("@container w-full min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-xs", !width && "invisible", className)}>
      <MotionStyle />
      <span role="status" className="sr-only">
        {said}
      </span>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3">
        <h3 className="min-w-0 text-[15px] font-semibold">{title ?? label}</h3>
        <SegmentedControl
          aria-label="Show"
          size="sm"
          value={view}
          onValueChange={setView}
          options={[
            { value: "all", label: "All sessions" },
            { value: "plan", label: plan.length ? `My plan, ${plan.length}` : "My plan" },
          ]}
        />
      </div>

      {running.length > 0 && (
        <ul aria-label="On now" className="flex flex-wrap gap-x-6 gap-y-1.5 border-b border-border px-4 py-2.5 text-[13px]">
          {running.map((s) => (
            <li key={s.id} className="flex min-w-0 items-baseline gap-2">
              <span aria-hidden="true" className="size-1.5 flex-none -translate-y-px rounded-full bg-red-500" />
              <span className="min-w-0">
                {s.kind === "break" ? (
                  <span className="font-medium">{s.title}</span>
                ) : (
                  <button type="button" aria-haspopup="dialog" onClick={() => setOpenId(s.id)} className={cn("cursor-pointer rounded-sm text-start font-medium decoration-border underline-offset-4 hover:underline", focusRing)}>
                    {s.title}
                  </button>
                )}
                <span className="text-muted-foreground tabular-nums">
                  {roomName(s) && `, ${roomName(s)}`}, until {format.time(spans.get(s.id)!.to)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-3 border-b border-border px-4 py-3">
        {view === "all" && days.length > 1 && (
          <div className="su-scroll-fade-x -mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <SegmentedControl
              aria-label="Day"
              value={day}
              onValueChange={setPickedDay}
              options={days.map((d) => ({ value: d, label: filtering ? `${format.dayName(d, false)} (${count(onDay(matched, d))})` : format.dayName(d, false) }))}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {view === "all" && (
            <Input
              ref={search}
              type="search"
              autoComplete="off"
              aria-label="Find a session or a speaker"
              placeholder="Session or speaker"
              className="w-full @md:w-56 [&_input::-webkit-search-cancel-button]:hidden"
              value={text}
              onChange={(e) => setText(e.target.value)}
              icon={
                <svg {...S}>
                  <path d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM14 14l-3.5-3.5" />
                </svg>
              }
            />
          )}
          {view === "all" && tracks.length > 1 && <ChipGroup size="sm" label="Tracks" value={picked} onValueChange={setPicked} options={tracks.map((t) => ({ value: t.id, label: t.name }))} />}
          {view === "plan" && plan.length > 0 && <AddToCalendar size="sm" event={plan.filter((s) => !s.cancelled).map(eventOf)} fileName={`${label.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.ics`} />}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] text-muted-foreground @2xl:ms-auto">
            {otherZone ? (
              <SegmentedControl
                size="sm"
                aria-label="Times in"
                value={inMine ? "mine" : "venue"}
                onValueChange={(v) => setInMine(v === "mine")}
                options={[
                  { value: "venue", label: "Venue time" },
                  { value: "mine", label: "My time" },
                ]}
              />
            ) : null}
            <span>{zoneLabel(zone, new Date(spans.get(sessions[0]!.id)!.from), locale)}</span>
          </div>
        </div>
      </div>

      {view === "all" ? (
        <>
          <p role="status" className={filtering ? "border-b border-border px-4 py-2 text-[12.5px] text-muted-foreground" : "sr-only"}>
            {count(shown) === 1 ? "1 session" : `${count(shown)} sessions`} on {day && format.dayName(day, true)}
          </p>
          {!shown.length ? (
            <Empty
              size="sm"
              className="py-10"
              title={`Nothing on ${day ? format.dayName(day, true) : "this day"} fits`}
              actions={
                <>
                  {elsewhere.map((x) => (
                    <Button key={x.d} variant="secondary" size="sm" onClick={() => goTo(x.d)}>
                      {x.n} on {format.dayName(x.d, false)}
                    </Button>
                  ))}
                  <Button variant={elsewhere.length ? "quiet" : "secondary"} size="sm" onClick={clear}>
                    Clear the filter
                  </Button>
                </>
              }
            />
          ) : gridWide ? (
            drawGrid()
          ) : (
            <ol aria-label={day ? format.dayName(day, true) : undefined} className="divide-y divide-border">
              {shown.map((s) => (
                <li key={s.id}>
                  {s === nextUp && (
                    <div aria-hidden="true" className="-mb-1.5 pt-1">
                      {nowLine}
                    </div>
                  )}
                  {listRow(s)}
                </li>
              ))}
            </ol>
          )}
          {untimed.length > 0 && <p className="border-t border-border px-4 py-3 text-[13px] [overflow-wrap:anywhere] text-muted-foreground">Without a time so far: {untimed.join(", ")}.</p>}
        </>
      ) : plan.length ? (
        <>
          {(clashes.length > 0 || rushes.length > 0) && (
            <ul aria-label="To sort out" className="grid gap-3 border-b border-border bg-amber-500/[0.07] px-4 py-3">
              {clashes.map((c) => {
                const a = byId.get(c.a)!;
                const b = byId.get(c.b)!;
                return (
                  <li key={`${c.a}-${c.b}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13.5px]">
                    <span className="min-w-0 flex-[1_1_18rem] leading-snug text-pretty">
                      {quote(a.title)} and {quote(b.title)} overlap by {minutes(c.minutes)} on {format.dayName(programmeDay(b.start, dayStart), true)}, {ltr(format.range(c, programmeDay(b.start, dayStart)))}.
                    </span>
                    <span className="flex min-w-0 flex-wrap gap-2">
                      {[
                        [a, b],
                        [b, a],
                      ].map(([keep, drop]) => (
                        <Button
                          key={keep!.id}
                          variant="secondary"
                          size="sm"
                          className="max-w-56"
                          onClick={() => {
                            star(drop!, false);
                            root.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus();
                          }}
                        >
                          <span className="truncate">Keep {quote(keep!.title)}</span>
                        </Button>
                      ))}
                    </span>
                  </li>
                );
              })}
              {rushes.map((r) => (
                <li key={`${r.a}-${r.b}`} className="text-[13.5px] leading-snug text-pretty">
                  {r.gap ? `Only ${minutes(r.gap)}` : "No time"} from {quote(byId.get(r.a)!.title)} in {roomName(byId.get(r.a)!)} to {quote(byId.get(r.b)!.title)} in {roomName(byId.get(r.b)!)}. The way takes about {minutes(r.need)}.
                </li>
              ))}
            </ul>
          )}
          {days.map((d) => (
            <PlanDay key={d} id={`${uid}-${d}`} name={format.dayName(d, true)} sessions={onDay(plan, d)} row={listRow} />
          ))}
        </>
      ) : (
        <Empty
          size="sm"
          className="py-10"
          title="Nothing in your plan yet"
          description="Star the sessions you want to see. Overlaps are pointed out here."
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setView("all");
                root.current?.querySelector<HTMLElement>('[role="radio"][data-value="all"]')?.focus();
              }}
            >
              See all sessions
            </Button>
          }
        />
      )}

      <ResponsiveDialog
        open={!!opened}
        onOpenChange={(o) => !o && setOpenId(null)}
        title={session?.title ?? ""}
        description={session && `${format.dayName(programmeDay(session.start, dayStart), true)}, ${timesOf(session)}${roomName(session) ? `, ${roomName(session)}` : ""}`}
        footer={
          session && (
            <>
              {!session.cancelled && <AddToCalendar event={eventOf(session)} />}
              {(!session.cancelled || inPlan) && (
                <Button variant={inPlan ? "secondary" : "primary"} icon={<Star on={inPlan} />} onClick={() => star(session, !inPlan)}>
                  {inPlan ? "Take out of my plan" : "Add to my plan"}
                </Button>
              )}
            </>
          )
        }
      >
        {session && (
          <div className="grid gap-4 pb-2 text-[13.5px] leading-relaxed">
            {(session.cancelled || session.notice || notes(session).length > 0) && (
              <div className="grid gap-1">
                {session.cancelled && <p className="font-medium text-red-700 dark:text-red-300">This session is cancelled.</p>}
                {session.notice && <p>{session.notice}</p>}
                {notes(session).map((n) => (
                  <p key={n} className="text-amber-700 dark:text-amber-300">
                    {n}.
                  </p>
                ))}
              </div>
            )}
            {session.description && <p className="whitespace-pre-line text-muted-foreground">{session.description}</p>}
            {!!session.speakers?.length && (
              <ul className="grid gap-3">
                {session.speakers.map((id) => {
                  const p = people.get(id);
                  if (!p) return null;
                  const others = sessions.filter((s) => s.id !== session.id && s.speakers?.includes(id)).length;
                  return (
                    <li key={id} className="flex items-center gap-3">
                      <Avatar label={p.name} src={p.avatar} size="md" shape="circle" decorative />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{p.name}</span>
                        {p.detail && <span className="block text-[12.5px] leading-snug text-muted-foreground">{p.detail}</span>}
                      </span>
                      {others > 0 && (
                        <Button
                          variant="quiet"
                          size="sm"
                          className="underline decoration-border underline-offset-4"
                          onClick={() => {
                            setOpenId(null);
                            setView("all");
                            setPicked([]);
                            setText(p.name);
                            requestAnimationFrame(() => search.current?.focus());
                          }}
                        >
                          {others === 1 ? "1 more session" : `${others} more sessions`}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {renderExtra?.(session)}
          </div>
        )}
      </ResponsiveDialog>
    </section>
  );
}

/** The starred sessions of one day. A session that is taken out folds away. */
function PlanDay({ id, name, sessions, row }: { id: string; name: string; sessions: ScheduleSession[]; row: (s: ScheduleSession) => ReactNode }) {
  const rows = useMotionList(sessions, (s) => s.id);
  if (!rows.length) return null;
  return (
    <div className="border-b border-border last:border-b-0">
      <h4 id={id} className="px-4 pt-4 pb-1 text-[13px] font-semibold">
        {name}
      </h4>
      <ol aria-labelledby={id} className="divide-y divide-border">
        {rows.map((r) => (
          <RowShell key={r.key} row={r}>
            {row(r.item)}
          </RowShell>
        ))}
      </ol>
    </div>
  );
}

export default EventSchedule;

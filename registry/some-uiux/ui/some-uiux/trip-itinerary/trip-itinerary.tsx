"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { zoneOffset } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { trackPointer } from "@/components/ui/some-uiux/canvas-kit/use-canvas";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { costOf, lengthText, moveEntry, ownIds, placeEntries, startOn, tripDays, tripFrame, tripText, tripWarnings, wallIn, dayAfter, type PlacedEntry, type TripDay, type TripEntry, type TripKind, type TripPart } from "./trip-itinerary-utils";

export * from "./trip-itinerary-utils";

export interface TripItineraryProps {
  /** Names the trip for screen readers. */
  label: string;
  title?: ReactNode;
  /** IANA zone of an entry that names none. */
  timeZone: string;
  /** What is planned, in any order. Pass it with onChange, or leave it out and the component keeps it. */
  value?: readonly TripEntry[];
  /** The plan at first. One that arrives after the page is taken up as long as nothing was moved. */
  defaultValue?: readonly TripEntry[];
  /** After a move, or an undo: the whole plan. An id that was there twice comes back as two. */
  onChange?: (entries: TripEntry[]) => void;
  /** First and last day, "2027-05-04", to keep days nothing is planned on yet. */
  from?: string;
  to?: string;
  /** Lets people move entries. Default true. */
  editable?: boolean;
  /** Minutes to change between two journeys, unless the second one says what it `needs`. Default 10. */
  changeMinutes?: number;
  /** ISO 4217 code. Default "EUR". */
  currency?: string;
  /** Default "en-GB". */
  locale?: string;
  /** Default "h23". */
  hourCycle?: "h23" | "h12";
  /** More in the details of an entry: a ticket, a map, a link. */
  renderExtra?: (entry: TripEntry) => ReactNode;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const NONE: never[] = [];
const MIN = 60000;
const STEP = 15 * MIN;
/** From this width each day is a line; below it a list. */
const LINE_FROM = 700;
const LANE = 50;
const ICON: Record<TripKind, string> = {
  travel: "M2.5 8h11M9.5 4l4 4-4 4",
  stay: "M2 12.5v-9M2 10.5h12v2M14 10.5V8.25A1.75 1.75 0 0 0 12.25 6.5H7v4M4.5 8.25h.01",
  meal: "M4.5 2.5v11M2.75 2.5v3a1.75 1.75 0 0 0 3.5 0v-3M11.5 13.5v-11c-1.5.75-2.25 2.5-2.25 4.5 0 1.25.75 2 2.25 2",
  visit: "M8 14s4.5-3.9 4.5-7.25a4.5 4.5 0 0 0-9 0C3.5 10.1 8 14 8 14ZM8 8.25a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3",
};
const KIND: Record<TripKind, string> = { travel: "Journey", stay: "Stay", meal: "Meal", visit: "Visit" };
const Glyph = ({ kind, className }: { kind: TripKind; className?: string }) => (
  <svg {...S} className={cn("size-4 flex-none", className)}>
    <path d={ICON[kind]} />
  </svg>
);
const Alert = ({ className }: { className?: string }) => (
  <svg {...S} className={cn("size-4 flex-none", className)}>
    <path d="M8 5.75v3M8 11.2v.05M7.05 2.9 1.9 11.75a1.1 1.1 0 0 0 .95 1.65h10.3a1.1 1.1 0 0 0 .95-1.65L8.95 2.9a1.1 1.1 0 0 0-1.9 0" />
  </svg>
);

export function TripItinerary({ label, title, timeZone, value, defaultValue = NONE, onChange, from, to, editable = true, changeMinutes = 10, currency = "EUR", locale = "en-GB", hourCycle = "h23", renderExtra, className }: TripItineraryProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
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
  const wide = width >= LINE_FROM;

  /* ── The plan ── */
  const [own, setOwn] = useState<{ list: readonly TripEntry[]; from: readonly TripEntry[]; touched: boolean }>({ list: defaultValue, from: defaultValue, touched: false });
  if (value === undefined && !own.touched && own.from !== defaultValue) setOwn({ list: defaultValue, from: defaultValue, touched: false });
  const given = value ?? own.list;
  const entries = useMemo(() => ownIds(given), [given]);
  /** An entry in the hand and the instant it would begin at if it were let go here; none as long as it has not moved. */
  const [grip, setGrip] = useState<{ id: string; at: number | null; by: "keys" | "pointer" } | null>(null);
  // The rest of the plan may change meanwhile, so what is in the hand is put into the plan as it is now.
  const held = useMemo(() => (grip && entries.some((e) => e.id === grip.id && !e.fixed) ? { ...grip, list: grip.at === null ? entries : moveEntry(entries, grip.id, grip.at, timeZone) } : null), [grip, entries, timeZone]);
  if (grip && !held) setGrip(null);
  /** The entry as it was before the last move, and as that left it. */
  const [undo, setUndo] = useState<{ was: TripEntry; now: string; text: string } | null>(null);
  const undoable = !!undo && entries.some((e) => e.id === undo.was.id && e.start === undo.now);
  const [said, setSaid] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const settled = useMemo(() => placeEntries(entries, timeZone), [entries, timeZone]);
  const frame = useMemo(() => tripFrame(settled, from, to), [settled, from, to]);
  // The lines are drawn from the plan as it is. While something is in the hand they hold still, and only the entry in the
  // hand, the money and the count of what does not fit follow it.
  const days = useMemo(() => tripDays(settled, timeZone, frame), [settled, timeZone, frame]);
  const placed = useMemo(() => (held ? placeEntries(held.list, timeZone) : settled), [held, settled, timeZone]);
  const live = useMemo(() => (held ? tripDays(placed, timeZone, frame) : days), [held, placed, days, timeZone, frame]);

  const { money, clock, dayName, time24 } = useMemo(() => {
    const f = new Intl.NumberFormat(locale, { style: "currency", currency, trailingZeroDisplay: "stripIfInteger" } as Intl.NumberFormatOptions);
    const unit = 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2);
    const clocks = new Map<string, Intl.DateTimeFormat>();
    const long = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
    const short = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    return {
      money: (minor: number) => f.format(minor / unit).replace(/\s/g, " "),
      clock: (t: number, zone: string) => {
        if (!clocks.has(zone)) clocks.set(zone, new Intl.DateTimeFormat(locale, { hour: hourCycle === "h23" ? "2-digit" : "numeric", minute: "2-digit", hourCycle, timeZone: zone }));
        // The server and the browser may write different kinds of spaces.
        return clocks.get(zone)!.format(t).replace(/\s/g, " ");
      },
      dayName: (date: string, brief = false) => dateText(brief ? short : long, Date.parse(date)),
      time24: (t: number, zone: string) => wallIn(t, zone).slice(11),
    };
  }, [locale, currency, hourCycle]);
  const warnings = useMemo(() => tripWarnings(settled, { changeMinutes, time: clock }), [settled, changeMinutes, clock]);
  const liveWarnings = useMemo(() => (held ? tripWarnings(placed, { changeMinutes, time: clock }) : warnings), [held, placed, warnings, changeMinutes, clock]);
  const range = (p: PlacedEntry) => (
    <bdi dir="ltr" className="tabular-nums">
      {clock(p.from, p.zone)}–{clock(p.to, p.endZone)}
      {p.endDay > p.day && p.entry.kind !== "stay" && ` +${Math.round((Date.parse(p.endDay) - Date.parse(p.day)) / 86400000)}`}
    </bdi>
  );
  const byId = (id: string) => settled.find((p) => p.entry.id === id);
  const movable = (e: TripEntry) => editable && !e.fixed;

  const change = (next: TripEntry[]) => {
    if (value === undefined) setOwn((o) => ({ ...o, list: next, touched: true }));
    onChange?.(next);
  };
  /** Makes a move real and offers the way back. */
  const settle = (id: string, at: number | null) => {
    const was = byId(id);
    setGrip(null);
    if (!was) return setSaid("");
    const next = at === null ? [...entries] : moveEntry(entries, id, at, timeZone);
    const list = placeEntries(next, timeZone);
    const p = list.find((x) => x.entry.id === id);
    if (!p || was.from === p.from) return setSaid(`${was.entry.title} stays where it was.`);
    const text = `“${p.entry.title}” is on ${dayName(p.day)} at ${clock(p.from, p.zone)} now.`;
    setUndo({ was: was.entry, now: p.entry.start, text });
    setSaid([text, ...(tripWarnings(list, { changeMinutes, time: clock }).get(id) ?? NONE)].join(" "));
    change(next);
  };

  /* ── Moving with the pointer ── */
  const latest = useRef({ days, settle });
  useLayoutEffect(() => {
    latest.current = { days, settle };
  });
  const dragged = useRef(false);
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);
  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLElement>, p: PlacedEntry, day: TripDay) => {
      dragged.current = false;
      if (e.button > 0 || stopDrag.current) return;
      const line = e.currentTarget.closest<HTMLElement>("[data-line]");
      if (!line) return;
      const instant = (x: number, d: TripDay, el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return d.t0 + ((x - r.left) / r.width) * (d.t1 - d.t0);
      };
      const grab = instant(e.clientX, day, line) - p.from;
      const [x0, y0] = [e.clientX, e.clientY];
      const id = p.entry.id;
      let at: number | null = null;
      const finish = () => {
        cleanup();
        cancelAnimationFrame(frameId);
        window.removeEventListener("keydown", onKey, true);
        stopDrag.current = null;
      };
      const onKey = (ev: globalThis.KeyboardEvent) => {
        if (ev.key !== "Escape") return;
        ev.preventDefault();
        ev.stopPropagation();
        finish();
        setGrip(null);
      };
      let [px, py] = [x0, y0];
      const place = () => {
        // The line under the pointer, or the nearest one.
        let best: { el: HTMLElement; off: number } | null = null;
        for (const el of root.current?.querySelectorAll<HTMLElement>("[data-line]") ?? []) {
          const r = el.getBoundingClientRect();
          const off = Math.max(0, r.top - py, py - r.bottom);
          if (!best || off < best.off) best = { el, off };
        }
        const d = best && latest.current.days.find((q) => q.date === best!.el.dataset.line);
        if (!best || !d) return;
        const t = Math.min(d.t1 - STEP, Math.max(d.t0, instant(px, d, best.el) - grab));
        at = Math.round(t / STEP) * STEP;
        setGrip({ id, at, by: "pointer" });
      };
      // Near the edge of the window the page comes along, so a day further down can be reached.
      let frameId = 0;
      const follow = () => {
        const edge = 56;
        const by = py < edge ? (py - edge) / 5 : py > innerHeight - edge ? (py - innerHeight + edge) / 5 : 0;
        if (by) {
          window.scrollBy(0, by);
          place();
        }
        frameId = requestAnimationFrame(follow);
      };
      const cleanup = trackPointer(
        e,
        (x, y) => {
          if (!dragged.current && Math.hypot(x - x0, y - y0) < 4) return;
          if (!dragged.current) frameId = requestAnimationFrame(follow);
          dragged.current = true;
          [px, py] = [x, y];
          place();
        },
        (_x, _y, _ev, cancelled) => {
          finish();
          if (at === null || cancelled) return setGrip(null);
          latest.current.settle(id, at);
          requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }));
        },
      );
      window.addEventListener("keydown", onKey, true);
      stopDrag.current = finish;
    },
    [],
  );

  /* ── Moving with the keys ── */
  const focusEntry = (id: string) => root.current?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  const heldId = held?.by === "keys" ? held.id : null;
  // On another day the entry is a new element: the focus goes along.
  useLayoutEffect(() => {
    if (heldId && document.activeElement?.closest("[data-entry]")?.getAttribute("data-entry") !== heldId) focusEntry(heldId);
  });
  const step = (id: string, key: string) => {
    const p = placed.find((x) => x.entry.id === id);
    if (!p) return;
    // Counted on from the instant, not from the clock on the wall: an hour that comes twice would never be got past.
    let t = held?.at ?? p.from;
    if (key === "ArrowLeft" || key === "ArrowRight") t += key === "ArrowRight" ? STEP : -STEP;
    else {
      const date = dayAfter(p.day, key === "ArrowDown" ? 1 : -1);
      if (!frame || date < frame.first || date > frame.last) return setSaid(`This is the ${key === "ArrowDown" ? "last" : "first"} day.`);
      t = startOn(entries, id, date, time24(p.from, p.zone), timeZone);
    }
    const now = placeEntries(moveEntry(entries, id, t, timeZone), timeZone);
    const q = now.find((x) => x.entry.id === id)!;
    if (frame && (q.day < frame.first || q.day > frame.last)) return;
    setGrip({ id, at: t, by: "keys" });
    setSaid([`${dayName(q.day)}, ${clock(q.from, q.zone)}.`, ...(tripWarnings(now, { changeMinutes, time: clock }).get(id) ?? NONE)].join(" "));
  };
  const onEntryKey = (e: KeyboardEvent, entry: TripEntry) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const mine = held?.by === "keys" && held.id === entry.id;
    if (e.key === " " && !mine) {
      e.preventDefault();
      if (!movable(entry)) return setSaid(entry.fixed ? `${entry.title} is booked at this time.` : "");
      setGrip({ id: entry.id, at: null, by: "keys" });
      setSaid(`Picked up ${entry.title}. Left and right move it by 15 minutes, up and down from day to day. Space puts it down, Escape puts it back.`);
    } else if (mine && e.key.startsWith("Arrow")) {
      e.preventDefault();
      step(entry.id, e.key);
    } else if (mine && (e.key === " " || e.key === "Enter")) {
      e.preventDefault();
      settle(entry.id, held.at);
      requestAnimationFrame(() => focusEntry(entry.id));
    } else if (mine && e.key === "Escape") {
      e.preventDefault();
      setGrip(null);
      setSaid(`${entry.title} is back where it was.`);
      requestAnimationFrame(() => focusEntry(entry.id));
    } else if (mine && e.key === "Tab") settle(entry.id, held.at);
    else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(null);
    }
  };

  const total = placed.reduce((n, p) => n + costOf(p.entry), 0);
  // Said, not dropped without a word: a start nobody can read, or one more than a year away from the rest.
  const lost = entries.filter((e) => !settled.some((p) => p.entry === e && frame && p.day <= frame.last)).map((e) => `“${e.title}”`);
  const lostText = lost.length ? `Not on any day: ${lost.join(", ")}. Check ${lost.length === 1 ? "its date" : "their dates"}.` : "";
  const wrong = liveWarnings.size + live.filter((d) => d.night === null).length;

  /* ── Details of the open entry ── */
  const details = (p: PlacedEntry) => {
    const { entry: e } = p;
    const field = `${uid}-${e.id}`;
    /** With `focus` the field keeps the focus, also where the entry unfolds anew under another day. */
    const put = (date: string, time: string, focus?: string) => {
      settle(e.id, startOn(entries, e.id, date, time, timeZone));
      if (focus) requestAnimationFrame(() => [...(root.current?.querySelectorAll<HTMLElement>(`#${CSS.escape(focus)}`) ?? [])].find((el) => !el.closest("[inert]"))?.focus({ preventScroll: true }));
    };
    const facts = [KIND[e.kind], e.kind === "stay" ? nightsText(p) : lengthText((p.to - p.from) / MIN), e.city && (e.endCity ? `${e.city} to ${e.endCity}` : e.city), e.place, e.open && `Open ${e.open.from}–${e.open.to}`, costOf(e) !== 0 && money(costOf(e))].filter(Boolean);
    return (
      <div className="grid gap-3 text-[13px]">
        <p className="leading-relaxed text-muted-foreground">{facts.join(" · ")}</p>
        {e.note && <p className="leading-relaxed text-pretty">{e.note}</p>}
        {renderExtra?.(e)}
        {editable &&
          (e.fixed ? (
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <Lock /> Booked at this time, so it stays.
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <div className="grid gap-1">
                <label htmlFor={`${field}-d`} className="text-[12.5px] font-medium">
                  {e.kind === "stay" ? "Check in on" : "Day"}
                </label>
                <Select id={`${field}-d`} className="w-44" value={p.day} options={days.map((d) => ({ value: d.date, label: dayName(d.date, true) }))} onChange={(ev) => put(ev.target.value, time24(p.from, p.zone), `${field}-d`)} />
              </div>
              <div className="grid gap-1">
                <label htmlFor={`${field}-t`} className="text-[12.5px] font-medium">
                  From
                </label>
                <TimeField id={`${field}-t`} value={time24(p.from, p.zone)} onSet={(time, stay) => put(p.day, time, stay ? `${field}-t` : undefined)} />
              </div>
            </div>
          ))}
      </div>
    );
  };
  const warningLines = (list: string[] | undefined, name?: string) =>
    list?.map((w) => (
      <p key={w} className="flex gap-1.5 text-[12.5px] leading-snug text-amber-700 dark:text-amber-300">
        <Alert className="mt-px size-3.5" />
        <span className="min-w-0">
          {name && <span className="font-medium">{name}: </span>}
          {w}
        </span>
      </p>
    ));
  /** The way to turn a watch, on the day a journey into another zone ends. */
  const watch = (d: TripDay) => {
    const by = d.parts.reduce((n, { placed: p, after }) => n + (after ? 0 : zoneOffset(p.to, p.endZone) - zoneOffset(p.to, p.zone)), 0);
    return by ? `Put your watch ${lengthText(Math.abs(by))} ${by > 0 ? "forward" : "back"} when you arrive.` : "";
  };

  /* ── A day as a line ── */
  /** `up`: the entry in the hand, over the line. Its place on the plan stays behind as an outline, which also keeps the pressed element alive. */
  const block = (part: TripPart, d: TripDay, up = false) => {
    const p = part.placed;
    const e = p.entry;
    const reasons = (up ? liveWarnings : warnings).get(e.id) ?? NONE;
    const bad = reasons.length > 0;
    const left = !up && held?.id === e.id;
    const on = open === e.id;
    return (
      <li key={`${e.id}${part.before ? "-on" : up ? "-up" : ""}`} aria-hidden={left || undefined} className={cn("absolute py-px", up && "z-20")} style={{ left: `min(${part.left * 100}%, 100% - 28px)`, width: `max(${(part.right - part.left) * 100}%, 28px)`, top: part.lane * LANE, height: LANE }}>
        <button
          type="button"
          data-entry={part.before || left ? undefined : e.id}
          tabIndex={left ? -1 : undefined}
          aria-expanded={on}
          aria-describedby={movable(e) ? `${uid}-how` : undefined}
          aria-label={[e.title, KIND[e.kind].toLowerCase(), `${clock(p.from, p.zone)} to ${clock(p.to, p.endZone)}`, lengthText((p.to - p.from) / MIN), e.fixed && "booked", ...reasons].filter(Boolean).join(", ")}
          title={e.title}
          onPointerDown={(ev) => movable(e) && !part.before && onPointerDown(ev, p, d)}
          onClick={(ev) => {
            // The click that ends a drag is not one. A click from the keyboard always is.
            const was = dragged.current && ev.detail > 0;
            dragged.current = false;
            if (was) return;
            setOpen(on ? null : e.id);
          }}
          onKeyDown={(ev) => onEntryKey(ev, e)}
          // A button is also pressed when Space is let go.
          onKeyUp={(ev) => ev.key === " " && ev.preventDefault()}
          className={cn(
            "[container-type:inline-size] block h-full w-full overflow-hidden rounded-[min(8px,calc(var(--radius,1rem)*99))] text-start transition-[background-color,box-shadow] duration-(--su-dur-fast) select-none motion-reduce:transition-none",
            e.kind === "travel" ? "bg-[color-mix(in_srgb,var(--foreground)_9%,var(--card))]" : "bg-card",
            bad ? "shadow-[inset_0_0_0_1.5px_var(--color-amber-500)]" : on ? "shadow-[inset_0_0_0_1.5px_var(--foreground)]" : "shadow-[inset_0_0_0_1px_var(--border)] hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_30%,transparent)]",
            movable(e) && !part.before ? "cursor-grab touch-none" : "cursor-pointer",
            up && "cursor-grabbing shadow-[inset_0_0_0_1.5px_var(--su-accent,var(--primary)),0_8px_20px_-6px_rgb(0_0_0/0.3)]",
            left && "bg-transparent shadow-none outline-1 -outline-offset-1 outline-[color-mix(in_srgb,var(--foreground)_30%,transparent)] outline-dashed *:invisible hover:shadow-none",
            part.before && "rounded-s-none",
            part.after && "rounded-e-none",
            focusRing,
            "focus-visible:-outline-offset-2",
          )}
        >
          {/* Wide: sign, title and hours. Narrow: the title on two lines. Very narrow: the sign alone. */}
          <span className="flex h-full items-center justify-center gap-2 px-1.5 @min-[112px]:justify-start @min-[112px]:px-2">
            <span className={cn("flex-none @min-[50px]:hidden @min-[112px]:block", bad ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>{bad ? <Alert /> : <Glyph kind={e.kind} />}</span>
            <span className="hidden min-w-0 flex-1 @min-[50px]:block">
              <span className="flex items-center gap-1">
                <span className="line-clamp-2 min-w-0 text-[12px] leading-[1.2] font-medium [overflow-wrap:anywhere] @min-[112px]:block @min-[112px]:truncate @min-[112px]:text-[12.5px]">{e.title}</span>
                {e.fixed && <Lock className="hidden text-muted-foreground @min-[112px]:block" />}
              </span>
              <span className="mt-0.5 hidden truncate text-[11.5px] leading-tight text-muted-foreground @min-[112px]:block">{range(p)}</span>
            </span>
          </span>
        </button>
        {up && (
          <span aria-hidden="true" className={cn("pointer-events-none absolute bottom-full z-30 mb-1 w-max max-w-60 rounded-[min(8px,calc(var(--radius,1rem)*99))] border border-border bg-popover px-2.5 py-1.5 text-[12px] leading-snug text-popover-foreground shadow-md", part.left > 0.7 ? "right-0" : "left-0")}>
            <span className="block font-medium tabular-nums">
              {clock(p.from, p.zone)}–{clock(p.to, p.endZone)}
            </span>
            {reasons.map((w) => (
              <span key={w} className="block text-amber-700 dark:text-amber-300">
                {w}
              </span>
            ))}
          </span>
        )}
      </li>
    );
  };
  /** Where the entry in the hand lies on a line. */
  const inHand = (d: TripDay): TripPart | null => {
    const p = held && placed.find((x) => x.entry.id === held.id);
    if (!p || p.day !== d.date) return null;
    const x = (t: number) => Math.min(1, Math.max(0, (t - d.t0) / (d.t1 - d.t0)));
    return { placed: p, left: x(p.from), right: x(p.to), before: false, after: p.endDay > d.date, lane: 0 };
  };
  const line = (d: TripDay) => {
    const up = inHand(d);
    return (
    <div dir="ltr" className="min-w-0">
      <div data-line={d.date} className="relative" style={{ height: 18 + d.lanes * LANE }}>
        {d.ticks.map((t) => (
          <span key={t.at} aria-hidden="true" className="absolute top-0 bottom-0 border-s border-[color-mix(in_srgb,var(--border)_70%,transparent)]" style={{ left: `${t.at * 100}%` }}>
            {t.at < 0.98 && <span className="absolute top-0 left-1 text-[11px] leading-none text-muted-foreground tabular-nums">{hourCycle === "h23" ? t.hour : `${t.hour % 12 || 12}${t.hour < 12 ? "a" : "p"}`}</span>}
          </span>
        ))}
        {!held &&
          d.lanes === 1 &&
          d.gaps.map((g) => (
            <span key={g.left} aria-hidden="true" className="absolute flex items-center gap-1 overflow-hidden px-1 [container-type:inline-size]" style={{ left: `${g.left * 100}%`, width: `${(g.right - g.left) * 100}%`, top: 18, height: LANE }}>
              <span className="hidden w-full items-center gap-1 @min-[56px]:flex">
                <span className="h-px flex-1 bg-border" />
                <span className="bg-card px-0.5 text-[11.5px] whitespace-nowrap text-muted-foreground tabular-nums">{lengthText(g.minutes)}</span>
                <span className="h-px flex-1 bg-border" />
              </span>
            </span>
          ))}
        {!d.parts.length && !up && (
          <p className="absolute inset-x-0 flex items-center px-1 text-[13px] text-muted-foreground" style={{ top: 18, height: LANE }}>
            <span className="bg-card pe-2">Nothing planned</span>
          </p>
        )}
        <ol aria-label={dayName(d.date)} className="absolute inset-x-0 bottom-0" style={{ top: 18 }}>
          {d.parts.map((p) => block(p, d))}
          {up && block(up, d, true)}
        </ol>
      </div>
      {d.stays.length > 0 && (
        <ul aria-label="Where you sleep" className="relative mt-1 h-6">
          {d.stays.map((s) => {
            const e = s.placed.entry;
            const on = open === e.id;
            return (
              <li key={e.id} className="absolute inset-y-0 px-px" style={{ left: `min(${s.left * 100}%, 100% - 28px)`, width: `max(${(s.right - s.left) * 100}%, 28px)` }}>
                <button type="button" aria-expanded={on} data-stay={e.id} onClick={() => setOpen(on ? null : e.id)} className={cn("flex h-full w-full cursor-pointer items-center gap-1.5 overflow-hidden bg-[color-mix(in_srgb,var(--muted)_80%,transparent)] px-2 text-[12px] text-muted-foreground hover:text-foreground", s.before ? "rounded-s-none" : "rounded-s-md", s.after ? "rounded-e-none" : "rounded-e-md", on && "text-foreground shadow-[inset_0_0_0_1.5px_var(--foreground)]", focusRing, "focus-visible:-outline-offset-2")}>
                  <Glyph kind="stay" className="size-3.5" />
                  <span className="truncate">
                    {!s.before && `From ${clock(s.placed.from, s.placed.zone)} `}
                    {s.before && !s.after && `Until ${clock(s.placed.to, s.placed.endZone)} `}
                    {e.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
    );
  };

  /* ── A day as a list ── */
  const row = (p: PlacedEntry, d: TripDay, leaving = false) => {
    const e = p.entry;
    // A night on the way is on two days; it opens on the first.
    const on = open === e.id && !leaving && p.day === d.date;
    const stay = e.kind === "stay";
    return (
      <div className="px-4 py-2.5">
        <button type="button" data-entry={leaving || p.day < d.date ? undefined : e.id} aria-expanded={leaving || p.day < d.date ? undefined : on} onClick={() => setOpen(open === e.id ? null : e.id)} className={cn("-mx-2 flex w-[calc(100%+16px)] cursor-pointer items-start gap-3 rounded-lg px-2 py-1 text-start hover:bg-[color-mix(in_srgb,var(--muted)_45%,transparent)]", focusRing)}>
          <Glyph kind={e.kind} className="mt-0.5 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[14px] leading-snug font-medium">
              <span className="min-w-0 [overflow-wrap:anywhere]">{leaving ? `Leave ${e.title}` : e.title}</span>
              {e.fixed && !leaving && <Lock className="text-muted-foreground" />}
            </span>
            <span className="mt-0.5 block text-[12.5px] text-muted-foreground">
              {p.day < d.date && !stay ? (
                <>
                  until {clock(p.to, p.endZone)}, since {dayName(p.day, true)}
                </>
              ) : stay ? (leaving ? <>by {clock(p.to, p.endZone)}</> : <>from {clock(p.from, p.zone)}, {nightsText(p)}</>) : (
                <>
                  {range(p)}, {lengthText((p.to - p.from) / MIN)}
                </>
              )}
              {e.place && !leaving && p.day === d.date && `, ${e.place}`}
            </span>
          </span>
          {costOf(e) !== 0 && !leaving && p.day === d.date && <span className="flex-none pt-px text-[13px] text-muted-foreground tabular-nums">{money(costOf(e))}</span>}
        </button>
        {!leaving && p.day === d.date && warnings.has(e.id) && <div className="mt-1.5 ms-7 grid gap-1">{warningLines(warnings.get(e.id))}</div>}
        {!leaving && (
          <Fold open={on}>
            <div className="ms-7 px-0.5 pt-2 pb-1.5">{details(p)}</div>
          </Fold>
        )}
      </div>
    );
  };
  const list = (d: TripDay) => {
    // Stays stand at the hour you come and the hour you go, among the rest.
    const all = [
      ...d.parts.map((x) => ({ p: x.placed, at: x.placed.from, leaving: false })),
      ...d.stays.filter((x) => !x.before).map((x) => ({ p: x.placed, at: x.placed.from, leaving: false })),
      ...d.stays.filter((x) => !x.after && x.before).map((x) => ({ p: x.placed, at: x.placed.to, leaving: true })),
    ].sort((a, b) => a.at - b.at);
    return (
      <ol aria-label={dayName(d.date)}>
        {all.map((x) => {
          const gap = x.p.entry.kind === "stay" ? undefined : d.gaps.find((g) => Math.abs(g.right - (d.parts.find((q) => q.placed === x.p)?.left ?? -1)) < 1e-9);
          return (
            <li key={`${x.p.entry.id}${x.leaving ? "-out" : ""}`}>
              {gap && (
                <p className="flex items-center gap-3 px-4 text-[12px] text-muted-foreground">
                  <span aria-hidden="true" className="ms-[7.5px] h-4 border-s border-dashed border-[color-mix(in_srgb,var(--foreground)_25%,transparent)]" />
                  <span className="ms-[7.5px]">{lengthText(gap.minutes)} in between</span>
                </p>
              )}
              {row(x.p, d, x.leaving)}
            </li>
          );
        })}
      </ol>
    );
  };

  if (!days.length)
    return (
      <section ref={root} data-slot="trip-itinerary" aria-label={label} className={cn("w-full min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}>
        <Empty size="md" title="Nothing planned yet" description={lostText || "Journeys, beds and visits show here day by day."} />
      </section>
    );

  return (
    <section ref={root} data-slot="trip-itinerary" aria-label={label} className={cn("w-full min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-xs", !width && "invisible", className)}>
      <MotionStyle />
      <span role="status" className="sr-only">
        {said}
      </span>
      <p id={`${uid}-how`} hidden>
        Press Space to pick it up and move it.
      </p>
      <div className="flex min-h-14 items-center justify-between gap-x-4 border-b border-border py-2.5 ps-4 pe-2.5">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold">{title ?? label}</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground tabular-nums">
            {days.length === 1 ? "1 day" : `${days.length} days`}
            {total > 0 && `, ${money(total)}`}
            {wrong > 0 && <span className="text-amber-700 dark:text-amber-300">, {wrong === 1 ? "1 thing does not fit" : `${wrong} things do not fit`}</span>}
          </p>
        </div>
        <CopyButton variant="ghost" size="sm" iconOnly={width < 480} label="Copy as text" value={() => tripText(entries, timeZone, { dayName, money, title: typeof title === "string" ? title : label })} />
      </div>
      {lostText && <p className="border-b border-border px-4 py-2.5 text-[13px] [overflow-wrap:anywhere] text-amber-700 dark:text-amber-300">{lostText}</p>}
      <Fold open={undoable}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border bg-[color-mix(in_srgb,var(--muted)_45%,transparent)] py-1.5 ps-4 pe-2.5 text-[13px]">
          <span className="min-w-0">{undo?.text}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (!undo || !undoable) return;
              change(entries.map((e) => (e.id === undo.was.id ? undo.was : e)));
              setSaid("Undone.");
              requestAnimationFrame(() => focusEntry(undo.was.id));
            }}
          >
            Undo
          </Button>
        </div>
      </Fold>
      <div className="divide-y divide-border">
        {days.map((d, i) => {
          const cost = live[i]?.cost ?? d.cost;
          const shown = open ? byId(open) : undefined;
          // Under a line the open entry unfolds on the day it begins; a stay on the first day it shows.
          const here = shown && shown.day === d.date ? shown : undefined;
          const lines = d.parts.filter((p) => !p.before && warnings.has(p.placed.entry.id));
          const empty = !wide && !d.parts.length && !d.stays.some((s) => !s.before || !s.after);
          return (
            <section key={d.date} aria-labelledby={`${uid}-${d.date}`} className={cn(wide && "grid grid-cols-[132px_minmax(0,1fr)] gap-x-4 px-4 py-4")}>
              <div className={cn("min-w-0", wide ? "pt-3.5" : "flex flex-wrap items-baseline justify-between gap-x-4 bg-[color-mix(in_srgb,var(--muted)_35%,transparent)] px-4 py-2.5")}>
                <h4 id={`${uid}-${d.date}`} className="text-[13.5px] font-semibold">
                  {dayName(d.date, true)}
                </h4>
                <p className={cn("text-[12.5px] text-muted-foreground tabular-nums", wide && "mt-0.5 grid gap-0.5")}>
                  {d.city && <span>{d.city}</span>}
                  {d.city && cost > 0 && !wide && ", "}
                  {cost > 0 && <span>{money(cost)}</span>}
                </p>
              </div>
              <div className="min-w-0">
                {wide ? line(d) : empty ? null : list(d)}
                {empty && <p className="px-4 py-3 text-[13px] text-muted-foreground">Nothing planned{d.stays[0] && `, a day around ${d.stays[0].placed.entry.title}`}</p>}
                {((wide && lines.length > 0) || d.night === null || watch(d)) && (
                  <div className={cn("grid gap-1", wide ? "pt-2" : "px-4 pt-1 pb-3")}>
                    {wide && lines.map((p) => <div key={p.placed.entry.id}>{warningLines(warnings.get(p.placed.entry.id), p.placed.entry.title)}</div>)}
                    {d.night === null && warningLines(["No bed for this night."])}
                    {watch(d) && <p className="text-[12.5px] text-muted-foreground">{watch(d)}</p>}
                  </div>
                )}
                {wide && (
                  <Unfold entry={here}>
                    {(p) => (
                      <div className="mt-3 rounded-[min(12px,calc(var(--radius,1rem)*99))] border border-border p-3.5">
                        <div className="mb-1.5 flex items-start justify-between gap-3">
                          <p className="min-w-0 text-[14px] font-medium">
                            {p.entry.title}
                            <span className="font-normal text-muted-foreground">
                              , {clock(p.from, p.zone)} to {p.entry.kind === "stay" ? `${dayName(p.endDay, true)}, ` : ""}
                              {clock(p.to, p.endZone)}
                            </span>
                          </p>
                          <Button
                            variant="ghost"
                            size="xs"
                            aria-label="Close"
                            onClick={() => {
                              setOpen(null);
                              root.current?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(p.entry.id)}"],[data-stay="${CSS.escape(p.entry.id)}"]`)?.focus({ preventScroll: true });
                            }}
                            icon={
                              <svg {...S}>
                                <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
                              </svg>
                            }
                          />
                        </div>
                        {details(p)}
                      </div>
                    )}
                  </Unfold>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}

const nightsText = (p: PlacedEntry) => {
  const n = Math.max(1, Math.round((Date.parse(p.endDay) - Date.parse(p.day)) / 86400000));
  return n === 1 ? "1 night" : `${n} nights`;
};

const Lock = ({ className }: { className?: string }) => (
  <svg {...S} className={cn("size-3.5 flex-none", className)}>
    <path d="M4 7.25h8a.75.75 0 0 1 .75.75v4.75a.75.75 0 0 1-.75.75H4a.75.75 0 0 1-.75-.75V8A.75.75 0 0 1 4 7.25ZM5.5 7.25V5a2.5 2.5 0 0 1 5 0v2.25" />
  </svg>
);

/** Folds open under a line, and keeps what it showed while it folds away. */
function Unfold({ entry, children }: { entry: PlacedEntry | undefined; children: (p: PlacedEntry) => ReactNode }) {
  const [last, setLast] = useState(entry);
  if (entry && entry !== last) setLast(entry);
  const shown = entry ?? last;
  return (
    <Fold open={!!entry}>
      <div inert={!entry}>{shown && children(shown)}</div>
    </Fold>
  );
}

/** An hour that counts once it is left or Enter is pressed, so the plan does not jump at every key. `stay`: it was Enter. */
function TimeField({ id, value, onSet }: { id: string; value: string; onSet: (time: string, stay: boolean) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const set = (stay: boolean) => {
    if (draft && draft !== value) onSet(draft, stay);
    setDraft(null);
  };
  return (
    <Input
      id={id}
      type="time"
      step={300}
      className="w-32"
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => set(false)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.nativeEvent.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        set(true);
      }}
    />
  );
}

export default TripItinerary;

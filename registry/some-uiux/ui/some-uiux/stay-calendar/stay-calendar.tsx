"use client";
/** @registry name="stay-calendar" type="ui" title="Stay Calendar" description="Several rooms side by side, night by night, to book a stay in one of them. Press a free night and the shortest stay that room allows is chosen; press another to make it longer. Weekend rates, taken nights and the sum are worked out, and on a phone the nights run down the page." */

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { addDays, dayIn, dayText, isFree, isWeekend, nightsBetween, pressNight, quoteStay, rateOn, rateText, troubleWith, type Stay, type StayBook, type StayQuote, type StayRoom } from "./stay-calendar-utils";

export type { Stay, StayQuote, StayRoom } from "./stay-calendar-utils";

export interface StayCalendarProps {
  title?: ReactNode;
  rooms?: readonly StayRoom[];
  /** Nights that are gone. `to` is the day somebody leaves, so the next one can arrive on it. */
  taken?: readonly Stay[];
  value?: Stay | null;
  defaultValue?: Stay | null;
  onValueChange?: (stay: Stay | null, quote: StayQuote | null) => void;
  /** The first night that can be booked, "YYYY-MM-DD". Default today, read once the page has mounted. */
  today?: string;
  /** Whose today that is. Default the visitor's own. */
  timeZone?: string;
  /** Nights on show. Default 14. */
  nights?: number;
  /** How many nights ahead can be booked. Default 180. */
  ahead?: number;
  /** ISO 4217 code. Default "USD". */
  currency?: string;
  /** Fixed by default, so server and client print the same text. */
  locale?: string;
  /** What a row is, for screen readers and the hint. Default "room". */
  noun?: string;
  /** Under the sum of a chosen stay: the button that books it. */
  footer?: ReactNode | ((stay: Stay, quote: StayQuote) => ReactNode);
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const CABINS: readonly StayRoom[] = [
  { id: "birch", name: "Birch", note: "Sleeps 2", rate: 9000, weekendRate: 11500 },
  { id: "heron", name: "Heron", note: "Sleeps 4, stove", rate: 12500, weekendRate: 15500, min: 2 },
  { id: "long", name: "Longhouse", note: "Sleeps 8", rate: 21000, weekendRate: 26000, min: 3 },
];
const TAKEN: readonly Stay[] = [
  { room: "birch", from: "2027-05-07", to: "2027-05-10" },
  { room: "birch", from: "2027-05-14", to: "2027-05-16" },
  { room: "heron", from: "2027-05-05", to: "2027-05-08" },
  { room: "heron", from: "2027-05-09", to: "2027-05-12" },
  { room: "long", from: "2027-05-03", to: "2027-05-06" },
  { room: "long", from: "2027-05-08", to: "2027-05-11" },
  { room: "long", from: "2027-05-21", to: "2027-05-24" },
];
const NONE: readonly Stay[] = [];

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="rtl:-scale-x-100">
    <path d={d} />
  </svg>
);

/* A room is a row on a wide card and a column on a narrow one; the markup is the same, the grid turns. It turns at 56rem, where fourteen nights are wide enough for "€74.50". */
const AT_ROOM = "[grid-column:calc(var(--r)+2)] @min-[56rem]:[grid-row:calc(var(--r)+2)]";
const SPAN = "[grid-row:calc(var(--n)+2)/span_var(--c)] @min-[56rem]:[grid-column:calc(var(--n)+2)/span_var(--c)]";
const at = (n: number, r: number, c = 1) => ({ "--n": n, "--r": r, "--c": c }) as CSSProperties;

export function StayCalendar(props: StayCalendarProps) {
  const {
    title = "Cabins by the lake",
    rooms = CABINS,
    // The sample rooms come with sample guests; your own rooms start empty.
    taken = props.rooms ? NONE : TAKEN,
    value,
    defaultValue = null,
    onValueChange,
    today: fixed = props.rooms ? undefined : "2027-05-03",
    timeZone,
    nights: count = 14,
    ahead = 180,
    currency = "USD",
    locale = "en-US",
    noun = "room",
    footer,
    headingLevel = 3,
    className,
  } = props;
  const id = useId();
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const grid = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const [read, setRead] = useState<string | null>(null);
  useEffect(() => {
    if (fixed) return;
    const look = () => setRead(dayIn(timeZone, new Date()));
    look();
    // A page left open over midnight, in front or behind.
    const every = setInterval(look, 60000);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(every);
      document.removeEventListener("visibilitychange", look);
    };
  }, [fixed, timeZone]);
  const today = fixed ?? read;

  const [own, setOwn] = useState<Stay | null>(defaultValue);
  const stay = value === undefined ? own : value;
  const [page, setPage] = useState<string | null>(null);
  const [spot, setSpot] = useState<{ room: string; day: string } | null>(null);
  const [short, setShort] = useState<StayRoom | null>(null);
  const money = rateText(locale, currency);

  const wantFocus = useRef(false);
  const inside = useRef(false);
  useEffect(() => {
    // Nights that are lost take the buttons under the sum with them, and the focus that was on one goes back to the nights.
    if (!wantFocus.current && !(inside.current && document.activeElement === document.body)) return;
    wantFocus.current = false;
    grid.current?.querySelector<HTMLElement>('[data-night][tabindex="0"]')?.focus();
  });

  if (!today) return <section ref={root} aria-busy="true" aria-label="Reading the calendar" className={cn("@container min-h-[34rem] w-full rounded-2xl border bg-card @min-[56rem]:min-h-[20rem]", className)} />;

  const last = addDays(today, ahead - 1);
  const book: StayBook = { taken, today, last };
  const start = page && page >= today ? page : stay && stay.from >= today && nightsBetween(today, stay.from) >= count ? stay.from : today;
  const days = Array.from({ length: count }, (_, i) => addDays(start, i));
  const end = days.at(-1)!;
  const canBack = start > today;
  const canOn = end < last;

  const chosen = stay ? rooms.find((r) => r.id === stay.room) : undefined;
  const lost = !!stay && !!chosen && troubleWith(book, chosen, stay.from, stay.to) === "taken";
  const past = lost && stay.from < today;
  const quote = stay && chosen ? quoteStay(chosen, stay.from, stay.to) : null;

  const visible = (s: { room: string; day: string } | null) => (s && s.day >= start && s.day <= end && rooms.some((r) => r.id === s.room) ? s : null);
  const firstFree = days.flatMap((day) => rooms.filter((r) => isFree(book, r.id, day)).map((r) => ({ room: r.id, day })))[0];
  const stop = visible(spot) ?? visible(stay && { room: stay.room, day: stay.from }) ?? firstFree ?? { room: rooms[0]?.id ?? "", day: start };

  const set = (next: Stay | null) => {
    if (value === undefined) setOwn(next);
    const room = next && rooms.find((r) => r.id === next.room);
    onValueChange?.(next, next && room ? quoteStay(room, next.from, next.to) : null);
  };
  const press = (room: StayRoom, day: string) => {
    if (!isFree(book, room.id, day)) return;
    const { stay: next, short: tooShort } = pressNight(book, room, day, lost ? null : stay);
    setShort(tooShort ? room : null);
    if (next.room !== stay?.room || next.from !== stay.from || next.to !== stay.to) set(next);
  };
  const turn = (by: -1 | 1) => {
    const to = addDays(start, by * count);
    setPage(to < today ? today : to);
    setSpot(null);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const cells = grid.current?.querySelectorAll<HTMLElement>("[data-night]");
    // On a narrow card the nights run downwards, so the arrows swap.
    const down = !!cells?.[1] && cells[1].getBoundingClientRect().top > cells[0]!.getBoundingClientRect().top + 4;
    const rtl = !!grid.current && getComputedStyle(grid.current).direction === "rtl";
    const across: Record<string, number> = rtl ? { ArrowRight: -1, ArrowLeft: 1 } : { ArrowRight: 1, ArrowLeft: -1 };
    const along: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
    const [night, row] = down ? [along, across] : [across, along];
    let { day } = stop;
    let r = rooms.findIndex((x) => x.id === stop.room);
    if (e.key in night) day = addDays(day, night[e.key]!);
    else if (e.key in row) r = Math.min(rooms.length - 1, Math.max(0, r + row[e.key]!));
    else if (e.key === "Home") day = start;
    else if (e.key === "End") day = end;
    else if (e.key === "PageDown" && canOn) day = addDays(day, count);
    else if (e.key === "PageUp" && canBack) day = addDays(day, -count);
    else return;
    e.preventDefault();
    if (day < today) day = today;
    if (day > last) day = last;
    if (day < start || day > end) {
      const to = addDays(start, day < start ? -count : count);
      setPage(to < today ? today : to);
    }
    wantFocus.current = true;
    setSpot({ room: rooms[r]!.id, day });
  };

  /** One bar over the nights of a stay that are on show. */
  const bar = (s: Stay, key: string, look: string, text?: ReactNode) => {
    const from = Math.max(0, nightsBetween(start, s.from));
    const to = Math.min(count, nightsBetween(start, s.to));
    const r = rooms.findIndex((x) => x.id === s.room);
    if (to <= from || r < 0) return null;
    return (
      <span key={key} aria-hidden="true" style={at(from, r, to - from)} className={cn("pointer-events-none relative z-1 m-0.5 flex min-w-0 items-center justify-center overflow-hidden rounded-lg text-[12.5px] font-medium", SPAN, AT_ROOM, s.from < start && "@min-[56rem]:rounded-s-none @max-[56rem]:rounded-t-none", s.to > addDays(end, 1) && "@min-[56rem]:rounded-e-none @max-[56rem]:rounded-b-none", look)}>
        {text}
      </span>
    );
  };
  const nightsText = (n: number) => `${n} ${n === 1 ? "night" : "nights"}`;
  const long: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" };

  return (
    <section ref={root} data-slot="stay-calendar" aria-labelledby={`${id}-t`} onFocus={() => (inside.current = true)} onBlur={() => (inside.current = false)} className={cn("@container w-full rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <div className="p-4 @min-[56rem]:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Heading id={`${id}-t`} className="min-w-0 text-[16px] leading-snug font-semibold tracking-[-0.01em] text-balance">
            {title}
          </Heading>
          <div className="flex flex-1 items-center gap-1 @min-[56rem]:flex-none">
            <p aria-live="polite" className="me-auto text-[13px] font-medium whitespace-nowrap tabular-nums @min-[56rem]:me-1">
              {dayText(start, locale, { day: "numeric", month: "short" })} to {dayText(end, locale, { day: "numeric", month: "short", year: "numeric" })}
            </p>
            {/* Not disabled at the ends: a disabled button would drop the focus of whoever pages with the keyboard. */}
            <Button variant="ghost" aria-label="Earlier nights" aria-disabled={!canBack || undefined} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-40" icon={<Icon d="M10 3.5L5.5 8l4.5 4.5" />} onClick={() => canBack && turn(-1)} />
            <Button variant="ghost" aria-label="Later nights" aria-disabled={!canOn || undefined} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-40" icon={<Icon d="M6 3.500L10.500 8L6 12.500" />} onClick={() => canOn && turn(1)} />
          </div>
        </div>

        <div
          ref={grid}
          role="group"
          aria-label={`Nights by ${noun}. Arrow keys move, Enter picks.`}
          onKeyDown={onKeyDown}
          style={{ "--days": count, "--rooms": rooms.length } as CSSProperties}
          className="relative mt-3 grid grid-cols-[4rem_repeat(var(--rooms),minmax(0,1fr))] @min-[56rem]:grid-cols-[8.5rem_repeat(var(--days),minmax(0,1fr))]"
        >
          {days.map((day, n) => {
            const first = n === 0 || day.endsWith("-01");
            return (
              <div
                key={day}
                style={at(n, 0)}
                className={cn(
                  "col-start-1 flex items-center gap-1.5 text-[12.5px] leading-tight tabular-nums [grid-row:calc(var(--n)+2)] @min-[56rem]:row-start-1 @min-[56rem]:flex-col @min-[56rem]:justify-end @min-[56rem]:gap-0 @min-[56rem]:pb-1.5 @min-[56rem]:[grid-column:calc(var(--n)+2)]",
                  isWeekend(day) ? "font-semibold" : "text-muted-foreground",
                )}
              >
                {first && <span className="hidden text-[11.5px] @min-[56rem]:block">{dayText(day, locale, { month: "short" })}</span>}
                <span className="w-8 @min-[56rem]:w-auto">{dayText(day, locale, { weekday: "short" })}</span>
                <span>{Number(day.slice(8))}</span>
              </div>
            );
          })}

          {rooms.map((room, r) => (
            <div key={room.id} role="group" aria-label={room.name} className="contents">
              <div style={at(0, r)} className={cn("row-start-1 flex min-w-0 flex-col justify-end px-1 pb-2 text-center @min-[56rem]:justify-center @min-[56rem]:px-0 @min-[56rem]:py-1.5 @min-[56rem]:pe-3 @min-[56rem]:text-start", AT_ROOM, "@min-[56rem]:[grid-column:1]")}>
                <span className="text-[13.5px] leading-tight font-medium break-words">{room.name}</span>
                {room.note && <span className="mt-0.5 text-[12px] leading-tight text-muted-foreground @max-[56rem]:hidden">{room.note}</span>}
                {(room.min ?? 1) > 1 && <span className="mt-0.5 text-[12px] leading-tight text-muted-foreground">{room.min}+ nights</span>}
              </div>
              {days.map((day, n) => {
                const free = isFree(book, room.id, day);
                const on = !lost && stay?.room === room.id && day >= stay.from && day < stay.to;
                return (
                  <button
                    key={day}
                    type="button"
                    data-night={`${room.id} ${day}`}
                    tabIndex={stop.room === room.id && stop.day === day ? 0 : -1}
                    aria-pressed={on}
                    aria-disabled={!free || undefined}
                    aria-label={`${room.name}, ${dayText(day, locale, { weekday: "long", day: "numeric", month: "long" })}, ${free ? money(rateOn(room, day)) : day > last ? "not open yet" : "taken"}`}
                    onFocus={() => setSpot({ room: room.id, day })}
                    onClick={() => press(room, day)}
                    style={at(n, r)}
                    className={cn(
                      "relative m-0.5 h-9 min-w-0 rounded-lg text-[12px] tabular-nums transition-colors duration-(--su-dur-fast) motion-reduce:transition-none pointer-coarse:h-11 @min-[56rem]:h-auto @min-[56rem]:min-h-12",
                      "[grid-row:calc(var(--n)+2)] @min-[56rem]:[grid-column:calc(var(--n)+2)]",
                      AT_ROOM,
                      "outline-offset-1 focus-visible:z-3 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid",
                      free ? cn("cursor-pointer border text-muted-foreground hover:border-foreground/35 hover:text-foreground", isWeekend(day) && "bg-muted/45 text-foreground") : "cursor-default",
                      // The bar lies over it, and a night with the focus comes to the front: only its ring should show.
                      on && "border-transparent bg-transparent hover:border-transparent",
                    )}
                  >
                    {free && !on ? money(rateOn(room, day)) : null}
                  </button>
                );
              })}
            </div>
          ))}

          {taken.map((s) => bar(s, `${s.room}${s.from}`, "bg-muted bg-[repeating-linear-gradient(-45deg,transparent_0_5px,color-mix(in_srgb,var(--foreground)_9%,transparent)_5px_6px)] forced-colors:border"))}
          {!lost && stay && bar(stay, "chosen", "z-2 bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none", <span className="truncate px-1">{nightsBetween(stay.from, stay.to) === 1 ? <>1<span className="@min-[56rem]:@max-[66rem]:hidden"> night</span></> : nightsText(nightsBetween(stay.from, stay.to))}</span>)}
        </div>
      </div>

      <div className="border-t p-4 @min-[56rem]:px-5">
        <div role="status" className="text-[13.5px] leading-relaxed">
          {lost ? (
            <p className="font-medium">{past ? "The night you chose to arrive has passed. Pick another." : "Those nights are not free any more. Pick others."}</p>
          ) : stay && chosen && quote ? (
            <>
              <p className="font-medium">
                {chosen.name}: {dayText(stay.from, locale, long)} to {dayText(stay.to, locale, long)}
              </p>
              {short ? (
                <p>
                  {short.name} is for {nightsText(short.min ?? 1)} or more. Clear it to begin on another day.
                </p>
              ) : (
                <p className="text-muted-foreground">Press a later night to stay longer, an earlier one to come sooner.</p>
              )}
            </>
          ) : (
            <p className="text-muted-foreground">Press the night you arrive.</p>
          )}
        </div>
        {!lost && stay && quote && (
          <>
            <dl className="mt-3 grid gap-1.5 text-[13px] tabular-nums">
              {quote.lines.map((l) => (
                <div key={l.rate} className="flex justify-between gap-4">
                  <dt>
                    {nightsText(l.nights)} at {money(l.rate)}
                  </dt>
                  <dd>{money(l.sum)}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 border-t pt-1.5 font-semibold">
                <dt>{nightsText(quote.nights)}</dt>
                <dd>{money(quote.total)}</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {typeof footer === "function" ? footer(stay, quote) : footer}
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  // This button goes with the stay, so the focus returns to the night it began on.
                  setSpot({ room: stay.room, day: stay.from >= start && stay.from <= end ? stay.from : start });
                  setShort(null);
                  wantFocus.current = true;
                  set(null);
                }}
              >
                Clear
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default StayCalendar;

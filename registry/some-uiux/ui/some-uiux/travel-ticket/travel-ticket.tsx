"use client";
/** @registry name="travel-ticket" type="ui" title="Travel Ticket" description="A boarding pass or a train ticket that keeps up with the trip: times in both zones, gate or platform changes, delays and cancellations, a code that scans, more passengers as a stack, add to calendar and print." */

/**
 * TravelTicket: one trip and the people on it. Everything that can still change (the gate, the times, the status) is a
 * prop, so a page that listens to the carrier only passes the new trip: the ticket shows what it was before, and says it
 * once to a screen reader. More than one passenger is a stack: the buttons, the arrow keys or a swipe go through it.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { cn, dateText } from "@/lib/some-uiux/utils";
import { decideRelease, EASE, MOTION, MotionStyle, prefersReducedMotion, releaseVelocity, rubberBand, SwapText } from "@/lib/some-uiux/motion";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Button } from "@/components/ui/some-uiux/button";
import { QRCode } from "@/components/ui/some-uiux/qr-code/qr-code";
import { usesTwelveHours, zonedFormat } from "@/components/ui/some-uiux/timezone-picker/timezone-picker";
import { minutesText, stopInstant, tripEvent, tripTimes, type TravelKind, type TravelPassenger, type TravelStop, type TravelTimes, type TravelTrip } from "./travel-ticket-utils";

export * from "./travel-ticket-utils";

export const TRAVEL_TICKET_MESSAGES = {
  flight: "Boarding pass",
  train: "Train ticket",
  bus: "Bus ticket",
  ferry: "Ferry ticket",
  gateFlight: "Gate",
  gateTrain: "Platform",
  gateBus: "Bay",
  gateFerry: "Pier",
  coachFlight: "Cabin",
  coachTrain: "Coach",
  onTime: "On time",
  late: "{time} late",
  early: "{time} early",
  boarding: "Boarding",
  departed: "Departed",
  arrived: "Arrived",
  cancelled: "Cancelled",
  boards: "Boarding from",
  seat: "Seat",
  class: "Class",
  passenger: "Passenger",
  reference: "Booking",
  was: "was {value}",
  notYet: "Not yet known",
  days: "+{n}",
  daysLong: "{n} days later",
  dayLong: "the next day",
  dayBefore: "the day before",
  hours: "{n} h",
  minutes: "{n} min",
  earlier: "−{n}",
  gateChanged: "{gate} changed from {was} to {now}",
  gateGiven: "{gate} {now}",
  nowLeaves: "Now leaves at {time}",
  code: "Code for {name}",
  noCode: "This code no longer works",
  nobody: "No passengers on this trip yet",
  of: "{n} of {total}",
  next: "Next passenger",
  previous: "Previous passenger",
  print: "Print",
  loading: "Loading the ticket",
};
export type TravelTicketMessages = typeof TRAVEL_TICKET_MESSAGES;

export interface TravelTicketProps {
  /** The trip. Leave it out while it loads. */
  trip?: TravelTrip;
  /** Id of the passenger in front. */
  passenger?: string;
  defaultPassenger?: string;
  onPassengerChange?: (id: string) => void;
  /** Buttons under the ticket. Default both. */
  actions?: readonly ("calendar" | "print")[];
  /** Your own buttons after them, such as "Change seat". */
  extra?: ReactNode;
  /** Default "en-US". */
  locale?: string;
  /** Default: the habit of the locale. */
  hourCycle?: 12 | 24;
  messages?: Partial<TravelTicketMessages>;
  className?: string;
}

const S = { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const KIND: Record<TravelKind, ReactNode> = {
  flight: <path d="M17.5 10c0-.9-.8-1.5-1.8-1.5h-3.4L8.4 2.75H6.6l1.7 5.75H4.9L3.4 6.6H2.1L3 10l-.9 3.4h1.3l1.5-1.9h3.4l-1.7 5.75h1.8l3.9-5.75h3.4c1 0 1.8-.6 1.8-1.5Z" />,
  train: <path d="M6.5 2.75h7a2 2 0 0 1 2 2v7.5a2.25 2.25 0 0 1-2.25 2.25h-6.5a2.25 2.25 0 0 1-2.25-2.25v-7.5a2 2 0 0 1 2-2ZM4.5 8.75h11M7.25 11.75h.01M12.75 11.75h.01M7 14.5l-1.75 2.75M13 14.5l1.75 2.75" />,
  bus: <path d="M5 3.25h10a1.5 1.5 0 0 1 1.5 1.5v9.5H3.5v-9.5A1.5 1.5 0 0 1 5 3.25ZM3.5 10.25h13M6.25 12.25h.01M13.75 12.25h.01M5.25 14.25v2M14.75 14.25v2" />,
  ferry: <path d="M4 10.5h12l-1.6 4.25H5.6L4 10.5ZM6 10.5V7h8v3.5M9 7V4h2v3M2.75 17c1.2 0 1.2-.75 2.4-.75S6.35 17 7.55 17s1.25-.75 2.45-.75 1.25.75 2.45.75 1.2-.75 2.4-.75 1.2.75 2.4.75" />,
};
const Turn = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path className="origin-center rtl:-scale-x-100" d={back ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);
const Printer = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4.5 6V2.5h7V6M4.5 11.5H3.25A1.25 1.25 0 0 1 2 10.25v-3A1.25 1.25 0 0 1 3.25 6h9.5A1.25 1.25 0 0 1 14 7.25v3a1.25 1.25 0 0 1-1.25 1.25H11.5M4.5 9.5h7v4h-7z" />
  </svg>
);
const fill = (text: string, values: Record<string, string | number | undefined>) => text.replace(/\{(\w+)\}/g, (all, k: string) => String(values[k] ?? all));

/** Two bites out of the paper where its halves meet: on the sides under 672px, above and below from there on. */
const bite = "[mask-composite:intersect] [mask-image:radial-gradient(circle_9px_at_var(--su-b1),transparent_97%,#000),radial-gradient(circle_9px_at_var(--su-b2),transparent_97%,#000)]";

export function TravelTicket({ trip, passenger: passengerProp, defaultPassenger, onPassengerChange, actions = ["calendar", "print"], extra, locale = "en-US", hourCycle, messages, className }: TravelTicketProps) {
  const t = { ...TRAVEL_TICKET_MESSAGES, ...messages };
  const labelId = useId();
  const [own, setOwn] = useState(defaultPassenger);
  const people = trip?.passengers ?? [];
  const at = Math.max(0, people.findIndex((p) => p.id === (passengerProp ?? own)));
  const person = people[at];
  const twelve = usesTwelveHours(locale, hourCycle);
  const times = trip ? tripTimes(trip) : null;
  const clock = (ms: number, zone: string) => dateText(zonedFormat(zone, { hour: twelve ? "numeric" : "2-digit", minute: "2-digit", hourCycle: twelve ? "h12" : "h23" }, locale), ms);
  const gateWord = trip ? { flight: t.gateFlight, train: t.gateTrain, bus: t.gateBus, ferry: t.gateFerry }[trip.kind] : "";

  /* ── What has changed while it was open ── */
  const leavesNow = times?.leavesNow;
  const [last, setLast] = useState({ id: trip?.id, gate: trip?.gate, status: trip?.status, leavesNow });
  const [gateWas, setGateWas] = useState<string | undefined>(undefined);
  const [said, setSaid] = useState("");
  if (last.id !== trip?.id || last.gate !== trip?.gate || last.status !== trip?.status || last.leavesNow !== leavesNow) {
    setLast({ id: trip?.id, gate: trip?.gate, status: trip?.status, leavesNow });
    if (last.id !== trip?.id || !trip) {
      // Another trip is not a change of this one.
      setGateWas(undefined);
      setSaid("");
    } else {
      const words: string[] = [];
      if (last.gate !== trip.gate) {
        setGateWas(last.gate);
        if (trip.gate) words.push(last.gate ? fill(t.gateChanged, { gate: gateWord, was: last.gate, now: trip.gate }) : fill(t.gateGiven, { gate: gateWord, now: trip.gate }));
      }
      if (last.leavesNow !== leavesNow && times) words.push(fill(t.nowLeaves, { time: clock(times.leavesNow, trip.from.timeZone) }));
      if (last.status !== trip.status && trip.status) words.push(statusText(trip, times, t));
      if (words.length) setSaid(words.join(". "));
    }
  }
  const before = gateWas ?? trip?.gateWas;

  /* ── The stack ── */
  const card = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState<{ person: TravelPassenger; dir: 1 | -1; from: number } | null>(null);
  /** The step that lies to the right: back, on a page that reads from right to left. */
  const ahead = () => (card.current && getComputedStyle(card.current).direction === "rtl" ? -1 : 1);
  const turn = (step: 1 | -1, from = 0) => {
    const next = people[(at + step + people.length) % people.length];
    if (!next || !person || people.length < 2) return;
    // The next one comes from where its button is.
    if (!prefersReducedMotion()) setLeaving({ person, dir: step === ahead() ? -1 : 1, from });
    if (passengerProp === undefined) setOwn(next.id);
    onPassengerChange?.(next.id);
  };
  const drag = useRef<{ id: number; x: number; samples: { x: number; t: number }[] } | null>(null);
  /** The ticket comes along less and less, so it never pushes the page wider. */
  const give = (x: number, width: number) => rubberBand(x, width * 0.24);
  const settle = (x: number) => {
    const el = card.current;
    if (!el) return;
    el.style.transform = "";
    if (x && !prefersReducedMotion()) el.animate([{ transform: `translateX(${x}px) rotate(${x / 60}deg)` }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide });
  };
  // Always there: the others may leave the trip while a finger is on the ticket.
  const swipe = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (people.length < 2 || e.button !== 0 || (e.target as Element).closest("button, a, input")) return;
      drag.current = { id: e.pointerId, x: e.clientX, samples: [{ x: e.clientX, t: e.timeStamp }] };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const x = e.clientX - d.x;
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        // Text can still be picked up with a short pull.
        if (Math.abs(x) < 12) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        document.getSelection()?.removeAllRanges();
      }
      d.samples = [...d.samples.slice(-6), { x: e.clientX, t: e.timeStamp }];
      const drawn = give(x, e.currentTarget.offsetWidth);
      if (card.current) card.current.style.transform = `translateX(${drawn}px) rotate(${drawn / 60}deg)`;
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      drag.current = null;
      if (!d || d.id !== e.pointerId || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const x = e.clientX - d.x;
      const drawn = give(x, e.currentTarget.offsetWidth);
      const way = decideRelease({ offset: x, velocity: releaseVelocity(d.samples, e.timeStamp), size: e.currentTarget.offsetWidth, threshold: 0.25 });
      if (!way || people.length < 2) return settle(drawn);
      if (card.current) card.current.style.transform = "";
      turn(way === ahead() ? -1 : 1, drawn);
    },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      drag.current = null;
      if (d) settle(e.currentTarget.hasPointerCapture(d.id) ? give(d.samples[d.samples.length - 1]!.x - d.x, e.currentTarget.offsetWidth) : 0);
    },
  };
  const onKey = (e: KeyboardEvent) => {
    if (people.length < 2 || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") turn(ahead());
    else if (e.key === "ArrowLeft") turn(ahead() === 1 ? -1 : 1);
    else return;
    e.preventDefault();
  };

  /* ── Print: a page of its own with every passenger, and nothing else of the site ── */
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    return () => window.removeEventListener("afterprint", done);
  }, [printing]);
  const print = () => {
    flushSync(() => setPrinting(true));
    window.print();
  };

  if (!trip)
    return (
      <div data-slot="travel-ticket" aria-busy="true" className={cn("@container w-full max-w-3xl min-w-0", className)}>
        <span className="sr-only">{t.loading}</span>
        <div aria-hidden="true" className="rounded-2xl border bg-card p-5 shadow-xs">
          <div className="flex justify-between">
            <span className="h-4 w-32 rounded bg-muted" />
            <span className="h-4 w-20 rounded bg-muted" />
          </div>
          <div className="mt-7 flex items-center justify-between gap-6">
            <span className="h-10 w-24 rounded-lg bg-muted" />
            <span className="h-px flex-1 bg-border" />
            <span className="h-10 w-24 rounded-lg bg-muted" />
          </div>
          <div className="mt-8 grid grid-cols-3 gap-4 @2xl:grid-cols-4">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-9 rounded-lg bg-muted/70" />
            ))}
          </div>
        </div>
      </div>
    );

  const event = tripEvent(trip, { gate: gateWord, seat: t.seat, reference: t.reference });
  const face = (p: TravelPassenger | undefined, still = false) => <Face trip={trip} person={p} times={times} t={t} clock={clock} locale={locale} gateWord={gateWord} gateWas={before} still={still} />;
  return (
    <section data-slot="travel-ticket" aria-labelledby={labelId} className={cn("@container w-full max-w-3xl min-w-0", className)}>
      <MotionStyle />
      <h3 id={labelId} className="sr-only">
        {t[trip.kind]}, {trip.number}, {trip.from.name} – {trip.to.name}
      </h3>
      <div className={cn("relative", people.length > 1 && cn("max-sm:-mx-1 max-sm:overflow-x-clip max-sm:px-1", people.length > 2 ? "pb-4" : "pb-2"))}>
        {/* The tickets underneath. */}
        {people.length > 2 && <span aria-hidden="true" className="absolute inset-x-6 top-8 bottom-0 rounded-2xl border bg-card shadow-xs" />}
        {people.length > 1 && <span aria-hidden="true" className={cn("absolute inset-x-3 top-8 rounded-2xl border bg-card shadow-xs", people.length > 2 ? "bottom-2" : "bottom-0")} />}
        <div ref={card} {...swipe} className={cn("relative", people.length > 1 && "touch-pan-y")}>
          {face(person)}
        </div>
        {leaving && (
          <Leaving key={leaving.person.id + leaving.dir} dir={leaving.dir} from={leaving.from} onDone={() => setLeaving(null)}>
            {face(leaving.person, true)}
          </Leaving>
        )}
      </div>

      {(people.length > 1 || (actions.length > 0 && event) || extra) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {people.length > 1 && (
            <div role="group" aria-label={t.passenger} onKeyDown={onKey} className="me-auto flex items-center gap-0.5">
              <Button variant="ghost" icon={<Turn back />} aria-label={t.previous} onClick={() => turn(-1)} />
              <span className="min-w-14 text-center text-[13px] text-muted-foreground tabular-nums">
                {fill(t.of, { n: at + 1, total: people.length })}
                <span className="sr-only" role="status">
                  {person?.name}
                </span>
              </span>
              <Button variant="ghost" icon={<Turn />} aria-label={t.next} onClick={() => turn(1)} />
            </div>
          )}
          {extra}
          {actions.includes("calendar") && event && <AddToCalendar event={event} locale={locale} align="end" />}
          {actions.includes("print") && trip.status !== "cancelled" && !!people.length && (
            <Button variant="secondary" icon={<Printer />} onClick={print}>
              {t.print}
            </Button>
          )}
        </div>
      )}
      <p role="status" className="sr-only">
        {said}
      </p>
      {printing &&
        createPortal(
          <div data-su-ticket-print="" className="@container hidden print:block">
            <style>{PRINT}</style>
            {people.map((p) => (
              <div key={p.id} className="mb-8 max-w-3xl break-inside-avoid">
                {face(p, true)}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </section>
  );
}

/** On paper there is only the ticket, dark on white whatever the theme of the page is. */
const PRINT = `@media print {
  body > :not([data-su-ticket-print]) { display: none !important; }
  html, body { background: #fff !important; }
  [data-su-ticket-print] { --background: #fff; --card: #fff; --card-foreground: #111; --foreground: #111; --muted: #f2f2f2; --muted-foreground: #555; --border: #bbb; --primary: #111; --primary-foreground: #fff; --su-accent: #111; --su-accent-foreground: #fff; color: #111; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  /* The dark theme turns these two around, and paper is always light. */
  [data-su-ticket-print] [class*="--su-qr-ink"] { --su-qr-ink: #111 !important; --su-qr-tile: #fff !important; }
  [data-su-ticket-print] [class*="dark:text-"] { color: #333 !important; }
}`;

function statusText(trip: TravelTrip, times: TravelTimes | null, t: TravelTicketMessages): string {
  if (trip.status === "cancelled") return t.cancelled;
  if (trip.status === "arrived") return t.arrived;
  if (trip.status === "departed") return t.departed;
  if (trip.status === "boarding") return t.boarding;
  if (times && times.late > 0) return fill(t.late, { time: minutesText(times.late, t) });
  if (times && times.late < 0) return fill(t.early, { time: minutesText(times.late, t) });
  return t.onTime;
}

/** The passenger who was in front, on the way out. */
function Leaving({ dir, from, onDone, children }: { dir: 1 | -1; from: number; onDone: () => void; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useLayoutEffect(() => {
    const run = el.current?.animate(
      [
        { transform: `translateX(${from}px) rotate(${from / 60}deg)`, opacity: 1 },
        { transform: `translateX(${dir * Math.max(110, Math.abs(from) + 24)}px) rotate(${dir * 3}deg)`, opacity: 0 },
      ],
      { duration: MOTION.slow, easing: EASE.out, fill: "forwards" },
    );
    if (!run) return done.current();
    run.onfinish = () => done.current();
    return () => run.cancel();
  }, [dir, from]);
  return (
    <div ref={el} aria-hidden="true" inert className="pointer-events-none absolute inset-x-0 top-0 max-sm:inset-x-1">
      {children}
    </div>
  );
}

interface FaceProps {
  trip: TravelTrip;
  person?: TravelPassenger;
  times: TravelTimes | null;
  t: TravelTicketMessages;
  clock: (ms: number, zone: string) => string;
  locale: string;
  gateWord: string;
  gateWas?: string;
  /** Nothing plays: a copy that leaves or is printed. */
  still: boolean;
}

/** One ticket: the trip on the paper, the person and the code on the stub. */
function Face({ trip, person, times, t, clock, locale, gateWord, gateWas, still }: FaceProps) {
  const off = trip.status === "cancelled";
  const over = trip.status === "departed" || trip.status === "arrived";
  const late = !!times && times.late > 0 && !over;
  const tone = off ? "bg-red-500/12 text-red-700 dark:text-red-300" : late ? "bg-amber-500/14 text-amber-800 dark:text-amber-300" : over ? "bg-muted text-muted-foreground" : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300";
  const boards = stopInstant(trip.boards, trip.from.timeZone);
  const coachWord = trip.kind === "flight" || trip.kind === "ferry" ? t.coachFlight : t.coachTrain;
  // Boarding waits as long as the train does, when nobody says otherwise.
  const boardsNow = boards !== null && times && times.late > 0 && boards < times.leaves ? Math.max(boards, boards + times.late * 60_000) : boards;
  const status = statusText(trip, times, t);
  const swap = (value: string, children: ReactNode) => (still ? children : <SwapText value={value}>{children}</SwapText>);
  return (
    <article className="[filter:drop-shadow(0_0_0.75px_color-mix(in_srgb,var(--foreground)_85%,transparent))_drop-shadow(0_2px_5px_rgb(0_0_0/0.09))] @2xl:flex">
      <div className={cn("min-w-0 rounded-t-2xl bg-card [--su-b1:0_100%] [--su-b2:100%_100%] @2xl:flex @2xl:flex-1 @2xl:flex-col @2xl:rounded-se-none @2xl:rounded-es-2xl @2xl:[--su-b1:100%_0] @2xl:rtl:[--su-b1:0_0] @2xl:rtl:[--su-b2:0_100%]", bite)}>
        <header className="flex items-center gap-2.5 px-5 pt-4 @2xl:px-6">
          <svg {...S} className={cn("size-5 flex-none", trip.kind === "flight" && "-rotate-45")}>
            {KIND[trip.kind]}
          </svg>
          <p className="min-w-0 flex-1 truncate text-[13.5px]">
            <span className="font-semibold">{trip.number}</span>
            <span className="text-muted-foreground"> · {trip.carrier}</span>
          </p>
          <span className={cn("flex-none rounded-full px-2 py-0.5 text-[12px] leading-4.5 font-medium", tone)}>{swap(status, status)}</span>
        </header>

        <div className={cn("grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 px-5 pt-5 @md:gap-5 @2xl:my-auto @2xl:px-6", off && "opacity-60")}>
          <Stop stop={trip.from} now={times?.leavesNow} moved={!!times?.late} planned={times?.leaves} clock={clock} locale={locale} struck={off} swap={swap} />
          <div className="flex flex-col items-center pt-3.5 text-muted-foreground">
            <span className="text-[12px] whitespace-nowrap tabular-nums">{times ? minutesText(times.takes, t) : ""}</span>
            <svg viewBox="0 0 72 10" aria-hidden="true" className="mt-1.5 h-2.5 w-12 rtl:-scale-x-100 @md:w-18" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="3" cy="5" r="2" />
              <path d="M9 5h56M61 1.5 65 5l-4 3.5" />
            </svg>
          </div>
          <Stop stop={trip.to} now={times?.arrivesNow} moved={!!times?.lateIn} planned={times?.arrives} days={times?.days} t={t} clock={clock} locale={locale} struck={off} end swap={swap} />
        </div>

        {trip.message && <p className={cn("mx-5 mt-4 rounded-lg px-3 py-2 text-[13px] leading-snug @2xl:mx-6", off ? "bg-red-500/[0.07] text-red-800 dark:text-red-200" : "bg-muted/70")}>{trip.message}</p>}

        <dl className={cn("mt-5 grid grid-cols-[repeat(auto-fit,minmax(4rem,1fr))] gap-x-3 @md:gap-x-4 gap-y-4 border-t px-5 pt-4 pb-5 @2xl:px-6", off && "opacity-60")}>
          <Detail name={gateWord}>
            {trip.gate ? swap(trip.gate, <span className="text-[20px] leading-6">{trip.gate}</span>) : <span className="font-normal text-muted-foreground">{t.notYet}</span>}
            {gateWas && trip.gate && gateWas !== trip.gate && <span className="block text-[12px] leading-4 font-medium text-amber-800 dark:text-amber-300">{fill(t.was, { value: gateWas })}</span>}
          </Detail>
          {boardsNow !== null && (
            <Detail name={t.boards}>
              <span className="text-[20px] leading-6">{clock(boardsNow, trip.from.timeZone)}</span>
            </Detail>
          )}
          {person?.coach && (
            <Detail name={coachWord}>
              <span className="text-[20px] leading-6">{person.coach}</span>
            </Detail>
          )}
          {person?.seat && (
            <Detail name={t.seat}>
              <span className="text-[20px] leading-6">{person.seat}</span>
            </Detail>
          )}
        </dl>
      </div>

      <div className={cn("relative flex min-w-0 items-center gap-5 rounded-b-2xl bg-card px-5 pt-5 pb-5 [--su-b1:0_0] [--su-b2:100%_0] @2xl:w-56 @2xl:flex-none @2xl:flex-col @2xl:items-stretch @2xl:justify-between @2xl:gap-4 @2xl:rounded-se-2xl @2xl:rounded-es-none @2xl:[--su-b2:0_100%] @2xl:rtl:[--su-b1:100%_0] @2xl:rtl:[--su-b2:100%_100%]", bite)}>
        {/* The line to tear along. */}
        <span aria-hidden="true" className="absolute top-0 inset-x-4 border-t-2 border-dotted border-foreground/25 @2xl:start-0 @2xl:end-auto @2xl:top-4 @2xl:bottom-4 @2xl:border-t-0 @2xl:border-s-2" />
        {person ? (
          <>
            <div className="min-w-0 flex-1 @2xl:flex-none">
              <p className="text-[12px] text-muted-foreground">{t.passenger}</p>
              <p className="mt-0.5 text-[14px] leading-snug font-semibold break-words">{swap(person.id, person.name)}</p>
              {(person.travelClass || person.note) && <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{[person.travelClass, person.note].filter(Boolean).join(" · ")}</p>}
              {trip.reference && (
                <p className="mt-2.5 text-[12px] text-muted-foreground">
                  {t.reference} <span className="font-mono text-[12.5px] font-medium tracking-wide text-foreground">{trip.reference}</span>
                </p>
              )}
            </div>
            {off ? (
              <p className="grid size-32 flex-none place-items-center rounded-xl border border-dashed p-3 text-center text-[12.5px] leading-snug text-muted-foreground @2xl:mx-auto @2xl:size-40">{t.noCode}</p>
            ) : (
              <QRCode value={person.code} size={160} margin={3} label={fill(t.code, { name: person.name })} className={cn("w-32 flex-none @2xl:mx-auto @2xl:w-40", over && "opacity-45")} />
            )}
          </>
        ) : (
          <p className="py-6 text-[13px] text-muted-foreground @2xl:m-auto @2xl:text-center">{t.nobody}</p>
        )}
      </div>
    </article>
  );
}

function Stop({ stop, now, planned, moved, days, t, clock, locale, struck, end, swap }: { stop: TravelStop; now?: number; planned?: number; moved: boolean; days?: number; t?: TravelTicketMessages; clock: FaceProps["clock"]; locale: string; struck: boolean; end?: boolean; swap: (value: string, children: ReactNode) => ReactNode }) {
  const time = now === undefined ? "–" : clock(now, stop.timeZone);
  const dayWord = !days || !t ? "" : days < 0 ? t.dayBefore : days === 1 ? t.dayLong : fill(t.daysLong, { n: days });
  return (
    <div className={cn("min-w-0", end && "text-end")}>
      <p className={cn("font-semibold tracking-[-0.02em] break-words", stop.code ? "text-[30px] leading-9 @md:text-[34px]" : "text-[20px] leading-7 @md:text-[22px]")}>{stop.code ?? stop.name}</p>
      <p className="text-[13px] leading-snug text-muted-foreground">{[stop.code && stop.name, stop.place].filter(Boolean).join(", ") || "\u00a0"}</p>
      <p className={cn("mt-2.5 flex flex-wrap items-baseline gap-x-2 text-[17px] leading-6 font-semibold tabular-nums", end && "justify-end")}>
        {moved && planned !== undefined && !struck && <s className="text-[13px] font-normal text-muted-foreground">{clock(planned, stop.timeZone)}</s>}
        <span className={cn(struck ? "line-through" : moved && "text-amber-800 dark:text-amber-300")}>{swap(time, time)}</span>
        {!!days && t && (
          <span className="-ms-1 self-start text-[11.5px] leading-4 font-medium text-muted-foreground" title={dayWord}>
            <span aria-hidden="true">{fill(days > 0 ? t.days : t.earlier, { n: Math.abs(days) })}</span>
            <span className="sr-only">, {dayWord}</span>
          </span>
        )}
      </p>
      <p className="text-[12.5px] leading-snug text-muted-foreground">
        {now !== undefined && (
          <>
            <span className="whitespace-nowrap">{dateText(zonedFormat(stop.timeZone, { weekday: "short", day: "numeric", month: "short" }, locale), now)}</span>{" "}
            <span className="whitespace-nowrap">{zonedFormat(stop.timeZone, { timeZoneName: "short" }, locale).formatToParts(now).find((p) => p.type === "timeZoneName")?.value}</span>
          </>
        )}
      </p>
    </div>
  );
}

function Detail({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] leading-4 text-muted-foreground">{name}</dt>
      <dd className="mt-0.5 text-[14px] leading-6 font-semibold break-words tabular-nums">{children}</dd>
    </div>
  );
}

export default TravelTicket;

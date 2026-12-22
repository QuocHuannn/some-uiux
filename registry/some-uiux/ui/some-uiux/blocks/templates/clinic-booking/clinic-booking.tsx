"use client";
/** @registry name="template-clinic-booking" type="block" title="Clinic Booking" description="The website of one small veterinary practice where the waiting-room bench is the booking calendar." */

/**
 * ClinicBookingTemplate: the waiting-room bench is the calendar. A cushion is a stretch of the day, an animal on it is an
 * appointment somebody has, and an empty one is a free seat, so visitors choose their neighbours along with the time.
 * One wish (animal, visit, person, neighbours) runs the page: the hero slides to the first seat that suits it and the
 * day view marks the rest. "Now" is read after mount on the practice's clock.
 */
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WEEKDAYS, dayRanges } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import { Animal } from "./animals";
import { BenchRow, Plant, besideLine, walkSeats } from "./bench";
import { CLINIC_WORDS, PRACTICE, demoBook, demoOnBook, type Appointment, type Booked, type ClinicWords, type HelpAnswer, type Practice, type Service } from "./clinic-booking-data";
import { addDaysIso, allFree, benchOf, benchesFor, benchesOn, clock, clockIn, closureOn, dayLabel, deskStatus, freeSeats, hoursLines, minutes, sameSeat, seatState, stretchesOn, type Bench, type Seat, type Wish } from "./clinic-booking-utils";
import { BookedVisit, VisitForm } from "./visit-details";

export interface ClinicBookingTemplateProps {
  /** The whole practice: words, services, people and their hours, kinds of animal, urgent line. Default: a made-up vet in Galway. */
  practice?: Practice;
  /** Every appointment from an ISO day for `days` days. Called again after a booking; reject to show a retry. Default: a made-up book. */
  getBook?: (from: string, days: number) => Promise<Booked[]>;
  /** Books a visit, or moves `previous`, and returns its reference. Reject with an Error to keep the form and show its message. */
  onBook?: (visit: Appointment, previous: Appointment | null) => Promise<string>;
  onCancel?: (visit: Appointment) => Promise<void>;
  /** Opens on a visit that is already booked, as from the link in a reminder. */
  defaultVisit?: { visit: Appointment; reference: string };
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* A yolk-yellow wall and petrol vinyl by day. At night the two change places: petrol wall, yellow cushions. */
const LIGHT: PaletteVars = {
  "--background": "#ffffff",
  "--foreground": "#17201f",
  "--card": "#ffffff",
  "--card-foreground": "#17201f",
  "--popover": "#ffffff",
  "--popover-foreground": "#17201f",
  "--muted": "#e9eeec",
  "--muted-foreground": "#4b5957",
  "--border": "rgb(23 32 31 / 0.18)",
  "--input": "rgb(23 32 31 / 0.28)",
  "--secondary": "#e9eeec",
  "--secondary-foreground": "#17201f",
  "--accent": "#e9eeec",
  "--accent-foreground": "#17201f",
  "--primary": "#17201f",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a8200f",
  "--ring": "#0f5b57",
  "--alarm": "#a8200f",
  "--wall": "#f7c93e",
  "--wall-muted": "#5f4a08",
  "--dado": "#ecb725",
  "--rail": "#ffffff",
  "--cushion": "#0f5b57",
  "--cushion-lit": "#2b827c",
  "--cushion-on": "#d9472b",
  "--frame": "#3a2c1a",
  "--plate-bg": "#ffffff",
  "--plate-ink": "#17201f",
  "--bar": "#17201f",
  "--night": "#17201f",
  "--on-cushion": "#ffffff",
  "--glass": "#dfeeea",
  "--knob": "#f7c93e",
  "--leaf": "#2f7a4b",
  "--leaf-line": "#7fbf8c",
  "--pot": "#ffffff",
  "--pot-lit": "#e9eeec",
};
const DARK: PaletteVars = {
  "--background": "#0c1615",
  "--foreground": "#ecf3f0",
  "--card": "#142321",
  "--card-foreground": "#ecf3f0",
  "--popover": "#182a28",
  "--popover-foreground": "#ecf3f0",
  "--muted": "#1b2e2c",
  "--muted-foreground": "#a6b9b5",
  "--border": "rgb(236 243 240 / 0.18)",
  "--input": "rgb(236 243 240 / 0.26)",
  "--secondary": "#1b2e2c",
  "--secondary-foreground": "#ecf3f0",
  "--accent": "#1b2e2c",
  "--accent-foreground": "#ecf3f0",
  "--primary": "#f7c93e",
  "--primary-foreground": "#17201f",
  "--destructive": "#ff8a72",
  "--ring": "#f7c93e",
  "--alarm": "#ff9a84",
  "--wall": "#1d5a56",
  "--wall-muted": "#bcd4cf",
  "--dado": "#174a47",
  "--rail": "#2f756f",
  "--cushion": "#f2bf33",
  "--cushion-lit": "#ffe08a",
  "--cushion-on": "#ff7a5c",
  "--frame": "#0a1f1e",
  "--plate-bg": "#0c1615",
  "--plate-ink": "#ecf3f0",
  "--bar": "#0c1615",
  "--night": "#050b0a",
  "--on-cushion": "#17201f",
  "--glass": "#c9dfd9",
  "--knob": "#17201f",
  "--leaf": "#3f9a63",
  "--leaf-line": "#1d5a3a",
  "--pot": "#ecf3f0",
  "--pot-lit": "#c9d8d4",
};
const CSS = `${paletteCss("vet", LIGHT, DARK)}
@keyframes su-vet-blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}
@keyframes su-vet-wag{0%,72%,100%{transform:rotate(0)}78%,90%{transform:rotate(9deg)}84%,96%{transform:rotate(-5deg)}}
@keyframes su-vet-sit{0%{transform:translateY(-26%)}55%{transform:scale(1.06,.93)}100%{transform:none}}
@keyframes su-vet-slide{from{transform:translateX(24%);opacity:0}to{transform:none;opacity:1}}
.su-vet-blink{animation:su-vet-blink 5.2s linear var(--wait,0ms) infinite}
.su-vet-wag,.su-vet-ear{animation:su-vet-wag 6.4s ease-in-out var(--wait,0ms) infinite}
.su-vet-sit{animation:su-vet-sit 420ms cubic-bezier(.3,.9,.4,1) both;transform-origin:50% 100%}
.su-vet-slide{animation:su-vet-slide 520ms var(--su-ease-out,cubic-bezier(.22,1,.36,1)) both}
.su-vet-ghost{filter:brightness(0);opacity:.2}
:where(.dark) [data-palette="vet"]:not([data-theme="light"]) .su-vet-ghost,[data-palette="vet"][data-theme="dark"] .su-vet-ghost{filter:brightness(0) invert(1);opacity:.28}
[data-palette="vet"] main :is(a,button,input,textarea){scroll-margin:5rem 0 6rem}
@media (prefers-reduced-motion:reduce){.su-vet-blink,.su-vet-wag,.su-vet-ear,.su-vet-sit,.su-vet-slide{animation:none}}`;

/** A round, heavy sans like a shop sign; the page's own sans where the system has none. Set `--su-display` to use a font of your own. */
const DISPLAY = "font-(family-name:--display) font-bold tracking-[-0.025em] [font-synthesis-weight:none]";
const H2 = cn(DISPLAY, "text-[32px] leading-[1.08] text-balance @min-[44rem]/vet:text-[42px]");
const WRAP = "mx-auto max-w-[90rem] px-5 @min-[44rem]/vet:px-10";

const demoOnCancel = () => new Promise<void>((done) => setTimeout(done, 700));

/** The clock, from after the first paint; null before it. Ticks every half minute. */
function useClock(fixed?: Date): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (fixed) return;
    const read = () => setNow(new Date());
    const first = requestAnimationFrame(read);
    const every = setInterval(read, 30000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(every);
    };
  }, [fixed]);
  return fixed ?? now;
}

type Book = { status: "loading" | "error"; booked: Booked[]; reload: () => void } | { status: "ready"; booked: Booked[]; reload: () => void };

/** The book from `from` on. While it is asked again the last answer stays up, so the benches do not blink. */
function useBook(from: string | null, days: number, getBook: (from: string, days: number) => Promise<Booked[]>): Book {
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState<{ key: string; booked: Booked[] | null } | null>(null);
  const key = `${from} ${days} ${turn}`;
  const ask = useRef(getBook);
  useLayoutEffect(() => {
    ask.current = getBook;
  });
  useEffect(() => {
    if (!from) return;
    let stale = false;
    ask.current(from, days).then(
      (booked) => !stale && setAnswer({ key, booked }),
      () => !stale && setAnswer({ key, booked: null }),
    );
    return () => {
      stale = true;
    };
  }, [from, days, key]);
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  if (!answer) return { status: "loading", booked: [], reload };
  if (!answer.booked) return { status: answer.key === key ? "error" : "loading", booked: [], reload };
  return { status: "ready", booked: answer.booked, reload };
}

function WallClock({ minute, className }: { minute: number | null; className?: string }) {
  const m = minute ?? 610;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <circle cx="50" cy="50" r="48" fill="var(--frame)" />
      <circle cx="50" cy="50" r="42" fill="#fff" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={i % 3 === 0 ? "M50 11v9" : "M50 11v5"} stroke="#17201f" strokeWidth={i % 3 === 0 ? 3.4 : 2} transform={`rotate(${i * 30} 50 50)`} />
      ))}
      {minute !== null && (
        <>
          <path d="M50 54V28" stroke="#17201f" strokeWidth="5" strokeLinecap="round" transform={`rotate(${(m / 720) * 360} 50 50)`} />
          <path d="M50 56V17" stroke="#17201f" strokeWidth="3" strokeLinecap="round" transform={`rotate(${(m % 60) * 6} 50 50)`} />
        </>
      )}
      <circle cx="50" cy="50" r="3.6" fill="#d9472b" />
    </svg>
  );
}

/** How long a visit is, in cushions. */
const Cushions = ({ n }: { n: number }) => (
  <span aria-hidden="true" className="flex gap-0.5">
    {Array.from({ length: n }, (_, i) => (
      <span key={i} className="h-2 w-5 rounded-[3px] bg-(--cushion)" />
    ))}
  </span>
);

const Phone = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true" className="flex-none">
    <path d="M3 2.5h2.6l1.2 3.2-1.6 1.1c.7 1.7 2.3 3.3 4 4l1.1-1.6 3.2 1.200V13c0 .6-.4 1-1 1C7 14 2 9 2 3.5c0-.6.4-1 1-1z" />
  </svg>
);

export function ClinicBookingTemplate({ practice: p = PRACTICE, getBook, onBook = (v) => demoOnBook(p, v), onCancel = demoOnCancel, defaultVisit, now: fixedNow, theme = "auto", className }: ClinicBookingTemplateProps) {
  const instant = useClock(fixedNow);
  const w = useMemo<ClinicWords>(() => ({ ...CLINIC_WORDS, ...p.words }), [p.words]);
  const root = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const dayTitle = useRef<HTMLHeadingElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const seatTitle = useRef<HTMLHeadingElement>(null);
  const now = useMemo(() => (instant ? clockIn(p.timeZone, instant) : null), [instant, p.timeZone]);
  const book = useBook(now?.day ?? null, p.daysAhead, getBook ?? ((from, days) => demoBook(p, from, days)));

  const [visit, setVisit] = useState(defaultVisit ?? null);
  /** seats: choosing. booked: a visit stands. moving: choosing another seat for it. cancelled: it was given back. */
  const [stage, setStage] = useState<"seats" | "booked" | "moving" | "cancelled">(defaultVisit ? "booked" : "seats");
  const [kindId, setKind] = useState(defaultVisit?.visit.kind ?? p.kinds[0]?.id ?? "");
  const [serviceId, setService] = useState(defaultVisit?.visit.service ?? p.services[0]?.id ?? "");
  const [person, setPerson] = useState("any");
  const [quietId, setQuiet] = useState(p.quiet[0]?.id ?? "");
  const [offered, setOffered] = useState<Seat | null>(null);
  const [picked, setSeat] = useState<Seat | null>(null);
  const [pickedDay, setDay] = useState<string | null>(null);
  const [reached, setReached] = useState<Seat | null>(null);
  const [helpId, setHelp] = useState<string | null>(null);
  const [helpThen, setHelpThen] = useState<string | null>(null);
  const [lost, setLost] = useState<string | null>(null);
  const [moving, setMoving] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });

  const booked = book.booked;
  const ready = book.status === "ready" && !!now;
  const kind = p.kinds.find((k) => k.id === kindId) ?? p.kinds[0];
  const mine = kind?.sitters[0] ?? "carrier";
  const service = (p.services.find((s) => s.id === serviceId) ?? p.services[0]) as Service;
  const quiet = p.quiet.find((q) => q.id === quietId);
  const wish: Wish = { service, person: person !== "any" && service.who.includes(person) ? person : "any", quiet };
  // The hero and the seats answer for a visit that can be booked here; one that is done by phone falls back to the first.
  const online = service.ring ? (p.services.find((s) => !s.ring) ?? service) : service;
  const money = useMemo(() => new Intl.NumberFormat(p.locale, { style: "currency", currency: p.currency, minimumFractionDigits: 0 }), [p.locale, p.currency]);
  const price = (n: number) => (n === 0 ? w.noCharge : money.format(n));

  /* ── The hero's seat: the first one that suits, or the one the visitor slid to ── */
  const heroWish: Wish = { ...wish, service: online };
  const all = ready ? allFree(p, booked, heroWish, now) : [];
  // A seat pressed on the bench is offered too, whoever sits beside it.
  const offeredBench = ready && offered ? benchOf(p, offered) : undefined;
  const offer = offered && offeredBench && online.who.includes(offered.who) && seatState(booked, offeredBench, offered.at, online.minutes, undefined, now).is === "free" ? offered : (all[0] ?? null);
  const turn = (s: Seat) => p.people.findIndex((x) => x.id === s.who);
  const laterSeat = offer && all.find((s) => s.day > offer.day || (s.day === offer.day && (s.at > offer.at || (s.at === offer.at && turn(s) > turn(offer)))));
  // With nothing to offer, the next open day stands there instead: full once the book is read, bare before that.
  const heroDay = offer?.day ?? Array.from({ length: 7 }, (_, i) => addDaysIso(now?.day ?? "2024-01-01", i + 1)).find((d) => benchesOn(p, d).some((b) => online.who.includes(b.who))) ?? "2024-01-02";
  const lineOn = (d: string, s: Service) => benchesOn(p, d).sort((a, b) => Number(s.who.includes(a.who)) - Number(s.who.includes(b.who)));
  const heroLine = lineOn(heroDay, online);
  const heroBench = heroLine.find((b) => (offer ? b.who === offer.who && offer.at >= b.from && offer.at < b.to : online.who.includes(b.who))) ?? { day: heroDay, who: online.who[0] ?? "", from: 540, to: 540 + p.unit * 12 };

  const shortDay = (day: string) => (now && day === now.day ? w.today : now && day === addDaysIso(now.day, 1) ? w.tomorrow : dayLabel(day, p.locale));
  const when = (s: Seat) => `${dayLabel(s.day, p.locale, { weekday: "short", day: "numeric", month: "short" })}, ${clock(s.at)}`;
  const whoOf = (id: string) => p.people.find((x) => x.id === id);

  /* While a visit of ours stands, the book has it down as taken; on the page it is the visitor's own animal. */
  const started = !!visit && !!now && (visit.visit.day < now.day || (visit.visit.day === now.day && minutes(visit.visit.time) <= now.minute));
  const others = visit && stage !== "cancelled" ? booked.filter((b) => !(b.day === visit.visit.day && b.who === visit.visit.who && b.time === visit.visit.time)) : booked;

  /* ── The seat that is chosen: only while the book still has it free ── */
  const pickedBench = picked ? benchOf(p, picked) : undefined;
  const seat = picked && pickedBench && (!ready || seatState(others, pickedBench, picked.at, service.minutes, undefined, now).is === "free") ? picked : null;
  const seatBench = seat ? pickedBench : undefined;

  /* ── The day view ── */
  const firstOpen = ready ? (allFree(p, others, wish, now)[0]?.day ?? now.day) : (now?.day ?? null);
  // A page left open past midnight does not stay on yesterday.
  const day = (pickedDay && now && pickedDay >= now.day ? pickedDay : null) ?? seat?.day ?? firstOpen;
  const benches = day ? benchesFor(p, day, wish) : [];
  const held: Seat | null = stage === "moving" && visit ? { day: visit.visit.day, who: visit.visit.who, at: minutes(visit.visit.time) } : null;
  // The seat they have now is not one to move to.
  const freeOn = (d: string) => (ready ? freeSeats(p, others, d, { ...wish, quiet: undefined }, now).filter((s) => !sameSeat(s, held)) : []);
  const freeToday = day ? freeOn(day) : [];
  const stop = [reached, seat].find((s) => s && freeToday.some((f) => sameSeat(f, s))) ?? freeToday[0] ?? null;
  /** What a day has to say for itself: how many seats, or why none. */
  const dayState = (d: string): "shut" | "off" | "wait" | "over" | "full" | "free" => {
    const mineOn = benchesFor(p, d, wish);
    if (closureOn(d, p.closures) || (!benchesOn(p, d).length && !stretchesOn(p.hours, d).length)) return "shut";
    if (!mineOn.length) return "off";
    if (!ready) return "wait";
    if (d === now.day && mineOn.every((b) => b.to - service.minutes <= now.minute)) return "over";
    return freeOn(d).length ? "free" : "full";
  };
  const dayNote = (d: string): string | null => {
    const weekday = dayLabel(d, p.locale, { weekday: "long" });
    const state = dayState(d);
    if (state === "shut") return w.dayShut(weekday, closureOn(d, p.closures)?.label);
    if (state === "over") return w.dayOver;
    if (state === "full") return w.dayFull(weekday);
    if (state !== "off") return null;
    const who = (wish.person === "any" ? service.who : [wish.person]).map((id) => whoOf(id)?.short ?? id);
    return w.dayOff(new Intl.ListFormat(p.locale, { type: "conjunction" }).format(who), weekday, who.length);
  };
  // The longest unbroken stretch sets the cushions on a line, so benches of different days line up; phones take half.
  const columns = Math.min(12, Math.max(1, ...p.people.flatMap((x) => x.hours.map((r) => Math.round((minutes(r.end) - minutes(r.start)) / p.unit)))));
  const wrap = Math.max(4, Math.ceil(columns / 2));
  const later = ready && day ? allFree(p, others, wish, now).find((s) => s.day > day) : undefined;
  const beside = seat && seatBench ? besideLine(p, w, others, seatBench, seat.at, service.minutes) : null;

  const focusSoon = (el: () => HTMLElement | null | undefined) => requestAnimationFrame(() => requestAnimationFrame(() => el()?.focus({ preventScroll: true })));
  const go = (id: string) => requestAnimationFrame(() => root.current?.querySelector(`#${id}`)?.scrollIntoView({ block: "start" }));

  const choose = (s: Seat) => {
    setSeat(s);
    setDay(s.day);
    setLost(null);
    setMoving({ busy: false, error: null });
  };
  /** Changing the visit can make the chosen seat too short, or hand it to someone who does not do it. */
  const changeService = (id: string) => {
    const next = p.services.find((s) => s.id === id);
    if (!next) return;
    setService(id);
    setOffered(null);
    if (!seat || !seatBench) return;
    if (!next.who.includes(seat.who) || next.ring || seatState(booked, seatBench, seat.at, next.minutes, undefined, now).is !== "free") {
      setSeat(null);
      setLost(next.ring ? null : w.noFit(next.name, next.minutes));
    }
  };

  const submit = async (v: Appointment) => {
    try {
      const reference = await onBook(v, null);
      setVisit({ visit: v, reference });
      setStage("booked");
      setSeat(null);
      go("book");
      focusSoon(() => title.current);
    } finally {
      book.reload();
    }
  };
  const move = async () => {
    if (!visit || !seat || moving.busy) return;
    setMoving({ busy: true, error: null });
    const next: Appointment = { ...visit.visit, day: seat.day, who: seat.who, time: clock(seat.at), minutes: service.minutes };
    try {
      const reference = await onBook(next, visit.visit);
      setVisit({ visit: next, reference });
      setStage("booked");
      setSeat(null);
      setDay(null);
      setMoving({ busy: false, error: null });
      go("book");
      focusSoon(() => title.current);
    } catch (err) {
      setSeat(null);
      setMoving({ busy: false, error: err instanceof Error && err.message ? err.message : w.refused(p.phone) });
      go("seats");
      focusSoon(() => seatTitle.current);
    }
    book.reload();
  };
  /** The button goes away while the book is asked again, so focus waits on what will stand there. */
  const retry = (el: { current: HTMLElement | null }) => {
    book.reload();
    focusSoon(() => el.current);
  };
  const startAgain = () => {
    setVisit(null);
    setStage("seats");
    setSeat(null);
    setDay(null);
    go("visit");
    focusSoon(() => root.current?.querySelector<HTMLElement>("#visit-title"));
  };

  // Without the hero above it, the question is the page's own title.
  const SeatTitle = stage === "moving" ? "h1" : "h2";
  const status = now ? deskStatus(p, now) : null;
  const days = now ? Array.from({ length: p.daysAhead + 1 }, (_, i) => addDaysIso(now.day, i)) : [];
  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
  const help = p.help.find((h) => h.id === helpId);
  const then = help?.answers?.find((h) => h.id === helpThen);
  const urgentLine = status && !status.open ? p.night : { name: p.name, phone: p.phone, phoneHref: p.phoneHref };
  /** A day inside a sentence: "tomorrow", but "Monday, 28 December". */
  const inSentence = (d: string) => (now && (d === now.day || d === addDaysIso(now.day, 1)) ? shortDay(d).toLocaleLowerCase(p.locale) : dayLabel(d, p.locale));
  const opensLine = status && !status.open ? (status.next ? w.opens(inSentence(status.next.day), status.next.time) : w.closed) : null;
  const zone = instant && now && instant.getHours() * 60 + instant.getMinutes() !== now.minute ? w.zone(p.timeZone.split("/").pop()?.replace(/_/g, " ") ?? p.timeZone) : null;

  const answer = (h: HelpAnswer) => {
    setHelp(h.id);
    setHelpThen(null);
    if (h.service) changeService(h.service);
  };

  const besideSwitch = p.quiet.length > 1 && (
    <div className="min-w-0">
      <p className="mb-2 text-[14px] font-semibold">{w.beside}</p>
      <SegmentedControl
        aria-label={w.beside}
        value={quietId}
        onValueChange={(id) => {
          setQuiet(id);
          setOffered(null);
        }}
        options={p.quiet.map((q) => ({ value: q.id, label: q.label }))}
      />
    </div>
  );

  const benchBand = "relative bg-(--wall) before:absolute before:inset-x-0 before:bottom-[38px] before:h-(--dado-h) before:border-t-[6px] before:border-(--rail) before:bg-(--dado)";
  // Hours can change after a visit was booked; then it has no bench to stand on, and is still a visit.
  const bookedBench = visit ? benchOf(p, { day: visit.visit.day, who: visit.visit.who, at: minutes(visit.visit.time) }) : undefined;

  /**
   * The benches of one day in a row, slid until one seat stands at --focus. People who do not do the visit come first, so
   * there is company on the left of an early seat too.
   */
  const slidRow = (line: Bench[], at: Seat, length: number, row: (b: Bench) => Partial<Parameters<typeof BenchRow>[0]>) => {
    const cushions = (b: Bench) => Math.round((b.to - b.from) / p.unit);
    const n = Math.max(0, line.findIndex((b) => b.who === at.who && at.at >= b.from && at.at < b.to));
    const before = line.slice(0, n).reduce((sum, b) => sum + cushions(b), 0) + (line[n] ? (at.at - line[n].from + length / 2) / p.unit : 0);
    return (
      <div dir="ltr" className="absolute inset-x-0 bottom-0 overflow-x-clip [--plate-bg:var(--muted)] [--plate-ink:var(--foreground)]">
        <div key={at.day} className="su-vet-slide">
          <div className="flex w-fit items-end transition-transform duration-[640ms] ease-(--su-ease-glide,cubic-bezier(.22,1,.36,1)) motion-reduce:transition-none" style={{ transform: `translateX(calc(var(--focus) - ${before} * var(--w) - ${n + 1} * var(--gap)))` }}>
            {line.map((b) => (
              <Fragment key={`${b.who}${b.from}`}>
                <Plant name={p.people.find((x) => x.id === b.who)?.short} className="mx-[calc(var(--gap)*0.13)] mb-[38px] w-[calc(var(--gap)*0.74)] flex-none" />
                <BenchRow practice={p} words={w} booked={others} bench={b} wish={heroWish} now={now} seat={null} mine={mine} label={p.people.find((x) => x.id === b.who)?.name} className="flex-none" style={{ gridTemplateColumns: `repeat(${cushions(b)}, var(--w))` }} {...row(b)} />
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={root}
      data-palette="vet"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/vet min-h-full bg-background font-sans wrap-break-word text-foreground [--display:var(--su-display,'Arial_Rounded_MT_Bold',ui-rounded,'Hiragino_Maru_Gothic_ProN',Nunito,ui-sans-serif,system-ui,sans-serif)]", className)}
    >
      <style href="su-vet" precedence="default">
        {CSS}
      </style>
      <MotionStyle />

      <header className="sticky top-0 z-40 bg-(--wall)">
        <div className={cn(WRAP, "flex h-16 items-center gap-2 @min-[44rem]/vet:gap-6")}>
          <a href="#top" className={cn(DISPLAY, "min-w-0 truncate rounded-sm text-[17px] @min-[24rem]/vet:text-[19px]", focusRing)}>
            {p.name}
          </a>
          <nav aria-label={p.name} className="hidden gap-6 text-[14.5px] @min-[60rem]/vet:flex">
            {[
              ["#visit", w.nav.visits],
              ["#seats", w.nav.seats],
              ["#people", w.nav.people],
              ["#find", w.nav.find],
            ]
              .filter(([href]) => stage === "seats" || (href !== "#visit" && href !== "#seats"))
              .map(([href, label]) => (
                <a key={href} href={href} className={link}>
                  {label}
                </a>
              ))}
          </nav>
          <a href={urgentLine.phoneHref} className={cn("ms-auto flex flex-none items-center gap-2 rounded-[8px] bg-(--bar) px-3 py-2 text-[13.5px] font-semibold whitespace-nowrap text-white pointer-coarse:py-3", focusRing)}>
            <Phone />
            <span>{w.cannotWait}</span>
            <span className="hidden tabular-nums @min-[30rem]/vet:inline">{urgentLine.phone}</span>
          </a>
        </div>
      </header>

      <main id="top">
        {/* ── The bench: gone while a visit stands, since that visit is then what the page is about ── */}
        {stage === "seats" && (
          <>
            <section
              aria-label={w.nextFree}
              className={cn(benchBand, "[--animal:132px] [--dado-h:118px] [--focus:50cqw] [--legs:22px] [--pad:18px] [--plate:14px] [--gap:110px] [--w:124px] @min-[44rem]/vet:[--animal:190px] @min-[44rem]/vet:[--dado-h:150px] @min-[44rem]/vet:[--gap:150px] @min-[44rem]/vet:[--w:150px] @min-[60rem]/vet:[--focus:63cqw] @min-[60rem]/vet:rtl:[--focus:37cqw] @min-[72rem]/vet:[--animal:214px] @min-[72rem]/vet:[--w:172px]")}
            >
              <div className={cn(WRAP, "relative pb-[14rem] @min-[44rem]/vet:pb-[17.5rem] @min-[60rem]/vet:min-h-[36.5rem] @min-[60rem]/vet:pb-[17rem]")}>
                <h1 className={cn(DISPLAY, "relative z-10 max-w-[12ch] pt-6 text-[42px] leading-[1.02] text-balance @min-[44rem]/vet:pt-10 @min-[44rem]/vet:text-[56px] @min-[72rem]/vet:text-[66px]")}>{p.headline}</h1>
                <WallClock minute={now?.minute ?? null} className="absolute end-10 top-10 hidden size-28 @min-[72rem]/vet:block" />

                {/* The sign that hangs over the seat. */}
                <div className="relative z-10 mx-auto mt-6 w-full max-w-[19rem] @min-[60rem]/vet:absolute @min-[60rem]/vet:top-14 @min-[60rem]/vet:left-(--focus) @min-[60rem]/vet:mt-0 @min-[60rem]/vet:ml-[calc((min(100cqw,90rem)-100cqw)/2)] @min-[60rem]/vet:w-[19rem] @min-[60rem]/vet:-translate-x-1/2">
                  <span aria-hidden="true" className="absolute -top-14 left-10 hidden h-14 w-[2px] bg-(--frame) @min-[60rem]/vet:block" />
                  <span aria-hidden="true" className="absolute -top-14 right-10 hidden h-14 w-[2px] bg-(--frame) @min-[60rem]/vet:block" />
                  <div ref={sign} tabIndex={-1} className="rounded-[14px] bg-(--plate-bg) p-5 outline-none text-(--plate-ink) shadow-[0_2px_0_rgb(0_0_0/0.18)]">
                    {offer ? (
                      <>
                        <div aria-live="polite">
                          <p className="text-[14px] font-semibold">{shortDay(offer.day)}</p>
                          <p className={cn(DISPLAY, "text-[60px] leading-[0.95] tabular-nums")}>{clock(offer.at)}</p>
                          <p className="mt-2 text-[14px] leading-snug">
                            {online.name}, {w.length(online.minutes)}, {w.withWho(whoOf(offer.who)?.short ?? "")}.
                          </p>
                          <p className="text-[14px] leading-snug first-letter:uppercase">{besideLine(p, w, others, heroBench, offer.at, online.minutes)}.</p>
                          {zone && <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{zone}</p>}
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <Button
                            className="grow"
                            onClick={() => {
                              changeService(online.id);
                              choose(offer);
                              go("you");
                              focusSoon(() => root.current?.querySelector<HTMLElement>('input[name="animal"]'));
                            }}
                          >
                            {w.take}
                          </Button>
                          <Button variant="secondary" className="grow @min-[24rem]/vet:grow-0" onClick={() => setOffered(laterSeat ?? null)}>
                            {laterSeat ? w.later : w.first}
                          </Button>
                        </div>
                      </>
                    ) : book.status === "error" ? (
                      <div role="alert" className="grid justify-items-start gap-3 text-[14.5px] leading-relaxed">
                        <p>{w.bookError}</p>
                        <Button variant="secondary" onClick={() => retry(sign)}>
                          {w.retry}
                        </Button>
                      </div>
                    ) : (
                      <p role="status" className="py-4 text-[14.5px] leading-relaxed">
                        {ready ? w.noneAhead(p.daysAhead, p.phone) : w.looking}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[38px] bg-background" />
              <div ref={hero} role="group" aria-label={w.nextFree} onKeyDown={(e) => walkSeats(e, hero.current, true)}>
                {slidRow(heroLine.length ? heroLine : [heroBench], offer ?? { day: heroBench.day, who: heroBench.who, at: heroBench.from + p.unit * 5 }, online.minutes, (b) => ({ booked: ready ? others : [], seat: offer, stop: offer, ghost: true, onPick: ready && benchesFor(p, b.day, heroWish).some((x) => x.who === b.who) ? setOffered : undefined }))}
              </div>
            </section>

            {/* ── What the hero answers to ── */}
            <div className="border-b border-border">
              <div className={cn(WRAP, "grid gap-x-10 gap-y-5 py-6 @min-[60rem]/vet:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)_minmax(0,1fr)] @min-[60rem]/vet:items-end")}>
                {p.kinds.length > 1 && (
                  <div className="min-w-0">
                    <p className="mb-2 text-[14px] font-semibold">{w.bringing}</p>
                    <SegmentedControl aria-label={w.bringing} value={kindId} onValueChange={setKind} options={p.kinds.map((k) => ({ value: k.id, label: k.label }))} />
                  </div>
                )}
                {besideSwitch}
                <p className={cn("max-w-[46ch] text-[15px] leading-relaxed text-muted-foreground", p.kinds.length < 2 && "max-w-[60ch] @min-[60rem]/vet:col-span-2")}>{p.lead}</p>
              </div>
            </div>

          </>
        )}

        <div id="book" className="scroll-mt-16">
          {stage === "booked" && visit ? (
            <>
              {bookedBench && (
              <section aria-hidden="true" className={cn(benchBand, "h-[17rem] overflow-hidden [--animal:132px] [--dado-h:118px] [--focus:50cqw] [--legs:22px] [--pad:18px] [--plate:14px] [--gap:110px] [--w:124px] @min-[44rem]/vet:h-[20rem] @min-[44rem]/vet:[--animal:176px] @min-[44rem]/vet:[--gap:150px] @min-[44rem]/vet:[--w:150px] @min-[60rem]/vet:[--focus:36cqw]")}>
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[38px] bg-background" />
                {slidRow(lineOn(visit.visit.day, service), { day: visit.visit.day, who: visit.visit.who, at: minutes(visit.visit.time) }, visit.visit.minutes, () => ({
                  wish: { ...wish, service: { ...service, minutes: visit.visit.minutes } },
                  seat: { day: visit.visit.day, who: visit.visit.who, at: minutes(visit.visit.time) },
                  mine: p.kinds.find((k) => k.id === visit.visit.kind)?.sitters[0] ?? mine,
                }))}
              </section>
              )}
              <section className={cn(WRAP, "py-14 @min-[44rem]/vet:py-20")}>
                <BookedVisit
                  practice={p}
                  words={w}
                  visit={visit.visit}
                  reference={visit.reference}
                  price={price}
                  title={title}
                  heading={H2}
                  zone={zone}
                  past={started}
                  onAgain={startAgain}
                  onMove={() => {
                    setService(visit.visit.service);
                    setPerson("any");
                    setSeat(null);
                    setDay(visit.visit.day);
                    setStage("moving");
                    go("seats");
                    focusSoon(() => seatTitle.current);
                  }}
                  onCancel={() => onCancel(visit.visit)}
                  onCancelled={() => {
                    setVisit(null);
                    setStage("cancelled");
                    book.reload();
                    focusSoon(() => title.current);
                  }}
                />
              </section>
            </>
          ) : stage === "cancelled" ? (
            <section className={cn(WRAP, "py-20 @min-[44rem]/vet:py-28")}>
              <h1 ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
                {w.cancelledTitle}
              </h1>
              <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed">{w.cancelledText}</p>
              <Button
                size="lg"
                className="mt-7"
                onClick={startAgain}
              >
                {w.again}
              </Button>
            </section>
          ) : (
            <>
              {/* ── What for ── */}
              {stage === "seats" && (
                <section id="visit" className="scroll-mt-16">
                  <div className={cn(WRAP, "py-16 @min-[44rem]/vet:py-24")}>
                    <h2 id="visit-title" tabIndex={-1} className={cn(H2, "outline-none")}>
                      {w.visitTitle}
                    </h2>
                    <div className="mt-10 grid gap-x-16 gap-y-12 @min-[60rem]/vet:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold">{w.helpTitle}</h3>
                        <ul className="mt-3">
                          {p.help.map((h) => {
                            const open = h.id === helpId;
                            const target = p.services.find((s) => s.id === (then?.service ?? h.service));
                            // Out of hours nobody here picks up, so the answer is the night line's.
                            const why = h.answers ? (then?.ring && opensLine ? p.urgent.closed : then?.because) : (target?.ring ?? h.because);
                            const call = then?.ring ? urgentLine : !h.answers && target?.ring ? p : null;
                            return (
                              <li key={h.id} className="border-t border-border last:border-b">
                                <button
                                  type="button"
                                  aria-expanded={open}
                                  onClick={() => (open ? setHelp(null) : answer(h))}
                                  className={cn(DISPLAY, "flex w-full cursor-pointer items-center justify-between gap-6 rounded-sm py-3.5 text-start text-[19px] leading-snug tracking-[-0.01em] transition-colors @min-[44rem]/vet:text-[21px]", open ? "" : "hover:text-(--cushion)", focusRing)}
                                >
                                  “{h.says}”
                                  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={cn("flex-none transition-transform duration-(--su-dur) motion-reduce:transition-none", open && "rotate-45")}>
                                    <path d="M8 3v10M3 8h10" />
                                  </svg>
                                </button>
                                <Fold open={open}>
                                  <div className="px-1 pt-1 pb-5 text-[15.5px] leading-relaxed">
                                    {h.answers && (
                                      <div role="group" aria-label={h.ask}>
                                        <p>{h.ask}</p>
                                        <div className="mt-3 flex flex-wrap gap-2">
                                          {h.answers.map((x) => (
                                            <Button
                                              key={x.id}
                                              variant={helpThen === x.id ? "primary" : "secondary"}
                                              aria-pressed={helpThen === x.id}
                                              onClick={() => {
                                                setHelpThen(x.id);
                                                if (x.service) changeService(x.service);
                                              }}
                                            >
                                              {x.says}
                                            </Button>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                    <div aria-live="polite">
                                      {why && <p className={cn("max-w-[52ch] text-pretty", h.answers && "mt-4")}>{why}</p>}
                                      {call && (
                                        <a href={call.phoneHref} className={buttonClass("primary", "lg", false, "mt-4 gap-2")}>
                                          <Phone />
                                          {w.ringUs(call.phone)}
                                        </a>
                                      )}
                                      {call && opensLine && <p className="mt-2 text-[14.5px] text-muted-foreground">{call === p ? opensLine : p.night.name}</p>}
                                      {target && !target.ring && why && (
                                        <a href="#seats" className={buttonClass("primary", "md", false, "mt-4")}>
                                          {target.name}, {w.length(target.minutes)}, {price(target.price)}
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                </Fold>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      <fieldset className="min-w-0">
                        <legend className="text-[15px] font-semibold">{w.listTitle}</legend>
                        <div className="mt-3">
                          {p.services.map((s) => {
                            const picked = s.id === serviceId;
                            return (
                              <label
                                key={s.id}
                                className={cn(
                                  "relative -mx-3 grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] gap-x-6 rounded-[10px] px-3 py-3 transition-colors duration-(--su-dur-fast) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                                  picked ? "bg-(--wall)" : "hover:bg-muted",
                                )}
                              >
                                <input type="radio" name="su-vet-service" value={s.id} checked={picked} onChange={() => changeService(s.id)} className="absolute inset-0 cursor-pointer appearance-none opacity-0" />
                                <span className="min-w-0">
                                  <span className={cn(DISPLAY, "block text-[18px] leading-snug tracking-[-0.01em]")}>{s.name}</span>
                                  <span className={cn("block text-[14.5px] leading-snug", picked ? "text-(--wall-muted)" : "text-muted-foreground")}>{s.line}</span>
                                </span>
                                <span className="grid content-start justify-items-end gap-1.5 text-[14.5px] tabular-nums">
                                  <span className="font-semibold">{price(s.price)}</span>
                                  <span className="flex items-center gap-2">
                                    {s.ring ? w.byPhone : w.length(s.minutes)}
                                    {!s.ring && <Cushions n={s.minutes / p.unit} />}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    </div>
                  </div>
                </section>
              )}

              {/* ── Which seat ── */}
              <section id="seats" className="scroll-mt-16 bg-(--wall)">
                <div className={cn(WRAP, "py-14 @min-[44rem]/vet:py-20")}>
                  <SeatTitle ref={seatTitle} tabIndex={-1} className={cn(H2, "max-w-[24ch] outline-none")}>
                    {stage === "moving" && visit ? w.movingTitle(visit.visit.animal) : w.seatTitle}
                  </SeatTitle>
                  <p className="mt-3 max-w-[60ch] text-[16px] leading-relaxed">
                    {stage === "moving" && visit ? w.movingLead(dayLabel(visit.visit.day, p.locale), visit.visit.time) : service.ring ? service.ring : w.seatLead(p.unit, service.name, w.cushions(service.minutes / p.unit))}
                    {zone && ` ${zone}`}
                  </p>
                  {lost && (
                    <p role="alert" className="mt-3 max-w-[60ch] text-[16px] font-semibold">
                      {lost}
                    </p>
                  )}
                  {moving.error && (
                    <p role="alert" className="mt-3 max-w-[60ch] text-[16px] font-semibold">
                      {moving.error}
                    </p>
                  )}

                  {service.ring && stage !== "moving" ? (
                    <>
                      <a href={p.phoneHref} className={buttonClass("primary", "lg", false, "mt-6 gap-2")}>
                        <Phone />
                        {w.ringUs(p.phone)}
                      </a>
                      {opensLine && <p className="mt-2 text-[14.5px]">{opensLine}</p>}
                    </>
                  ) : (
                    <>
                      <div className="mt-8 grid gap-x-10 gap-y-5 @min-[44rem]/vet:flex @min-[44rem]/vet:flex-wrap">
                        {service.who.length > 1 && (
                          <div className="min-w-0">
                            <p className="mb-2 text-[14px] font-semibold">{w.person}</p>
                            <SegmentedControl
                              aria-label={w.person}
                              value={wish.person}
                              onValueChange={(id) => {
                                setPerson(id);
                                setOffered(null);
                                if (seat && id !== "any" && seat.who !== id) setSeat(null);
                              }}
                              options={[{ value: "any", label: w.whoever }, ...service.who.map((id) => ({ value: id, label: whoOf(id)?.short ?? id }))]}
                            />
                          </div>
                        )}
                        {besideSwitch}
                      </div>

                      <DayStrip practice={p} words={w} days={days} day={day} state={dayState} free={(d) => freeOn(d).length} onChange={setDay} />

                      <div
                        ref={room}
                        onKeyDown={(e) => walkSeats(e, room.current)}
                        onFocus={(e) => {
                          const { suSeat, suWho } = (e.target as HTMLElement).dataset;
                          if (day && suSeat && suWho) setReached({ day, who: suWho, at: minutes(suSeat) });
                        }}
                        role="group"
                        aria-label={day ? dayLabel(day, p.locale) : w.day}
                        aria-describedby="su-vet-arrows"
                        aria-busy={!ready}
                        className="group/room mt-10"
                      >
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                          <h3 ref={dayTitle} tabIndex={-1} className={cn(DISPLAY, "text-[24px] tracking-[-0.015em] outline-none")}>
                            {day ? dayLabel(day, p.locale) : w.day}
                          </h3>
                          <p id="su-vet-arrows" className="ms-auto hidden text-[14px] group-has-[[data-su-seat]:focus-visible]/room:block">
                            {w.arrows}
                          </p>
                          {later && (
                            <Button
                              variant="secondary"
                              className="ms-auto group-has-[[data-su-seat]:focus-visible]/room:ms-0"
                              onClick={() => {
                                setDay(later.day);
                                focusSoon(() => [...(room.current?.querySelectorAll<HTMLElement>(`[data-su-bench="${later.who}"] button[data-su-seat="${clock(later.at)}"]`) ?? [])][0]);
                              }}
                            >
                              {w.goNext(when(later))}
                            </Button>
                          )}
                        </div>
                        {book.status === "error" ? (
                          <div role="alert" className="mt-6 grid justify-items-start gap-3 text-[16px]">
                            <p>{w.bookError}</p>
                            <Button onClick={() => retry(dayTitle)}>{w.retry}</Button>
                          </div>
                        ) : (
                          <>
                            {ready && day && dayNote(day) && (
                              <p role="status" className="mt-3 text-[16px]">
                                {dayNote(day)}
                              </p>
                            )}
                            <div className="mt-6 grid gap-12">
                              {[...new Set(benches.map((b) => b.who))].map((id) => (
                                <div key={id} data-su-bench={id} className="grid gap-x-10 gap-y-5 @min-[72rem]/vet:grid-cols-[11rem_minmax(0,1fr)]">
                                  <div className="@min-[72rem]/vet:pt-16">
                                    <h4 className={cn(DISPLAY, "text-[20px] leading-tight tracking-[-0.01em]")}>{whoOf(id)?.name}</h4>
                                    <p className="mt-1 text-[14.5px] leading-relaxed text-(--wall-muted) tabular-nums">
                                      {whoOf(id)?.role}
                                      {benches
                                        .filter((b) => b.who === id)
                                        .map((b) => (
                                          <span key={b.from} className="whitespace-nowrap before:content-[',_'] @min-[72rem]/vet:block @min-[72rem]/vet:before:content-none">
                                            {clock(b.from)} – {clock(b.to)}
                                          </span>
                                        ))}
                                    </p>
                                  </div>
                                  <div className="grid gap-8">
                                    {benches
                                      .filter((b) => b.who === id)
                                      .map((b) => (
                                        <BenchRow
                                          key={b.from}
                                          practice={p}
                                          words={w}
                                          booked={ready ? others : []}
                                          bench={b}
                                          wish={wish}
                                          now={now}
                                          seat={seat}
                                          held={held}
                                          stop={stop}
                                          mine={stage === "moving" && visit ? (p.kinds.find((k) => k.id === visit.visit.kind)?.sitters[0] ?? mine) : mine}
                                          onPick={ready ? choose : undefined}
                                          wrap={wrap}
                                          style={{ "--cols": columns, "--wrap": wrap } as CSSProperties}
                                          className={cn("grid-cols-[repeat(var(--wrap),minmax(0,1fr))] gap-y-5 [--animal:19cqw] [--legs:12px] [--pad:11px] [--plate:12px] @min-[44rem]/vet:grid-cols-[repeat(var(--cols),minmax(0,1fr))] @min-[44rem]/vet:[--animal:9.4cqw] @min-[60rem]/vet:[--plate:13px] @min-[72rem]/vet:[--animal:104px] @min-[72rem]/vet:[--legs:16px] @min-[72rem]/vet:[--pad:14px]", !ready && "animate-pulse motion-reduce:animate-none")}
                                        />
                                      ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                      <p className="mt-10 text-[14px] text-(--wall-muted)">{w.privacy}</p>
                    </>
                  )}
                </div>

                {(seat || stage === "moving") && (
                  <div className="sticky bottom-0 z-30 bg-(--bar) text-white">
                    <div className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-3.5")}>
                      <p aria-live="polite" className="text-[15px] leading-snug">
                        {seat ? (
                          <>
                            <strong className="font-semibold">
                              {when(seat)}, {w.withWho(whoOf(seat.who)?.short ?? "")}
                            </strong>
                            <span className="block text-[13.5px] text-white/75 first-letter:uppercase">{beside}</span>
                          </>
                        ) : (
                          w.noSeat
                        )}
                      </p>
                      <div className="flex gap-2">
                        {stage === "moving" ? (
                          <>
                            <Button
                              variant="secondary"
                              className="bg-transparent text-white shadow-none ring-1 ring-white/45 ring-inset not-disabled:hover:bg-white/10 dark:bg-transparent dark:not-disabled:hover:bg-white/10"
                              onClick={() => {
                                setStage("booked");
                                setSeat(null);
                                setMoving({ busy: false, error: null });
                                go("book");
                                focusSoon(() => title.current);
                              }}
                            >
                              {w.keep}
                            </Button>
                            {seat && (
                              <Button loading={moving.busy} onClick={move} className="bg-[#f7c93e] text-[#17201f] not-disabled:hover:bg-[#ffd95f]">
                                {w.move}
                              </Button>
                            )}
                          </>
                        ) : (
                          <Button
                            className="bg-[#f7c93e] text-[#17201f] not-disabled:hover:bg-[#ffd95f]"
                            onClick={() => {
                              go("you");
                              focusSoon(() => root.current?.querySelector<HTMLElement>('input[name="animal"]'));
                            }}
                          >
                            {w.details}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* ── Who is coming ── */}
              {stage === "seats" && !service.ring && (
                <section id="you" className={cn(WRAP, "scroll-mt-16 py-16 @min-[44rem]/vet:py-24")}>
                  <VisitForm
                    practice={p}
                    words={w}
                    service={service}
                    seat={seat}
                    kind={kindId}
                    onKindChange={setKind}
                    price={price}
                    beside={beside}
                    zone={zone}
                    heading={H2}
                    onSubmit={submit}
                    onNeedSeat={() => {
                      go("seats");
                      setLost(w.needSeat);
                      focusSoon(() => room.current?.querySelector<HTMLElement>("button[data-su-seat][data-su-quiet]") ?? seatTitle.current);
                    }}
                  />
                </section>
              )}
            </>
          )}
        </div>

        {/* ── When it cannot wait ── */}
        <section id="urgent" className="scroll-mt-16 bg-(--night) text-white">
          <div className={cn(WRAP, "grid gap-x-16 gap-y-8 py-16 @min-[60rem]/vet:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @min-[60rem]/vet:py-20")}>
            <div>
              <h2 className={cn(H2, "max-w-[16ch]")}>{p.urgent.title}</h2>
              <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed text-white/80">{p.urgent.note}</p>
            </div>
            <div>
              <a href={urgentLine.phoneHref} className={cn(DISPLAY, "block w-fit rounded-sm text-[min(2.75rem,11cqw)] leading-none text-[#f7c93e] tabular-nums underline-offset-8 hover:underline @min-[44rem]/vet:text-[64px]", focusRing)}>
                {urgentLine.phone}
              </a>
              <p className="mt-4 max-w-[48ch] text-[16px] leading-relaxed">{status ? (status.open ? p.urgent.open : p.urgent.closed) : p.urgent.open}</p>
              <dl className="mt-6 grid gap-1 border-t border-white/25 pt-4 text-[14.5px] text-white/80">
                <dt className="font-semibold text-white">{status && !status.open ? p.name : w.nightCall(p.night.name)}</dt>
                <dd>
                  {status && !status.open ? (
                    opensLine
                  ) : (
                    <>
                      <a href={p.night.phoneHref} className={cn(link, "underline underline-offset-4")}>
                        {p.night.phone}
                      </a>
                      . {p.night.address}.
                    </>
                  )}
                </dd>
                {status && !status.open && <dd>{p.night.name}. {p.night.address}.</dd>}
              </dl>
            </div>
          </div>
        </section>

        {/* ── The people ── */}
        <section id="people" className={cn(WRAP, "scroll-mt-16 py-16 @min-[44rem]/vet:py-24")}>
          <h2 className={H2}>{w.peopleTitle}</h2>
          <ul className={cn("mt-10 grid gap-x-10 gap-y-12 @min-[44rem]/vet:grid-cols-[repeat(var(--doors),minmax(0,1fr))] @min-[44rem]/vet:gap-x-6 @min-[72rem]/vet:gap-x-10", p.people.length < 3 && "max-w-[56rem]")} style={{ "--doors": Math.min(3, p.people.length) } as CSSProperties}>
            {p.people.map((x) => (
              <li key={x.id} className="flex min-w-0 flex-col">
                {/* Their door: the name on the glass, the hours on the panel. */}
                <div className="rounded-t-[6px] border-[10px] border-b-0 border-(--cushion) bg-(--cushion)">
                  <div className="rounded-[3px] bg-(--glass) px-4 py-7 text-center text-[#17201f]">
                    <p className={cn(DISPLAY, "text-[23px] leading-tight tracking-[-0.015em]")}>{x.name}</p>
                    <p className="mt-1 text-[14px]">{x.role}</p>
                  </div>
                  <span aria-hidden="true" className="mt-4 mr-1 ml-auto block size-4 rounded-full bg-(--knob) shadow-[0_2px_0_rgb(0_0_0/0.3)]" />
                  <dl className="grid gap-1 px-2 pt-1 pb-5 text-[14.5px] text-(--on-cushion) tabular-nums">
                    {WEEKDAYS.filter((d) => dayRanges(p.hours, d).length > 0).map((d) => {
                      const r = dayRanges(x.hours, d);
                      return (
                        <div key={d} className={cn("flex justify-between gap-3", !r.length && "opacity-75")}>
                          <dt>{dayLabel(addDaysIso("2024-01-01", WEEKDAYS.indexOf(d)), p.locale, { weekday: "short" })}</dt>
                          <dd className="flex min-w-0 flex-wrap justify-end gap-x-2">
                            {r.length
                              ? r.map((y) => (
                                  <span key={y.start} className="whitespace-nowrap">
                                    {y.start} – {y.end}
                                  </span>
                                ))
                              : w.notIn}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
                <div className="h-2 bg-(--frame)" />
                <p className="mt-4 text-[15.5px] leading-relaxed text-pretty">{x.line}</p>
                {stage === "seats" && (
                  <a
                    href="#seats"
                    onClick={() => {
                      const does = service.who.includes(x.id) ? service : p.services.find((s) => s.who.includes(x.id) && !s.ring);
                      if (does) changeService(does.id);
                      setPerson(x.id);
                      setDay(null);
                      if (seat && seat.who !== x.id) setSeat(null);
                    }}
                    className={cn("mt-3 w-fit rounded-sm text-[15px] font-semibold underline underline-offset-4", focusRing)}
                  >
                    {w.chooseWho(x.short)}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* ── Before you come, and how ── */}
        <section id="find" className="scroll-mt-16 border-t border-border">
          <div className={cn(WRAP, "grid gap-x-16 gap-y-14 py-16 @min-[60rem]/vet:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @min-[60rem]/vet:py-24")}>
            {/* A booked visit has its own list, next to the time. */}
            {(stage !== "booked" || started) && (
              <div className="min-w-0">
                <h2 className={H2}>{w.bringTitle}</h2>
                {p.kinds.length > 1 && <SegmentedControl aria-label={w.bringing} value={kindId} onValueChange={setKind} options={p.kinds.map((k) => ({ value: k.id, label: k.label }))} className="mt-6 max-w-[28rem]" />}
                <div className="mt-6 flex items-start gap-6">
                  <Animal sitter={mine} className="hidden h-36 flex-none @min-[30rem]/vet:block" />
                  <ul className="grid min-w-0 flex-1 gap-3 text-[16px] leading-relaxed">
                    {[...(kind?.bring ?? []), ...p.bring].map((line) => (
                      <li key={line} className="border-t border-border pt-3 first:border-0 first:pt-0">
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            <div className={cn("min-w-0", stage === "booked" && !started && "max-w-[44rem] @min-[60rem]/vet:col-span-2")}>
              <h2 className={H2}>{w.findTitle}</h2>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <address className="text-[17px] leading-relaxed not-italic">
                  {p.address.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </address>
                <CopyButton value={`${p.name}, ${p.address.join(", ")}`} label={w.copyAddress} />
              </div>
              <dl className="mt-6 grid gap-1.5 border-t border-border pt-5 text-[15px] tabular-nums">
                <dt className="flex flex-wrap justify-between gap-x-6 font-semibold">
                  <span>{w.phoneHours}</span>
                  {status && <span>{status.open ? w.openUntil(status.until) : opensLine}</span>}
                </dt>
                {hoursLines(p.hours).map((h) => {
                  const name = (d: (typeof WEEKDAYS)[number]) => dayLabel(addDaysIso("2024-01-01", WEEKDAYS.indexOf(d)), p.locale, { weekday: "long" });
                  return (
                    <dd key={h.from} className="flex justify-between gap-6">
                      <span>{h.from === h.to ? name(h.from) : `${name(h.from)} – ${name(h.to)}`}</span>
                      <span>{h.ranges.length ? h.ranges.map((r) => `${r.start} – ${r.end}`).join(", ") : w.closed}</span>
                    </dd>
                  );
                })}
                {now &&
                  p.closures
                    ?.filter((c) => c.to >= now.day && c.from <= addDaysIso(now.day, p.daysAhead))
                    .map((c) => (
                      <dd key={c.from} className="flex justify-between gap-6">
                        <span>
                          {c.label}, {dayLabel(c.from, p.locale, { day: "numeric", month: "short" })}
                          {c.to !== c.from && ` – ${dayLabel(c.to, p.locale, { day: "numeric", month: "short" })}`}
                        </span>
                        <span>{w.closed}</span>
                      </dd>
                    ))}
              </dl>
              <dl className="mt-6 grid gap-4 border-t border-border pt-5 text-[15px] leading-relaxed">
                {p.finding.map((f) => (
                  <div key={f.title}>
                    <dt className="font-semibold">{f.title}</dt>
                    <dd className="text-pretty text-muted-foreground">{f.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-(--wall)">
        <div className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 py-10 text-[14.5px]")}>
          <p>
            <span className={cn(DISPLAY, "me-3 text-[19px]")}>{p.name}</span>
            {p.what}
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={p.phoneHref} className={link}>
              {p.phone}
            </a>
            <a href={`mailto:${p.email}`} className={link}>
              {p.email}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

interface DayStripProps {
  practice: Practice;
  words: ClinicWords;
  days: string[];
  day: string | null;
  /** What a day has: free seats, or the reason it has none. */
  state: (day: string) => "shut" | "off" | "wait" | "over" | "full" | "free";
  free: (day: string) => number;
  onChange: (day: string) => void;
}

/** Three weeks of days with what is left on each. Full and closed days can still be opened, to see why. */
function DayStrip({ practice: p, words: w, days, day, state, free, onChange }: DayStripProps) {
  const strip = useRef<HTMLDivElement>(null);
  // The chosen day stays in view when it is changed from elsewhere on the page.
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!el || !on) return;
    const [a, b] = [el.getBoundingClientRect(), on.getBoundingClientRect()];
    if (b.left < a.left || b.right > a.right) el.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2 });
  }, [day]);
  const onKeyDown = (e: KeyboardEvent) => {
    const on = strip.current && getComputedStyle(strip.current).direction === "rtl" ? -1 : 1;
    const step = { ArrowRight: on, ArrowDown: 1, ArrowLeft: -on, ArrowUp: -1, Home: -Infinity, End: Infinity }[e.key];
    if (step === undefined || !day) return;
    e.preventDefault();
    const next = days[Math.min(days.length - 1, Math.max(0, days.indexOf(day) + step))];
    if (!next) return;
    onChange(next);
    requestAnimationFrame(() => strip.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };
  return (
    <div ref={strip} role="radiogroup" aria-label={w.day} onKeyDown={onKeyDown} className="relative -mx-5 mt-8 flex gap-1 overflow-x-auto px-5 py-1 [scrollbar-width:none] @min-[44rem]/vet:-mx-10 @min-[44rem]/vet:px-10">
      {(days.length ? days : Array.from({ length: p.daysAhead + 1 }, (_, i) => String(i))).map((d) => {
        if (!days.length) return <span key={d} className="h-[76px] min-w-[58px] flex-1 rounded-[8px] bg-(--dado)" />;
        const is = state(d);
        const none = is !== "free" && is !== "wait";
        const says = is === "free" ? w.free(free(d)) : { shut: w.closed, off: w.off, wait: "", over: w.over, full: w.full }[is];
        const on = d === day;
        return (
          <button
            key={d}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={[dayLabel(d, p.locale), says].filter(Boolean).join(", ")}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(d)}
            className={cn("grid h-[76px] min-w-[58px] flex-1 cursor-pointer content-center justify-items-center rounded-[8px] text-[13px] leading-tight transition-colors duration-(--su-dur-fast)", on ? "bg-foreground text-(--wall)" : none ? "text-(--wall-muted) hover:bg-(--dado)" : "bg-(--plate-bg) text-(--plate-ink) hover:bg-(--plate-bg)/70", focusRing)}
          >
            <span>{dayLabel(d, p.locale, { weekday: "short" })}</span>
            <span className={cn(DISPLAY, "my-0.5 text-[21px] tracking-[-0.02em] tabular-nums")}>{Number(d.slice(8))}</span>
            <span className="whitespace-nowrap">{says}</span>
          </button>
        );
      })}
    </div>
  );
}

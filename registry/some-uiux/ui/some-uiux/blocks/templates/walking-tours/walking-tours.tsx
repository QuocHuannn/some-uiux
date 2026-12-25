"use client";
/** @registry name="template-walking-tours" type="block" title="Walking Tours" description="The website of a small operator of guided walks, where every day is a strip map timed to the visitor's own legs." */

/**
 * WalkingToursTemplate: each day of a walk is a strip of road read from the bottom up, and the hours on it are the
 * visitor's. Two sliders say how they walk; the hours slide along the roads, the stretch after sunset on the chosen date
 * goes dark, and the stretch past the longest day they want turns to a broken line with the stop where a van can fetch
 * them. The same legs run through the list of walks, the day, the dates and the booking.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type Ref } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/some-uiux/accordion";
import { Button } from "@/components/ui/some-uiux/button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Slider } from "@/components/ui/some-uiux/slider";
import { BookedWalk, BookingForm } from "./booking";
import { PAD, Strip, stripFacts } from "./strip";
import { OPERATOR, demoGetDepartures, demoOnBook, demoWait, type Booking, type Departure, type Operator, type Walk, type WalkDay } from "./walking-tours-data";
import { addDaysIso, climbOf, clock, darkDays, dayLabel, departureState, fitOf, lasts, lengthOf, minutes, placesLeft, quote, refund, spell, sunsetAt, timings, todayIn, vanStop, type Legs } from "./walking-tours-utils";

export interface WalkingToursTemplateProps {
  /** The whole operator: words, walks with every stop, terms, guides. Default: a made-up one in the middle of Wales. */
  operator?: Operator;
  /** Every departure from an ISO day on. Called again after a refusal; reject to show a retry. Default: a made-up year. */
  getDepartures?: (today: string) => Promise<Departure[]>;
  /** Takes the first payment and the places, and returns the reference. Reject with an Error to keep the form and show its message. */
  onBook?: (booking: Omit<Booking, "reference">) => Promise<string>;
  /** Takes the rest of the price. */
  onPay?: (booking: Booking) => Promise<void>;
  onCancel?: (booking: Booking) => Promise<void>;
  /** Puts an address on the waiting list of a full departure. */
  onWait?: (departure: Departure, email: string) => Promise<void>;
  /** Opens on a booking, as from the link in an email: a value, or a function of today's ISO day. */
  defaultBooking?: Booking | ((today: string) => Booking);
  /** How the visitor walks: minutes for 10 flat km, and the longest day in minutes. */
  defaultLegs?: Legs;
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* By day a hill of heather with white sheets pinned on it; by night moss, dusk-blue country and lit windows. */
const LIGHT: PaletteVars = {
  "--background": "#d9cfe4",
  "--foreground": "#1d2925",
  "--card": "#f7f5ef",
  "--card-foreground": "#1d2925",
  "--popover": "#fbfaf6",
  "--popover-foreground": "#1d2925",
  "--muted": "#c9bdd8",
  "--muted-foreground": "#4a4657",
  "--border": "rgb(29 41 37 / 0.22)",
  "--input": "rgb(29 41 37 / 0.34)",
  "--secondary": "#ece6f2",
  "--secondary-foreground": "#1d2925",
  "--accent": "#ece6f2",
  "--accent-foreground": "#1d2925",
  "--primary": "#1f4437",
  "--primary-foreground": "#ffffff",
  "--destructive": "#9c1f0c",
  "--ring": "#1f4437",
  /* Messages under the fields. */
  "--color-red-600": "#9c1f0c",
  "--color-red-700": "#8f1a08",
  "--color-amber-700": "#6b3f00",
  "--sheet": "#fbfaf6",
  "--ink": "#1d2925",
  "--ink-muted": "#56605b",
  "--alarm-ink": "#9c1f0c",
  "--band": "#1f4437",
  "--band-ink": "#f3f0f7",
  "--band-muted": "#c3d2ca",
  "--field": "#f7f5ef",
  "--ground-low": "#bfd49a",
  "--ground-mid": "#e0cd8c",
  "--ground-high": "#cfa877",
  "--hill": "#b98a62",
  "--tree": "#6f9f5b",
  "--pine": "#2f6a4c",
  "--water": "#8fc3dc",
  "--water-line": "#ffffff",
  "--sand": "#f3e3b3",
  "--wall": "#fbfaf6",
  "--roof": "#6a7382",
  "--window": "#f4c542",
  "--road": "#ef5b2a",
  "--dusk": "#1b2350",
};
const DARK: PaletteVars = {
  "--background": "#10201b",
  "--foreground": "#eef0e6",
  "--card": "#182c26",
  "--card-foreground": "#eef0e6",
  "--popover": "#1d342d",
  "--popover-foreground": "#eef0e6",
  "--muted": "#23392f",
  "--muted-foreground": "#afbdb2",
  "--border": "rgb(238 240 230 / 0.2)",
  "--input": "rgb(238 240 230 / 0.3)",
  "--secondary": "#23392f",
  "--secondary-foreground": "#eef0e6",
  "--accent": "#23392f",
  "--accent-foreground": "#eef0e6",
  "--primary": "#cbb6e6",
  "--primary-foreground": "#1b1626",
  "--destructive": "#ff9d83",
  "--ring": "#cbb6e6",
  "--sheet": "#dfe0d3",
  "--ink": "#14201c",
  "--ink-muted": "#48534d",
  "--alarm-ink": "#8d1a08",
  "--band": "#cbb6e6",
  "--band-ink": "#1b1626",
  "--band-muted": "#3f3752",
  "--field": "#0b1713",
  "--ground-low": "#5f8468",
  "--ground-mid": "#87835a",
  "--ground-high": "#866a5a",
  "--hill": "#6d5346",
  "--tree": "#3d6a4b",
  "--pine": "#234c3b",
  "--water": "#4b7f9c",
  "--water-line": "#a9cfe0",
  "--sand": "#b9a877",
  "--wall": "#d5d2c2",
  "--roof": "#444c5c",
  "--window": "#ffd24d",
  "--road": "#ff7443",
  "--dusk": "#0a0f2c",
};
const CSS = `${paletteCss("walk", LIGHT, DARK)}
@keyframes su-walk-unroll{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0)}}
.su-walk-unroll{animation:su-walk-unroll 620ms var(--su-ease-out,cubic-bezier(.22,1,.36,1)) var(--wait,0ms) both}
[data-palette="walk"] main :is(a,button,input,textarea,select){scroll-margin:5rem 0 6rem}
[data-palette="walk"] :is(main,main>section){scroll-margin-top:3.5rem}
@media (prefers-reduced-motion:reduce){.su-walk-unroll{animation:none}}`;

/** A heavy slab, like a fingerpost. Set `--su-display` to use a font of your own. */
const DISPLAY = "font-(family-name:--display) font-bold tracking-[-0.022em]";
const H2 = cn(DISPLAY, "wrap-anywhere text-[32px] leading-[1.08] text-balance @min-[44rem]/walk:text-[44px]");
const WRAP = "mx-auto w-full max-w-[92rem] px-5 @min-[44rem]/walk:px-10";
const LINK = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const count = (n: number) => NUMBERS[n] ?? String(n);

function useToday(timeZone: string, fixed?: Date): string | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (fixed) return;
    const read = () => setNow(new Date());
    const first = requestAnimationFrame(read);
    const every = setInterval(read, 60000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(every);
    };
  }, [fixed]);
  const t = fixed ?? now;
  return useMemo(() => (t ? todayIn(timeZone, t) : null), [t, timeZone]);
}

interface List {
  status: "loading" | "error" | "ready";
  all: Departure[];
  reload: () => void;
}
/** The departures. While they are asked for again the last answer stays up, and it stays when that fails: a form being filled in hangs on it. */
function useDepartures(today: string | null, get: (today: string) => Promise<Departure[]>): List {
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState<{ key: string; all: Departure[] | null } | null>(null);
  const key = `${today} ${turn}`;
  const ask = useRef(get);
  useLayoutEffect(() => {
    ask.current = get;
  });
  useEffect(() => {
    if (!today) return;
    let stale = false;
    ask.current(today).then(
      (all) => !stale && setAnswer({ key, all: [...all].sort((a, b) => a.start.localeCompare(b.start)) }),
      () => !stale && setAnswer((last) => ({ key, all: last?.all ?? null })),
    );
    return () => {
      stale = true;
    };
  }, [today, key]);
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  if (!answer) return { status: "loading", all: [], reload };
  if (!answer.all) return { status: answer.key === key ? "error" : "loading", all: [], reload };
  return { status: "ready", all: answer.all, reload };
}

/** Three pines; by the sea, a light over two waves. */
const Mark = ({ shore = false }: { shore?: boolean }) => shore ? (
  <svg viewBox="0 0 34 26" width="34" height="26" aria-hidden="true" className="flex-none">
    <path d="M14 17L15.5 6H18.5L20 17ZM14.5 4.5V1.5L17 0L19.5 1.5V4.5Z" fill="currentColor" />
    <path d="M1 19q4-4 8 0t8 0 8 0 8 0M1 24q4-4 8 0t8 0 8 0 8 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
) : (
  <svg viewBox="0 0 34 26" width="34" height="26" aria-hidden="true" className="flex-none">
    {[
      [8, 25, 0.8],
      [27, 25, 0.8],
      [17, 25.5, 1.08],
    ].map(([x, y, k]) => (
      <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M-1.1 0V-6H-7.5L-3.6 -11.5H-6L-2.7 -17H-4.4L0 -24L4.4 -17H2.7L6 -11.5H3.6L7.5 -6H1.1V0Z" fill="currentColor" />
    ))}
  </svg>
);

/** The hours of each day of a walk as bars against the longest day somebody wants. */
function DayBars({ walk, legs }: { walk: Walk; legs: Legs }) {
  return (
    <span aria-hidden="true" className="relative flex h-9 w-[72px] flex-none items-end justify-end gap-[3px]">
      {walk.days.map((d, i) => {
        const t = lasts(d, legs.ten);
        const h = (m: number) => Math.min(36, (m / 660) * 36);
        return (
          <span key={i} className="relative block w-[9px]" style={{ height: h(t) }}>
            <span className="absolute inset-x-0 bottom-0 bg-current" style={{ height: h(Math.min(t, legs.limit)) }} />
            {Math.round(t) > legs.limit && <span className="absolute inset-x-0 top-0 bg-(--road)" style={{ height: Math.max(3, h(t) - h(legs.limit)) }} />}
          </span>
        );
      })}
    </span>
  );
}

function fitLine(w: Walk, legs: Legs): string {
  const fit = fitOf(w, legs);
  if (fit.is === "fits") return `Suits you. Longest day ${spell(fit.longest)}.`;
  const which = fit.days.length === 1 ? `day ${fit.days[0]! + 1}` : `${fit.days.length} days`;
  return fit.is === "van" ? `Suits you with the van on ${which}.` : `Too long for you on ${which}.`;
}

/** Eight walkers: the ones who are going, and the places left. */
const Places = ({ d }: { d: Departure }) => (
  <span aria-hidden="true" className="flex gap-1">
    {Array.from({ length: d.places }, (_, i) => (
      <svg key={i} viewBox="0 0 12 20" width="12" height="20" className={i < d.booked ? "text-foreground" : "text-(--road)"}>
        <circle cx="6" cy="4" r="3" fill={i < d.booked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" />
        <path d="M2 18.500V12Q2 9 6 9T10 12V18.500Z" fill={i < d.booked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    ))}
  </span>
);

export function WalkingToursTemplate({
  operator: o = OPERATOR,
  getDepartures = (today) => demoGetDepartures(o, today),
  onBook = (b) => demoOnBook(o, b),
  onPay = demoWait,
  onCancel = demoWait,
  onWait = demoWait,
  defaultBooking,
  defaultLegs = { ten: 150, limit: 450 },
  now,
  theme = "auto",
  className,
}: WalkingToursTemplateProps) {
  const root = useRef<HTMLDivElement>(null);
  const heroTitle = useRef<HTMLHeadingElement>(null);
  const dayTitle = useRef<HTMLHeadingElement>(null);
  const datesTitle = useRef<HTMLHeadingElement>(null);
  const bookTitle = useRef<HTMLHeadingElement>(null);
  const today = useToday(o.timeZone, now);
  const list = useDepartures(today, getDepartures);

  const [legs, setLegs] = useState<Legs>(defaultLegs);
  const [walkId, setWalk] = useState<string | null>(null);
  const [dayIndex, setDayIndex] = useState(0);
  const [pickedId, setPicked] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  /** Full departures this visitor waits for, and the address that was left. */
  const [listed, setListed] = useState<ReadonlyMap<string, string>>(new Map());
  const [scope, setScope] = useState<"one" | "all">("one");
  const [month, setMonth] = useState("any");
  /** undefined: the default one still stands. */
  const [made, setMade] = useState<Booking | null | undefined>(undefined);
  const [gone, setGone] = useState<{ back: number; walk: string } | null>(null);

  const given = useMemo(() => (typeof defaultBooking === "function" ? (today ? defaultBooking(today) : null) : (defaultBooking ?? null)), [defaultBooking, today]);
  const booking = made === undefined ? given : made;
  const waitingForBooking = !!defaultBooking && made === undefined && !given;

  const money = useMemo(() => {
    const f = new Intl.NumberFormat(o.locale, { style: "currency", currency: o.currency, maximumFractionDigits: 0 });
    return (n: number) => f.format(n);
  }, [o.locale, o.currency]);

  const walk = (booking && o.walks.find((w) => w.id === booking.walk)) || o.walks.find((w) => w.id === (walkId ?? o.first)) || o.walks[0]!;
  const ofWalk = list.all.filter((d) => d.walk === walk.id);
  const joinable = (d: Departure) => !!today && ["runs", "needs"].includes(departureState(d, o.terms, today));
  const picked = ofWalk.find((d) => d.id === pickedId) ?? null;
  // The strips are always somebody's date: the chosen one, or the first with a place.
  const shown = picked ?? ofWalk.find(joinable) ?? ofWalk[0] ?? null;
  const start = booking?.start ?? shown?.start ?? null;
  const day = walk.days[Math.min(dayIndex, walk.days.length - 1)]!;
  const dayAt = walk.days.indexOf(day);
  const setOff = minutes(o.setOff);
  const sunset = (i: number) => (start ? sunsetAt(addDaysIso(start, i), o.place, o.timeZone) : null);
  const facts = walk.days.map((d, i) => stripFacts(d, legs.ten, o.setOff, sunset(i), legs.limit));

  const focusSoon = (el: () => HTMLElement | null | undefined) => requestAnimationFrame(() => requestAnimationFrame(() => el()?.focus({ preventScroll: true })));
  const go = (id: string) => requestAnimationFrame(() => root.current?.querySelector(`#${id}`)?.scrollIntoView({ block: "start" }));

  const pickWalk = (id: string) => {
    setWalk(id);
    setDayIndex(0);
    setPicked(null);
    setAsked(false);
  };
  const openDay = (i: number) => {
    setDayIndex(i);
    go("day");
    focusSoon(() => dayTitle.current);
  };
  const choose = (d: Departure) => {
    if (d.walk !== walk.id) {
      setWalk(d.walk);
      setDayIndex(0);
    }
    setPicked(d.id);
    setAsked(true);
    go("book");
    focusSoon(() => bookTitle.current);
  };
  const submit = async (b: Omit<Booking, "reference">) => {
    try {
      const reference = await onBook(b);
      setMade({ ...b, reference });
      setGone(null);
      setAsked(false);
      setDayIndex(0);
      go("top");
      focusSoon(() => heroTitle.current);
    } finally {
      list.reload();
    }
  };
  const startAgain = () => {
    if (booking) setWalk(booking.walk);
    setMade(null);
    setPicked(null);
    go("top");
    focusSoon(() => heroTitle.current);
  };
  const cancelled = () => {
    if (!booking || !today) return;
    setGone({ back: refund(booking, o.terms, today).back, walk: walk.name });
    startAgain();
  };

  /* What the strips say, in one sentence. */
  const overs = facts.flatMap((f, i) => (f.over > 0 ? [i] : []));
  const lates = facts.flatMap((f, i) => (f.late > 0 ? [i] : []));
  const worst = overs.reduce<number | undefined>((a, i) => (a === undefined || facts[i]!.over > facts[a]!.over ? i : a), undefined);
  const van = worst === undefined ? null : vanStop(walk.days[worst]!, legs);
  const summary = [
    worst === undefined ? "Every day fits inside yours." : `Day ${worst + 1} is ${spell(facts[worst]!.over)} longer than you want. ${van ? `The van can fetch you from ${van.stop.name} at ${clock(setOff + van.at)}.` : "No road crosses it in time, so there is no van to cut it short."}`,
    lates.length ? `${lates.length === 1 ? `Day ${lates[0]! + 1} ends` : `${count(lates.length)} days end`} after sunset on this date.` : start ? "You are in before dark every night." : "",
  ]
    .filter(Boolean)
    .join(" ");

  /* ── Dates ── */
  const inScope = scope === "all" ? list.all : ofWalk;
  const most = Math.max(0, ...list.all.map((d) => d.places));
  const months = [...new Set(list.all.map((d) => d.start.slice(0, 7)))].sort();
  const rows = inScope.filter((d) => month === "any" || d.start.startsWith(month));
  const monthName = (m: string) => dayLabel(`${m}-01`, o.locale, { month: "long", year: "numeric" });
  const range = (d: Departure) => {
    const w = o.walks.find((x) => x.id === d.walk) ?? walk;
    const end = addDaysIso(d.start, w.days.length - 1);
    const same = d.start.slice(0, 7) === end.slice(0, 7);
    return `${dayLabel(d.start, o.locale, same ? { day: "numeric" } : { day: "numeric", month: "short" })} to ${dayLabel(end, o.locale, { day: "numeric", month: same ? "long" : "short" })}`;
  };

  const strips = (
    <StripRow key={walk.id} walk={walk} legs={legs} facts={facts} sunsets={walk.days.map((_, i) => sunset(i))} setOff={setOff} shore={o.shore} current={dayAt} onOpen={openDay} />
  );

  return (
    <div
      ref={root}
      data-palette="walk"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/walk min-h-full bg-background font-sans wrap-break-word text-foreground [--display:var(--su-display,Rockwell,'Rockwell_Nova','Roboto_Slab','Sitka_Heading',ui-serif,Georgia,serif)]", theme === "dark" && "dark", className)}
    >
      <style href="su-walk" precedence="default">
        {CSS}
      </style>
      <MotionStyle />

      <header className="sticky top-0 z-40 bg-(--band) text-(--band-ink)">
        <div className={cn(WRAP, "flex h-14 items-center gap-6")}>
          <a href="#top" className={cn(DISPLAY, "flex min-h-11 min-w-0 items-center gap-2.5 rounded-sm text-[19px] outline-(--band-ink)!", focusRing)}>
            <Mark shore={!!o.shore} />
            {/* Slab faces sit high in their line: trimmed to the letters, the name stands level with the links. */}
            <span className="overflow-x-clip text-ellipsis whitespace-nowrap [text-box:trim-both_cap_alphabetic]">{o.name}</span>
          </a>
          <nav aria-label={o.name} className="hidden gap-6 text-[14.5px] @min-[52rem]/walk:flex">
            {[["#day", "The days"], ...(booking ? [] : [["#dates", "Dates and places"]]), ["#good", "Good to know"]].map(([href, label]) => (
              <a key={href} href={href} className={cn(LINK, "outline-(--band-ink)!")}>
                {label}
              </a>
            ))}
          </nav>
          <a href={o.phoneHref} className={cn("ms-auto flex-none rounded-sm py-3 text-[14.5px] font-semibold tabular-nums underline-offset-[6px] outline-(--band-ink)! hover:underline", focusRing)}>
            {o.phone}
          </a>
        </div>
      </header>

      <main id="top">
        <section aria-label={booking ? "Your booking" : o.listTitle} className="overflow-x-clip pb-14 @min-[72rem]/walk:pb-20">
          <div className={cn(WRAP, "grid gap-x-14 gap-y-10 pt-8 @min-[44rem]/walk:pt-12 @min-[72rem]/walk:grid-cols-[25.5rem_minmax(0,1fr)]")}>
            <div className="min-w-0">
              {waitingForBooking ? (
                <p role="status" className="py-10 text-[16px]">
                  Finding your booking…
                </p>
              ) : booking && today ? (
                <BookedWalk operator={o} walk={walk} booking={booking} today={today} legs={legs} title={heroTitle} titleClass={cn(DISPLAY, "text-[40px] leading-[1.03] text-balance @min-[44rem]/walk:text-[54px]")} money={money} onPay={() => onPay(booking).then(() => setMade({ ...booking, paid: booking.total, dueBy: undefined }))} onCancel={() => onCancel(booking)} onCancelled={cancelled} onAgain={startAgain} />
              ) : (
                <>
                  {gone && (
                    <p role="status" className="mb-6 border-s-4 border-(--road) ps-4 text-[15.5px] leading-relaxed">
                      Your booking on {gone.walk} is cancelled. {gone.back > 0 ? `${money(gone.back)} is on its way back to your card.` : "There is nothing more to pay."}
                    </p>
                  )}
                  <h1 ref={heroTitle} tabIndex={-1} className={cn(DISPLAY, "text-[42px] leading-[1.01] text-balance outline-none @min-[44rem]/walk:text-[58px]")}>
                    {o.headline}
                  </h1>
                  <p className="mt-5 max-w-[46ch] text-[16.5px] leading-relaxed text-pretty">{o.intro}</p>
                </>
              )}

              {!booking && !waitingForBooking && (
                <div role="radiogroup" aria-label={o.listTitle} className="mt-8 border-t-2 border-foreground" onKeyDown={(e) => {
                  const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
                  if (!step) return;
                  e.preventDefault();
                  const next = o.walks[(o.walks.indexOf(walk) + step + o.walks.length) % o.walks.length]!;
                  pickWalk(next.id);
                  e.currentTarget.querySelector<HTMLElement>(`[data-walk="${next.id}"]`)?.focus();
                }}>
                  {o.walks.map((w) => (
                    <button key={w.id} type="button" role="radio" data-walk={w.id} aria-checked={w === walk} tabIndex={w === walk ? 0 : -1} onClick={() => pickWalk(w.id)} className={cn("-mx-3 flex w-[calc(100%+1.5rem)] cursor-pointer items-center gap-4 border-b border-border px-3 py-3 text-start transition-colors", w === walk ? "bg-(--band) text-(--band-ink)" : "hover:bg-secondary", focusRing, "focus-visible:outline-offset-[-4px]", w === walk && "focus-visible:outline-(--band-ink)")}>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className={cn(DISPLAY, "min-w-0 text-[18px] leading-snug wrap-anywhere")}>{w.name}</span>
                          <span className="flex-none text-[14px] tabular-nums">{money(w.price)}</span>
                        </span>
                        <span className={cn("block text-[14px] leading-snug text-pretty", w === walk ? "text-(--band-muted)" : "text-muted-foreground")}>
                          {count(w.days.length)} days. {fitLine(w, legs)}
                        </span>
                      </span>
                      <DayBars walk={w} legs={legs} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-col">
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
                <div className="min-w-0 max-w-[52ch]">
                  <h2 className={cn(DISPLAY, "text-[26px] leading-tight wrap-anywhere")}>{booking ? "Your days, bottom to top" : walk.name}</h2>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{walk.line}</p>
                </div>
                {!booking && (
                  <label className="grid flex-none gap-1.5 text-[13.5px] font-semibold">
                    Timed for the sun on
                    <Select
                      size="lg"
                      value={shown?.id ?? ""}
                      disabled={!shown}
                      onChange={(e) => {
                        const d = ofWalk.find((x) => x.id === e.target.value);
                        setPicked(e.target.value);
                        // A form that is being filled in moves along to the new date, unless nobody can join that one.
                        if (!d || !joinable(d)) setAsked(false);
                      }}
                      className="w-[13rem] font-normal"
                      options={shown ? ofWalk.map((d) => ({ value: d.id, label: `${dayLabel(d.start, o.locale, { weekday: "short", day: "numeric", month: "long" })}${today && !joinable(d) ? (departureState(d, o.terms, today) === "full" ? " (full)" : " (closed)") : ""}` })) : [{ value: "", label: list.status === "error" ? "Dates did not load" : list.status === "loading" ? "Reading the dates…" : "No dates yet" }]}
                    />
                  </label>
                )}
              </div>
              <fieldset className="mt-6 grid gap-x-10 gap-y-5 border-t-2 border-foreground pt-5 @min-[44rem]/walk:grid-cols-2">
                <legend className="sr-only">How you walk</legend>
                <Slider label={<span className="text-[15px] font-semibold">10 flat kilometres take me</span>} min={120} max={200} step={5} largeStep={15} value={legs.ten} formatValue={spell} onValueChange={(ten) => setLegs((l) => ({ ...l, ten }))} marks={[{ value: 120, label: "Brisk" }, 140, 160, 180, { value: 200, label: "Strolling" }]} className={SLIDER} />
                <Slider label={<span className="text-[15px] font-semibold">The longest day I want, door to door</span>} min={240} max={660} step={30} largeStep={60} value={legs.limit} formatValue={spell} onValueChange={(limit) => setLegs((l) => ({ ...l, limit }))} marks={[{ value: 240, label: "Half a day" }, 360, 480, 600, { value: 660, label: "All of it" }]} className={SLIDER} />
              </fieldset>
              <div className="mt-auto pt-6">{strips}</div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t-2 border-foreground pt-4">
                <p aria-live="polite" className="max-w-[58ch] min-w-0 flex-1 basis-[20rem] text-[16px] leading-relaxed">
                  {summary}
                </p>
                {!booking && (
                  <Button size="lg" onClick={() => { go("dates"); focusSoon(() => datesTitle.current); }} className="h-11! px-5!">
                    Dates and places
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="day" className="bg-(--field) py-14 text-card-foreground @min-[72rem]/walk:py-20">
          <DayView operator={o} walk={walk} day={day} index={dayAt} legs={legs} setOff={setOff} sunset={sunset(dayAt)} date={start ? addDaysIso(start, dayAt) : null} title={dayTitle} onDay={(i) => { setDayIndex(i); focusSoon(() => dayTitle.current); }} />
        </section>

        {!booking && (
          <section id="dates" className="py-14 @min-[72rem]/walk:py-20">
            <div className={WRAP}>
              <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
                <h2 ref={datesTitle} tabIndex={-1} className={cn(H2, "outline-none")}>
                  {scope === "all" ? "Every date" : `Dates for ${walk.name}`}
                </h2>
                <div className="flex flex-wrap items-end gap-4">
                  <SegmentedControl aria-label="Which walks" value={scope} onValueChange={(v) => setScope(v as "one" | "all")} options={[{ value: "one", label: "This walk" }, { value: "all", label: "All walks" }]} />
                  <Select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-[11rem]" options={[{ value: "any", label: "Any month" }, ...months.map((m) => ({ value: m, label: monthName(m) }))]} />
                </div>
              </div>
              <p className="mt-3 max-w-[62ch] text-[16px] leading-relaxed text-muted-foreground">
                {most > 0 && `At most ${count(most).toLowerCase()} walkers. `}
                {count(o.terms.runsWith)} and we go. A place is held with {Math.round(o.terms.deposit * 100)}% now and the rest {o.terms.balanceDays} days before.
              </p>

              {list.status === "error" ? (
                <div role="alert" className="mt-8 grid justify-items-start gap-4 border-t-2 border-foreground pt-6 text-[16px] leading-relaxed">
                  <p className="max-w-[56ch]">The list of places did not load. The walks above are all there, only the dates are missing. You can also ring {o.phone}.</p>
                  <Button variant="secondary" size="lg" onClick={() => { list.reload(); focusSoon(() => datesTitle.current); }}>
                    Try again
                  </Button>
                </div>
              ) : list.status === "loading" || !today ? (
                <div role="status" className="mt-8 border-t-2 border-foreground">
                  <span className="sr-only">Reading the dates…</span>
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} aria-hidden="true" className="flex h-[88px] items-center gap-6 border-b border-border">
                      <span className="h-5 w-44 bg-muted" />
                      <span className="h-4 w-64 max-w-[40%] bg-muted" />
                    </span>
                  ))}
                </div>
              ) : rows.length === 0 ? (
                <div className="mt-8 grid justify-items-start gap-4 border-t-2 border-foreground pt-6">
                  <p role="status" className="max-w-[56ch] text-[16px] leading-relaxed">
                    {month === "any" ? `No dates for ${walk.name} yet. Ring ${o.phone} to hear when there are.` : `${scope === "all" ? "Nobody" : walk.name} ${scope === "all" ? "sets off" : "does not set off"} in ${monthName(month)}.`}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {month !== "any" && (
                      <Button variant="secondary" size="lg" onClick={() => { setMonth("any"); focusSoon(() => datesTitle.current); }}>
                        Any month
                      </Button>
                    )}
                    {scope === "one" && (
                      <Button variant="secondary" size="lg" onClick={() => { setScope("all"); focusSoon(() => datesTitle.current); }}>
                        Every walk{month === "any" ? "" : ` in ${dayLabel(`${month}-01`, o.locale, { month: "long" })}`}
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <ul className="mt-8 border-t-2 border-foreground">
                  {rows.map((d) => (
                    <DateRow key={d.id} operator={o} walk={o.walks.find((w) => w.id === d.walk) ?? walk} departure={d} today={today} legs={legs} money={money} range={range(d)} named={scope === "all"} chosen={asked && picked?.id === d.id} listed={listed.get(d.id)} onChoose={() => choose(d)} onWait={(email) => onWait(d, email).then(() => setListed((all) => new Map(all).set(d.id, email)))} />
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {!booking && asked && picked && today && (
          <section id="book" className="border-t border-border bg-(--field) py-14 text-card-foreground @min-[72rem]/walk:py-20">
            <div className={WRAP}>
              {!joinable(picked) ? (
                <div className="grid justify-items-start gap-4">
                  <h2 ref={bookTitle} tabIndex={-1} className={cn(H2, "outline-none")}>{placesLeft(picked) ? "That date has just closed." : "That date has just filled up."}</h2>
                  <p className="text-[16px] leading-relaxed">Nothing was paid. Another date may have what you need.</p>
                  <Button size="lg" onClick={() => { setAsked(false); go("dates"); focusSoon(() => datesTitle.current); }}>See the dates</Button>
                </div>
              ) : (
                <BookingForm operator={o} walk={walk} departure={picked} today={today} legs={legs} heading={H2} money={money} title={bookTitle} onSubmit={submit} onOtherDate={() => { go("dates"); focusSoon(() => datesTitle.current); }} />
              )}
            </div>
          </section>
        )}

        <section id="good" className={cn("py-14 @min-[72rem]/walk:py-20", !booking && !(asked && picked) && "border-t border-border")}>
          <div className={cn(WRAP, "grid gap-x-16 gap-y-12 @min-[60rem]/walk:grid-cols-[minmax(0,1fr)_25rem]")}>
            <div className="min-w-0">
              <h2 className={H2}>Good to know</h2>
              <Accordion type="multiple" className="mt-7 border-t-2 border-foreground">
                {o.questions.map((x, i) => (
                  <AccordionItem key={x.q} value={`q${i}`}>
                    <AccordionTrigger className="cursor-pointer py-3.5 text-[17px] font-semibold text-foreground">{x.q}</AccordionTrigger>
                    <AccordionContent className="max-w-[60ch] text-[16px]">{x.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <h3 className={cn(DISPLAY, "mt-12 text-[22px]")}>If you have to cancel</h3>
              <ul className="mt-3 grid max-w-[40rem] text-[15.5px]">
                {o.terms.cancel.map((c, i) => (
                  <li key={c.days} className="flex justify-between gap-6 border-b border-border py-2.5">
                    <span>{i === 0 ? `${c.days} days before or earlier` : c.days === 0 ? `Later than that` : `${c.days} to ${o.terms.cancel[i - 1]!.days - 1} days before`}</span>
                    <span className="text-end font-semibold">{c.keep === "deposit" ? "We keep the deposit" : c.keep === 1 ? "Nothing comes back" : `${Math.round((1 - c.keep) * 100)}% comes back`}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid content-start gap-10 text-[15.5px] leading-relaxed">
              <div>
                <h3 className={cn(DISPLAY, "text-[22px]")}>In the price</h3>
                <ul className="mt-3 grid gap-2">
                  {o.included.map((x) => (
                    <li key={x} className="border-b border-border pb-2">{x}</li>
                  ))}
                </ul>
                <p className="mt-3 text-muted-foreground">Not in it: {o.notIncluded.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join("; ")}.</p>
              </div>
              <div>
                <h3 className={cn(DISPLAY, "text-[22px]")}>Who you walk with</h3>
                <dl className="mt-3 grid gap-4">
                  {o.guides.map((g) => (
                    <div key={g.name}>
                      <dt className="font-semibold">{g.name}</dt>
                      <dd className="text-muted-foreground">{g.text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-(--band) py-10 text-(--band-ink)">
        <div className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-10 gap-y-4 text-[15px]")}>
          <p className="flex items-center gap-3">
            <Mark shore={!!o.shore} />
            {o.name}, {o.address}
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={o.phoneHref} className={cn(LINK, "py-2 outline-(--band-ink)!")}>{o.phone}</a>
            <a href={`mailto:${o.email}`} className={cn(LINK, "py-2 outline-(--band-ink)!")}>{o.email}</a>
          </p>
        </div>
      </footer>
    </div>
  );
}

const SLIDER = "[&_output]:text-[17px] [&_output]:font-bold [&_output]:text-foreground [&_[role=slider]]:bg-(--sheet) pointer-coarse:[&_[role=slider]]:size-6";

/** The strips of one walk on one scale, standing on the same line. They share the room there is; on a phone they scroll. */
function StripRow({ walk, legs, facts, sunsets, setOff, shore, current, onOpen }: { walk: Walk; legs: Legs; facts: ReturnType<typeof stripFacts>[]; sunsets: (number | null)[]; setOff: number; shore?: "left" | "right"; current: number; onOpen: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(746);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => entry && setRoom(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const n = walk.days.length;
  const width = Math.round(Math.min(240, Math.max(106, (room - 14 * (n - 1)) / n)));
  const scale = Math.min(28, 430 / Math.max(...walk.days.map(lengthOf)));
  return (
    <div ref={box} className="-mx-5 overflow-x-auto overscroll-x-contain px-5 pt-1 pb-3 [scrollbar-width:thin] @min-[44rem]/walk:-mx-10 @min-[44rem]/walk:px-10 @min-[72rem]/walk:mx-0 @min-[72rem]/walk:px-1">
      <ol className="flex w-fit items-end gap-3.5">
        {walk.days.map((d, i) => {
          const f = facts[i]!;
          const from = d.stops[0]!.name;
          const to = d.stops.at(-1)!.name;
          return (
            <li key={i} className="flex-none" style={{ width }}>
              <button type="button" onClick={() => onOpen(i)} aria-label={`Day ${i + 1}, ${from} to ${to}, ${lengthOf(d)} km. In by ${clock(f.arrive)}${f.over ? `, ${spell(f.over)} over your day` : ""}${f.late ? `, ${spell(f.late)} after sunset` : ""}. Open the day.`} className={cn("group block w-full cursor-pointer text-start", focusRing, "focus-visible:outline-offset-4")}>
                <span className="block min-h-[2.6em] text-[14px] leading-[1.3] font-semibold [display:flow-root]">
                  <span className="flex h-full min-h-[2.6em] items-end hyphens-auto">{to}</span>
                </span>
                <span className={cn("mt-1 block text-[14px] tabular-nums", f.late || f.over ? "font-semibold text-destructive" : "text-muted-foreground")}>
                  in by {clock(f.arrive)}
                </span>
                <span className="su-walk-unroll mt-2 block bg-(--sheet) p-[5px] shadow-[0_1px_0_rgb(0_0_0/0.2),0_12px_22px_-14px_rgb(0_0_0/0.5)] transition-transform duration-200 group-hover:-translate-y-1 motion-reduce:transition-none" style={{ "--wait": `${i * 60}ms` } as CSSProperties}>
                  <Strip day={d} seed={i + walk.id.length} width={width - 10} height={Math.round(lengthOf(d) * scale + PAD.top + PAD.bottom)} ten={legs.ten} setOff={setOff} sunset={sunsets[i] ?? null} limit={legs.limit} shore={d.inland ? undefined : shore} />
                </span>
                <span className={cn("mt-2.5 flex items-baseline justify-between gap-2 border-t-4 pt-1.5 text-[14px]", i === current ? "border-(--road)" : "border-transparent group-hover:border-border")}>
                  <span className="font-bold">Day {i + 1}</span>
                  <span className="text-muted-foreground tabular-nums">{lengthOf(d)} km</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

interface DayViewProps {
  operator: Operator;
  walk: Walk;
  day: WalkDay;
  index: number;
  legs: Legs;
  setOff: number;
  sunset: number | null;
  date: string | null;
  title: Ref<HTMLHeadingElement>;
  onDay: (i: number) => void;
}
/** One strip large, with the hour these legs reach each stop beside it. The list stands bottom up like the road; it reads in walking order. */
function DayView({ operator: o, walk, day, index, legs, setOff, sunset, date, title, onDay }: DayViewProps) {
  const listing = useRef<HTMLOListElement>(null);
  const [size, setSize] = useState<{ ys: number[]; height: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = listing.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const read = () => {
      const strip = el.previousElementSibling as HTMLElement | null;
      setSize({ ys: Array.from(el.children, (li) => (li as HTMLElement).offsetTop - el.offsetTop + 13), height: el.offsetHeight, width: strip?.clientWidth ?? 220 });
    };
    const ro = new ResizeObserver(read);
    ro.observe(el);
    for (const li of el.children) ro.observe(li);
    return () => ro.disconnect();
  }, [day]);
  const times = timings(day, legs.ten);
  const f = stripFacts(day, legs.ten, o.setOff, sunset, legs.limit);
  const van = f.over ? vanStop(day, legs) : null;
  const n = walk.days.length;
  return (
    <div className={cn(WRAP, "grid gap-x-16 gap-y-10 @min-[64rem]/walk:grid-cols-[minmax(0,1fr)_24rem]")}>
      <div className="min-w-0 @min-[64rem]/walk:order-2">
        <div className="@min-[64rem]/walk:sticky @min-[64rem]/walk:top-24">
          <p className="text-[15px] text-muted-foreground">
            {walk.name}, day {index + 1} of {n}
            {date ? `, ${dayLabel(date, o.locale)}` : ""}
          </p>
          <h2 ref={title} tabIndex={-1} className={cn(H2, "mt-1.5 outline-none @min-[44rem]/walk:text-[38px]")}>
            {day.stops[0]!.name} to {day.stops.at(-1)!.name}
          </h2>
          <p className="mt-4 text-[16.5px] leading-relaxed text-pretty">{day.text}</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t-2 border-foreground pt-4">
            {[
              ["Road", `${lengthOf(day)} km`],
              ["Up", `${climbOf(day)} m`],
              ["Your day", spell(f.total)],
              ["Sunset", sunset === null ? "–" : clock(sunset)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[14px] text-muted-foreground">{k}</dt>
                <dd className={cn(DISPLAY, "text-[24px] tabular-nums")}>{v}</dd>
              </div>
            ))}
          </dl>
          {(f.over > 0 || f.late > 0) && (
            <p className="mt-5 border-s-4 border-(--road) ps-4 text-[15.5px] leading-relaxed">
              {f.over > 0 && `${spell(f.over)} more than you want. ${van ? `The van stops at ${van.stop.name}, ${van.stop.km} km in, and you would be there at ${clock(setOff + van.at)}.` : "The van cannot reach the road before that."} `}
              {f.late > 0 && `You would walk the last ${spell(f.late)} after sunset. Bring a head torch, or a faster friend.`}
            </p>
          )}
          <h3 className={cn(DISPLAY, "mt-7 text-[20px]")}>{index === n - 1 ? "Afterwards" : `Tonight: ${day.sleep.name}`}</h3>
          <p className="mt-1.5 text-[15.5px] leading-relaxed text-muted-foreground">{day.sleep.text}</p>
          <div className="mt-7 flex gap-3">
            <Button variant="secondary" size="lg" disabled={index === 0} onClick={() => onDay(index - 1)}>
              Day before
            </Button>
            <Button variant="secondary" size="lg" disabled={index === n - 1} onClick={() => onDay(index + 1)}>
              Next day
            </Button>
          </div>
        </div>
      </div>

      <div className="relative grid min-w-0 grid-cols-[7.4rem_minmax(0,1fr)] items-stretch gap-x-5 @min-[44rem]/walk:grid-cols-[15rem_minmax(0,1fr)] @min-[44rem]/walk:gap-x-8">
        <div className="relative min-h-[36rem] overflow-hidden bg-(--ground-low) shadow-[0_0_0_6px_var(--sheet),0_1px_0_6px_rgb(0_0_0/0.2),0_18px_30px_-14px_rgb(0_0_0/0.5)]">
          {size && <Strip key={`${walk.id}${index}`} day={day} seed={index + walk.id.length} width={size.width} height={size.height} ys={size.ys} ten={legs.ten} setOff={setOff} sunset={sunset} limit={legs.limit} shore={day.inland ? undefined : o.shore} className="su-walk-unroll absolute inset-0" />}
        </div>
        <ol ref={listing} className="flex flex-col-reverse justify-end pt-8 pb-2">
          {day.stops.map((s, i) => {
            const at = setOff + times[i]!.at;
            const dark = sunset !== null && at > sunset;
            return (
              <li key={s.km} className="grid content-start gap-x-4 pb-6 @min-[44rem]/walk:grid-cols-[3.4rem_minmax(0,1fr)]" style={{ minHeight: Math.max(84, (s.km - (day.stops[i - 1]?.km ?? s.km)) * 24) }}>
                <span className={cn("text-[17px] leading-[26px] font-bold tabular-nums", dark && "text-destructive")}>{clock(at)}</span>
                <span className="min-w-0">
                  <span className={cn(DISPLAY, "block text-[18px] leading-[26px]")}>{s.name}</span>
                  <span className="block text-[14px] leading-relaxed text-muted-foreground tabular-nums">
                    {i === 0 ? `${s.ele} m up, setting off` : `${s.km} km, ${s.ele} m up`}
                    {s.rest ? `. We stop for ${spell(s.rest)}` : ""}
                    {s.van && i > 0 && i < day.stops.length - 1 ? ". Van" : ""}
                    {dark ? ". After sunset" : ""}
                  </span>
                  {s.note && <span className="mt-0.5 block max-w-[44ch] text-[15px] leading-relaxed">{s.note}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

interface DateRowProps {
  operator: Operator;
  walk: Walk;
  departure: Departure;
  today: string;
  legs: Legs;
  money: (n: number) => string;
  range: string;
  named: boolean;
  chosen: boolean;
  /** The address that waits for a place here. */
  listed: string | undefined;
  onChoose: () => void;
  onWait: (email: string) => Promise<void>;
}
function DateRow({ operator: o, walk: w, departure: d, today, legs, money, range, named, chosen, listed, onChoose, onWait }: DateRowProps) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const answer = useRef<HTMLParagraphElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const is = departureState(d, o.terms, today);
  const left = placesLeft(d);
  const dark = darkDays(o, w, d.start, legs);
  const q = quote(w, d, { people: 1, ownRooms: 0 }, o.terms, today);
  const short = o.terms.runsWith - d.booked;
  const status = is === "full" ? "Full" : is === "off" ? "Not going, too few walkers" : is === "closed" ? "Booking has closed" : is === "runs" ? `${left === 1 ? "Last place" : `${left} places`}. Sure to go` : `${left} places. Needs ${short} more to go`;
  const wait = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError(email ? "This address is not complete." : "Where can we write to you?");
      field.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onWait(email);
      requestAnimationFrame(() => answer.current?.focus());
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "That did not go through. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <li className={cn("border-b border-border", chosen && "bg-secondary shadow-[0_0_0_10px_var(--secondary)]")}>
      <div className="grid items-center gap-x-8 gap-y-2 py-4 @min-[52rem]/walk:grid-cols-[15rem_minmax(0,1fr)_9rem_10.5rem]">
        <div>
          <p className={cn(DISPLAY, "text-[21px] leading-tight")}>{range}</p>
          <p className="text-[14.5px] text-muted-foreground">
            {named ? `${w.name}, ${d.start.slice(0, 4)}, with ${d.guide}` : `${dayLabel(d.start, o.locale, { year: "numeric" })}, with ${d.guide}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <Places d={d} />
          <p className="min-w-0 text-[15px] leading-snug">
            <span className="font-semibold">{status}</span>
            <span className="block text-muted-foreground">{dark.length === 0 ? "You are in before dark every night" : dark.length === 1 ? `Day ${dark[0]!.day + 1} ends ${spell(Math.max(1, dark[0]!.late))} after sunset for you` : `${count(dark.length)} days end after sunset for you`}</span>
          </p>
        </div>
        <p className="text-[15px] tabular-nums @min-[52rem]/walk:text-end">
          <span className="text-[18px] font-bold">{money(w.price)}</span>
          <span className="ms-2 text-muted-foreground @min-[52rem]/walk:ms-0 @min-[52rem]/walk:block">{q.later ? `${money(q.now)} now` : "all of it now"}</span>
        </p>
        <div className="@min-[52rem]/walk:justify-self-end">
          {is === "closed" || is === "off" ? (
            <a href={o.phoneHref} className={cn(LINK, "text-[15px] font-semibold underline")}>Ring us</a>
          ) : is === "full" ? (
            !listed && (
              <Button size="lg" variant="secondary" aria-expanded={open} onClick={() => { setOpen(!open); if (!open) requestAnimationFrame(() => requestAnimationFrame(() => field.current?.focus())); }}>
                Waiting list
              </Button>
            )
          ) : (
            <Button size="lg" aria-label={`Choose ${range}, ${w.name}`} aria-pressed={chosen} onClick={onChoose}>
              {chosen ? "Chosen" : "Choose"}
            </Button>
          )}
        </div>
      </div>
      <Fold open={(open || !!listed) && is === "full"}>
        <div className="pb-6 @min-[52rem]/walk:ps-[17rem]">
          {listed ? (
            <p ref={answer} tabIndex={-1} className="text-[15.5px] leading-relaxed outline-none">
              You are on the list. If a place comes free we write to <strong className="font-semibold">{listed}</strong>.
            </p>
          ) : (
            <form noValidate onSubmit={wait} className="flex max-w-[34rem] flex-wrap items-start gap-3">
              <EmailInput ref={field} size="lg" label="Tell me if a place comes free" autoComplete="email" value={email} onValueChange={setEmail} error={error ?? undefined} className="min-w-[15rem] flex-1" />
              <Button type="submit" size="lg" loading={busy} className="mt-[26px]">
                Put me on it
              </Button>
            </form>
          )}
        </div>
      </Fold>
    </li>
  );
}

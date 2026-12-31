"use client";
/** @registry name="template-sea-bath" type="block" title="Sea Bath" description="A sauna on a harbour wall that sells its sessions by the tide: the headline and the stair stand in the same sea." */

/**
 * SeaBathTemplate: the sea is the timetable. Every session is a column of water as high as the tide will be, with a number:
 * the steps it covers. Choose one and the headline and the stair beside it flood or drain to that height. Then the order,
 * a pay button that prints the receipt, and a booking that can move with the tide or be given up.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { cn, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import type { CardInputDetails } from "@/components/ui/some-uiux/card-input/card-input";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { FoggedPane } from "@/components/ui/some-uiux/fogged-pane/fogged-pane";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SharedLineStats } from "@/components/ui/some-uiux/shared-line-stats/shared-line-stats";
import { WaterlineHeadline } from "@/components/ui/some-uiux/waterline-headline/waterline-headline";
import { BookingDesk, DISPLAY, H2, LINK, type Details, type Request } from "./booking";
import { LogBook } from "./log-book";
import { ELEVEN, demoTaken, type Bath, type Booking, type LogEntry, type Taken } from "./sea-bath-data";
import { addDays, clockAt, closedOn, dayText, daysFrom, firstFor, instant, levelOf, nearDay, nearestFor, orderLines, places, sessionsOn, steps, termsOf, tideAt, totalOf, turns, upper, weekdayOf, wetSteps, wetText, whyNot, withoutMine, word, type Not, type Session } from "./sea-bath-utils";
import { StepsArt } from "./steps-art";
import { DayStrip, LONG, TideColumns } from "./tide-columns";
import { useFocusAfter } from "./use-focus-after";

export { ELEVEN } from "./sea-bath-data";
export type { Bath, Booking, Taken } from "./sea-bath-data";
export type { Request as BookingRequest } from "./booking";

export interface SeaBathTemplateProps {
  /** Everything on the page, the tide included. Default: a made-up bath with eleven steps in the west of Scotland. */
  bath?: Bath;
  /** Places that are gone, for a list of days, the visitor's own included. Read again after every change. Reject to show a retry. Default: a made-up book. */
  getTaken?: (days: string[]) => Promise<Taken[]>;
  /** Takes the money, books, and returns the number of the booking. Reject with an Error to refuse and show its message. */
  onBook?: (request: Request, card: CardInputDetails) => Promise<string>;
  /** Another session for the same people. A rejection leaves the old one standing. */
  onMove?: (booking: Booking, to: { day: string; time: string }) => Promise<void>;
  /** Gives it up; `back` goes back to the card. */
  onCancel?: (booking: Booking, back: number) => Promise<void>;
  /** A line in the book by the door. Reject to keep what was typed. */
  onWrite?: (entry: LogEntry) => Promise<void>;
  /** Opens on a booking that exists, as from the link in the mail. */
  defaultBooking?: Booking;
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* A clear winter morning over green water, with the orange of a swimmer's float; at night the same harbour under lamps. */
const LIGHT: PaletteVars = {
  "--background": "#f7faf9",
  "--foreground": "#06262b",
  "--card": "#ffffff",
  "--card-foreground": "#06262b",
  "--popover": "#ffffff",
  "--popover-foreground": "#06262b",
  "--muted": "#e2ebe9",
  "--muted-foreground": "#46646a",
  "--border": "rgb(6 38 43 / 0.18)",
  "--input": "rgb(6 38 43 / 0.38)",
  "--secondary": "#dfe9e7",
  "--secondary-foreground": "#06262b",
  "--accent": "#e2ebe9",
  "--accent-foreground": "#06262b",
  "--primary": "#ff5a1f",
  "--primary-foreground": "#1d0a02",
  "--destructive": "#a81d1d",
  "--ring": "#06262b",
  "--chart-1": "#0a6e70",
  "--ink": "#06262b",
  "--on-ink": "#f7faf9",
  "--water": "#0a6e70",
  "--sea": "color-mix(in srgb, var(--water) 42%, var(--background))",
  "--sea-soft": "#12424a",
  "--sea-lift": "rgb(255 255 255 / 0.34)",
  "--sea-line": "rgb(6 38 43 / 0.22)",
  "--air": "#eef6f4",
  "--air-dusk": "#ffd3b8",
  "--air-night": "#143a49",
  "--tick": "#06262b",
  "--tick-night": "#cfe6e6",
  "--deep": "#0a6468",
  "--deep-night": "#05292f",
  "--crest": "rgb(255 255 255 / 0.75)",
  "--float": "#ff5a1f",
  "--float-top": "#ffa37d",
  "--stone": "#cdd6d3",
  "--stone-top": "#fdfefe",
  "--stone-joint": "rgb(6 38 43 / 0.2)",
  "--stone-ink": "#34494e",
  "--skin": "#b06f4e",
  "--suit": "#06262b",
  "--heat": "#ff8f61",
  "--on-heat": "#2a0d02",
  "--bed": "#06262b",
  "--on-bed": "#dcebe8",
};
const DARK: PaletteVars = {
  "--background": "#07171b",
  "--foreground": "#e4f1ee",
  "--card": "#0f252a",
  "--card-foreground": "#e4f1ee",
  "--popover": "#132d33",
  "--popover-foreground": "#e4f1ee",
  "--muted": "#122a30",
  "--muted-foreground": "#9dbbbb",
  "--border": "rgb(228 241 238 / 0.18)",
  "--input": "rgb(228 241 238 / 0.36)",
  "--secondary": "#19363c",
  "--secondary-foreground": "#e4f1ee",
  "--accent": "#19363c",
  "--accent-foreground": "#e4f1ee",
  "--primary": "#ff7a45",
  "--primary-foreground": "#1d0a02",
  "--destructive": "#ff9d90",
  "--ring": "#e4f1ee",
  "--chart-1": "#4fc4bd",
  "--ink": "#e4f1ee",
  "--on-ink": "#07171b",
  "--water": "#1d8f8d",
  "--sea": "color-mix(in srgb, var(--water) 42%, var(--background))",
  "--sea-soft": "#b9d6d5",
  "--sea-lift": "rgb(228 241 238 / 0.12)",
  "--sea-line": "rgb(228 241 238 / 0.2)",
  "--air": "#a9c8c8",
  "--air-dusk": "#b9826a",
  "--air-night": "#0b2229",
  "--tick": "#07171b",
  "--tick-night": "#9dbbbb",
  "--deep": "#07545a",
  "--deep-night": "#1b7f80",
  "--crest": "rgb(228 241 238 / 0.6)",
  "--float": "#ff7a45",
  "--float-top": "#ffb596",
  "--stone": "#24383c",
  "--stone-top": "#8fa9a9",
  "--stone-joint": "rgb(0 0 0 / 0.35)",
  "--stone-ink": "#a5bdbd",
  "--skin": "#c98a68",
  "--suit": "#2f6f78",
  "--heat": "#5a1f0c",
  "--on-heat": "#ffe6da",
  "--bed": "#030b0d",
  "--on-bed": "#c9dedb",
};
const CSS = `${paletteCss("sea-bath", LIGHT, DARK)}
@keyframes su-bath-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
.su-bath-in{animation:su-bath-in 260ms cubic-bezier(.2,.85,.3,1) both}
@media (prefers-reduced-motion:reduce){.su-bath-in{animation:none}}`;

const WRAP = "mx-auto w-full max-w-[82rem] px-5 @min-[44rem]/bath:px-10";
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const REFUSED = "4000000000000002";
/** Something to look at in the mist: a wave under three steps, as a finger would draw it. */
const DOODLE = { width: 240, height: 120, path: "M18 18 L62 18 L62 44 L106 44 L106 70 L150 70 L150 92 M96 104 C108 90 120 90 130 102 C140 114 152 114 162 102 C172 90 184 90 194 102 C204 114 214 114 224 102 M196 26 C206 26 212 34 212 42 C212 52 204 58 196 58 C186 58 180 50 180 42 C180 32 188 26 196 26" };

function useClock(fixed?: Date): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (fixed) return;
    const read = () => setNow(Date.now());
    const first = requestAnimationFrame(read);
    const every = setInterval(read, 30_000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(every);
    };
  }, [fixed]);
  return fixed ? fixed.getTime() : now;
}

export function SeaBathTemplate({ bath = ELEVEN, getTaken, onBook, onMove, onCancel, onWrite, defaultBooking, now: fixedNow, theme = "auto", className }: SeaBathTemplateProps) {
  const now = useClock(fixedNow);
  const today = now === null ? null : clockAt(bath.timeZone, now).day;
  const root = useRef<HTMLDivElement>(null);
  const deskTitle = useRef<HTMLHeadingElement>(null);
  const partyId = useId();
  const focusSoon = useFocusAfter();
  const money = useMemo(() => {
    const f = new Intl.NumberFormat(bath.locale, { style: "currency", currency: bath.currency, currencyDisplay: "narrowSymbol" });
    const digits = f.resolvedOptions().maximumFractionDigits ?? 2;
    // "£28" in a sentence, "£28.00" in a sum.
    const round = new Intl.NumberFormat(bath.locale, { style: "currency", currency: bath.currency, currencyDisplay: "narrowSymbol", minimumFractionDigits: 0, maximumFractionDigits: 0 });
    return (n: number, sum?: boolean) => (!sum && n % 10 ** digits === 0 ? round : f).format(n / 10 ** digits);
  }, [bath.locale, bath.currency]);
  const go = useCallback((id: string) => requestAnimationFrame(() => root.current?.querySelector(`#${id}`)?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })), []);

  /* ── The book ── */
  const [booking, setBooking] = useState<Booking | null>(defaultBooking ?? null);
  // Given up or over, it says so further down, and the page is free for the next one.
  const standing = booking && !booking.cancelled && (now === null || termsOf(bath, booking, now).phase !== "over") ? booking : null;
  const [round, setRound] = useState(0);
  const [turn, setTurn] = useState(0);
  const [read, setRead] = useState<{ status: "loading" | "error" | "ready"; taken: Taken[] }>({ status: "loading", taken: [] });
  // Trying again keeps the message and its button, so that focus stays on it until there is an answer.
  const [retrying, setAgain] = useState(false);
  const ask = useRef<(days: string[]) => Promise<Taken[]>>(null);
  useLayoutEffect(() => {
    // The made-up book has the visitor's own places in it too, as a real one would.
    const own = standing ? [{ day: standing.day, time: standing.time, places: standing.people }] : [];
    ask.current = getTaken ?? ((days) => pause(400).then(() => [...demoTaken(bath, days), ...own]));
  });
  useEffect(() => {
    if (!today) return;
    let stale = false;
    const days = daysFrom(bath, today);
    ask.current!(days).then(
      (taken) => {
        if (stale) return;
        setRead({ status: "ready", taken });
        setAgain(false);
      },
      () => {
        if (stale) return;
        // A book that was read once is worth more than an error; a booking is checked again anyway.
        setRead((r) => (r.status === "ready" ? r : { status: "error", taken: [] }));
        setAgain(false);
      },
    );
    return () => {
      stale = true;
    };
  }, [today, turn, bath]);
  const known = read.status === "ready";

  /* ── What the visitor wants ── */
  const [people, setPeople] = useState(defaultBooking?.people ?? 2);
  const [first, setFirst] = useState(defaultBooking?.first ?? false);
  const [dayPick, setDay] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>({ name: "", email: "", extras: {} });
  const [calm, setCalm] = useState(false);
  const mine = standing ? `${standing.day}T${standing.time}` : undefined;

  const days = useMemo(() => (today ? daysFrom(bath, today) : []), [bath, today]);
  // Somebody's own places are free for them.
  const all = useMemo(() => {
    const taken = withoutMine(read.taken, standing);
    return days.flatMap((d) => sessionsOn(bath, d, taken));
  }, [bath, days, read.taken, standing]);
  // Who has booked is who moves, whatever the page was told before or while they paid.
  const party = useMemo(() => (standing ? { people: standing.people, first: standing.first } : { people, first }), [standing, people, first]);
  const why = useCallback((s: Session): Not | null => whyNot(s, party, now ?? 0), [party, now]);
  const usual = useMemo(() => (now === null || read.status === "loading" ? undefined : firstFor(all, party, now)), [all, party, now, read.status]);

  const wanted = all.find((s) => s.id === (pick ?? mine));
  // A session that went, or that no longer suits, is not kept: the page says so and shows what does.
  const chosen = wanted && (wanted.id === mine || !why(wanted)) ? wanted : !pick && !dayPick ? (usual ?? null) : null;
  // After midnight the day that was chosen may be behind us.
  const day = (dayPick && today && dayPick >= today ? dayPick : null) ?? chosen?.day ?? wanted?.day ?? usual?.day ?? today;
  const shown = all.filter((s) => s.day === day);
  const onDay = chosen?.day === day ? chosen : null;
  // Chosen, and then more people came, or a first time, or it went: the page says which, and why not.
  const lost = !onDay && wanted?.day === day ? wanted : null;
  const near = now !== null && known && !onDay && day ? nearestFor(all, party, now, lost?.start ?? instant(bath.timeZone, day, "12:00")) : undefined;
  // With nothing chosen the sea stands as it will at noon.
  const noon = day ? tideAt(bath.tide, instant(bath.timeZone, day, "12:00")) : null;
  const level = (onDay ?? lost)?.level ?? (noon === null ? 0.45 : levelOf(bath, noon));
  const wet = (onDay ?? lost)?.wet ?? (noon === null ? Math.round(level * bath.steps.count) : wetSteps(bath, noon));

  const goneText = useCallback(
    (d: string) => {
      const those = all.filter((s) => s.day === d);
      if (!those.length) return "Shut";
      const not = new Set(those.map((s) => (s.id === mine ? null : why(s))));
      if (not.has(null)) return null;
      if (not.size > 1) not.delete("past");
      if (not.has("few")) not.delete("full");
      const [only] = not;
      return not.size > 1 ? "None" : only === "past" ? "Over" : only === "full" ? "Full" : only === "few" ? "No room" : only === "shut" ? (those.every((s) => s.wet === 0) ? "No sea" : "Shut") : "Deep";
    },
    [all, mine, why],
  );
  const chooseDay = (d: string) => {
    setDay(d);
    // The same hour on another day, if it can be had; else the first that can.
    const those = all.filter((s) => s.day === d && (s.id === mine || !why(s)));
    setPick((those.find((s) => s.time === onDay?.time) ?? those[0])?.id ?? null);
  };
  const take = (s: Session) => {
    setDay(s.day);
    setPick(s.id);
  };
  const waterOn = (day: string) => {
    const list = turns(bath.tide, instant(bath.timeZone, day, "00:00"), instant(bath.timeZone, addDays(day, 1), "00:00"));
    const say = (high: boolean) => list.filter((t) => t.high === high).map((t) => clockAt(bath.timeZone, t.at).time).join(" and ");
    return [say(true) && `High water ${say(true)}`, say(false) && `low water ${say(false)}`].filter(Boolean).join(", ");
  };
  const water = day ? waterOn(day) : "";

  // The form above the pay button makes room for a few lines: on a phone the receipt would jump away while it prints.
  const paper = useRef<number | null>(null);
  useLayoutEffect(() => {
    const was = paper.current;
    paper.current = null;
    const el = root.current?.querySelector('[data-slot="receipt-printer"]');
    if (was === null || !el) return;
    let box = el.parentElement;
    while (box && !(/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
    (box ?? document.scrollingElement)?.scrollBy({ top: el.getBoundingClientRect().top - was, behavior: "instant" });
  }, [booking]);

  const pay = async (r: Request, card: CardInputDetails) => {
    let reference: string;
    if (onBook) reference = await onBook(r, card);
    else {
      await pause(1000);
      if (card.digits === REFUSED) throw new Error("Your bank said no to this card. Nothing was taken, and the places are still free.");
      reference = `ES-${String((Math.imul(r.day.length * 7 + Number(r.day.slice(8)) * 31 + Number(r.time.slice(0, 2)) * 97 + r.email.length * 13, 2654435761) >>> 12) % 10000).padStart(4, "0")}`;
    }
    paper.current = root.current?.querySelector('[data-slot="receipt-printer"]')?.getBoundingClientRect().top ?? null;
    setBooking({ ...r, reference });
    setPick(null);
    setTurn((n) => n + 1);
  };
  const move = async (to: Session) => {
    if (!booking) return;
    if (onMove) await onMove(booking, { day: to.day, time: to.time });
    else await pause(700);
    setBooking({ ...booking, day: to.day, time: to.time });
    setDay(to.day);
    setPick(null);
    setTurn((n) => n + 1);
  };
  const cancelled = useRef(0);
  const cancel = async (back: number) => {
    if (!booking) return;
    if (onCancel) await onCancel(booking, back);
    else await pause(800);
    cancelled.current = back;
  };
  const again = () => {
    setBooking(null);
    setPick(null);
    setDay(null);
    setRound((n) => n + 1);
    go("tide");
    focusSoon(() => root.current?.querySelector<HTMLElement>("#tide-title"));
  };

  const price = totalOf(orderLines(bath, { people, extras: details.extras }));
  const longest = Math.max(...bath.headline.map((l) => l.length));
  const n = bath.headline.length;
  const coldest = bath.year.water.indexOf(Math.min(...bath.year.water));
  const warmest = bath.year.water.indexOf(Math.max(...bath.year.water));
  const degrees = (t: number) => new Intl.NumberFormat(bath.locale, { style: "unit", unit: "celsius", maximumFractionDigits: 1 }).format(t);
  const closed = !day ? undefined : (closedOn(bath, day)?.why ?? (bath.times[weekdayOf(day)]?.length ? undefined : `No sessions on ${dayText(day, bath.locale)}.`));
  const noSea = shown.length > 0 && shown.every((s) => ["past", "shut"].includes(why(s) ?? "")) ? shown.find((s) => why(s) === "shut")?.state.shut : undefined;
  const youHave = standing && now !== null && onDay?.id !== mine ? termsOf(bath, standing, now) : null;
  const todayText = today ? dayText(today, bath.locale, { weekday: "short", day: "numeric", month: "short" }) : "Today";

  return (
    <div ref={root} data-palette="sea-bath" data-theme={theme === "auto" ? undefined : theme} className={cn("@container/bath min-h-full overflow-x-clip bg-background [overflow-anchor:none] text-foreground [--display:var(--su-display,'Gill_Sans','Gill_Sans_Nova','Gill_Sans_MT',Cabin,ui-sans-serif,system-ui,sans-serif)]", theme === "dark" && "dark", className)}>
      <MotionStyle />
      <style>{CSS}</style>
      <header className={cn(WRAP, "relative z-10 flex h-[4.5rem] items-center justify-between gap-6 text-[15.5px]")}>
        <a href="#top" onClick={(e) => (e.preventDefault(), go("top"))} className={cn(DISPLAY, "min-w-0 truncate rounded-sm text-[21px] outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring")}>
          {bath.name}
        </a>
        <nav aria-label="Page" className="flex flex-none items-center gap-5 whitespace-nowrap @min-[44rem]/bath:gap-7">
          {[
            ["sauna", "The sauna"],
            ["year", "The water"],
            ["find", "Find us"],
          ].map(([id, label], i) => (
            <a key={id} href={`#${id}`} onClick={(e) => (e.preventDefault(), go(id!))} className={cn("rounded-sm outline-offset-4 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring", i === 1 ? "hidden @min-[44rem]/bath:block" : i === 0 && "hidden @min-[22rem]/bath:block")}>
              {label}
            </a>
          ))}
        </nav>
      </header>

      <main id="top">
        <WaterlineHeadline
          as="h1"
          title={bath.headline.map((line, i) => (
            <span key={i} className="block whitespace-nowrap">
              {line}{" "}
            </span>
          ))}
          level={level}
          paused={calm}
          color="var(--water)"
          strength={0.42}
          className="-mt-[4.5rem] pt-[7.5rem] [--run:calc(var(--r)*0.85)] [--pad:2.5rem] [--tail:3rem] @min-[44rem]/bath:[--pad:5rem] @min-[44rem]/bath:[--tail:9rem] @min-[78rem]/bath:[--run:calc(var(--r)*1.3)] @min-[44rem]/bath:pt-[8.5rem]"
          titleClassName={cn(DISPLAY, WRAP, "text-[length:var(--fs)] leading-[0.95] tracking-[-0.03em] text-wrap")}
          style={
            {
              "--fs": `min(8.25rem, calc((100cqw - var(--pad)) / ${(longest * 0.66).toFixed(2)}))`,
              "--r": `calc(var(--fs) * ${((0.95 * (n - 1) + 0.8) / bath.steps.count).toFixed(4)})`,
              "--quay": "max(1.25rem, calc((100cqw - 82rem) / 2 + 2.5rem))",
            } as CSSProperties
          }
        >
          {/* From the top of the capitals to the foot of the last line, where the headline's own level begins and ends. */}
          <div className="absolute inset-x-0 top-[calc(7.5rem+var(--fs)*0.08)] -z-20 @min-[44rem]/bath:top-[calc(8.5rem+var(--fs)*0.08)]" style={{ height: `calc(var(--r) * ${bath.steps.count})` }}>
            <StepsArt count={bath.steps.count} rise={bath.steps.rise} wet={wet} />
          </div>
          <div className={cn(WRAP, "flex flex-wrap items-end justify-between gap-x-10 gap-y-2 pt-7 pb-9 @min-[44rem]/bath:pt-8 @min-[44rem]/bath:pb-14")}>
            <p className="max-w-[31rem] text-[18px] leading-relaxed text-pretty @min-[44rem]/bath:text-[20px]">{bath.lead}</p>
            {/* Only while there is water that moves: not without WebGL2, not under reduced motion. */}
            <button type="button" onClick={() => setCalm((c) => !c)} className={cn(LINK, "invisible ms-auto py-1 text-[14px] font-normal text-(--sea-soft) motion-reduce:hidden print:hidden [[data-su-waterline][data-state=water]_&]:visible")}>
              {calm ? "Let the water move" : "Hold the water still"}
            </button>
          </div>
        </WaterlineHeadline>

        <section id="tide" aria-labelledby="tide-title" className="scroll-mt-10 bg-(--sea) pb-14 [--border:var(--sea-line)] [--muted-foreground:var(--sea-soft)] @min-[44rem]/bath:pb-20">
          <div className={WRAP}>
            <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
              <div>
                <h2 id="tide-title" tabIndex={-1} className={cn(H2, "outline-none")}>
                  Pick your water
                </h2>
                <p className="mt-2 max-w-[46ch] text-[16.5px] leading-relaxed">The number under a session is how many of the {word(bath.steps.count)} steps are under water then.</p>
              </div>
              {!mine && (
                <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
                  <div className="flex items-center gap-3 text-[16px]">
                    <label htmlFor={partyId}>How many of you?</label>
                    <NumberField id={partyId} size="lg" min={1} max={bath.session.places} locale={bath.locale} value={people} onValueChange={(v) => setPeople(v ?? 1)} className="w-[7.5rem] bg-background" />
                  </div>
                  <Checkbox size="md" checked={first} onChange={(e) => setFirst(e.target.checked)} label={<span className="text-[16px]">Somebody’s first time</span>} />
                </div>
              )}
            </div>

            <div className="mt-7">
              <DayStrip bath={bath} days={days} value={day} onValueChange={chooseDay} gone={goneText} />
            </div>
            <div className="mt-4">
              {closed ? (
                <p className="grid h-[17.5rem] place-content-center rounded-[min(7px,calc(var(--radius,1rem)*99))] px-6 text-center text-[19px] text-balance shadow-[inset_0_0_0_1px_var(--sea-line)] @min-[44rem]/bath:h-[21.75rem]">{closed}</p>
              ) : (
                <TideColumns bath={bath} sessions={shown} value={onDay?.id ?? null} onValueChange={(id) => (setDay(day), setPick(id))} why={why} known={known} mine={mine} />
              )}
            </div>
            <p className="mt-3 min-h-6 text-[14.5px] text-pretty text-(--sea-soft) tabular-nums">{water && `${water}. Worked out ahead: wind and weather move it.`}</p>

            <div className="mt-8 grid items-end gap-x-14 gap-y-6 border-t border-border pt-7 @min-[60rem]/bath:grid-cols-[minmax(0,1fr)_auto]">
              <div aria-live="polite" className="min-h-[15rem] min-w-0 @min-[44rem]/bath:min-h-[8.5rem]">
                {read.status === "error" ? (
                  <>
                    <p className={cn(DISPLAY, "text-[26px] leading-tight @min-[44rem]/bath:text-[32px]")}>The tide we know. The book won’t open.</p>
                    <p className="mt-2 max-w-[60ch] text-[17px] leading-relaxed">
                      We can’t see which places are free just now. Try again{bath.contact.phone ? `, or ring ${bath.contact.phone}` : ""}.
                    </p>
                  </>
                ) : onDay ? (
                  <>
                    <p className={cn(DISPLAY, "text-[26px] leading-tight @min-[44rem]/bath:text-[32px]")}>
                      {dayText(onDay.day, bath.locale)}, {onDay.time}: {onDay.state.name.charAt(0).toLowerCase() + onDay.state.name.slice(1)}
                    </p>
                    <p className="mt-2 max-w-[62ch] text-[17px] leading-relaxed">
                      {wetText(onDay)} {onDay.state.text}
                      {onDay.light === "night" && bath.dark ? ` ${bath.dark}` : ""}
                      {standing && today && youHave?.phase === "before" ? ` You have ${nearDay(standing.day, today, bath.locale)} at ${standing.time}${youHave.move ? ", and can move it here" : "; it’s too late to move it"}.` : ""}
                    </p>
                  </>
                ) : known && now !== null ? (
                  <>
                    <p className={cn(DISPLAY, "text-[26px] leading-tight @min-[44rem]/bath:text-[32px]")}>{closed ? "Another day, then." : (noSea ?? (lost ? `${lost.time} ${LONG[why(lost) ?? "past"]}.` : `Nothing left here for ${people === 1 ? "you" : people === 2 ? "the two of you" : `all ${word(people)} of you`}${first ? ", with a first time" : ""}.`))}</p>
                    <p className="mt-2 max-w-[60ch] text-[17px] leading-relaxed">{near ? `The nearest one that suits is on ${dayText(near.day, bath.locale)} at ${near.time}, with ${steps(near.wet)} under water.` : `There’s nothing in the next ${word(bath.ahead)} days.${all.some((s) => why(s) === "few") ? " Fewer of you would fit." : ""}`}</p>
                  </>
                ) : (
                  <p className="text-[17px]">Looking in the book…</p>
                )}
              </div>
              {read.status === "error" ? (
                <Button
                  size="lg"
                  loading={retrying}
                  onClick={() => {
                    setAgain(true);
                    setTurn((k) => k + 1);
                  }}
                  className="h-12! px-6! text-[16px]!"
                >
                  Open the book again
                </Button>
              ) : onDay || !near ? (
                <Button
                  size="lg"
                  disabled={!onDay || !known}
                  onClick={() => {
                    if (booking && !standing && onDay) {
                      take(onDay);
                      setBooking(null);
                      setRound((n) => n + 1);
                    }
                    go("book");
                    focusSoon(() => deskTitle.current);
                  }}
                  className="h-12! px-6! text-[16px]!"
                >
                  {mine ? "Your booking" : `Take ${places(people)}, ${money(price)}`}
                </Button>
              ) : (
                <Button size="lg" onClick={() => take(near)} className="h-12! px-6! text-[16px]!">
                  Show me {today && nearDay(near.day, today, bath.locale)} at {near.time}
                </Button>
              )}
            </div>
          </div>
        </section>

        <section id="book" className="py-16 @min-[44rem]/bath:py-24">
          <div className={WRAP}>
            <BookingDesk
              key={round}
              bath={bath}
              session={known || mine ? onDay : null}
              people={people}
              first={first}
              details={details}
              onDetails={setDetails}
              booking={booking}
              opened={round === 0 && !!defaultBooking}
              now={now ?? 0}
              money={money}
              title={deskTitle}
              onPay={async (r, card) => {
                await pay(r, card);
                setDay(r.day);
                // The form is gone, and with it the field somebody may have gone back to while they waited.
                focusSoon(() => (document.activeElement === document.body ? deskTitle.current : null));
              }}
              onMove={move}
              onCancel={cancel}
              onCancelled={() => {
                setBooking((b) => b && { ...b, cancelled: { back: cancelled.current } });
                setTurn((k) => k + 1);
                go("book");
                focusSoon(() => deskTitle.current);
              }}
              onAgain={again}
              onLook={() => {
                go("tide");
                focusSoon(() => root.current?.querySelector<HTMLElement>("#tide-title"));
              }}
            />
          </div>
        </section>

        <section id="sauna" aria-labelledby="sauna-title" className="bg-(--heat) py-16 text-(--on-heat) [--border:color-mix(in_srgb,var(--on-heat)_28%,transparent)] [--foreground:var(--on-heat)] [--muted-foreground:var(--on-heat)] [--ring:var(--on-heat)] @min-[44rem]/bath:py-24">
          <div className={WRAP}>
            <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-10 @min-[60rem]/bath:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              {bath.sauna.photo && (
                <FoggedPane label="The harbour from the sauna window" doodle={DOODLE} brush={24} clearLabel="Wipe the window" fogLabel="Let it steam up" panelClassName="rounded-[min(10px,calc(var(--radius,1rem)*99))]" footer={<p className="text-[14px]">{bath.sauna.photo.caption}</p>}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={bath.sauna.photo.src} alt={bath.sauna.photo.alt} width={1200} height={800} loading="lazy" className="aspect-[3/2] w-full object-cover" />
                </FoggedPane>
              )}
              <div className={cn("min-w-0", !bath.sauna.photo && "@min-[60rem]/bath:col-span-2")}>
                <h2 id="sauna-title" className={H2}>
                  {bath.sauna.title}
                </h2>
                <p className="mt-4 max-w-[50ch] text-[18px] leading-relaxed">{bath.sauna.text}</p>
                <dl className="mt-7 flex flex-wrap gap-x-9 gap-y-4">
                  {bath.sauna.facts.map((f) => (
                    <div key={f.label}>
                      <dt className="text-[14.5px]">{f.label}</dt>
                      <dd className={cn(DISPLAY, "text-[30px] leading-tight")}>{f.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <h3 className={cn(DISPLAY, "mt-16 text-[26px] leading-tight @min-[44rem]/bath:mt-20 @min-[44rem]/bath:text-[32px]")}>{upper(word(bath.session.minutes))} minutes, from the door to your boots</h3>
            <ol className="mt-6 grid gap-4 @min-[60rem]/bath:flex @min-[60rem]/bath:gap-1.5">
              {bath.rounds.map((r, i) => (
                <li key={i} className="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 @min-[60rem]/bath:block" style={{ flex: `${r.minutes + 7} 1 0` }}>
                  <span
                    aria-hidden="true"
                    className={cn("block rounded-[min(4px,calc(var(--radius,1rem)*99))] @min-[60rem]/bath:h-4!", r.kind === "heat" ? "bg-(--on-heat)" : r.kind === "sea" ? "bg-[#0a6468] dark:bg-[#3fb3ae]" : "shadow-[inset_0_0_0_1.5px_var(--on-heat)]")}
                    style={{ height: `${r.minutes * 4 + 8}px` }}
                  />
                  <div className="@min-[60rem]/bath:mt-3 @min-[60rem]/bath:pe-2">
                    <p className="text-[16.5px] leading-snug font-semibold">
                      {r.name} <span className="font-normal whitespace-nowrap">{r.minutes} min</span>
                    </p>
                    <p className="mt-0.5 text-[15px] leading-snug text-pretty">{r.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="year" aria-labelledby="year-title" className="py-16 @min-[44rem]/bath:py-24">
          <div className={cn(WRAP, "grid grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-10 @min-[60rem]/bath:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]")}>
            <div>
              <h2 id="year-title" className={H2}>
                Yes, it’s cold.
              </h2>
              <p className="mt-4 max-w-[50ch] text-[18px] leading-relaxed">
                {degrees(bath.year.water[coldest]!)} in {bath.year.points[coldest]}, {degrees(bath.year.water[warmest]!)} in {bath.year.points[warmest]}. {bath.year.text}
              </p>
            </div>
            <SharedLineStats
              title="A year at the steps"
              period="Daily means, last year"
              locale={bath.locale}
              points={bath.year.points}
              height={190}
              stats={[
                { id: "water", label: "Water", values: bath.year.water, value: bath.year.water.reduce((a, b) => a + b, 0) / bath.year.water.length, format: { style: "unit", unit: "celsius", minimumFractionDigits: 1, maximumFractionDigits: 1 } },
                { id: "air", label: "Air", values: bath.year.air, value: bath.year.air.reduce((a, b) => a + b, 0) / bath.year.air.length, format: { style: "unit", unit: "celsius", minimumFractionDigits: 1, maximumFractionDigits: 1 }, color: "var(--muted-foreground)" },
                { id: "swimmers", label: "Swimmers", values: bath.year.swimmers, value: Math.round(bath.year.swimmers.reduce((a, b) => a + b, 0) / bath.year.swimmers.length), color: "var(--float)" },
              ]}
            />
          </div>
        </section>

        <section id="log" aria-label="The book by the door" className="pb-16 @min-[44rem]/bath:pb-24">
          <div className={WRAP}>
            <LogBook moods={bath.moods} entries={bath.log} today={todayText} onWrite={onWrite ?? (() => pause(600))} />
          </div>
        </section>
      </main>

      <footer id="find" className="bg-(--bed) py-16 text-(--on-bed) [--border:color-mix(in_srgb,var(--on-bed)_24%,transparent)] [--ring:var(--on-bed)] @min-[44rem]/bath:py-20">
        <div className={WRAP}>
          <h2 className={H2}>Before you come</h2>
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-12 @min-[60rem]/bath:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <dl className="grid content-start gap-x-10 gap-y-7 @min-[44rem]/bath:grid-cols-2">
              {bath.rules.map((r) => (
                <div key={r.title}>
                  <dt className="text-[17px] font-semibold">{r.title}</dt>
                  <dd className="mt-1 text-[16px] leading-relaxed">{r.text}</dd>
                </div>
              ))}
            </dl>
            <div>
              <address className="text-[17px] leading-relaxed not-italic">
                {bath.address}
                <br />
                {bath.contact.phone && (
                  <>
                    <a href={`tel:${bath.contact.phone.replace(/\s/g, "")}`} className={LINK}>
                      {bath.contact.phone}
                    </a>
                    <br />
                  </>
                )}
                <a href={`mailto:${bath.contact.email}`} className={cn(LINK, "wrap-anywhere")}>
                  {bath.contact.email}
                </a>
              </address>
              <dl className="mt-6">
                {bath.ways.map((w) => (
                  <div key={w.how} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-4 border-t border-border py-3 text-[16px] leading-relaxed">
                    <dt className="font-semibold">{w.how}</dt>
                    <dd>{w.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <p className="mt-14 border-t border-border pt-5 text-[14.5px]">
            {bath.name}. {bath.what}.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default SeaBathTemplate;

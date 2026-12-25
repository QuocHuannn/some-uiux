"use client";
/** @registry name="template-charity" type="block" title="Charity" description="A small charity's site where a washing line is the calculator: every piece of laundry on it is one unit of work a gift or a shift pays for." */

/**
 * CharityTemplate: the washing line counts. A gift hangs as many pieces of laundry as it pays for once the card company
 * has had its share, a shift hangs what a shift gets through, and the rota is the same line with bare pegs where people
 * are missing. Every sum comes from `unit.costs` and `gift.fee`, so the picture, the sentence and the receipt agree.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import type { CardInputDetails } from "@/components/ui/some-uiux/card-input/card-input";
import { MoneyInput } from "@/components/ui/some-uiux/money-input/money-input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { CHARITY, demoShifts, type Charity, type Gift, type Monthly, type Shift, type Signup } from "./charity-data";
import { addDays, amountProblem, arrives, buys, chargeToCover, clockIn, dayLabel, freeIn, freeOn, nextStop, paidLate, shiftState, skipMonth, startMonthly, unitCost, type Clock } from "./charity-utils";
import { DISPLAY, GiveForm, Given, H2, H3, MonthlyGift, unitsText } from "./give";
import { Rota } from "./shifts";
import { useFocusAfter } from "./use-focus-after";
import { WashingLine } from "./washing-line";

export { CHARITY } from "./charity-data";

export interface CharityTemplateProps {
  /** Everything on the page. Default: a made-up laundry van in Nova Scotia. */
  charity?: Charity;
  /**
   * Charges the card and returns the receipt number. Reject with an Error to keep the form and show its message. The
   * card fields are a demo: with a real payment provider, put its own fields there and never touch the number.
   */
  onGive?: (gift: Gift, card: CardInputDetails) => Promise<string>;
  /** Changes a monthly gift: a new amount, a skipped month, another card (charged now when a month failed), or a stop. */
  onMonthly?: (next: Monthly, why: "amount" | "skip" | "card" | "stop", card?: CardInputDetails) => Promise<void>;
  /** The rota from an ISO day on. Read again after a sign-up. Reject to show a retry. Default: a made-up one. */
  getShifts?: (from: string) => Promise<Shift[]>;
  /** Takes places on a shift. Reject with an Error when they are gone. */
  onSignup?: (signup: Signup) => Promise<void>;
  onCancel?: (signup: Signup) => Promise<void>;
  /** Opens on a monthly gift that exists, as from the link in an email. */
  defaultMonthly?: Monthly;
  /** What the line shows first. Default "money". */
  defaultWay?: "money" | "time";
  /** The amount chosen first, in minor units. Default the second one offered. */
  defaultAmount?: number;
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* The blue of a box of washing powder, white cotton and whatever is in the bag. At night the yard goes dark and the windows come on. */
const LIGHT: PaletteVars = {
  "--background": "#ffffff",
  "--foreground": "#10173a",
  "--card": "#ffffff",
  "--card-foreground": "#10173a",
  "--popover": "#ffffff",
  "--popover-foreground": "#10173a",
  "--muted": "#e8ecf8",
  "--muted-foreground": "#4d5678",
  "--border": "rgb(16 23 58 / 0.16)",
  "--input": "rgb(16 23 58 / 0.28)",
  "--secondary": "#e8ecf8",
  "--secondary-foreground": "#10173a",
  "--accent": "#e8ecf8",
  "--accent-foreground": "#10173a",
  "--primary": "#1b3fd0",
  "--primary-foreground": "#ffffff",
  "--destructive": "#b3201a",
  "--ring": "#1b3fd0",
  "--alarm": "#b3201a",
  "--fine": "#17693f",
  "--yard": "#1f49de",
  "--yard-ink": "#ffffff",
  "--roofs": "#1839b8",
  "--roofs-near": "#132e98",
  "--window": "#2f59ea",
  "--cord": "#ffffff",
  "--cord-quiet": "#10173a",
  "--peg": "#f2cf8d",
  "--sheet": "#d5f3e2",
  "--sheet-muted": "#365648",
  "--rule": "rgb(16 23 58 / 0.24)",
  "--taken": "#8fa6bd",
  "--taken-trim": "#c3d3e0",
  "--mine": "#e4502f",
  "--mine-trim": "#ffe3d4",
};
const DARK: PaletteVars = {
  "--background": "#0a0e20",
  "--foreground": "#eaeefc",
  "--card": "#141a35",
  "--card-foreground": "#eaeefc",
  "--popover": "#1a2142",
  "--popover-foreground": "#eaeefc",
  "--muted": "#1f2749",
  "--muted-foreground": "#a7b1d4",
  "--border": "rgb(234 238 252 / 0.17)",
  "--input": "rgb(234 238 252 / 0.28)",
  "--secondary": "#1f2749",
  "--secondary-foreground": "#eaeefc",
  "--accent": "#1f2749",
  "--accent-foreground": "#eaeefc",
  "--primary": "#ffd45e",
  "--primary-foreground": "#1b1503",
  "--destructive": "#ff9b8e",
  "--ring": "#ffd45e",
  "--alarm": "#ff9b8e",
  "--fine": "#8fe0b4",
  "--yard": "#101c56",
  "--yard-ink": "#f3f5ff",
  "--roofs": "#0c1543",
  "--roofs-near": "#080e30",
  "--window": "#ffd45e",
  "--cord": "#9fb0ea",
  "--cord-quiet": "#9fb0ea",
  "--peg": "#d9b26a",
  "--sheet": "#0f2a27",
  "--sheet-muted": "#a3c4b8",
  "--rule": "rgb(234 238 252 / 0.2)",
  "--taken": "#46607a",
  "--taken-trim": "#6c88a3",
  "--mine": "#ff7a57",
  "--mine-trim": "#5a1c0c",
};
const CSS = `${paletteCss("line", LIGHT, DARK)}
@keyframes su-line-drop{0%{transform:translateY(-26px) rotate(-7deg);opacity:0}60%{transform:translateY(3px) rotate(3deg);opacity:1}100%{transform:none}}
@keyframes su-line-sway{0%,100%{transform:rotate(-1.8deg) skewX(-1.2deg)}50%{transform:rotate(2deg) skewX(1.6deg)}}
.su-line-spot{transition:transform 420ms cubic-bezier(.3,.8,.4,1)}
.su-line-drop{animation:su-line-drop 440ms cubic-bezier(.3,.8,.4,1) both}
.su-line-sway{animation:su-line-sway 4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.su-line-spot{transition:none}.su-line-drop,.su-line-sway{animation:none}}`;

const WRAP = "mx-auto max-w-[84rem] px-5 @min-[44rem]/line:px-10";
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const REFUSED = "4000000000000002";

/** The demo's bank: one card is refused, every other valid one is charged. */
async function demoCharge(card: CardInputDetails) {
  await pause(1100);
  if (card.digits === REFUSED) throw new Error("Your bank said no to this card. Nothing has been taken. Try another card, or ring the number on the back of it.");
}

function useClock(zone: string, fixed?: Date): Clock | null {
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
  const at = fixed ?? now;
  return useMemo(() => (at ? clockIn(zone, at) : null), [at, zone]);
}

/** Back gardens: two rows of roofs behind the line, with a window lit here and there. */
function Yard() {
  const house = (x: number, w: number, h: number, y: number) => `M${x} ${y}V${y - h}l${w / 2}-${w * 0.3} ${w / 2} ${w * 0.3}V${y}Z`;
  return (
    <svg viewBox="0 0 1600 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="absolute inset-0 size-full">
      <path d={Array.from({ length: 15 }, (_, i) => house(-30 + i * 112, 112, 74 + ((i * 37) % 48), 330)).join("")} fill="var(--roofs)" />
      <path d={Array.from({ length: 11 }, (_, i) => house(-70 + i * 160, 150, 26 + ((i * 53) % 34), 330)).join("")} fill="var(--roofs-near)" />
      {Array.from({ length: 13 }, (_, i) => (i % 3 === 1 ? null : <path key={i} d={`M${22 + i * 112} ${266 - ((i * 37) % 48)}h16v20h-16Z`} fill="var(--window)" opacity=".85" />))}
    </svg>
  );
}

export function CharityTemplate({ charity: c = CHARITY, onGive, onMonthly, getShifts, onSignup, onCancel, defaultMonthly, defaultWay = "money", defaultAmount, now: fixedNow, theme = "auto", className }: CharityTemplateProps) {
  const now = useClock(c.timeZone, fixedNow);
  const today = now?.day ?? null;
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const amountBox = useRef<HTMLDivElement>(null);
  const money = useMemo(() => {
    const full = new Intl.NumberFormat(c.locale, { style: "currency", currency: c.currency, currencyDisplay: "narrowSymbol" });
    const whole = new Intl.NumberFormat(c.locale, { style: "currency", currency: c.currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
    return (minor: number) => (minor % 100 ? full : whole).format(minor / 100);
  }, [c.locale, c.currency]);

  /* ── The gift ── */
  const [way, setWay] = useState(defaultWay);
  const [often, setOften] = useState<"once" | "monthly">("once");
  const [amount, setAmount] = useState<number | null>(defaultAmount ?? c.gift.once[1]?.amount ?? c.gift.min);
  const [asked, setAsked] = useState(false);
  const [cover, setCover] = useState(false);
  const [given, setGiven] = useState<{ gift: Gift; reference: string; day: string } | null>(null);
  const [monthly, setMonthly] = useState<Monthly | null>(defaultMonthly ?? null);
  const [extra, setExtra] = useState(false);
  const cost = unitCost(c);
  const problem = amountProblem(amount, c, money);
  const charge = amount && !problem ? (cover ? chargeToCover(amount, c.gift.fee) : amount) : 0;
  const got = arrives(charge, c.gift.fee);
  const bought = buys(got, cost);
  const offers = c.gift[often];
  const offer = offers.find((o) => o.amount === amount);
  const managing = !!monthly && !extra && !given;
  /** What hangs there: the gift just given, else the monthly one that is open, else the amount being chosen. */
  const hung = given ? buys(arrives(given.gift.charge, c.gift.fee), cost) : managing && monthly ? (monthly.failed || monthly.stopped ? { units: 0, rest: monthly.failed ? 1 : 0 } : buys(arrives(monthly.charge, c.gift.fee), cost)) : problem ? { units: 0, rest: 1 } : bought;
  const units = way === "time" ? c.shifts.units : hung.units;
  const partial = way !== "time" && hung.rest > 0;

  const focusSoon = useFocusAfter();
  const go = (id: string) => requestAnimationFrame(() => root.current?.querySelector(`#${id}`)?.scrollIntoView({ block: "start" }));

  const toAmount = () => {
    setWay("money");
    go("amount");
    focusSoon(() => amountBox.current?.querySelector<HTMLElement>("[data-amounts] button"));
  };
  const again = () => {
    setGiven(null);
    toAmount();
  };
  const toMonthly = () => {
    setGiven(null);
    setExtra(false);
    go("give");
    focusSoon(() => title.current);
  };
  /** The demo's receipts are numbered one after another. */
  const receipts = useRef(0);

  const give = async (gift: Gift, card: CardInputDetails) => {
    let reference = `ML-${(Math.imul(gift.charge + ++receipts.current * 97, 2654435761) >>> 16).toString(10).padStart(5, "0")}`;
    if (onGive) reference = await onGive(gift, card);
    else await demoCharge(card);
    const day = today ?? clockIn(c.timeZone, new Date()).day;
    if (gift.often === "monthly") {
      setMonthly(startMonthly(gift, card.digits.slice(-4), reference, day));
      setExtra(false);
    } else setGiven({ gift, reference, day });
    go("give");
    focusSoon(() => title.current);
  };
  const change = async (next: Monthly, why: "amount" | "skip" | "card" | "stop", card?: CardInputDetails) => {
    // Stopping takes effect on the page once its confirmation has closed.
    if (onMonthly) await onMonthly(next, why, card);
    else if (card) await demoCharge(card);
    else await pause(700);
    if (why !== "stop") setMonthly(next);
  };

  /* ── The rota ── */
  const [turn, setTurn] = useState(0);
  const [rota, setRota] = useState<{ status: "loading" | "error" | "ready"; shifts: Shift[] }>({ status: "loading", shifts: [] });
  const [mine, setMine] = useState<Signup[]>([]);
  const ask = useRef(getShifts);
  useLayoutEffect(() => {
    ask.current = getShifts;
  });
  useEffect(() => {
    if (!today) return;
    let stale = false;
    const read = ask.current ?? (async (from: string) => pause(600).then(() => demoShifts(c, from)));
    read(today).then(
      (shifts) => !stale && setRota({ status: "ready", shifts }),
      () => !stale && setRota({ status: "error", shifts: [] }),
    );
    return () => {
      stale = true;
    };
  }, [today, turn, c]);
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  /** The demo's rota has no memory, so places taken on this page are added on top of it. */
  const shifts = useMemo(
    () =>
      getShifts
        ? rota.shifts
        : rota.shifts.map((s) => {
            const m = mine.find((x) => x.shift.id === s.id);
            const p = m && s.places[m.role];
            return m && p ? { ...s, places: { ...s.places, [m.role]: { ...p, taken: Math.min(p.total, p.taken + m.people) } } } : s;
          }),
    [rota.shifts, mine, getShifts],
  );
  const nextShift = shifts.find((s) => shiftState(s, now, c.shifts.closes) === "open");
  const signup = async (s: Signup) => {
    try {
      if (onSignup) await onSignup(s);
      else await pause(800);
      setMine((m) => [...m, s]);
    } finally {
      if (getShifts) reload();
    }
  };
  const cancel = async (s: Signup) => {
    if (onCancel) await onCancel(s);
    else await pause(600);
  };
  const cancelled = (s: Signup) => {
    setMine((m) => m.filter((x) => x.shift.id !== s.shift.id));
    if (getShifts) reload();
  };

  const stop = now ? nextStop(c.help.stops, now) : null;
  const dayName = (weekday: number) => dayLabel(addDays("2026-01-04", weekday), c.locale, { weekday: "long" });
  const inWords = (day: string) => (day === today ? "today" : today && day === addDays(today, 1) ? "tomorrow" : `on ${dayLabel(day, c.locale, { weekday: "long" })}`);
  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
  const raised = c.year.income.reduce((a, x) => a + x.amount, 0);

  return (
    <div
      ref={root}
      data-palette="line"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/line min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,Verdana,'DejaVu_Sans',Geneva,sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style>{CSS}</style>
      <MotionStyle />

      <div className="relative bg-(--yard) text-(--yard-ink) [--ring:#ffffff]">
        <header className={cn(WRAP, "relative z-10 flex flex-wrap items-center gap-x-6 gap-y-3 py-4 text-[15px]")}>
          <p className={cn(DISPLAY, "me-auto text-[21px] leading-none")}>{c.name}</p>
          {/* On a phone the way in for somebody who needs it stands beside the name, with the other links under both. */}
          <nav aria-label="Page" className="contents">
            <div className="order-1 flex w-full gap-x-6 @min-[34rem]/line:order-none @min-[34rem]/line:w-auto">
              <a href="#give" className={link}>
                Give
              </a>
              <a href="#shifts" className={link}>
                Lend a hand
              </a>
              <a href="#costs" className={link}>
                What it costs
              </a>
            </div>
            <a href="#help" className={cn("rounded-[min(4px,calc(var(--radius,1rem)*99))] bg-(--yard-ink) px-3 py-1.5 font-semibold text-(--yard)", focusRing)}>
              {c.help.title}
            </a>
          </nav>
        </header>
      </div>

      <main>
        <div>
          {/* Below two columns the line stays on screen while the amount is chosen, so every press is seen to do something. */}
          <div className="relative z-20 bg-(--yard) text-(--yard-ink) @max-[60rem]/line:[@media(min-height:38rem)]:sticky @max-[60rem]/line:top-0">
            <Yard />
            <WashingLine count={units} partial={partial} fabrics={c.fabrics} more={(n) => `and ${n.toLocaleString(c.locale)} more`} className="relative" />
          </div>
          <section aria-labelledby="line-title" className={cn(WRAP, "grid gap-x-16 gap-y-10 pt-10 pb-16 @min-[60rem]/line:grid-cols-[minmax(0,1fr)_29rem] @min-[60rem]/line:pt-12")}>
            <div className="min-w-0">
              <h1 id="line-title" className={cn(DISPLAY, "max-w-[15ch] text-[36px] leading-[1.06] text-balance @min-[44rem]/line:text-[52px] @min-[76rem]/line:text-[60px]")}>
                {c.headline}
              </h1>
              <p className="mt-6 max-w-[52ch] text-[17px] leading-relaxed">{c.lead}</p>
              {stop && (
                <p className="mt-6 max-w-[52ch] border-t border-border pt-5 text-[15px] leading-relaxed">
                  <strong className="block font-semibold">{stop.here ? `Open now, until ${stop.stop.to}` : `Open next ${inWords(stop.day)}, from ${stop.stop.from}`}</strong>
                  {stop.stop.place}
                </p>
              )}
            </div>
            <div ref={amountBox} id="amount" className="min-w-0 scroll-mt-60 @min-[60rem]/line:scroll-mt-4">
              <SegmentedControl
                aria-label="What you’d like to give"
                value={way}
                onValueChange={(v) => setWay(v as "money" | "time")}
                options={[
                  { value: "money", label: "Money" },
                  { value: "time", label: "Time" },
                ]}
                className="w-full"
              />
              <p role="status" className={cn(DISPLAY, "mt-6 text-[25px] leading-[1.2] tracking-[-0.045em] text-balance")}>
                {way === "time"
                  ? `One shift, ${unitsText(c, c.shifts.units)}.`
                  : given
                    ? `Given: ${money(given.gift.amount)}, ${unitsText(c, units)}.`
                    : managing && monthly
                    ? monthly.stopped
                      ? "Your monthly gift has stopped."
                      : monthly.failed
                        ? `Your ${money(monthly.amount)} for ${dayLabel(monthly.failed.on, c.locale, { month: "long" })} didn’t go through.`
                        : `${money(monthly.amount)} a month, ${unitsText(c, units)}.`
                    : problem
                      ? "How much would you like to give?"
                      : `${money(amount ?? 0)}${often === "monthly" ? " a month" : ""}, ${unitsText(c, bought.units)}.`}
              </p>
              {way === "time" ? (
                <>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                    {nextShift ? `The next one with a place is ${inWords(nextShift.day)} at ${nextShift.start}, ${nextShift.place}. ${freeOn(nextShift) === 1 ? "One place is" : `${freeOn(nextShift)} places are`} free: ${c.shifts.roles.filter((r) => freeIn(nextShift, r.id)).map((r) => r.name.toLocaleLowerCase(c.locale)).join(", ")}.` : rota.status === "loading" ? "Reading the rota." : `Ring ${c.contact.name} for the next one.`}
                  </p>
                  <a href="#shifts" className={buttonClass("primary", "lg", false, "mt-6 w-full")}>
                    See who’s missing
                  </a>
                </>
              ) : given ? (
                <div className="mt-6 grid gap-2">
                  <a href="#give" className={buttonClass("primary", "lg", false, "w-full")}>
                    See your receipt
                  </a>
                  <Button size="lg" variant="secondary" onClick={again}>
                    Give again
                  </Button>
                  {monthly && !monthly.stopped && (
                    <Button size="lg" variant="ghost" onClick={toMonthly}>
                      Back to your monthly gift
                    </Button>
                  )}
                </div>
              ) : managing ? (
                <a href="#give" className={buttonClass("primary", "lg", false, "mt-6 w-full")}>
                  {monthly?.failed ? "Put it right" : "See your monthly gift"}
                </a>
              ) : (
                <>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                    {problem ? "Each thing on the line is one load." : `${offer ? `${offer.does}. ` : ""}Each thing on the line is one load${bought.rest > 0 || !bought.units ? "; the outline is the next, partly paid" : ""}.`}
                  </p>
                  {/* Something extra is given once: a second monthly gift would run beside the first. */}
                  {!extra && (
                    <SegmentedControl
                      aria-label="How often"
                      value={often}
                      onValueChange={(v) => {
                        setOften(v as "once" | "monthly");
                        // An amount that is only offered the other way moves to the one in the same place.
                        const at = offers.findIndex((o) => o.amount === amount);
                        const next = c.gift[v as "once" | "monthly"][at];
                        if (next) setAmount(next.amount);
                      }}
                      options={[
                        { value: "once", label: "Once" },
                        { value: "monthly", label: "Every month" },
                      ]}
                      className="mt-5"
                    />
                  )}
                  <div role="group" aria-label={extra ? "Something extra, once" : "Amount"} data-amounts="" className="mt-3 grid grid-cols-4 gap-2">
                    {offers.map((o) => (
                      <button
                        key={o.amount}
                        type="button"
                        aria-pressed={amount === o.amount}
                        onClick={() => setAmount(o.amount)}
                        className={cn("h-12 cursor-pointer rounded-[min(6px,calc(var(--radius,1rem)*99))] text-[16px] font-semibold tabular-nums transition-colors duration-(--su-dur-fast)", amount === o.amount ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-[color-mix(in_srgb,var(--muted)_80%,var(--foreground))]", focusRing)}
                      >
                        {money(o.amount)}
                      </button>
                    ))}
                  </div>
                  {/* Said when the field is left: the 1 of 15 is not a mistake. */}
                  <div onBlur={() => setAsked(true)} className="mt-4">
                    <MoneyInput
                      label="Or your own amount"
                      currency={c.currency}
                      currencies={[c.currency]}
                      locale={c.locale}
                      quickAdd={[]}
                      min={c.gift.min}
                      max={c.gift.max}
                      value={amount}
                      onValueChange={(v) => {
                        setAmount(v);
                        setAsked(false);
                      }}
                      error={asked && problem ? problem : undefined}
                    />
                  </div>
                  <a href="#give" className={buttonClass("primary", "lg", false, "mt-5 w-full")}>
                    {problem ? "Next" : `Give ${money(amount ?? 0)}${often === "monthly" ? " a month" : ""}`}
                  </a>
                  {extra && (
                    <Button size="lg" variant="ghost" className="mt-2 w-full" onClick={toMonthly}>
                      Back to your monthly gift
                    </Button>
                  )}
                </>
              )}
            </div>
          </section>
        </div>

        <section id="give" aria-label="Give" className="scroll-mt-4 border-t border-border">
          <div className={cn(WRAP, "py-16 @min-[44rem]/line:py-20")}>
            {given ? (
              <Given
                charity={c}
                money={money}
                gift={given.gift}
                reference={given.reference}
                day={given.day}
                title={title}
                onAgain={again}
                onMonthly={monthly && !monthly.stopped ? toMonthly : undefined}
              />
            ) : managing && monthly ? (
              <MonthlyGift
                charity={c}
                money={money}
                gift={monthly}
                title={title}
                onAmount={(a) => change({ ...monthly, amount: a, charge: monthly.charge > monthly.amount ? chargeToCover(a, c.gift.fee) : a }, "amount")}
                onSkip={() => change(skipMonth(monthly), "skip")}
                onCard={(card) => change(monthly.failed ? paidLate(monthly, card.digits.slice(-4)) : { ...monthly, last4: card.digits.slice(-4) }, "card", card)}
                onStop={() => change({ ...monthly, failed: undefined, stopped: today ?? monthly.next }, "stop")}
                onStopped={() => setMonthly({ ...monthly, failed: undefined, stopped: today ?? monthly.next })}
                onOnce={() => {
                  if (monthly.stopped) setMonthly(null);
                  else {
                    setExtra(true);
                    setOften("once");
                    setAmount(c.gift.once[1]?.amount ?? c.gift.min);
                  }
                  toAmount();
                }}
              />
            ) : (
              <>
                <h2 className={cn(H2, "mb-8")}>{problem ? "Your gift" : `${money(amount ?? 0)}${often === "monthly" ? " a month" : ", once"}`}</h2>
                <GiveForm
                  charity={c}
                  money={money}
                  amount={amount}
                  often={often}
                  cover={cover}
                  onCover={setCover}
                  today={today}
                  onGive={give}
                  onNeedAmount={() => {
                    setAsked(true);
                    setWay("money");
                    go("amount");
                    focusSoon(() => amountBox.current?.querySelector<HTMLElement>("input"));
                  }}
                />
              </>
            )}
          </div>
        </section>

        <Rota
          charity={c}
          status={rota.status}
          shifts={shifts}
          now={now}
          mine={mine}
          onRetry={() => {
            setRota({ status: "loading", shifts: [] });
            reload();
          }}
          onSignup={signup}
          onCancel={cancel}
          onCancelled={cancelled}
        />

        <section id="costs" aria-labelledby="costs-title" className={cn(WRAP, "scroll-mt-4 py-16 @min-[44rem]/line:py-20")}>
          <h2 id="costs-title" className={H2}>
            Where {money(cost)} goes
          </h2>
          <div className="mt-8 flex h-24 gap-1" aria-hidden="true">
            {c.unit.costs.map((x, i) => (
              <div key={x.what} style={{ flexGrow: x.amount, flexBasis: 0, background: c.fabrics[[2, 3, 7, 5, 10][i % 5] ?? 0]?.main }} className="min-w-0 rounded-[3px]" />
            ))}
          </div>
          <ul className="mt-4 grid gap-x-8 gap-y-3 @min-[44rem]/line:grid-cols-2 @min-[60rem]/line:grid-cols-4">
            {c.unit.costs.map((x, i) => (
              <li key={x.what} className="flex min-w-0 gap-3 text-[15px] leading-snug">
                <span aria-hidden="true" className="mt-0.5 size-4 flex-none rounded-[3px]" style={{ background: c.fabrics[[2, 3, 7, 5, 10][i % 5] ?? 0]?.main }} />
                <span className="min-w-0">
                  <span className="block font-semibold tabular-nums">{money(x.amount)}</span>
                  {x.what}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-14 grid gap-x-16 gap-y-8 border-t border-border pt-8 @min-[60rem]/line:grid-cols-[minmax(0,1fr)_29rem]">
            <div className="min-w-0">
              <h3 className={cn(DISPLAY, "text-[24px] leading-tight tracking-[-0.045em]")}>{c.year.title}</h3>
              <p className="mt-3 max-w-[52ch] text-[16px] leading-relaxed">
                {c.year.units.toLocaleString(c.locale)} {c.unit.many}, for {c.year.served}. {c.year.note}
              </p>
            </div>
            <dl className="text-[15px]">
              {c.year.income.map((x) => (
                <div key={x.from} className="flex justify-between gap-6 border-t border-border py-2.5 first:border-0">
                  <dt>{x.from}</dt>
                  <dd className="tabular-nums">{money(x.amount)}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-6 border-t-2 border-foreground py-2.5 font-semibold">
                <dt>Came in</dt>
                <dd className="tabular-nums">{money(raised)}</dd>
              </div>
              <div className="flex justify-between gap-6 border-t border-border py-2.5 font-semibold">
                <dt>
                  {c.year.units.toLocaleString(c.locale)} {c.unit.many} at {money(cost)}
                </dt>
                <dd className="tabular-nums">{money(c.year.units * cost)}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section id="help" aria-labelledby="help-title" className="scroll-mt-0 bg-(--yard) text-(--yard-ink) [--ring:#ffffff]">
          <div className={cn(WRAP, "grid gap-x-16 gap-y-8 py-16 @min-[44rem]/line:py-20 @min-[60rem]/line:grid-cols-[minmax(0,1fr)_29rem]")}>
            <div className="min-w-0">
              <h2 id="help-title" className={H2}>
                {c.help.title}
              </h2>
              <p className="mt-4 max-w-[48ch] text-[17px] leading-relaxed">{c.help.text}</p>
              <p className="mt-5 max-w-[48ch] text-[17px] leading-relaxed font-semibold">{stop && (stop.here ? `We’re there now: ${stop.stop.place}, until ${stop.stop.to}.` : `Next ${inWords(stop.day)}, from ${stop.stop.from}: ${stop.stop.place}.`)}</p>
            </div>
            <ul className="text-[16px]">
              {c.help.stops.map((s) => (
                <li key={`${s.weekday}-${s.from}`} className="border-t border-current/40 py-4 last:border-b">
                  <h3 className={H3}>
                    {dayName(s.weekday)}, {s.from} to {s.to}
                  </h3>
                  <p className="mt-1">{s.place}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 py-10 text-[14.500px]")}>
        <p className="min-w-0">
          <span className={cn(DISPLAY, "me-3 text-[18px]")}>{c.name}</span>
          {c.what} {c.registered}.
        </p>
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <a href={c.contact.phoneHref} className={link}>
            {c.contact.phone}
          </a>
          <a href={`mailto:${c.contact.email}`} className={cn(link, "break-all")}>
            {c.contact.email}
          </a>
        </p>
      </footer>
    </div>
  );
}

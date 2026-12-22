"use client";
/** @registry name="template-restaurant" type="block" title="Restaurant" description="The website of one small restaurant that cooks on a single fire. The fire is the page: its temperature through the evening is a live bed of flame, embers and ash with a knob on the curve, and the start time you choose decides which dishes are on. The menu filters by diet and allergen and follows the same line; the reservation form, the opening hours on the restaurant's own clock, the map and the long table for groups all read from one data object." */

/**
 * RestaurantTemplate: one fire a night, so what you eat depends on when you sit down. A single start time runs the
 * page: the knob on the hearth, the stepper over the menu and the times in the reservation form all move it, and the
 * menu says which dishes a table at that time gets, which are over and which need a later table. "Now" is read after
 * mount on the restaurant's clock, so the server and the first paint never guess whether it is open.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WEEKDAYS, dayRanges } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import { Hearth } from "./hearth";
import { LOOK_AHEAD, Reserve, closureLine, type Book } from "./reserve";
import { RESTAURANT, RESTAURANT_WORDS, demoSeatings, type Allergen, type Dish, type Reservation, type Restaurant, type RestaurantWords, type Seating, type Slot } from "./restaurant-data";
import { addDaysIso, dayLabel, degreesAt, dishState, fireCurve, firstServiceDay, matches, minutes, nearestFree, openStatus, opensOn, passedAt, seatingFor, shown as clockOf, stageAt, todayIn, weekdayName, weekdayOf, type OpenStatus } from "./restaurant-utils";

export interface RestaurantTemplateProps {
  /** The whole restaurant: words, fire, hours, menu, map. Default: a made-up hearth restaurant in Porto. */
  restaurant?: Restaurant;
  /** Tables free at each start time of a day. Called again when the day or the party changes and after a booking; a start time you leave out counts as full; reject to show a retry. Default: a made-up book. */
  getSeatings?: (day: string, party: number) => Promise<Seating[]>;
  /** Books or changes a table and returns its reference. Reject with an Error to keep the form and show its message. */
  onReserve?: (reservation: Reservation, previous: Reservation | null) => Promise<string>;
  onCancel?: (reservation: Reservation) => Promise<void>;
  /** Start time chosen first. Default the seating nearest to half past seven. */
  defaultTime?: string;
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Wood ash by day, soot by night, and one ember. */
const LIGHT: PaletteVars = {
  "--background": "#d8d6d1",
  "--foreground": "#1d1916",
  "--card": "#e7e5e1",
  "--card-foreground": "#1d1916",
  "--popover": "#efeeea",
  "--popover-foreground": "#1d1916",
  "--muted": "#c9c6c0",
  "--muted-foreground": "#4d4742",
  "--border": "rgb(29 25 22 / 0.24)",
  "--input": "rgb(29 25 22 / 0.3)",
  "--secondary": "#c9c6c0",
  "--secondary-foreground": "#1d1916",
  "--accent": "#c9c6c0",
  "--accent-foreground": "#1d1916",
  "--primary": "#1d1916",
  "--primary-foreground": "#f3f1ed",
  "--destructive": "#a01b12",
  "--ring": "#5c544d",
  "--ember": "#a22b07",
  "--docket": "#f6f5f1",
  "--docket-ink": "#1d1916",
  "--water": "#b9c3c6",
  "--green": "#c3c9b8",
  "--street": "#f0eeea",
  // The kit's status text is tuned for white; on ash it needs more ink.
  "--color-red-600": "#9c160e",
  "--color-red-700": "#8f120b",
  "--color-emerald-700": "#0b5a3f",
};
const DARK: PaletteVars = {
  "--background": "#14100e",
  "--foreground": "#ece6df",
  "--card": "#1f1a17",
  "--card-foreground": "#ece6df",
  "--popover": "#241e1a",
  "--popover-foreground": "#ece6df",
  "--muted": "#2b2420",
  "--muted-foreground": "#aca199",
  "--border": "rgb(236 220 205 / 0.17)",
  "--input": "rgb(236 220 205 / 0.22)",
  "--secondary": "#2b2420",
  "--secondary-foreground": "#ece6df",
  "--accent": "#2b2420",
  "--accent-foreground": "#ece6df",
  "--primary": "#ece6df",
  "--primary-foreground": "#14100e",
  "--destructive": "#f0705c",
  "--ring": "#a89c92",
  "--ember": "#ff7a3a",
  "--docket": "#d9d3ca",
  "--docket-ink": "#1b1613",
  "--water": "#1b272b",
  "--green": "#20271c",
  "--street": "#3a322d",
};
const CSS = paletteCss("restaurant", LIGHT, DARK);

/**
 * A flared, stone-cut sans from the system: Optima on Apple, Candara on Windows, its free twin on Linux, a light sans on
 * Android. Set `--su-display` to use a font of your own. Candara writes old-style figures unless asked not to.
 */
const DISPLAY = "[font-family:var(--su-display,Optima,Candara,'URW_Classico',sans-serif-light,'Noto_Sans',ui-sans-serif,system-ui,sans-serif)] font-normal lining-nums tracking-[-0.015em]";

/** A stepper at its end: it looks and reads as disabled but keeps the focus, so the other arrow is one Tab away. */
const END = "aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent";

const demoReserve = async (r: Reservation) => {
  await new Promise((done) => setTimeout(done, 900));
  return `No. ${r.day.slice(8)}${r.time.slice(0, 2)}-${r.phone.slice(-3)}`;
};
const demoCancel = async () => {
  await new Promise((done) => setTimeout(done, 700));
};

/** The clock, from after the first paint; null before it. Ticks every half minute, so "open until" never goes stale. */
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

/**
 * The book for one day and party. A late answer for another day is dropped. `source` names what is being asked: the
 * function itself may be a new one on every render, and that alone does not ask again.
 */
function useBook(day: string | null, party: number, source: string, getSeatings: (day: string, party: number) => Promise<Seating[]>): Book & { reload: () => void } {
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState<{ key: string; seatings: Seating[] | null } | null>(null);
  const key = `${day} ${party} ${source} ${turn}`;
  const ask = useRef(getSeatings);
  useLayoutEffect(() => {
    ask.current = getSeatings;
  });
  useEffect(() => {
    if (!day) return;
    let stale = false;
    ask.current(day, party).then(
      (seatings) => !stale && setAnswer({ key, seatings }),
      () => !stale && setAnswer({ key, seatings: null }),
    );
    return () => {
      stale = true;
    };
  }, [day, party, key]);
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  if (answer?.key !== key) return { status: "loading", reload };
  return answer.seatings ? { status: "ready", seatings: answer.seatings, reload } : { status: "error", retry: reload, reload };
}

/** A day in as few words as are clear: a weekday within the week, a date past it. */
const nearDay = (day: string, today: string, locale: string) => dayLabel(day, locale, day <= addDaysIso(today, 6) ? { weekday: "long" } : { weekday: "short", day: "numeric", month: "short" });

function openLine(status: OpenStatus, now: Date, r: Restaurant, w: RestaurantWords): string {
  const time = (d: Date) => new Intl.DateTimeFormat(r.locale, { timeZone: r.timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  if (status.open) return w.openUntil(time(status.until));
  if (!status.next) return w.closedNow;
  const today = todayIn(r.timeZone, now);
  const day = todayIn(r.timeZone, status.next);
  const when = day === today ? w.whenToday : day === addDaysIso(today, 1) ? w.whenTomorrow : nearDay(day, today, r.locale);
  return w.opens(when, time(status.next));
}

const Chevron = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="rtl:-scale-x-100">
    <path d={back ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);

export function RestaurantTemplate({ restaurant: r = RESTAURANT, getSeatings, onReserve = demoReserve, onCancel = demoCancel, defaultTime, now: fixedNow, theme = "auto", className }: RestaurantTemplateProps) {
  const now = useClock(fixedNow);
  const w = useMemo<RestaurantWords>(() => ({ ...RESTAURANT_WORDS, ...r.words }), [r.words]);
  const root = useRef<HTMLDivElement>(null);
  const ask = getSeatings ?? ((day: string, party: number) => demoSeatings(day, party, r.seatings));

  const today = now ? todayIn(r.timeZone, now) : null;
  const serviceDay = now ? firstServiceDay(now, r.timeZone, r.seatings, r.hours, r.closures, r.daysAhead) : null;
  // Just after midnight the service still going belongs to yesterday, and "tonight" with it.
  const tonight = serviceDay && today && serviceDay < today ? serviceDay : today;
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked && tonight && picked >= tonight ? picked : serviceDay;
  const [party, setParty] = useState(2);
  const [chosen, setTime] = useState<string | null>(null);
  const [diet, setDiet] = useState<"any" | "vegetarian" | "vegan">("any");
  const [without, setWithout] = useState<string[]>([]);
  const [laid, setGuests] = useState(12);
  const guests = Math.min(r.longTable.max, Math.max(r.longTable.min, laid));

  const answer = useBook(day, party, r.seatings.join(), ask);
  // The page's own start times, with what the book said about each: one that has gone by cannot be had, and neither can one the book left out.
  const slotOf = (t: string, left: number): Slot => (now && day && passedAt(day, t, r.timeZone, now) ? { time: t, left: 0, past: true } : { time: t, left });
  const book: Book = now && !day ? { status: "none" } : answer.status === "ready" ? { status: "ready", seatings: r.seatings.map((t) => slotOf(t, answer.seatings.find((s) => s.time === t)?.left ?? 0)) } : answer;
  const seatings: Slot[] = book.status === "ready" ? book.seatings : r.seatings.map((t) => slotOf(t, 1));
  // Until the visitor chooses, the page stands on the default time, or on the first one still ahead when that has gone by.
  const usual = defaultTime ?? [...r.seatings].sort((a, b) => Math.abs(minutes(a) - 1170) - Math.abs(minutes(b) - 1170))[0] ?? "19:30";
  const time = chosen ?? (seatings.find((s) => s.time === usual)?.past ? seatings.find((s) => !s.past)?.time : null) ?? usual;
  const timeText = clockOf(time);
  const index = Math.max(0, r.seatings.indexOf(time));
  const seat = seatings.find((s) => s.time === time);
  const full = book.status === "ready" && seat?.left === 0;
  const instead = full ? nearestFree(time, seatings) : null;

  // The menu, and what has run out of it, is written for the next service; on later days nothing has run out yet.
  const written = !day || day === serviceDay;
  const menu = written ? r.menu : r.menu.map((s) => ({ ...s, dishes: s.dishes.map((d) => (d.soldOut ? { ...d, soldOut: false } : d)) }));

  const curve = useMemo(() => fireCurve(r.fire), [r.fire]);
  const degrees = w.degrees(degreesAt(curve, minutes(time)));
  const stage = stageAt(r.fire, minutes(time));

  const dishes = menu.flatMap((s) => s.dishes);
  const allergens = (Object.keys(w.allergens) as Allergen[]).filter((a) => dishes.some((d) => d.contains?.includes(a)));
  const filtered = diet !== "any" || without.length > 0;
  const shown = dishes.filter((d) => matches(d, diet, without as Allergen[]));
  const on = shown.filter((d) => dishState(d, time, r.orderWindow) === "on").length;

  const isTonight = !day || day === tonight;
  const dayWord = isTonight || !tonight ? r.today : nearDay(day, tonight, r.locale);
  const dayInText = isTonight ? r.today.toLowerCase() : dayWord;
  const money = useMemo(() => new Intl.NumberFormat(r.locale, { style: "currency", currency: r.currency, minimumFractionDigits: 0 }), [r.locale, r.currency]);
  const price = (n: number) => (Number.isInteger(n) ? money.format(n) : new Intl.NumberFormat(r.locale, { style: "currency", currency: r.currency }).format(n));

  const status = now ? openStatus(now, r.timeZone, r.hours, r.closures) : null;
  const lastSeating = r.seatings.at(-1);
  const bookable = (iso: string) => opensOn(iso, r.hours, r.closures) && !!now && !!lastSeating && !passedAt(iso, lastSeating, r.timeZone, now);
  const findDay = async (after: string) => {
    const end = tonight ? addDaysIso(tonight, r.daysAhead) : after;
    for (let i = 1; i <= LOOK_AHEAD; i++) {
      const iso = addDaysIso(after, i);
      if (iso > end) break;
      if (!bookable(iso)) continue;
      if ((await ask(iso, party)).some((s) => s.left > 0)) return iso;
    }
    return null;
  };

  // The button that was pressed goes away with what it changed; the focus moves to what took its place.
  const focusSoon = (selector: string) => requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }));

  const first = minutes(r.seatings[0] ?? "18:00");
  const last = curve.to;
  const trackX = (m: number) => Math.min(100, Math.max(0, ((m - first) / (last - first)) * 100));
  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
  const h2 = cn(DISPLAY, "text-[32px] leading-[1.1] @min-[44rem]/rs:text-[44px]");
  const wrap = "mx-auto max-w-[90rem] px-5 @min-[44rem]/rs:px-10";

  const dishRow = (d: Dish) => {
    const state = dishState(d, time, r.orderWindow);
    const off = state !== "on";
    const better = off && state !== "sold-out" && book.status === "ready" ? seatingFor(d, time, seatings, r.orderWindow) : null;
    const from = minutes(d.from ?? r.seatings[0] ?? "18:00");
    const until = d.until ? minutes(d.until) : last;
    return (
      <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 border-t border-border py-4 @min-[60rem]/rs:grid-cols-[minmax(0,1fr)_15rem_4.5rem]">
        <div className="min-w-0">
          <h4 data-dish={d.id} tabIndex={-1} className={cn(DISPLAY, "text-[24px] leading-7 break-words outline-none", off && "text-muted-foreground", state === "sold-out" && "line-through decoration-1")}>{d.name}</h4>
          <p className="mt-0.5 text-[15px] leading-6 text-pretty text-muted-foreground">{d.line}</p>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
            {d.diet && <span className="text-foreground">{d.diet === "vegan" ? w.vegan : w.vegetarian}. </span>}
            {d.contains?.length ? w.contains(d.contains.map((a) => w.allergens[a])) : w.containsNone}
          </p>
          {off && (
            <p className="mt-2 text-[14px] leading-6">
              {state === "sold-out" ? w.soldOut(dayInText) : state === "gone" ? w.lastOrder(clockOf(d.until ?? "")) : w.readyFrom(clockOf(d.from ?? ""))}
              {better && (
                <>
                  {" "}
                  <button
                    type="button"
                    onClick={() => {
                      setTime(better);
                      focusSoon(`[data-dish=${JSON.stringify(d.id)}]`);
                    }}
                    className={cn("cursor-pointer rounded-sm font-medium text-(--ember) text-start underline underline-offset-4", focusRing)}>
                    {w.sitDownFor(clockOf(better))}
                  </button>
                </>
              )}
            </p>
          )}
        </div>
        {/* When the dish is on, against the same clock as the fire. The words above say the same. */}
        <div aria-hidden="true" dir="ltr" className="relative hidden h-full min-h-7 @min-[60rem]/rs:block">
          <span className="absolute top-[13px] right-0 left-0 h-px bg-border" />
          <span
            className={cn("absolute top-[11px] h-[5px] bg-[linear-gradient(to_right,#e8590c,#b5320a_30%,#6d2a17_58%,#8d857e_90%)]", state === "sold-out" && "opacity-25")}
            style={{ left: `${trackX(from)}%`, right: `${100 - trackX(until)}%`, backgroundSize: "15rem 100%", backgroundPosition: `${(-15 * trackX(from)) / 100}rem 0` }}
          />
          <span className="absolute -top-4 -bottom-4 w-px bg-foreground transition-[left] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ left: `${trackX(minutes(time))}%` }} />
        </div>
        <span className={cn("text-end text-[17px] leading-7 tabular-nums", off && "text-muted-foreground", state === "sold-out" && "line-through")}>{price(d.price)}</span>
      </li>
    );
  };

  // Holidays inside the time the book is open: the week above does not know about them.
  const closures = today ? (r.closures ?? []).filter((c) => c.to >= today && c.from <= addDaysIso(today, r.daysAhead)) : [];
  const total = guests * r.longTable.pricePerHead;
  const mail = `mailto:${r.email}?subject=${encodeURIComponent(w.mailSubject(r.longTable.title, guests))}&body=${encodeURIComponent(w.mailBody(r.longTable.title, guests))}`;

  return (
    <div
      ref={root}
      data-palette="restaurant"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/rs relative min-h-dvh bg-background text-foreground", theme === "dark" && "dark", className)}
      style={{ "--su-accent": "var(--primary)", "--su-accent-foreground": "var(--primary-foreground)" } as CSSProperties}
    >
      <style href="su-restaurant" precedence="default">
        {CSS}
      </style>

      <header className={cn(wrap, "flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-5 pb-4")}>
        <p className={cn(DISPLAY, "text-[28px] leading-none")}>{r.name}</p>
        <nav aria-label={w.nav} className="order-3 w-full pt-2 @min-[60rem]/rs:order-none @min-[60rem]/rs:w-auto @min-[60rem]/rs:pt-0">
          <ul className="flex flex-wrap gap-x-5 text-[15px] whitespace-nowrap @min-[24rem]/rs:gap-x-6">
            {[
              ["#menu", w.navMenu],
              ["#reserve", w.navReserve],
              ["#find-us", w.navFindUs],
              ["#long-table", r.longTable.title],
            ].map(([href, label]) => (
              <li key={href}>
                <a href={href} className={cn(link, "inline-block py-1")}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p role="status" className="min-h-5 text-[14px] @min-[60rem]/rs:min-w-64 @min-[60rem]/rs:text-end">
          {status && now && (
            <>
              <span aria-hidden="true" className={cn("me-2 inline-block size-2 rounded-full", status.open ? "bg-(--ember)" : "border border-muted-foreground")} />
              {openLine(status, now, r, w)}
            </>
          )}
        </p>
      </header>

      <main>
        {/* The fire and the words share the space: the curve falls away under the headline, on the right in every writing direction. */}
        <section aria-labelledby="fire-title" className="relative overflow-x-clip [--hearth-h:250px] @min-[44rem]/rs:[--hearth-h:340px] @min-[60rem]/rs:[--hearth-h:min(520px,62vh)]">
          <div className={cn(wrap, "@min-[60rem]/rs:absolute @min-[60rem]/rs:inset-x-0 @min-[60rem]/rs:top-0 @min-[60rem]/rs:z-10 @min-[60rem]/rs:pointer-events-none")}>
            <div className="pt-6 @min-[60rem]/rs:ml-[50%] @min-[60rem]/rs:pt-4">
              <h1 id="fire-title" className={cn(DISPLAY, "text-[34px] leading-[1.06] text-balance @min-[44rem]/rs:text-[56px] @min-[60rem]/rs:text-[46px] @min-[80rem]/rs:text-[64px]")}>
                {r.headline}
              </h1>
              <p className="mt-5 max-w-[52ch] text-[16px] leading-relaxed text-pretty text-muted-foreground @min-[60rem]/rs:pointer-events-auto">{r.lead}</p>
            </div>
          </div>
          <div className="mt-10 @min-[60rem]/rs:mt-0 @min-[60rem]/rs:pt-32">
            <Hearth fire={r.fire} seatings={seatings} loading={book.status !== "ready"} value={time} onValueChange={setTime} label={`${w.sitDownAt}, ${dayInText}`} words={w} />
          </div>
          <div className={cn(wrap, "grid items-end gap-x-12 gap-y-6 pt-6 pb-16 @min-[60rem]/rs:grid-cols-[auto_minmax(0,1fr)_auto] @min-[60rem]/rs:pb-24")}>
            <p className="flex items-baseline gap-4">
              <span className={cn(DISPLAY, "text-[64px] leading-none tabular-nums @min-[44rem]/rs:text-[88px]")}>{timeText}</span>
              <span className="text-[16px]">{dayWord}</span>
            </p>
            <p aria-live="polite" className="max-w-[44ch] text-[18px] leading-relaxed text-pretty">
              {w.fireLine(r.heat, degrees, stage?.says ?? "")} {w.dishCount(on, shown.length, filtered)}
              {full && <span className="font-medium"> {(seat?.past ? w.timePast : w.timeFull)(timeText, instead && clockOf(instead))}</span>}
            </p>
            <div className="flex flex-wrap gap-3">
              {full && instead ? (
                <Button
                  size="lg"
                  onClick={() => {
                    setTime(instead);
                    focusSoon("[data-go-reserve]");
                  }}
                >
                  {w.moveTo(clockOf(instead))}
                </Button>
              ) : (
                <a data-go-reserve="" href="#reserve" className={buttonClass("primary", "lg")}>
                  {full ? w.reserveOtherDay : w.reserveTime(timeText)}
                </a>
              )}
              <a href="#menu" className={buttonClass("secondary", "lg")}>
                {w.seeMenu}
              </a>
            </div>
          </div>
        </section>

        <section id="menu" aria-labelledby="menu-title" className="border-t border-foreground">
          <div className={cn(wrap, "grid gap-6 pt-12 pb-8 @min-[60rem]/rs:grid-cols-[minmax(0,1fr)_auto] @min-[60rem]/rs:items-end")}>
            <div>
              <h2 id="menu-title" tabIndex={-1} className={cn(h2, "outline-none")}>
                {w.menuTitle(dayWord, isTonight)}
              </h2>
              {day && serviceDay && (
                <p className="mt-2 max-w-[56ch] text-[15px] text-pretty text-muted-foreground">
                  {w.menuDay(dayLabel(day, r.locale), written)}
                </p>
              )}
            </div>
            <div className="grid min-w-0 gap-3 @min-[60rem]/rs:justify-items-end">
              <SegmentedControl
                aria-label={w.diet}
                value={diet}
                onValueChange={(v) => setDiet(v as typeof diet)}
                className="w-full @min-[44rem]/rs:w-auto"
                options={[
                  { value: "any", label: w.everything },
                  { value: "vegetarian", label: w.vegetarian },
                  { value: "vegan", label: w.vegan },
                ]}
              />
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                <span className="text-[14px]" aria-hidden="true">
                  {w.leaveOut}
                </span>
                <ChipGroup size="sm" label={w.leaveOut} value={without} onValueChange={setWithout} options={allergens.map((a) => ({ value: a, label: w.allergens[a] }))} />
              </div>
            </div>
          </div>

          {/* The start time stays in reach while the menu scrolls. */}
          <div className="sticky top-0 z-20 border-y border-foreground bg-background">
            <div className={cn(wrap, "flex h-14 items-center justify-between gap-4")}>
              <div role="group" aria-label={w.sitDownAt} className="flex items-center gap-1">
                <span className="me-2 hidden text-[14px] @min-[44rem]/rs:inline">{w.sitDownAt}</span>
                <Button variant="ghost" size="md" icon={<Chevron back />} aria-label={w.earlier} aria-disabled={index === 0 || undefined} className={END} onClick={() => setTime(r.seatings[index - 1] ?? time)} />
                <span aria-live="polite" className={cn("w-14 text-center text-[17px] font-semibold tabular-nums", full && "line-through decoration-1")}>
                  {timeText}
                </span>
                <Button variant="ghost" size="md" icon={<Chevron />} aria-label={w.later} aria-disabled={index === r.seatings.length - 1 || undefined} className={END} onClick={() => setTime(r.seatings[index + 1] ?? time)} />
              </div>
              <p className="hidden min-w-0 truncate text-[14px] text-muted-foreground @min-[22rem]/rs:block">
                <span className="hidden @min-[60rem]/rs:inline">
                  {[degrees, stage?.name.toLowerCase()].filter(Boolean).join(", ")}.{" "}
                </span>
                {w.dishCountShort(on, shown.length)}
              </p>
              <a href="#reserve" className={buttonClass("primary", "md")}>
                {w.navReserve}
              </a>
            </div>
          </div>

          <div className={cn(wrap, "pb-20")}>
            {shown.length === 0 ? (
              <div className="grid justify-items-start gap-4 py-20">
                <p className={cn(DISPLAY, "text-[26px]")}>{w.nothingTitle}</p>
                <p className="max-w-[52ch] text-[16px] leading-relaxed text-muted-foreground">{w.nothingText(r.phone)}</p>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => {
                    setDiet("any");
                    setWithout([]);
                    focusSoon("#menu-title");
                  }}
                >
                  {w.wholeMenu}
                </Button>
              </div>
            ) : (
              menu.map((s) => {
                const rows = s.dishes.filter((d) => matches(d, diet, without as Allergen[]));
                if (!rows.length) return null;
                return (
                  <section key={s.id} aria-labelledby={`menu-${s.id}`} className="grid gap-x-12 pt-12 @min-[60rem]/rs:grid-cols-[17rem_minmax(0,1fr)]">
                    <div className="pb-5">
                      <h3 id={`menu-${s.id}`} className={cn(DISPLAY, "text-[28px] leading-8 text-(--ember)")}>
                        {s.title}
                      </h3>
                      <p className="mt-2 max-w-[34ch] text-[15px] leading-6 text-pretty text-muted-foreground">{s.note}</p>
                    </div>
                    <ul className="min-w-0 overflow-y-clip border-b border-border">{rows.map(dishRow)}</ul>
                  </section>
                );
              })
            )}
            <p className="mt-10 max-w-[68ch] text-[14px] leading-6 text-muted-foreground">{r.menuNote}</p>
          </div>
        </section>

        <section id="reserve" aria-label={w.reserveTitle} className="border-t border-foreground">
          <div className={cn(wrap, "py-16 @min-[60rem]/rs:py-20")}>
            <Reserve
              restaurant={r}
              words={w}
              today={tonight}
              day={day}
              onDayChange={setPicked}
              time={time}
              onTimeChange={setTime}
              party={party}
              onPartyChange={setParty}
              book={book}
              bookable={bookable}
              findDay={findDay}
              onReserve={onReserve}
              onCancel={onCancel}
              onChanged={answer.reload}
              display={DISPLAY}
            />
          </div>
        </section>

        <section id="find-us" aria-labelledby="find-title" className="border-t border-foreground">
          <div className="grid @min-[60rem]/rs:grid-cols-2">
            <svg role="img" aria-label={r.map.alt} viewBox={r.map.viewBox} preserveAspectRatio="xMidYMid slice" className="block h-72 w-full bg-(--card) @min-[44rem]/rs:h-[28rem] @min-[60rem]/rs:h-full">
              {r.map.green?.map((d) => <path key={d} d={d} fill="var(--green)" />)}
              {r.map.water?.map((d) => <path key={d} d={d} fill="var(--water)" />)}
              {r.map.streets.map((s) => (
                <path key={s.d} d={s.d} fill="none" stroke="var(--street)" strokeWidth={s.width} strokeLinecap="round" />
              ))}
              {r.map.labels.map((l) => (
                <text key={l.text} x={l.x} y={l.y} transform={l.rotate ? `rotate(${l.rotate} ${l.x} ${l.y})` : undefined} className="text-[19px] @min-[44rem]/rs:text-[13px]" fontStyle={l.water ? "italic" : undefined} fill="var(--muted-foreground)" stroke={l.water ? undefined : "var(--card)"} strokeWidth="4" paintOrder="stroke">
                  {l.text}
                </text>
              ))}
              <circle cx={r.map.pin.x} cy={r.map.pin.y} r="15" fill="var(--ember)" opacity=".22" />
              <circle cx={r.map.pin.x} cy={r.map.pin.y} r="7" fill="var(--ember)" stroke="var(--card)" strokeWidth="2" />
            </svg>
            <div className="px-5 py-14 @min-[44rem]/rs:px-10 @min-[60rem]/rs:py-20 @min-[60rem]/rs:ps-16">
              <h2 id="find-title" className={h2}>
                {r.address[0]}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[16px]">
                <span>{r.address.slice(1).join(", ")}</span>
                <CopyButton value={[r.name, ...r.address].join(", ")} label={w.copyAddress} variant="ghost" size="sm" />
              </div>
              <div className="mt-10 grid gap-x-12 gap-y-10 @min-[80rem]/rs:grid-cols-2">
                <div>
                  <h3 className="text-[15px] font-semibold">{w.hours}</h3>
                  <dl className="mt-3 text-[15px] tabular-nums">
                    {WEEKDAYS.map((d) => {
                      const ranges = dayRanges(r.hours, d);
                      const isToday = !!today && weekdayOf(today) === d;
                      return (
                        <div key={d} className={cn("flex justify-between gap-6 border-t border-border py-1.5", isToday ? "font-semibold" : !ranges.length && "text-muted-foreground")}>
                          <dt>
                            {weekdayName(d, r.locale)}
                            {isToday && <span className="font-normal text-muted-foreground"> {w.hoursToday}</span>}
                          </dt>
                          <dd>{ranges.length && !(isToday && today && !opensOn(today, r.hours, r.closures)) ? ranges.map((x) => w.range(x.start, x.end)).join(", ") : w.closed}</dd>
                        </div>
                      );
                    })}
                  </dl>
                  {closures.map((c) => (
                    <p key={c.from} className="mt-3 text-[14px] text-pretty">
                      {closureLine(c, r.locale, w)}
                    </p>
                  ))}
                  <p className="mt-3 text-[14px] text-muted-foreground">
                    {w.ring}{" "}
                    <a href={r.phoneHref} className={cn("rounded-sm text-foreground underline underline-offset-4", focusRing)}>
                      {r.phone}
                    </a>
                  </p>
                </div>
                <div>
                  <h3 className="text-[15px] font-semibold">{w.gettingHere}</h3>
                  <dl className="mt-3 text-[15px] leading-6">
                    {r.directions.map((d) => (
                      <div key={d.by} className="border-t border-border py-2.5">
                        <dt className="font-medium">{d.by}</dt>
                        <dd className="text-pretty text-muted-foreground">{d.how}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="long-table" aria-labelledby="long-title" className="border-t border-foreground">
          <div className={cn(wrap, "grid gap-x-16 gap-y-10 py-16 @min-[60rem]/rs:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] @min-[60rem]/rs:py-20")}>
            <div>
              <h2 id="long-title" className={h2}>
                {r.longTable.title}
              </h2>
              <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed text-pretty">{r.longTable.text}</p>
              <dl className="mt-6 max-w-[34rem] text-[15px] leading-6">
                {r.longTable.facts.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[6rem_minmax(0,1fr)] border-t border-border py-2.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="grid content-start gap-6">
              <LongTable guests={guests} label={w.tableLaid(guests)} />
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                <div className="grid gap-1.5">
                  <label htmlFor="long-guests" className="text-[13px] font-medium">
                    {w.places}
                  </label>
                  <NumberField id="long-guests" size="lg" className="w-40" min={r.longTable.min} max={r.longTable.max} value={guests} onValueChange={(n) => n && setGuests(n)} decrementLabel={w.fewerPlaces} incrementLabel={w.morePlaces} />
                </div>
                <p aria-live="polite" className="text-[16px]">
                  {price(r.longTable.pricePerHead)} {w.perHead}, <span className="font-semibold tabular-nums">{price(total)}</span> {w.totalFor(guests)}
                </p>
                <a href={mail} className={buttonClass("primary", "lg")}>
                  {w.askDate}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-foreground">
        <div className={cn(wrap, "flex flex-wrap justify-between gap-x-10 gap-y-3 py-8 text-[14px] text-muted-foreground")}>
          <p>{r.smallPrint}</p>
          <p>
            <a href={`mailto:${r.email}`} className={cn("rounded-sm text-foreground underline underline-offset-4", focusRing)}>
              {r.email}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

/** The long table from above, laid for `guests`: a head at each end, the rest down both sides. */
function LongTable({ guests, label }: { guests: number; label: string }) {
  const sides = Math.max(0, guests - 2);
  const top = Math.ceil(sides / 2);
  const width = 560;
  const seats: { x: number; y: number }[] = [
    { x: 24, y: 90 },
    { x: 616, y: 90 },
  ];
  // Each side spreads its places over the whole table, so nobody sits at an empty end.
  for (const [count, y] of [
    [top, 26],
    [sides - top, 154],
  ] as const)
    for (let i = 0; i < count; i++) seats.push({ x: 40 + (width / count) * (i + 0.5), y });
  return (
    <svg viewBox="0 0 640 180" role="img" aria-label={label} className="block w-full">
      <rect x="40.5" y="48.5" width="559" height="83" fill="var(--card)" stroke="var(--foreground)" />
      <path d="M40 76h560M40 104h560" stroke="var(--border)" />
      {seats.map((s) => {
        const end = s.y === 90;
        const px = end ? (s.x < 320 ? 64 : 576) : s.x;
        const py = end ? 90 : s.y < 90 ? 64 : 116;
        return (
          <g key={`${s.x}-${s.y}`}>
            <circle cx={s.x} cy={s.y} r="13" fill="var(--foreground)" />
            <circle cx={px} cy={py} r="10" fill="var(--background)" stroke="var(--foreground)" />
            <circle cx={px} cy={py} r="2.5" fill="var(--ember)" />
          </g>
        );
      })}
    </svg>
  );
}

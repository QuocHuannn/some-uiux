"use client";
/** @registry name="template-museum" type="block" title="Museum" description="A small museum's site where every day is a key: its length is the opening hours, its teeth are the ticket times and how much room is left in each." */

/**
 * MuseumTemplate: the calendar is a key cabinet. Days hang as keys whose teeth are the places left at each time; the one
 * you pick lies on the counter with the day's programme under its hours, a dashed line shows how deep a tooth your party
 * needs, and pressing a tooth is choosing a time. The rest of the page is three locks to open by hand, and the way there.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import type { CardInputDetails } from "@/components/ui/some-uiux/card-input/card-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { OpeningHours, OpenStatus } from "@/components/ui/some-uiux/opening-hours/opening-hours";
import { BookingForm, DISPLAY, H2, Ticket, type Contact, type NewVisit } from "./booking";
import { Cabinet } from "./cabinet";
import { DayKey, Metals } from "./day-key";
import { Mechanism } from "./mechanisms";
import { MUSEUM, demoDays, type DayPlaces, type Museum, type Party, type Visit } from "./museum-data";
import { addDays, canStill, clock, clockIn, dayText, eventsOn, isFree, lastDay, openOn, partyProblem, partySize, quote, runsOn, slotState, withoutMine, type Clock } from "./museum-utils";
import { useFocusAfter } from "./use-focus-after";

export { MUSEUM } from "./museum-data";

export interface MuseumTemplateProps {
  /** Everything on the page. Default: a made-up museum of locks in Sheffield. */
  museum?: Museum;
  /** Places by day and time, both days included. Read again after a booking. Reject to show a retry. Default: a made-up desk. */
  getDays?: (from: string, to: string) => Promise<DayPlaces[]>;
  /** Books a visit and returns its number. `card` is null when there is nothing to pay. Reject with an Error to keep the form. */
  onBook?: (visit: NewVisit, card: CardInputDetails | null) => Promise<string>;
  /** Moves a visit. `card` is there when the new day costs more. */
  onMove?: (visit: Visit, card: CardInputDetails | null) => Promise<void>;
  onCancel?: (visit: Visit) => Promise<void>;
  /** Opens on a visit that exists, as from the link in the ticket mail. */
  defaultVisit?: Visit;
  /** Who is coming, before anybody says. Default two of the first ticket. */
  defaultParty?: Party;
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* A wine-red cabinet, brass and steel, and a cool grey counter. After hours only the lamp over the rack is on. */
const LIGHT: PaletteVars = {
  "--background": "#f0f1f3",
  "--foreground": "#1d1417",
  "--card": "#fbfbfc",
  "--card-foreground": "#1d1417",
  "--popover": "#fbfbfc",
  "--popover-foreground": "#1d1417",
  "--muted": "#e0e2e7",
  "--muted-foreground": "#5a4f54",
  "--border": "rgb(29 20 23 / 0.17)",
  "--input": "rgb(29 20 23 / 0.3)",
  "--secondary": "#e0e2e7",
  "--secondary-foreground": "#1d1417",
  "--accent": "#e0e2e7",
  "--accent-foreground": "#1d1417",
  "--primary": "#7a1230",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a81616",
  // The red of messages under a field, dark enough for the grey counter.
  "--color-red-600": "#a81616",
  "--ring": "#7a1230",
  "--wall": "#7a1230",
  "--wall-ink": "#fff3ee",
  "--wall-shadow": "rgb(48 2 16 / 0.42)",
  "--hook": "#f6d9d0",
  "--rail-wall": "#55081d",
  "--tag": "#fff3ee",
  "--tag-ink": "#5d0b22",
  "--brass-hi": "#f9e08e",
  "--brass": "#d9a93c",
  "--brass-lo": "#9a6a1a",
  "--steel-hi": "#f4f7fa",
  "--steel": "#bcc5cf",
  "--steel-lo": "#7f8a97",
  "--picked": "#d0204c",
  "--rail": "#7a1230",
  "--cut": "#b9862c",
  "--barrel": "#e6bd57",
  "--keyway": "#4c3510",
  "--spring": "#e4e9ee",
  "--copper": "#c9582c",
  "--good": "#1f9d6b",
  "--line": "#1d1417",
  "--frame": "#c6c9d1",
  "--stamp": "#3d2706",
  "--iron": "#454a55",
  "--iron-hi": "#8b93a2",
  "--ward": "#aeb6c4",
};
const DARK: PaletteVars = {
  "--background": "#15101a",
  "--foreground": "#f3e9e6",
  "--card": "#211a27",
  "--card-foreground": "#f3e9e6",
  "--popover": "#282030",
  "--popover-foreground": "#f3e9e6",
  "--muted": "#2d2435",
  "--muted-foreground": "#b9a9b2",
  "--border": "rgb(243 233 230 / 0.17)",
  "--input": "rgb(243 233 230 / 0.3)",
  "--secondary": "#2d2435",
  "--secondary-foreground": "#f3e9e6",
  "--accent": "#2d2435",
  "--accent-foreground": "#f3e9e6",
  "--primary": "#efc35a",
  "--primary-foreground": "#241703",
  "--destructive": "#ff9c93",
  "--ring": "#efc35a",
  "--wall": "#3d0a1c",
  "--wall-ink": "#fbe6dd",
  "--wall-shadow": "rgb(14 0 6 / 0.55)",
  "--hook": "#d9b3a8",
  "--rail-wall": "#230410",
  "--tag": "#efc35a",
  "--tag-ink": "#241703",
  "--brass-hi": "#ffe9a3",
  "--brass": "#d6a137",
  "--brass-lo": "#80540f",
  "--steel-hi": "#e8eef5",
  "--steel": "#9aa6b5",
  "--steel-lo": "#5c6878",
  "--picked": "#ff5c86",
  "--rail": "#b8345b",
  "--cut": "#8d641c",
  "--barrel": "#c4973a",
  "--keyway": "#241703",
  "--spring": "#dfe6ee",
  "--copper": "#e2703f",
  "--good": "#4fcf99",
  "--line": "#f3e9e6",
  "--frame": "#3b3246",
  "--stamp": "#2a1a03",
  "--iron": "#353a47",
  "--iron-hi": "#6f7889",
  "--ward": "#8f9aae",
};
const CSS = `${paletteCss("ward", LIGHT, DARK)}
@keyframes su-ward-lay{from{transform:translateY(-34px) rotate(-1.6deg);opacity:0}to{transform:none;opacity:1}}
.su-ward-lay{animation:su-ward-lay 420ms cubic-bezier(.2,.85,.3,1) both}
@media (prefers-reduced-motion:reduce){.su-ward-lay{animation:none}}`;

const WRAP = "mx-auto max-w-[88rem] px-5 @min-[44rem]/ward:px-10";
const PAGE = 14;
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const REFUSED = "4000000000000002";

async function demoPay(card: CardInputDetails | null) {
  await pause(900);
  if (card?.digits === REFUSED) throw new Error("Your bank said no to this card. Nothing was taken, and your places are still free. Try another card.");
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

export function MuseumTemplate({ museum: m = MUSEUM, getDays, onBook, onMove, onCancel, defaultVisit, defaultParty, now: fixedNow, theme = "auto", className }: MuseumTemplateProps) {
  const now = useClock(m.timeZone, fixedNow);
  const today = now?.day ?? null;
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const focusSoon = useFocusAfter();
  const money = useMemo(() => {
    const full = new Intl.NumberFormat(m.locale, { style: "currency", currency: m.currency });
    const whole = new Intl.NumberFormat(m.locale, { style: "currency", currency: m.currency, maximumFractionDigits: 0 });
    return (minor: number) => (minor % 100 ? full : whole).format(minor / 100);
  }, [m.locale, m.currency]);
  const go = useCallback((id: string) => requestAnimationFrame(() => root.current?.querySelector(`#${id}`)?.scrollIntoView({ block: "start" })), []);

  /* ── The desk's list ── */
  const [turn, setTurn] = useState(0);
  const [desk, setDesk] = useState<{ status: "loading" | "error" | "ready"; days: DayPlaces[] }>({ status: "loading", days: [] });
  const [visit, setVisit] = useState<Visit | null>(defaultVisit ?? null);
  const ask = useRef(getDays);
  useLayoutEffect(() => {
    ask.current = getDays;
  });
  useEffect(() => {
    if (!today) return;
    let stale = false;
    const read = ask.current ?? (async (from: string, to: string) => pause(500).then(() => demoDays(m, from, to)));
    read(today, addDays(today, m.entry.ahead - 1)).then(
      (days) => !stale && setDesk({ status: "ready", days }),
      // Places that were read once are worth more than an error; a booking is checked again anyway.
      () => !stale && setDesk((d) => (d.days.length ? { ...d, status: "ready" } : { status: "error", days: [] })),
    );
    return () => {
      stale = true;
    };
  }, [today, turn, m]);
  const reload = () => setTurn((n) => n + 1);

  /* ── What the visitor chose ── */
  const [moving, setMoving] = useState(false);
  const [wanted, setWanted] = useState<Party>(() => defaultParty ?? { [m.tickets[0]?.id ?? "adult"]: 2 });
  const party = moving && visit ? visit.party : wanted;
  const [picked, setPicked] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [step, setStep] = useState<"choose" | "details">("choose");
  const [tried, setTried] = useState(false);
  const [contact, setContact] = useState<Contact>({ name: "", email: "", number: "" });

  // The demo desk never counted this visit, so it has nothing to put back.
  const days = useMemo(() => withoutMine(desk.days, m, moving && getDays ? visit : null), [desk.days, m, moving, getDays, visit]);
  const all = today ? Array.from({ length: m.entry.ahead }, (_, i) => addDays(today, i)) : [];
  const roomOn = (d: DayPlaces) => d.slots.some((s) => slotState(m, d.day, s, party, now) === "open");
  // Until a day is picked, the first one this party can still get into.
  const day = picked ?? days.find(roomOn)?.day ?? null;
  const places = days.find((d) => d.day === day);
  const slot = places?.slots.find((s) => s.time === time);
  const state = slot && day ? slotState(m, day, slot, party, now) : "full";
  const good = state === "open";
  const problem = partyProblem(m, party);
  const q = day ? quote(m, party, day) : null;
  const pages = Math.ceil(m.entry.ahead / PAGE);
  const events = day ? eventsOn(m, day) : [];
  const shows = day ? m.exhibitions.filter((x) => runsOn(x, day)) : [];
  const noRoom = !!places && !problem && !roomOn(places);
  const nextRoom = noRoom ? (days.find((d) => d.day > places.day && roomOn(d)) ?? days.find(roomOn)) : undefined;
  const refund = !!visit && !!now && canStill(m, visit, now).refund;

  const chooseDay = (d: string, pressed = false) => {
    setPicked(d);
    setTime(null);
    setStep("choose");
    setPage(Math.floor(all.indexOf(d) / PAGE));
    // On a phone the counter is below the fold: a pressed key takes you there, the arrow keys do not.
    const counter = root.current?.querySelector("#day");
    if (pressed && counter && counter.getBoundingClientRect().top > window.innerHeight * 0.7) counter.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const chooseTime = (t: string) => {
    // From here on it is this day, also when the party grows or the desk is read again.
    setPicked(day);
    setTime(t);
    setTried(false);
  };
  const onward = () => {
    setTried(true);
    if (problem) return focusSoon(() => root.current?.querySelector<HTMLElement>("#party input"));
    if (!good) return focusSoon(() => root.current?.querySelector<HTMLElement>('#day-key [role=radio][tabindex="0"]'));
    setStep("details");
    go("book");
    focusSoon(() => title.current);
  };
  const submit = async (next: NewVisit, card: CardInputDetails | null) => {
    try {
      const total = quote(m, next.party, next.day).total;
      if (moving && visit) {
        const paid = refund ? total : Math.max(total, visit.paid);
        const moved: Visit = { ...visit, ...next, paid };
        if (onMove) await onMove(moved, card);
        else await demoPay(card);
        setVisit(moved);
      } else {
        const reference = onBook ? await onBook(next, card) : `WH-${(Math.imul(next.day.length * 97 + next.name.length * 31 + next.email.length, 2654435761) >>> 15).toString().padStart(6, "0").slice(-6)}`;
        if (!onBook) await demoPay(card);
        setVisit({ ...next, paid: total, reference });
      }
      setMoving(false);
      setStep("choose");
      setTime(null);
      setPicked(null);
      go("top");
      focusSoon(() => title.current);
    } finally {
      reload();
    }
  };
  const cancelled = () => {
    if (!visit) return;
    setVisit({ ...visit, cancelled: { refunded: visit.paid } });
    reload();
    focusSoon(() => title.current);
  };

  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
  const showTicket = !!visit && !moving;

  return (
    <div
      ref={root}
      data-palette="ward"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/ward min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,Futura,'Century_Gothic','URW_Gothic','Avenir_Next',ui-sans-serif,system-ui,sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style>{CSS}</style>
      <MotionStyle />
      <Metals />

      <div id="top" className="bg-(--wall) text-(--wall-ink) [--ring:var(--wall-ink)]">
        <header className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-10 gap-y-3 py-5")}>
          <p className={cn(DISPLAY, "text-[23px] leading-none")}>{m.name}</p>
          <OpenStatus hours={m.hours} holidays={m.holidays} timeZone={m.timeZone} now={fixedNow} locale={m.locale} className="order-3 w-full text-[14px]! [&_span]:text-(--wall-ink)! @min-[60rem]/ward:order-none @min-[60rem]/ward:w-auto" />
          <nav aria-label="Page" className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px]">
            <a href={showTicket ? "#top" : "#day"} className={link}>
              {showTicket ? "Your visit" : "Tickets"}
            </a>
            <a href="#open" className={link}>
              Open a lock
            </a>
            <a href="#visit" className={link}>
              Getting here
            </a>
          </nav>
        </header>

        {showTicket && !now ? (
          <div className="h-[34rem]" />
        ) : showTicket && visit && now ? (
          <section aria-label="Your visit" className={cn(WRAP, "pt-8 pb-16 @min-[60rem]/ward:pt-12 @min-[60rem]/ward:pb-24")}>
            <Ticket
              museum={m}
              visit={visit}
              now={now}
              money={money}
              title={title}
              onMove={() => {
                setMoving(true);
                setPicked(visit.day);
                setTime(null);
                setPage(Math.max(0, Math.floor(all.indexOf(visit.day) / PAGE)));
                go("top");
                focusSoon(() => title.current);
              }}
              onCancel={async () => (onCancel ? onCancel(visit) : pause(700))}
              onCancelled={cancelled}
              onAgain={() => {
                setVisit(null);
                setPicked(null);
                go("top");
                focusSoon(() => title.current);
              }}
            />
          </section>
        ) : (
          <section aria-labelledby="cabinet-title" className={cn(WRAP, "pt-6 pb-10 @min-[60rem]/ward:pt-9")}>
            <div className="grid items-end gap-x-16 gap-y-5 @min-[60rem]/ward:grid-cols-[minmax(0,1fr)_27rem]">
              <h1 id="cabinet-title" ref={step === "choose" ? title : undefined} tabIndex={-1} className={cn(DISPLAY, "max-w-[14ch] text-[40px] leading-[1.02] text-balance outline-none @min-[44rem]/ward:text-[64px] @min-[76rem]/ward:max-w-none")}>
                {moving ? "Take another key." : m.headline}
              </h1>
              <div className="text-[16px] leading-relaxed">
                {moving && visit ? (
                  <p>
                    You have {dayText(visit.day, m.locale)} at {visit.time}. It stays yours until you confirm another one.{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setMoving(false);
                        setStep("choose");
                        focusSoon(() => title.current);
                      }}
                      className={cn("cursor-pointer rounded-sm font-medium underline underline-offset-4", focusRing)}
                    >
                      Keep it
                    </button>
                  </p>
                ) : (
                  <p>{m.lead}</p>
                )}
              </div>
            </div>
            <div className="mt-8 @min-[60rem]/ward:mt-10">
              {desk.status === "error" ? (
                <div role="alert" className="grid min-h-72 place-content-center justify-items-center gap-4 rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-(--rail-wall) p-8 text-center">
                  <p className="max-w-[40ch] text-[17px] leading-relaxed">The cabinet won’t open: we couldn’t read which times are free. Try again, or ring {m.contact.phone}.</p>
                  <Button
                    size="lg"
                    onClick={() => {
                      setDesk({ status: "loading", days: [] });
                      reload();
                    }}
                    className="bg-(--tag)! text-(--tag-ink)!"
                  >
                    Try again
                  </Button>
                </div>
              ) : all.length ? (
                <Cabinet museum={m} days={all.slice(page * PAGE, (page + 1) * PAGE)} places={desk.status === "ready" ? days : undefined} now={now} value={day} onValueChange={chooseDay} />
              ) : (
                <div className="h-[30rem] @min-[60rem]/ward:h-72" />
              )}
            </div>
            {pages > 1 && desk.status !== "error" && (
              <div className="mt-4 flex items-center justify-between gap-4 text-[15px]">
                <p>
                  {all.length > 0 && `${dayText(all[page * PAGE]!, m.locale, { day: "numeric", month: "long" })} to ${dayText(all[Math.min(all.length, (page + 1) * PAGE) - 1]!, m.locale, { day: "numeric", month: "long" })}`}
                </p>
                <div className="flex gap-2">
                  {([-1, 1] as const).map((by) => {
                    const off = page + by < 0 || page + by >= pages;
                    return (
                      <button key={by} type="button" aria-disabled={off || undefined} onClick={() => !off && setPage(page + by)} className={cn("h-10 cursor-pointer rounded-[min(6px,calc(var(--radius,1rem)*99))] border border-current/45 px-4 font-medium hover:bg-(--rail-wall) aria-disabled:cursor-not-allowed aria-disabled:border-current/20 aria-disabled:opacity-60 aria-disabled:hover:bg-transparent", focusRing)}>
                        {by < 0 ? "Sooner" : "Later"}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      <main>
        {!showTicket && (
          <section id="day" aria-label="Choose a time" className={cn(WRAP, "scroll-mt-2 pt-10 pb-16 @min-[60rem]/ward:pt-12")}>
            {step === "details" && day && time ? (
              <div id="book" className="scroll-mt-8">
                <BookingForm
                  museum={m}
                  day={day}
                  time={time}
                  party={party}
                  state={state}
                  moving={moving && visit ? visit : undefined}
                  refund={refund}
                  contact={contact}
                  onContact={setContact}
                  money={money}
                  title={title}
                  onSubmit={submit}
                  onBack={() => {
                    setStep("choose");
                    if (!good) setTime(null);
                    go("day");
                    focusSoon(() => root.current?.querySelector<HTMLElement>('#day-key [role=radio][tabindex="0"]'));
                  }}
                />
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
                  <div className="min-w-0">
                    <h2 className={H2}>{day ? dayText(day, m.locale) : desk.status === "ready" ? "No room in the next weeks" : "Your day"}</h2>
                    {day && (
                      <p className="mt-2 max-w-[56ch] text-[16px] leading-relaxed text-muted-foreground">
                        Open {clock(openOn(m, day)?.from ?? 0)} to {clock(openOn(m, day)?.to ?? 0)}. {isFree(m, day) ? m.free?.why : shows.map((x) => `${x.title}, ${x.room.charAt(0).toLocaleLowerCase(m.locale) + x.room.slice(1)}, is on until ${dayText(lastDay(x, day), m.locale, { day: "numeric", month: "long" })}.`).join(" ")}
                      </p>
                    )}
                    {!day && desk.status === "ready" && <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">Every time is taken for a party like yours. Ring {m.contact.phone}: people do hand keys back.</p>}
                  </div>
                  {!moving && (
                    <div id="party" role="group" aria-label="Who is coming" className="grid w-full grid-cols-2 gap-x-4 gap-y-3 @min-[44rem]/ward:w-auto @min-[44rem]/ward:grid-cols-[repeat(var(--n),9.25rem)]" style={{ "--n": m.tickets.length } as CSSProperties}>
                      {m.tickets.map((t) => (
                        <FormField key={t.id} label={t.name} hint={t.note}>
                          <NumberField
                            size="lg"
                            value={wanted[t.id] ?? 0}
                            min={0}
                            max={m.entry.party}
                            locale={m.locale}
                            onValueChange={(n) => {
                              // The key on the counter stays where it is while the party changes.
                              setPicked(day);
                              setWanted((p) => ({ ...p, [t.id]: n ?? 0 }));
                            }}
                            incrementLabel={`One more: ${t.name}`}
                            decrementLabel={`One fewer: ${t.name}`}
                          />
                        </FormField>
                      ))}
                    </div>
                  )}
                </div>

                {places && (
                  <div className="mt-6">
                    {noRoom && (
                      <p role="status" className="mb-6 text-[16px] leading-relaxed">
                        No time on this key has room for {partySize(party) === 1 ? "you" : `${partySize(party)} of you`}.{" "}
                        {nextRoom ? (
                          <button
                            type="button"
                            onClick={() => {
                              chooseDay(nextRoom.day);
                              focusSoon(() => root.current?.querySelector<HTMLElement>('#day-key [role=radio][tabindex="0"]'));
                            }}
                            className={cn("cursor-pointer rounded-sm font-semibold underline underline-offset-4", focusRing)}
                          >
                            {dayText(nextRoom.day, m.locale)} has.
                          </button>
                        ) : (
                          `Nor has any other in the next ${Math.round(m.entry.ahead / 7)} weeks. Ring ${m.contact.phone}: people do hand keys back.`
                        )}
                      </p>
                    )}
                    <DayKey id="day-key" museum={m} places={places} party={party} now={now} value={good ? time : null} own={moving && visit?.day === day ? visit.time : undefined} onValueChange={chooseTime} events={events}>
                      <p className="mt-4 flex items-center gap-2.5 text-[13.5px] leading-snug text-muted-foreground @min-[60rem]/ward:mt-3">
                        <span aria-hidden="true" className="w-7 flex-none border-t-[1.5px] border-dashed border-foreground" />
                        Your party. A tooth that reaches the line has room for all of you.
                      </p>
                    </DayKey>
                  </div>
                )}
                {!places && desk.status === "loading" && (
                  <div aria-hidden="true" className="mt-8 flex items-center opacity-60">
                    <div className="size-28 flex-none rounded-full border-[20px] border-muted @min-[60rem]/ward:size-44 @min-[60rem]/ward:border-[27px]" />
                    <div className="-ms-1 h-14 flex-1 rounded-e-full bg-muted" />
                  </div>
                )}

                {places && (
                  <div className="mt-9 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t-2 border-foreground pt-5">
                    <div role="status" className="min-w-0 flex-1 basis-72 text-[17px] leading-snug">
                      {tried && problem ? (
                        <p className="font-medium text-destructive">{problem}</p>
                      ) : good && day ? (
                        <p>
                          <strong className="font-semibold">
                            {dayText(day, m.locale, { weekday: "long", day: "numeric", month: "short" })}, {time}
                          </strong>
                          {partySize(party) ? `, ${partySize(party) === 1 ? "one of you" : `${partySize(party)} of you`}. ${q?.total ? money(q.total) : "Nothing to pay"}.` : "."}
                        </p>
                      ) : time ? (
                        <p className={cn(tried && "font-medium text-destructive")}>{time} no longer has room for all of you. Pick a tooth that reaches the line.</p>
                      ) : (
                        <p className={cn(tried && "font-medium text-destructive")}>{problem ?? "Pick a tooth: that’s your time to come in."}</p>
                      )}
                    </div>
                    <Button size="lg" onClick={onward} className="h-11! px-7! text-[15px]! @max-[30rem]/ward:w-full">
                      {moving ? "Move to this time" : q?.total ? "Buy tickets" : "Book places"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        <section id="open" aria-labelledby="open-title" className="scroll-mt-2 border-t border-border bg-card">
          <div className={cn(WRAP, "py-16 @min-[60rem]/ward:py-20")}>
            <h2 id="open-title" className={H2}>
              Open a lock
            </h2>
            <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed">{m.objectsLead}</p>
            <div className="mt-10 grid gap-x-16 gap-y-16 @min-[60rem]/ward:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              {m.objects.map((o, i) => {
                const wide = i === 0 && m.objects.length % 2 === 1;
                return (
                  <article key={o.title} aria-label={o.title} className={cn("flex min-w-0 flex-col", wide && "gap-x-16 @min-[60rem]/ward:col-span-2 @min-[60rem]/ward:grid @min-[60rem]/ward:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]")}>
                    <div className={cn("order-2 mt-6 min-w-0", wide && "@min-[60rem]/ward:order-none @min-[60rem]/ward:mt-0")}>
                      <Mechanism object={o} />
                    </div>
                    <div className="min-w-0 border-t-2 border-foreground pt-4">
                      <h3 className={cn(DISPLAY, "text-[24px] leading-tight")}>{o.title}</h3>
                      <p className="mt-1 text-[15px] text-muted-foreground">{o.made}</p>
                      <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed">{o.text}</p>
                      <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">
                        {o.label}. {o.room}.
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="visit" aria-labelledby="visit-title" className={cn(WRAP, "scroll-mt-2 py-16 @min-[60rem]/ward:py-20")}>
          <h2 id="visit-title" className={H2}>
            Getting here
          </h2>
          <div className="mt-8 grid gap-x-16 gap-y-12 @min-[44rem]/ward:grid-cols-2 @min-[76rem]/ward:grid-cols-[1fr_1.25fr_1fr]">
            <div className="min-w-0">
              <p className="text-[17px] leading-relaxed font-semibold">{m.visit.address}</p>
              <dl className="mt-4 grid gap-3 text-[15.5px] leading-relaxed">
                {m.visit.ways.map((w) => (
                  <div key={w.how} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-3">
                    <dt className="font-semibold">{w.how}</dt>
                    <dd>{w.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <dl className="grid h-fit gap-4 text-[15.5px] leading-relaxed @min-[44rem]/ward:order-last @min-[44rem]/ward:col-span-2 @min-[44rem]/ward:grid-cols-2 @min-[44rem]/ward:gap-x-8 @min-[76rem]/ward:order-none @min-[76rem]/ward:col-span-1">
              {m.visit.good.map((g) => (
                <div key={g.q} className="min-w-0">
                  <dt className="font-semibold">{g.q}</dt>
                  <dd className="mt-0.5 text-muted-foreground">{g.a}</dd>
                </div>
              ))}
            </dl>
            <OpeningHours hours={m.hours} holidays={m.holidays} timeZone={m.timeZone} now={fixedNow} locale={m.locale} className="text-[15px]!" />
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 py-8 text-[14.5px]")}>
          <p className="min-w-0">
            <span className={cn(DISPLAY, "me-3 text-[18px]")}>{m.name}</span>
            {m.what}
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={m.contact.phoneHref} className={link}>
              {m.contact.phone}
            </a>
            <a href={`mailto:${m.contact.email}`} className={cn(link, "wrap-anywhere")}>
              {m.contact.email}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

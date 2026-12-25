"use client";
/** @registry name="template-guesthouse" type="block" title="Guesthouse" description="A small guesthouse whose quilt is the calendar: every strip is a room, every patch a night, and what you book is stitched round." */

/**
 * GuesthouseTemplate: rooms are strips of a quilt and nights are its patches. Press a patch, or give dates and who is
 * coming, and the page stitches round what works: one room, two rooms for a family, or a move on the way. It says why a
 * room does not work and which nights would, adds up the whole price first, and keeps the stay open for changes after.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import type { CardInputDetails } from "@/components/ui/some-uiux/card-input/card-input";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { DateRangePicker } from "@/components/ui/some-uiux/date-range-picker";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { ProductReviews } from "@/components/ui/some-uiux/product-reviews/product-reviews";
import { BookingForm, DISPLAY, H2, LINK, StayCard, Sums, nightsText, piecesText, quoteRows, spanText, word, type Details, type Request } from "./booking";
import { COUNTERPANE, demoTaken, type House, type Party, type Piece, type Room, type Stay, type Taken } from "./guesthouse-data";
import { addDays, arrivalOf, clockIn, dayText, firstNight, instead, isFree, lastNight, leavingOf, mend, nightsBetween, nightsOf, partyProblem, people, quote, seasonText, startAt, trouble, unfit, ways, withoutMine, type Book, type Clock, type Way } from "./guesthouse-utils";
import { Patch, Quilt } from "./quilt";
import { useFocusAfter } from "./use-focus-after";

export { COUNTERPANE } from "./guesthouse-data";
export type { Request as StayRequest } from "./booking";

export interface GuesthouseTemplateProps {
  /** Everything on the page. Default: a made-up house with five rooms in Nova Scotia. */
  house?: House;
  /** Nights that are taken, from one day up to another. Read again after a booking. Reject to show a retry. Default: a made-up book. */
  getTaken?: (from: string, to: string) => Promise<Taken[]>;
  /** Books a stay and returns its number. Reject with an Error to keep the form and show the message. */
  onBook?: (stay: Request, card: CardInputDetails | null) => Promise<string>;
  /** Changes nights, rooms or the time of arrival. A rejection leaves the old stay standing. */
  onChange?: (stay: Stay) => Promise<void>;
  onCancel?: (stay: Stay) => Promise<void>;
  /** Opens on a stay that exists, as from the link in the booking mail. */
  defaultStay?: Stay;
  /** Who is coming, before anybody says. Default two grown-ups. */
  defaultParty?: Partial<Party>;
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* A sunflower-yellow house and navy thread by day; the same quilt under a bedside lamp at night. */
const LIGHT: PaletteVars = {
  "--background": "#fffdf6",
  "--foreground": "#1a1f3d",
  "--card": "#ffffff",
  "--card-foreground": "#1a1f3d",
  "--popover": "#ffffff",
  "--popover-foreground": "#1a1f3d",
  "--muted": "#efebdd",
  "--muted-foreground": "#565a74",
  "--border": "rgb(26 31 61 / 0.18)",
  "--input": "rgb(26 31 61 / 0.36)",
  "--secondary": "#efebdd",
  "--secondary-foreground": "#1a1f3d",
  "--accent": "#efebdd",
  "--accent-foreground": "#1a1f3d",
  "--primary": "#1f2b63",
  "--primary-foreground": "#ffffff",
  "--destructive": "#b01e25",
  "--color-red-600": "#b01e25",
  "--ring": "#1f2b63",
  "--wall": "#fcc419",
  "--wall-glow": "transparent",
  "--wall-ink": "#1a1f3d",
  "--field": "#fffdf6",
  "--binding": "#1f2b63",
  "--batting": "#fbeec2",
  "--tack": "#b5994c",
  "--pillow": "#ffffff",
  "--pillow-ink": "#1a1f3d",
  "--pillow-soft": "#565a74",
  "--casing": "#1a1f3d",
  "--thread": "#ffffff",
  "--floor": "#dfe8f6",
};
const DARK: PaletteVars = {
  "--background": "#10142b",
  "--foreground": "#f4ecd8",
  "--card": "#1b2042",
  "--card-foreground": "#f4ecd8",
  "--popover": "#20264c",
  "--popover-foreground": "#f4ecd8",
  "--muted": "#262c55",
  "--muted-foreground": "#b3b3cb",
  "--border": "rgb(244 236 216 / 0.18)",
  "--input": "rgb(244 236 216 / 0.34)",
  "--secondary": "#262c55",
  "--secondary-foreground": "#f4ecd8",
  "--accent": "#262c55",
  "--accent-foreground": "#f4ecd8",
  "--primary": "#ffcf3f",
  "--primary-foreground": "#1a1f3d",
  "--destructive": "#ff9a92",
  "--ring": "#ffcf3f",
  "--wall": "#1c2148",
  "--wall-glow": "radial-gradient(60rem 34rem at 12% 62%, rgb(255 190 70 / 0.34), transparent 70%)",
  "--wall-ink": "#fbf1d9",
  "--field": "#10142b",
  "--binding": "#0a0d20",
  "--batting": "#3a3a5e",
  "--tack": "#8f8bb0",
  "--pillow": "#f1e6cd",
  "--pillow-ink": "#1a1f3d",
  "--pillow-soft": "#4d4d63",
  "--casing": "#0a0d20",
  "--thread": "#ffe27a",
  "--floor": "#181d3d",
};
const CSS = `${paletteCss("counterpane", LIGHT, DARK)}
@keyframes su-cp-sew{from{opacity:0;transform:scale(1.035)}to{opacity:1;transform:none}}
.su-cp-sew{animation:su-cp-sew 260ms cubic-bezier(.2,.85,.3,1) both}
@media (prefers-reduced-motion:reduce){.su-cp-sew{animation:none}}`;

const WRAP = "mx-auto max-w-[86rem] px-5 @min-[44rem]/cp:px-10";
const SPAN = 14;
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const REFUSED = "4000000000000002";
const local = (day: string) => new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8)));
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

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
  const time = fixed ?? now;
  const { day, minute } = useMemo(() => (time ? clockIn(zone, time) : { day: "", minute: 0 }), [time, zone]);
  return useMemo(() => (day ? { day, minute } : null), [day, minute]);
}

/** The way that a stay's pieces are, as `ways` names it. */
const idOf = (pieces: readonly Piece[]) => pieces.map((p) => p.room).join(pieces[1] && pieces[1].from !== pieces[0]!.from ? ">" : "+");

/** Why this room is not on offer for these nights, as somebody at the door would say it. */
function why(b: Book, room: Room, from: string, to: string, party: Party): string | null {
  const { house: h } = b;
  const not = unfit(room, party);
  // For a party that takes several rooms, a small one is only out when its nights are.
  const small = not === "small" ? `sleeps ${word(room.sleeps).toLowerCase()}` : null;
  if (small && party.adults < 2) return small;
  if (not === "dog") return "no dogs in here";
  if (not === "stairs") return "has stairs";
  const t = trouble(b, room, from, to);
  if (!t) return small;
  switch (t.kind) {
    case "past":
      return "that night is over";
    case "far":
      return "the book isn’t open that far ahead";
    case "closed":
      return t.why.replace(/\.$/, "").replace(/^W/, "w");
    case "taken":
      return `somebody has ${dayText(t.day, h.locale, { weekday: "long", day: "numeric", month: "long" })}`;
    case "min":
      return `${nightsText(t.nights).toLowerCase()} at least`;
    case "gap":
      return `it would leave ${dayText(t.day, h.locale, { weekday: "long", day: "numeric", month: "long" })} all on its own`;
  }
}

export function GuesthouseTemplate({ house: h = COUNTERPANE, getTaken, onBook, onChange, onCancel, defaultStay, defaultParty, now: fixedNow, theme = "auto", className }: GuesthouseTemplateProps) {
  const now = useClock(h.timeZone, fixedNow);
  const today = now?.day ?? null;
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const focusSoon = useFocusAfter();
  const money = useMemo(() => {
    const f = new Intl.NumberFormat(h.locale, { style: "currency", currency: h.currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
    return (n: number) => f.format(n);
  }, [h.locale, h.currency]);
  const go = useCallback((id: string) => requestAnimationFrame(() => root.current?.querySelector(`#${id}`)?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })), []);

  /* ── The book ── */
  const [turn, setTurn] = useState(0);
  const [read, setRead] = useState<{ status: "loading" | "error" | "ready"; taken: Taken[] }>({ status: "loading", taken: [] });
  const [stay, setStay] = useState<Stay | null>(defaultStay ?? null);
  const ask = useRef(getTaken);
  useLayoutEffect(() => {
    ask.current = getTaken;
  });
  useEffect(() => {
    if (!today) return;
    let stale = false;
    const from = addDays(today, -1);
    const to = addDays(today, h.ahead + 1);
    const get = ask.current ?? ((a: string, z: string) => pause(450).then(() => demoTaken(h, a, z)));
    get(from, to).then(
      (taken) => !stale && setRead({ status: "ready", taken }),
      // A book that was read once is worth more than an error; a booking is checked again anyway.
      () => !stale && setRead((r) => (r.status === "ready" ? r : { status: "error", taken: [] })),
    );
    return () => {
      stale = true;
    };
  }, [today, turn, h]);
  const reload = () => setTurn((n) => n + 1);

  /* ── What the visitor wants ── */
  const [party, setParty] = useState<Party>(() => defaultStay?.party ?? { adults: 2, children: 0, dog: false, noStairs: false, ...defaultParty });
  const [span, setSpan] = useState<{ from: string; to: string } | null>(null);
  const [wayId, setWayId] = useState<string | null>(null);
  const [page, setPage] = useState<string | null>(null);
  const [step, setStep] = useState<"choose" | "details">("choose");
  const [changing, setChanging] = useState(false);
  const [details, setDetails] = useState<Details>({ name: defaultStay?.name ?? "", email: defaultStay?.email ?? "", arrival: defaultStay?.arrival ?? "", note: defaultStay?.note ?? "" });

  const ready = read.status === "ready";
  const taken = useMemo(() => {
    if (!stay || stay.cancelled) return read.taken;
    const clear = withoutMine(read.taken, stay);
    return changing ? clear : [...clear, ...stay.pieces];
  }, [read.taken, stay, changing]);
  const book = useMemo<Book | null>(() => (now ? { house: h, taken, now } : null), [h, taken, now]);

  // Before anybody asks: the first two nights that work for them.
  const first = useMemo(() => {
    if (!book || !ready) return null;
    for (let n = 0; n < 60; n++) {
      const from = addDays(firstNight(book), n);
      if (ways(book, from, addDays(from, 2), party).some((w) => w.kind !== "move")) return { from, to: addDays(from, 2) };
    }
    return null;
  }, [book, ready, party]);
  const want = span ?? first;
  const problem = partyProblem(h, party);
  const all = useMemo(() => {
    if (!book || !ready || !want || problem) return [];
    const found = ways(book, want.from, want.to, party);
    if (!changing || !stay || party !== stay.party || arrivalOf(stay.pieces) !== want.from || leavingOf(stay.pieces) !== want.to) return found;
    // What somebody has already stays on offer, also where the rules would no longer sell it.
    const id = idOf(stay.pieces);
    return [{ id, kind: stay.pieces.length < 2 ? "one" : id.includes(">") ? "move" : "together", pieces: stay.pieces, total: quote(h, stay.pieces, party).total } satisfies Way, ...found.filter((w) => w.id !== id)];
  }, [book, ready, want, party, problem, changing, stay, h]);
  // Rooms that were pressed come first, then the rest as they are.
  const offered = useMemo(() => {
    const asked = wayId?.split(/[+>]/) ?? [];
    const top = all.filter((w) => asked.length > 0 && asked.every((id) => w.pieces.some((p) => p.room === id)));
    return [...top, ...all.filter((w) => !top.includes(w))].slice(0, 5);
  }, [all, wayId]);
  const pressed = wayId ? h.rooms.find((r) => r.id === wayId) : undefined;
  // A room that is too small for all of them brings the one that goes with it.
  const paired = pressed && unfit(pressed, party) === "small" ? all.find((w) => w.kind === "together" && w.pieces.some((p) => p.room === pressed.id)) : undefined;
  const way: Way | null = wayId ? (all.find((w) => w.id === wayId) ?? paired ?? null) : (all[0] ?? null);
  const askedRoom = way ? undefined : pressed;
  const mended = askedRoom && book && want && !unfit(askedRoom, party) ? mend(book, askedRoom, want.from, want.to) : null;
  const others = useMemo(() => (book && want && ready && !all.length && !problem ? instead(book, want.from, want.to, party) : []), [book, want, ready, all, problem, party]);
  const left = book && want ? h.rooms.filter((r) => !offered.some((w) => w.pieces.some((p) => p.room === r.id))) : [];
  const pairs = offered.some((w) => w.pieces.length > 1);
  const same = changing && !!way && JSON.stringify(way.pieces) === JSON.stringify(stay?.pieces);
  const q = way ? quote(h, way.pieces, party, money) : null;

  const start = page ?? (want && today ? pageFor(want.from) : (today ?? "2026-01-05"));
  function pageFor(day: string) {
    if (!today) return day;
    return addDays(today, Math.floor(Math.max(0, nightsBetween(today, day)) / SPAN) * SPAN);
  }
  const turnPage = (by: -1 | 1) => {
    if (!today) return;
    const next = addDays(start, by * SPAN);
    if (next < today || nightsBetween(today, next) >= h.ahead) return;
    setPage(next);
  };
  const choose = (next: { from: string; to: string }, id: string | null) => {
    setSpan(next);
    setWayId(id);
    if (today) setPage(next.from >= start && next.from < addDays(start, SPAN) ? start : pageFor(next.from));
  };
  const press = (id: string, day: string) => {
    if (!book) return;
    const room = h.rooms.find((r) => r.id === id)!;
    const rooms = !way ? [wayId] : way.kind === "move" ? [] : way.pieces.map((p) => p.room);
    if (rooms.includes(id) && want && day > want.from) {
      const to = addDays(day, 1);
      // Rooms that are taken together get longer together.
      if (nightsOf(want.from, to).every((d) => rooms.every((r) => isFree(book, r!, d)))) return choose({ from: want.from, to }, way?.id ?? id);
    }
    choose(startAt(book, room, day), id);
  };
  const onward = () => {
    // From here on it is these nights in these rooms, whatever else changes.
    if (!way || !want) return;
    setSpan(want);
    setWayId(way.id);
    setStep("details");
    go("nights");
    focusSoon(() => title.current);
  };
  const setWho = (patch: Partial<Party>) => {
    // The nights stay put while the party changes; only who fits in what is worked out again.
    if (want) setSpan(want);
    if (way && want) setWayId(way.id);
    setParty((p) => ({ ...p, ...patch }));
  };

  const [kept, setKept] = useState<Piece[]>([]);
  const pieces = step === "details" ? kept : (way?.pieces ?? []);
  const gone = step === "details" && !way;
  const submit = async (next: Request, card: CardInputDetails | null) => {
    try {
      if (changing && stay) {
        const changed: Stay = { ...stay, ...next };
        if (onChange) await onChange(changed);
        else await pause(800);
        setStay(changed);
      } else {
        let reference = `CP-${(Math.imul(nightsBetween("2026-01-01", arrivalOf(next.pieces)) * 97 + next.name.length * 31 + next.email.length, 2654435761) >>> 12).toString().padStart(5, "0").slice(-5)}`;
        if (onBook) reference = await onBook(next, card);
        else {
          await pause(900);
          if (card?.digits === REFUSED) throw new Error("Your bank said no to this card. Nothing was taken, and the nights are still free. Try another card.");
        }
        setStay({ ...next, reference });
      }
      setChanging(false);
      setStep("choose");
      setWayId(null);
      setSpan(null);
      setPage(null);
      go("top");
      focusSoon(() => title.current);
    } finally {
      reload();
    }
  };

  /** Seasons that ask for more nights than this room does. */
  const longerIn = (r: Room) => {
    const more = h.seasons.filter((s) => (s.min ?? 0) > r.min);
    return more.length ? ` (${more.map((s) => `${word(s.min!).toLowerCase()} in ${s.name}`).join(", ")})` : "";
  };

  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
  const showStay = !!stay && !changing;
  const heading = want ? `${spanText(h, want.from, want.to)}` : "Your nights";
  // An odd room takes a whole row, after a full pair of others, so that no place beside a room stays empty.
  const middle = h.rooms.length % 2 ? Math.floor(h.rooms.length / 4) * 2 : -1;

  return (
    <div
      ref={root}
      data-palette="counterpane"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/cp min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,Optima,Candara,'Gill_Sans',ui-sans-serif,system-ui,sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style>{CSS}</style>
      <MotionStyle />

      <div id="top" className="bg-(--wall) text-(--wall-ink) [--ring:var(--wall-ink)] [background-image:var(--wall-glow)]">
        <header className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 py-5")}>
          <p className={cn(DISPLAY, "text-[25px] leading-none")}>{h.name}</p>
          <nav aria-label="Page" className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[15.5px]">
            <a href="#rooms" className={link}>
              Rooms
            </a>
            <a href="#know" className={link}>
              Good to know
            </a>
            {h.reviews.length > 0 && (
              <a href="#guests" className={link}>
                Guest book
              </a>
            )}
            {h.contact.phone && (
              <a href={h.contact.phoneHref} className={cn(link, "font-semibold")}>
                {h.contact.phone}
              </a>
            )}
          </nav>
        </header>

        {showStay && stay && now ? (
          <section aria-label="Your stay" className={cn(WRAP, "pt-7 pb-16 @min-[60rem]/cp:pt-10 @min-[60rem]/cp:pb-24")}>
            <StayCard
              key={stay.reference}
              house={h}
              stay={stay}
              now={now}
              money={money}
              title={title}
              onChange={() => {
                setChanging(true);
                setParty(stay.party);
                setSpan({ from: arrivalOf(stay.pieces), to: leavingOf(stay.pieces) });
                setWayId(idOf(stay.pieces));
                setDetails({ name: stay.name, email: stay.email, arrival: stay.arrival, note: stay.note });
                setPage(null);
                setStep("choose");
                go("top");
                focusSoon(() => title.current);
              }}
              onArrival={async (arrival) => {
                const next = { ...stay, arrival };
                if (onChange) await onChange(next);
                else await pause(500);
                setStay(next);
              }}
              onCancel={async () => (onCancel ? onCancel(stay) : pause(700))}
              onCancelled={(back) => {
                setStay({ ...stay, cancelled: { back } });
                reload();
                focusSoon(() => title.current);
              }}
              onAgain={() => {
                setStay(null);
                setSpan(null);
                setWayId(null);
                go("top");
                focusSoon(() => title.current);
              }}
            />
          </section>
        ) : showStay ? (
          <div className="h-[36rem]" />
        ) : (
          <section aria-labelledby="quilt-title" className={cn(WRAP, "pt-4 pb-10 @min-[60rem]/cp:pt-6 @min-[60rem]/cp:pb-12")}>
            <div className="grid items-end gap-x-14 gap-y-4 @min-[60rem]/cp:grid-cols-[minmax(0,1fr)_26rem]">
              <h1 id="quilt-title" ref={step === "choose" ? title : undefined} tabIndex={-1} className={cn(DISPLAY, "max-w-[12ch] text-[44px] leading-[0.98] text-balance outline-none @min-[44rem]/cp:max-w-[17ch] @min-[44rem]/cp:text-[68px] @min-[76rem]/cp:max-w-none")}>
                {changing ? "Which nights instead?" : h.headline}
              </h1>
              <p className="max-w-[48ch] text-[17px] leading-relaxed">
                {changing && stay ? (
                  <>
                    You have {piecesText(h, stay.pieces)}, {spanText(h, arrivalOf(stay.pieces), leavingOf(stay.pieces))}. It stays yours until you confirm something else.{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setChanging(false);
                        setStep("choose");
                        focusSoon(() => title.current);
                      }}
                      className={LINK}
                    >
                      Keep it as it is
                    </button>
                  </>
                ) : (
                  h.lead
                )}
              </p>
            </div>

            <div className="mt-7 grid grid-cols-2 items-end gap-x-4 gap-y-4 @min-[44rem]/cp:grid-cols-[18rem_8.5rem_8.5rem_auto] @min-[44rem]/cp:justify-start [&_label]:text-(--wall-ink)">
              <FormField label="Arrive and leave" className="col-span-2 @min-[44rem]/cp:col-span-1">
                <DateRangePicker
                  size="lg"
                  value={want ? { from: local(want.from), to: local(want.to) } : null}
                  min={book ? local(firstNight(book)) : undefined}
                  max={book ? local(addDays(lastNight(book), 1)) : undefined}
                  today={today ? local(today) : undefined}
                  presets={false}
                  clearable={false}
                  locale={h.locale}
                  placeholder="Choose dates"
                  onValueChange={(v) => {
                    if (!v?.from) return;
                    const from = isoOf(v.from);
                    const to = v.to ? isoOf(v.to) : from;
                    choose({ from, to: to > from ? to : addDays(from, 1) }, null);
                  }}
                  className="bg-(--field) text-foreground"
                />
              </FormField>
              <FormField label="Grown-ups">
                <NumberField size="lg" value={party.adults} min={1} max={h.party} locale={h.locale} onValueChange={(n) => setWho({ adults: n ?? 1 })} incrementLabel="One more grown-up" decrementLabel="One grown-up fewer" className="bg-(--field) text-foreground" />
              </FormField>
              <FormField label="Children, 2 to 12">
                <NumberField size="lg" value={party.children} min={0} max={h.party - 1} locale={h.locale} onValueChange={(n) => setWho({ children: n ?? 0 })} incrementLabel="One more child" decrementLabel="One child fewer" className="bg-(--field) text-foreground" />
              </FormField>
              <ChipGroup
                label="We need"
                options={[...(h.dogFee ? [{ value: "dog", label: "Bringing a dog" }] : []), ...(h.rooms.some((r) => r.noStairs) ? [{ value: "stairs", label: "No stairs" }] : [])]}
                value={[...(party.dog ? ["dog"] : []), ...(party.noStairs ? ["stairs"] : [])]}
                onValueChange={(v) => setWho({ dog: v.includes("dog"), noStairs: v.includes("stairs") })}
                className="col-span-2 self-end pb-0.5 @min-[44rem]/cp:col-span-4 @min-[60rem]/cp:col-span-1"
              />
            </div>

            <div className="mt-7">
              {read.status === "error" ? (
                <div role="alert" className="grid min-h-72 place-content-center justify-items-center gap-4 rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-(--binding) p-8 text-center text-white [--ring:#fff]">
                  <p className="max-w-[42ch] text-[17px] leading-relaxed">We couldn’t read the book, so we can’t say which nights are free. Try again, or {h.contact.phone ? `ring ${h.contact.phone}` : `write to ${h.contact.email}`}.</p>
                  <Button
                    size="lg"
                    variant="secondary"
                    onClick={() => {
                      setRead({ status: "loading", taken: [] });
                      reload();
                      focusSoon(() => title.current);
                    }}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <Quilt book={book ?? { house: h, taken: [], now: { day: start, minute: 0 } }} ready={ready && !!today} start={start} count={SPAN} pieces={step === "details" ? kept : (way?.pieces ?? (askedRoom && want ? [{ room: askedRoom.id, ...want }] : []))} mine={changing && stay ? stay.pieces : []} money={money} onPress={step === "details" ? (id, day) => { setStep("choose"); press(id, day); } : press} onTurn={turnPage} />
              )}
            </div>
            {/* Down a narrow page the answer is a screen away from the patch that was pressed. */}
            {way && want && step === "choose" && (
              <div className="sticky bottom-3 z-5 mt-6 flex items-center justify-between gap-3 rounded-[min(12px,calc(var(--radius,1rem)*99))] bg-(--field) py-2 ps-4 pe-2 text-foreground shadow-[0_0_0_1px_var(--border),0_8px_24px_rgb(20_10_0/0.35)] [--ring:var(--primary)] @min-[44rem]/cp:hidden">
                <p className="min-w-0 text-[14.5px] leading-snug">
                  <span className="block truncate font-semibold">{piecesText(h, way.pieces)}</span>
                  {spanText(h, want.from, want.to)}, {money(way.total)}
                </p>
                <Button
                  size="lg"
                  onClick={() => {
                    go("nights");
                    focusSoon(() => root.current?.querySelector<HTMLElement>("#nights h2"));
                  }}
                >
                  See
                </Button>
              </div>
            )}
            {read.status !== "error" && (
              <div className="mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 text-[14.5px]">
                <ul className="flex flex-wrap gap-x-6 gap-y-2">
                  <li className="flex items-center gap-2">
                    <span className="block h-5 w-10 overflow-hidden rounded-[3px]">
                      <span className="flex h-full">
                        <span className="flex-1" style={{ background: h.rooms[0]?.quilt.ground[0] }} />
                        <span className="flex-1" style={{ background: h.rooms[0]?.quilt.ground[1] }} />
                      </span>
                    </span>
                    Darker cloth on Friday and Saturday
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="block h-5 w-5 rounded-[3px] bg-(--batting) shadow-[inset_0_2px_5px_rgb(40_20_0/0.24)]" />
                    Taken
                  </li>
                  {h.closed
                    .filter((c) => c.from < addDays(start, SPAN) && c.to >= start)
                    .map((c) => (
                      <li key={c.from}>
                        {dayText(c.from, h.locale, { day: "numeric", month: "short" })} to {dayText(c.to, h.locale, { day: "numeric", month: "short" })}: {c.why.replace(/\.$/, "").replace(/^W/, "w")}
                      </li>
                    ))}
                </ul>
                <div className="flex gap-2">
                  {([-1, 1] as const).map((by) => {
                    const next = addDays(start, by * SPAN);
                    const off = !today || next < today || nightsBetween(today, next) >= h.ahead;
                    return (
                      <button key={by} type="button" aria-label={by < 0 ? "Two weeks sooner" : "Two weeks later"} aria-disabled={off || undefined} onClick={() => !off && turnPage(by)} className={cn("h-10 cursor-pointer rounded-[min(8px,calc(var(--radius,1rem)*99))] border-[1.5px] border-current px-4 text-[15px] font-semibold hover:bg-(--wall-ink)/10 aria-disabled:cursor-not-allowed aria-disabled:opacity-55 aria-disabled:hover:bg-transparent pointer-coarse:h-11", focusRing)}>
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
        {!showStay && read.status !== "error" && (
          <section id="nights" aria-label="Your nights" className={cn(WRAP, "scroll-mt-2 pt-12 pb-16 @min-[60rem]/cp:pt-14 @min-[60rem]/cp:pb-20")}>
            {step === "details" && now ? (
              <BookingForm
                house={h}
                pieces={pieces}
                party={party}
                now={now}
                gone={gone}
                changing={changing && stay ? stay : undefined}
                details={details}
                onDetails={setDetails}
                money={money}
                title={title}
                onSubmit={submit}
                onBack={() => {
                  setStep("choose");
                  if (gone) setWayId(null);
                  go("top");
                  focusSoon(() => root.current?.querySelector<HTMLElement>('[data-patch][tabindex="0"]'));
                }}
              />
            ) : !ready || !book || !now ? (
              <div aria-hidden="true" className="h-[26rem] animate-pulse">
                <div className="h-11 w-80 max-w-full rounded-md bg-muted" />
                <div className="mt-8 h-20 max-w-3xl rounded-md bg-muted" />
                <div className="mt-3 h-20 max-w-3xl rounded-md bg-muted" />
              </div>
            ) : (
              <div className="grid gap-x-16 gap-y-10 @min-[60rem]/cp:grid-cols-[minmax(0,1fr)_25rem]">
                <div className="min-w-0">
                  <h2 tabIndex={-1} className={cn(H2, "outline-none")}>
                    {heading}
                  </h2>
                  <div role="status" className="mt-3 max-w-[58ch] text-[17px] leading-relaxed">
                    {problem ? (
                      <p className="font-medium text-destructive">{problem}</p>
                    ) : askedRoom && want ? (
                      <p>
                        {askedRoom.name} doesn’t work for this: {why(book, askedRoom, want.from, want.to, party)}.{" "}
                        {mended ? (
                          <button
                            type="button"
                            onClick={() => {
                              choose(mended, askedRoom.id);
                              focusSoon(() => root.current?.querySelector<HTMLElement>("#ways input:checked"));
                            }}
                            className={LINK}
                          >
                            Make it {spanText(h, mended.from, mended.to)}
                          </button>
                        ) : (
                          offered.length > 0 && "These do."
                        )}
                        {!mended && others.length > 0 && "Nothing else sleeps all of you on those nights. Close by, this does:"}
                      </p>
                    ) : wayId && !way ? (
                      <p>That doesn’t fit all of you any more. {offered.length > 0 ? "This does:" : others.length > 0 ? "Close by, this does:" : `Write to ${h.contact.email} and we’ll work it out.`}</p>
                    ) : way && want ? (
                      <p>
                        {nightsText(nightsBetween(want.from, want.to))} for {people(party) === 1 ? "one" : word(people(party)).toLowerCase()}
                        {party.dog ? " and a dog" : ""}. {way.kind === "move" ? "No single room has all of them, but you can change rooms on the way." : paired ? `${pressed!.name} sleeps ${word(pressed!.sleeps).toLowerCase()}, so it takes a second room. Press a later patch to stay longer.` : "Press a later patch to stay longer, or another strip to sleep somewhere else."}
                      </p>
                    ) : want ? (
                      <p>Nothing here sleeps all of you on those nights. {others.length ? "Close by, this does:" : `Write to ${h.contact.email} and we’ll ring you when a patch comes back.`}</p>
                    ) : (
                      <p>The next two months are full. Write to {h.contact.email} and we’ll ring you when a patch comes back.</p>
                    )}
                  </div>

                  {offered.length > 0 && (
                    <fieldset id="ways" className="mt-7 border-t-2 border-foreground">
                      <legend className="sr-only">Where to sleep</legend>
                      {offered.map((w) => {
                        const rooms = w.pieces.map((p) => h.rooms.find((r) => r.id === p.room)!);
                        return (
                          <label key={w.id} className="relative flex cursor-pointer items-center gap-4 border-b border-border px-1 py-3.5 hover:bg-muted/60 has-checked:bg-(--floor) has-focus-visible:outline-2 has-focus-visible:outline-offset-[-2px] has-focus-visible:outline-ring @min-[44rem]/cp:gap-5 @min-[44rem]/cp:px-3">
                            <input type="radio" name="su-cp-way" checked={way?.id === w.id} onChange={() => want && choose(want, w.id)} className="size-[18px] flex-none accent-(--primary) outline-none" />
                            <span aria-hidden="true" className={cn("flex flex-none gap-1 @max-[30rem]/cp:hidden", pairs && "w-[5.4rem]")}>
                              {rooms.map((r) => (
                                <span key={r.id} className={cn("block h-10 flex-1 overflow-hidden rounded-[4px]", rooms.length === 1 && "max-w-10")}>
                                  <Patch room={r} className="h-10 w-10" />
                                </span>
                              ))}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[17px] leading-snug font-semibold">{piecesText(h, w.pieces)}</span>
                              <span className="mt-0.5 block text-[14.5px] leading-snug text-muted-foreground">{w.kind === "one" ? `${rooms[0]!.where}. ${rooms[0]!.beds}.` : w.kind === "together" ? `${rooms.map((r) => `${r.short ?? r.name}: ${r.beds.toLowerCase()}`).join(". ")}. A grown-up in each.` : `One change of room, on ${dayText(w.pieces[1]!.from, h.locale, { weekday: "long" })}. We carry the bags.`}</span>
                            </span>
                            <span className="flex-none text-[17px] font-semibold tabular-nums">{money(w.total)}</span>
                          </label>
                        );
                      })}
                    </fieldset>
                  )}

                  {others.length > 0 && (
                    <ul id="near" className="mt-6 border-t-2 border-foreground">
                      {others.map((o) => (
                        <li key={`${o.from}${o.to}${o.way.id}`} className="border-b border-border">
                          <button
                            type="button"
                            onClick={() => {
                              choose({ from: o.from, to: o.to }, o.way.id);
                              focusSoon(() => root.current?.querySelector<HTMLElement>("#ways input:checked"));
                            }}
                            className={cn("flex w-full cursor-pointer items-baseline justify-between gap-6 px-1 py-3.5 text-start hover:bg-muted/60 @min-[44rem]/cp:px-3", focusRing)}
                          >
                            <span className="min-w-0">
                              <span className="block text-[17px] font-semibold">{spanText(h, o.from, o.to)}</span>
                              <span className="block text-[14.5px] text-muted-foreground">{piecesText(h, o.way.pieces)}</span>
                            </span>
                            <span className="flex-none text-[17px] font-semibold tabular-nums">{money(o.way.total)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {want && !problem && left.length > 0 && (
                    <p className="mt-5 max-w-[64ch] text-[14.5px] leading-relaxed text-muted-foreground">
                      Not for these nights:{" "}
                      {left.map((r, i) => `${r.name} (${why(book, r, want.from, want.to, party) ?? "you don’t need it"})${i < left.length - 1 ? ", " : "."}`).join("")}
                    </p>
                  )}
                </div>

                {way && q && want && !problem && (
                  <div className="h-fit min-w-0 border-t-2 border-foreground pt-2">
                    <Sums rows={quoteRows(q, money)} />
                    <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">
                      {h.taxNote} {changing ? "" : `You pay ${money(q.deposit)} now and ${q.rest ? money(q.rest) : "nothing more"} when you’re here.`}
                    </p>
                    {same ? <p className="mt-5 text-[16px] font-medium">This is what you have now. Press other patches to change it.</p> : <Button
                      size="lg"
                      onClick={() => {
                        setKept(way.pieces);
                        onward();
                      }}
                      className="mt-5 h-12! w-full text-[15px]!"
                    >
                      {changing ? "Take these instead" : `Book ${nightsText(nightsBetween(want.from, want.to)).toLowerCase()}`}
                    </Button>}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        <section id="rooms" aria-labelledby="rooms-title" className="scroll-mt-2 bg-(--floor)">
          <div className={cn(WRAP, "py-16 @min-[60rem]/cp:py-20")}>
            <h2 id="rooms-title" className={H2}>
              {word(h.rooms.length)} rooms, no two alike
            </h2>
            <div className="mt-10 grid gap-x-10 gap-y-14 @min-[60rem]/cp:grid-cols-2">
              {h.rooms.map((r, i) => {
                const wide = i === middle;
                return (
                  <article key={r.id} id={`room-${r.id}`} aria-labelledby={`room-${r.id}-name`} className={cn("min-w-0 scroll-mt-6", wide && "@min-[60rem]/cp:col-span-2 @min-[60rem]/cp:grid @min-[60rem]/cp:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] @min-[60rem]/cp:items-center @min-[60rem]/cp:gap-x-10")}>
                    <div className="relative">
                      <div aria-hidden={!r.photo || undefined} className="relative aspect-3/2 overflow-hidden rounded-[min(6px,calc(var(--radius,1rem)*99))] bg-muted">
                        {r.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element -- the template runs in any React app
                          <img src={r.photo.src} alt={r.photo.alt} width={1200} height={800} loading="lazy" className="size-full object-cover" />
                        ) : (
                          <div className="grid size-full grid-cols-6 grid-rows-4">
                            {Array.from({ length: 24 }, (_, n) => (
                              <Patch key={n} room={r} weekend={(n + Math.floor(n / 6)) % 2 === 1} />
                            ))}
                          </div>
                        )}
                      </div>
                      {r.photo && (
                        <span aria-hidden="true" className="absolute -bottom-5 left-5 flex h-14 w-28 rotate-[-2deg] overflow-hidden rounded-[4px] border-[5px] border-(--binding) shadow-lg">
                          <Patch room={r} />
                          <Patch room={r} weekend />
                        </span>
                      )}
                    </div>
                    <div className={cn("pt-9", wide && "@min-[60rem]/cp:pt-0")}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                        <h3 id={`room-${r.id}-name`} className={cn(DISPLAY, "text-[28px] leading-tight")}>
                          {r.name}
                        </h3>
                        <p className="text-[16px]">
                          <span className="font-semibold">{money(r.rate.week)}</span>, {money(r.rate.weekend)} at the weekend
                        </p>
                      </div>
                      <p className="text-[15.5px] text-muted-foreground">{r.where}</p>
                      <p className="mt-3 max-w-[60ch] text-[16.5px] leading-relaxed">{r.text}</p>
                      <dl className="mt-4 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 text-[15.5px] leading-relaxed">
                        <dt className="font-semibold">Beds</dt>
                        <dd>
                          {r.beds}, sleeps {word(r.sleeps).toLowerCase()}
                        </dd>
                        <dt className="font-semibold">Bath</dt>
                        <dd>{r.bath}</dd>
                        <dt className="font-semibold">Stay</dt>
                        <dd>
                          {nightsText(r.min)} or more{longerIn(r)}{r.latest ? `, arrive by ${r.latest}` : ""}
                          {r.dog ? ", dogs welcome" : ""}
                        </dd>
                      </dl>
                      {!showStay && ready && book && (
                        <Button
                          size="lg"
                          variant="secondary"
                          className="mt-5"
                          onClick={() => {
                            for (let n = 0; n < h.ahead; n++) {
                              const day = addDays(firstNight(book), n);
                              if (!isFree(book, r.id, day)) continue;
                              const next = startAt(book, r, day);
                              if (trouble(book, r, next.from, next.to)) continue;
                              setStep("choose");
                              choose(next, r.id);
                              go("top");
                              return focusSoon(() => root.current?.querySelector<HTMLElement>(`[data-patch="${r.id} ${next.from}"]`));
                            }
                          }}
                        >
                          Its next free nights
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="know" aria-labelledby="know-title" className={cn(WRAP, "scroll-mt-2 py-16 @min-[60rem]/cp:py-20")}>
          <h2 id="know-title" className={H2}>
            Good to know
          </h2>
          <div className="mt-8 grid gap-x-16 gap-y-10 @min-[60rem]/cp:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <dl className="grid h-fit gap-x-10 gap-y-6 text-[16px] leading-relaxed @min-[44rem]/cp:grid-cols-2">
              {[
                { q: "Coming and going", a: `Rooms are ready at ${h.arrive.from} and yours until ${h.leave}. ${h.contact.host} is in until ${h.arrive.staffed}. After that you let yourself in, and your booking says how.` },
                ...h.included,
                { q: "One night at a time", a: "Some rooms ask for two or three nights, and we don’t leave a lone night between two stays. A hole that is already there you may fill, however short it is." },
                { q: "Changing your mind", a: `Free until ${h.free.time}, ${h.free.days} days before you arrive. After that we keep what you paid when you booked, which is the first night, and never more.` },
                ...(h.seasons.length ? [{ q: "Busy weeks", a: seasonText(h) }] : []),
                ...(h.long ? [{ q: "Staying longer", a: `From ${word(h.long.nights).toLowerCase()} nights on, ${Math.round(h.long.off * 100)}% comes off the rooms.` }] : []),
              ].map((x) => (
                <div key={x.q} className="min-w-0">
                  <dt className="font-semibold">{x.q}</dt>
                  <dd className="mt-0.5 text-muted-foreground">{x.a}</dd>
                </div>
              ))}
            </dl>
            <div className="h-fit min-w-0 border-t-2 border-foreground pt-4 text-[16px] leading-relaxed">
              <h3 className={cn(DISPLAY, "text-[24px]")}>Finding us</h3>
              <p className="mt-1 font-semibold">{h.address}</p>
              <dl className="mt-3 grid gap-3">
                {h.ways.map((w) => (
                  <div key={w.how}>
                    <dt className="font-semibold">{w.how}</dt>
                    <dd className="text-muted-foreground">{w.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {h.reviews.length > 0 && (
          <section id="guests" aria-label="Guest book" className="scroll-mt-2 border-t border-border">
            <div className={cn(WRAP, "py-16 @min-[60rem]/cp:py-20")}>
              <ProductReviews
                className="[&_h3]:font-(family-name:--display) [&_h3]:text-[30px]! [&_h3]:leading-tight [&_h3]:font-black! @min-[44rem]/cp:[&_h3]:text-[42px]!"
                reviews={h.reviews}
                locale={h.locale}
                messages={{ title: "Guest book", write: "Write in it", formTitle: "Write in the guest book", verified: "Slept here", photosTitle: "Photos from guests", bodyHint: "What was good, what was not, and which bed?", send: "Send it", body: "What you’d like to say", emptyHint: "Be the first to say how you slept." }}
              />
            </div>
          </section>
        )}
      </main>

      <footer className="bg-(--wall) text-(--wall-ink) [--ring:var(--wall-ink)]">
        <div className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 py-9 text-[15.5px]")}>
          <p className="min-w-0">
            <span className={cn(DISPLAY, "me-3 text-[20px]")}>{h.name}</span>
            {h.what}
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            {h.contact.phone && (
              <a href={h.contact.phoneHref} className={link}>
                {h.contact.phone}
              </a>
            )}
            <a href={`mailto:${h.contact.email}`} className={cn(link, "wrap-anywhere")}>
              {h.contact.email}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

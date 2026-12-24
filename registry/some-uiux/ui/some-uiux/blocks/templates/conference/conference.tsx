"use client";
/** @registry name="template-conference" type="block" title="Conference" description="The website of a two-day conference on weaving where your choices become cloth: three rooms run as coloured warp, the sessions you pick are a thread that goes over them and under the rest, and the same thread is drawn as the lanyard you will wear. Clashes with ways out, venue or visitor time, a calendar file, speakers with the cloth they bring, tickets with one sold out and an order that adds up, and the way there." */

/**
 * ConferenceTemplate: one list of picked sessions drives the programme, the ribbon, the clash notes and the ticket that is
 * suggested. The list is kept in localStorage. Times are stored as venue wall time and read in any zone through Intl; the
 * server always renders venue time, and the visitor's zone is only read after mount.
 */
import { useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { ResponsiveDialog } from "@/components/ui/some-uiux/responsive-dialog/responsive-dialog";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { TimezonePicker, deviceTimeZone, offsetAt, splitZone } from "@/components/ui/some-uiux/timezone-picker/timezone-picker";
import { Lanyard, Swatch, WovenName } from "./cloth";
import { CONFERENCE, type Conference, type Session, type Ticket } from "./conference-data";
import { clashesOf, datesLabel, dayAfter, dayLabel, inOrder, instantOf, money, otherTime, overlap, pickable, readIn, startOf } from "./conference-utils";
import { MyDays } from "./my-days";
import { KINDS, Plus, Programme } from "./programme";
import { Tickets, type Order } from "./tickets";

export interface ConferenceTemplateProps {
  /** Everything on the page. Default: a made-up conference on weaving in Łódź. */
  conference?: Conference;
  /** Sends an order and returns its reference. Reject with an Error to keep the form filled in and show its message. */
  onOrder?: (order: Order) => Promise<string>;
  /** Puts an address on the returns list of a sold out ticket. */
  onReturns?: (ticket: Ticket, email: string) => Promise<void>;
  /** Session ids picked on a first visit. */
  defaultPicks?: string[];
  /** The visitor's IANA zone. Default: read from the browser after mount. */
  visitorZone?: string;
  /** localStorage key the picks are kept under. Null keeps them in memory only. */
  storageKey?: string | null;
  /** Your own drawing or map of the venue. Default: a yard with up to three rooms round it. Null leaves it out. */
  plan?: ReactNode;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Cochineal paper and iron-gall ink. The three rooms bring the other colours. */
const LIGHT: PaletteVars = {
  "--background": "#f8d5de",
  "--foreground": "#1b1648",
  "--card": "#fdeaef",
  "--card-foreground": "#1b1648",
  "--popover": "#fdeaef",
  "--popover-foreground": "#1b1648",
  "--muted": "#f1c3cf",
  "--muted-foreground": "#50467a",
  "--border": "rgb(27 22 72 / 0.26)",
  "--input": "rgb(27 22 72 / 0.34)",
  "--secondary": "#f1c3cf",
  "--secondary-foreground": "#1b1648",
  "--accent": "#f1c3cf",
  "--accent-foreground": "#1b1648",
  "--primary": "#1b1648",
  "--primary-foreground": "#fdeaef",
  "--ring": "#2a45c9",
  "--clash": "#a3200f",
  // The kit's error red, darker: this paper is not white.
  "--color-red-600": "#a3200f",
  "--weft": "#1b1648",
  "--thread-ink": "#1b1648",
  "--thread-raw": "#fdf3e6",
  "--cloth-gap": "#0d0a2b",
};
const DARK: PaletteVars = {
  "--background": "#120f2e",
  "--foreground": "#fbe3ea",
  "--card": "#1d1945",
  "--card-foreground": "#fbe3ea",
  "--popover": "#231e52",
  "--popover-foreground": "#fbe3ea",
  "--muted": "#29245c",
  "--muted-foreground": "#bcb0dc",
  "--border": "rgb(251 227 234 / 0.22)",
  "--input": "rgb(251 227 234 / 0.3)",
  "--secondary": "#29245c",
  "--secondary-foreground": "#fbe3ea",
  "--accent": "#29245c",
  "--accent-foreground": "#fbe3ea",
  "--primary": "#fbe3ea",
  "--primary-foreground": "#120f2e",
  "--ring": "#8fa3ff",
  "--clash": "#ff8a73",
  "--weft": "#fbe3ea",
  "--thread-ink": "#352e78",
  "--thread-raw": "#efe2da",
  "--cloth-gap": "#080619",
};

/** Rooms the stylesheet has colours for. More than this many do not fit side by side anyway. */
const ROOMS = [0, 1, 2, 3, 4, 5];
const pick = (scheme: "day" | "night") => Object.fromEntries(ROOMS.flatMap((i) => [[`--room-${i}`, `var(--${scheme}-${i})`], [`--on-room-${i}`, `var(--on-${scheme}-${i})`]]));

/** Each room's colours by day and by night, for the page root. The masthead is ink cloth in both, so it takes the night ones. */
const roomVars = (conf: Conference) => Object.fromEntries(conf.rooms.flatMap((r, i) => [[`--day-${i}`, r.day[0]], [`--on-day-${i}`, r.day[1]], [`--night-${i}`, r.night[0]], [`--on-night-${i}`, r.night[1]], [`--loom-${i}`, r.night[0]]]));

const CSS = `${paletteCss("conference", { ...LIGHT, ...pick("day") }, { ...DARK, ...pick("night") })}
@keyframes su-conference-weave{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0% 0)}}
[data-palette="conference"] :is([class*="rounded-[8px]"],[class*="rounded-[9px]"],[class*="rounded-[10px]"],[class*="rounded-[min(8px"],[class*="rounded-[min(9px"],[class*="rounded-[min(10px"]){border-radius:3px}
@media (prefers-reduced-motion:no-preference){[data-su-weave]{animation:su-conference-weave 1.1s steps(18,end) backwards}}`;

/**
 * Narrow and heavy, the lettering of bale stencils and mill signs, from the system: Avenir Next Condensed on Apple,
 * Bahnschrift on Windows, Roboto Condensed (as sans-serif-condensed) on Android. Sizes leave room for a wide face.
 */
const DISPLAY = "[font-family:'Avenir_Next_Condensed',Bahnschrift,'Roboto_Condensed',sans-serif-condensed,'Arial_Narrow','Liberation_Sans_Narrow',ui-sans-serif,system-ui,sans-serif] [font-stretch:condensed] font-bold";

/* ── Kept picks ── */

interface Kept {
  picks: string[];
  halves: string[];
}
const listeners = new Set<() => void>();
const memory = new Map<string, string>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    removeEventListener("storage", cb);
  };
};
function read(key: string, stored: boolean): string | null {
  try {
    // Memory holds only what storage would not take.
    return memory.get(key) ?? (stored ? localStorage.getItem(key) : null);
  } catch {
    // Storage is blocked: the picks last as long as the page.
    return null;
  }
}
function write(key: string, stored: boolean, value: string) {
  memory.set(key, value);
  try {
    if (stored) {
      localStorage.setItem(key, value);
      memory.delete(key);
    }
  } catch {
    // Blocked or full: it stays in memory.
  }
  listeners.forEach((l) => l());
}
function parse(text: string | null, fallback: Kept): Kept {
  if (!text) return fallback;
  try {
    const v = JSON.parse(text) as Partial<Kept>;
    const words = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === "string") : []);
    return { picks: words(v.picks), halves: words(v.halves) };
  } catch {
    return fallback;
  }
}

const never = () => () => {};

/** The yard, the three rooms round it, the tram and the river. North is up. */
function Plan({ conf }: { conf: Conference }) {
  const label = "fill-(--on) text-[15px] font-bold";
  return (
    <svg viewBox="0 0 420 300" role="img" aria-label={`Plan of ${conf.venue.name}: the gate is on the street by the ${conf.venue.stop.toLowerCase()}, and every room opens off the yard behind it`} className="block h-auto w-full">
      <path d="M388 -6c-26 60 14 96-8 156s10 96-6 156h60V-6Z" fill="color-mix(in srgb, var(--room-1) 30%, var(--background))" />
      <path d="M0 262h378" stroke="var(--border)" strokeWidth="30" />
      <g stroke="var(--foreground)" strokeWidth="1.6">
        <path d={conf.venue.rails ? "M0 256h376M0 268h376" : "M0 247h376M0 277h376"} />
        {conf.venue.rails && <path d="M6 252v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20m14-20v20" strokeWidth="1" />}
      </g>
      <path d="M24 22h326v206H232v-14h-44v14H24Z" fill="var(--card)" stroke="var(--foreground)" strokeWidth="2.5" />
      <path d="M130 96h112v118h-10v14h-44v-14h-58Z" fill="var(--background)" stroke="var(--foreground)" strokeWidth="1.5" />
      <g style={{ "--on": "var(--on-room-0)" } as CSSProperties}>
        <path d="M32 30h310v58H32Z" fill="var(--room-0)" />
        <text x="46" y="64" className={label}>
          {conf.rooms[0]?.name}
        </text>
      </g>
      {conf.rooms[1] && (
        <g style={{ "--on": "var(--on-room-1)" } as CSSProperties}>
          <path d="M32 98h90v122H32Z" fill="var(--room-1)" />
          <text x="46" y="128" className={label}>
            {conf.rooms[1].name.split(" ").map((w, i) => (
              <tspan key={w} x="46" dy={i ? 18 : 0}>
                {w}
              </tspan>
            ))}
          </text>
        </g>
      )}
      {conf.rooms[2] && (
        <g style={{ "--on": "var(--on-room-2)" } as CSSProperties}>
          <path d="M250 98h92v122h-92Z" fill="var(--room-2)" />
          <text x="264" y="128" className={label}>
            {conf.rooms[2].name.split(" ").map((w, i) => (
              <tspan key={w} x="264" dy={i ? 18 : 0}>
                {w}
              </tspan>
            ))}
          </text>
        </g>
      )}
      <g fill="var(--foreground)" className="text-[14px]">
        <text x="150" y="152">
          Yard
        </text>
        <text x="176" y="292">
          {conf.venue.stop}
        </text>
        <circle cx="210" cy="262" r="8" />
        <path d="m210 236-6 10h12Z" />
      </g>
    </svg>
  );
}

const demoOrder = async () => {
  await new Promise((done) => setTimeout(done, 1200));
  return "OS27-4186";
};
const demoReturns = async () => {
  await new Promise((done) => setTimeout(done, 700));
};

export function ConferenceTemplate({ conference: conf = CONFERENCE, onOrder = demoOrder, onReturns = demoReturns, defaultPicks, visitorZone, storageKey, plan, theme = "auto", className }: ConferenceTemplateProps) {
  const key = storageKey ?? `su-conference:${conf.name}-${conf.year}`;
  const stored = storageKey !== null;
  const raw = useSyncExternalStore(subscribe, () => read(key, stored), () => null);
  const kept = useMemo(() => parse(raw, { picks: defaultPicks ?? [], halves: [] }), [raw, defaultPicks]);
  const picked = useMemo(() => inOrder(conf, conf.sessions.filter((s) => pickable(s) && kept.picks.includes(s.id))), [conf, kept]);
  const oneLine = useMemo(() => [conf.woven.join(" ")], [conf.woven]);
  const every = clashesOf(picked);
  const clashes = every.filter((c) => !kept.halves.includes(c.key));
  const halves = every.filter((c) => kept.halves.includes(c.key));

  const [day, setDay] = useState(conf.days[0]!);
  const [kinds, setKinds] = useState<string[]>([]);
  const [open, setOpen] = useState<Session | null>(null);
  // The dialog keeps its words while it slides away.
  const [shown, setShown] = useState<Session | null>(null);
  const [sheet, setSheet] = useState(false);
  const [said, setSaid] = useState("");

  const device = useSyncExternalStore(never, deviceTimeZone, () => null);
  const home = visitorZone ?? device;
  const [mine, setMine] = useState(false);
  const [other, setOther] = useState<string | null>(null);
  const zone = mine ? (other ?? home ?? conf.timeZone) : conf.timeZone;

  const save = (picks: string[], halfKeys = kept.halves) => write(key, stored, JSON.stringify({ picks, halves: halfKeys } satisfies Kept));
  const ids = picked.map((s) => s.id);
  const tell = (text: string, next: string[]) => {
    const n = clashesOf(inOrder(conf, conf.sessions.filter((s) => next.includes(s.id)))).filter((c) => !kept.halves.includes(c.key)).length;
    setSaid(`${text} ${next.length} ${next.length === 1 ? "session" : "sessions"} picked${n ? `, ${n} ${n === 1 ? "clash" : "clashes"}` : ""}.`);
  };
  const toggle = (s: Session) => {
    const on = ids.includes(s.id);
    const next = on ? ids.filter((i) => i !== s.id) : [...ids, s.id];
    // A decision about a pair ends when one of the two goes.
    save(next, on ? kept.halves.filter((k) => !k.split("|").includes(s.id)) : kept.halves);
    tell(on ? `${s.title} taken out.` : `${s.title} added.`, next);
  };
  const move = (from: Session, to: Session) => {
    const next = [...ids.filter((i) => i !== from.id), to.id];
    save(next, kept.halves.filter((k) => !k.split("|").includes(from.id)));
    tell(`${from.title} moved to ${dayLabel(to.day, conf.locale, { weekday: "long" })} at ${to.start}.`, next);
  };
  const show = (s: Session) => {
    setShown(s);
    setOpen(s);
  };

  const wrap = "mx-auto max-w-[90rem] px-5 @min-[40rem]/cf:px-8";
  const link = cn("rounded-sm underline-offset-[5px] hover:underline", focusRing);
  const h2 = cn(DISPLAY, "text-[40px] leading-[1] text-balance @min-[40rem]/cf:text-[56px]");
  const prices = conf.tickets.filter((t) => t.left !== 0).map((t) => t.price);
  const first = conf.days[0]!;
  const noon = instantOf(first, 720, conf.timeZone);
  const same = zone !== conf.timeZone && offsetAt(noon, zone) === offsetAt(noon, conf.timeZone);
  const opening = inOrder(conf, conf.sessions.filter((s) => s.day === day && s.kind !== "break"))[0];
  const there = opening && readIn(day, startOf(opening), conf.timeZone, zone);
  const summary = picked.length ? `${picked.length} ${picked.length === 1 ? "session" : "sessions"}${clashes.length ? `, ${clashes.length} ${clashes.length === 1 ? "clash" : "clashes"}` : ""}` : "Nothing picked yet";

  const days = (inSheet: boolean) => (
    <MyDays
      conf={conf}
      picked={picked}
      clashes={clashes}
      halves={halves}
      zone={zone}
      onOpen={show}
      onToggle={toggle}
      onMove={move}
      onHalf={(c) => {
        save(ids, [...kept.halves, c.key]);
        setSaid(`Half of ${c.a.title} and half of ${c.b.title}.`);
      }}
      onRoute={(next) => {
        save(next, []);
        tell("Done.", next);
      }}
      onClear={() => {
        save([], []);
        setSaid("All sessions taken out.");
      }}
      ticketsHref="#tickets"
      onLeave={inSheet ? () => setSheet(false) : undefined}
      said={inSheet ? said : undefined}
    />
  );

  const s = shown;
  const on = s ? ids.includes(s.id) : false;
  const swap = s && s.left === 0 ? otherTime(s, conf.sessions, picked) : null;
  const hits = s ? picked.filter((p) => overlap(p, s) > 0) : [];

  return (
    <div data-palette="conference" data-theme={theme === "auto" ? undefined : theme} className={cn("@container/cf min-h-dvh bg-background wrap-break-word text-foreground", theme === "dark" && "dark", className)} style={{ ...roomVars(conf), "--su-accent": "var(--primary)", "--su-accent-foreground": "var(--primary-foreground)" } as CSSProperties}>
      <style href="su-conference" precedence="default">
        {CSS}
      </style>

      <header className={cn(wrap, "flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-4 text-[16px]")}>
        <p className="font-bold">
          {datesLabel(conf.days, conf.locale)}, {conf.city}
        </p>
        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-x-5">
            {[
              ["programme", "Programme"],
              ["speakers", "Speakers"],
              ["tickets", "Tickets"],
              ["venue", "Venue"],
            ].map(([to, text]) => (
              <li key={to}>
                <a href={`#${to}`} className={cn(link, "inline-block py-1")}>
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main>
        {/* Woven once: on the heading, so turning a phone swaps the drawing without weaving it again. */}
        <h1 data-su-weave="">
          <span className="sr-only">
            {conf.name} {conf.year}
          </span>
          <span className="block @min-[48rem]/cf:hidden">
            <WovenName lines={conf.woven} rooms={conf.rooms.length} />
          </span>
          <span className="hidden @min-[48rem]/cf:block">
            <WovenName lines={oneLine} rooms={conf.rooms.length} />
          </span>
        </h1>
        <div className={cn(wrap, "grid gap-x-16 gap-y-6 pt-4 pb-14 @min-[64rem]/cf:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] @min-[64rem]/cf:pb-20")}>
          <p className={cn(DISPLAY, "text-[34px] leading-[1.04] text-balance @min-[40rem]/cf:text-[48px] @min-[80rem]/cf:text-[56px]")}>{conf.headline}</p>
          <div className="self-end">
            <p className="max-w-[52ch] text-[18px] leading-7 text-pretty">{conf.lead}</p>
            <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-[17px]">
              <a href="#programme" className={cn("inline-flex h-11 items-center rounded-[3px] bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90", focusRing)}>
                Pick your sessions
              </a>
              <a href="#tickets" className={cn(link, "py-1 underline")}>
                {prices.length ? `Tickets from ${money(Math.min(...prices), conf)}` : "Tickets"}
              </a>
            </p>
          </div>
        </div>

        <section id="programme" aria-labelledby="programme-title" className="scroll-mt-4">
          <div className={wrap}>
            <h2 id="programme-title" className={h2}>
              Programme
            </h2>
            <p className="mt-3 max-w-[62ch] text-[17px] leading-7 text-pretty">Your thread goes over the sessions you pick and under the ones you skip. It is kept in this browser, so you can come back to it.</p>

            <div className="mt-7 flex flex-wrap items-end gap-x-8 gap-y-4">
              <SegmentedControl aria-label="Day" className="[&_button]:text-[15px]" options={conf.days.map((d) => ({ value: d, label: dayLabel(d, conf.locale, { weekday: "long", day: "numeric" }) }))} value={day} onValueChange={setDay} />
              <ChipGroup label="Kinds of session" options={Object.entries(KINDS).filter(([k]) => k !== "together").map(([value, label]) => ({ value, label: `${label}s` }))} value={kinds} onValueChange={setKinds} />
              <div className="flex flex-wrap items-center gap-3 @min-[80rem]/cf:ml-auto">
                <SegmentedControl
                  aria-label="Times in"
                  options={[
                    { value: "venue", label: `${conf.city} time` },
                    { value: "mine", label: "My time" },
                  ]}
                  value={mine ? "mine" : "venue"}
                  onValueChange={(v) => setMine(v === "mine")}
                />
                {mine && <TimezonePicker aria-label="My time zone" className="w-56" value={zone} onValueChange={setOther} at={noon} locale={conf.locale} />}
              </div>
            </div>
            <p aria-live="polite" className="mt-3 min-h-6 text-[15px] leading-6 text-muted-foreground">
              {!mine && `Times are the ones on the wall in ${conf.city}.`}
              {mine && opening && there && (same ? `Clocks in ${splitZone(zone).city} read the same as in ${conf.city} that weekend.` : `${dayLabel(day, conf.locale, { weekday: "long" })} ${opening.start} in ${conf.city} is ${there.time} in ${splitZone(zone).city}${there.shift ? `, on ${dayLabel(dayAfter(day, there.shift), conf.locale, { weekday: "long" })}` : ""}.`)}
            </p>
          </div>

          <div className={cn(wrap, "mt-3 grid grid-cols-1 gap-x-12 @min-[80rem]/cf:grid-cols-[minmax(0,1fr)_21rem]")}>
            <Programme conf={conf} day={day} picked={picked} zone={zone} kinds={kinds} onToggle={toggle} onOpen={show} />
            <aside aria-labelledby="days-title" className="hidden @min-[80rem]/cf:block">
              <div className="sticky top-0 max-h-dvh overflow-y-auto pt-3 pr-1 pb-6 pl-1">
                <h2 id="days-title" className={cn(DISPLAY, "text-[30px] leading-8")}>
                  Your days
                </h2>
                <p className="mt-1 mb-5 text-[15px] leading-6">{summary}</p>
                {days(false)}
              </div>
            </aside>
          </div>

          <div className="sticky bottom-0 z-30 mt-6 border-t-2 border-foreground bg-background @min-[80rem]/cf:hidden">
            <div className={cn(wrap, "flex items-center gap-4 py-3")}>
              <Lanyard conf={conf} picked={picked} across className="hidden h-8 w-auto flex-none @min-[40rem]/cf:block" />
              <p className={cn("min-w-0 flex-1 text-[15px] leading-5 font-semibold", clashes.length > 0 && "text-(--clash)")}>{summary}</p>
              <Button size="lg" aria-haspopup="dialog" onClick={() => setSheet(true)}>
                {picked.length ? "Your days" : "Help me start"}
              </Button>
            </div>
          </div>
        </section>
        <p role="status" className="sr-only">
          {said}
        </p>

        <section id="speakers" aria-labelledby="speakers-title" className={cn(wrap, "scroll-mt-4 pt-24")}>
          <h2 id="speakers-title" className={h2}>
            {conf.speakersTitle}
          </h2>
          <ul className="mt-10 grid gap-x-12 gap-y-9 @min-[56rem]/cf:grid-cols-2">
            {conf.speakers.map((p) => (
              <li key={p.id} className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-5 @min-[40rem]/cf:grid-cols-[168px_minmax(0,1fr)] @min-[40rem]/cf:gap-x-7">
                <div>
                  <Swatch cloth={p.cloth} className="h-auto w-full" />
                  <p className="mt-2 text-[14px] leading-[18px] text-balance text-muted-foreground">{p.cloth.name}</p>
                </div>
                <div>
                  <h3 className={cn(DISPLAY, "text-[26px] leading-7")}>{p.name}</h3>
                  <p className="mt-1 max-w-[40ch] text-[16px] leading-6 text-pretty">
                    {p.does}. {p.from}.
                  </p>
                  <ul className="mt-3 grid gap-1.5">
                    {inOrder(conf, conf.sessions.filter((x) => x.by?.includes(p.id))).map((x) => (
                      <li key={x.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2 text-[15px] leading-[22px]">
                        <span aria-hidden="true" className="mt-1.5 size-2.5" style={{ background: `var(--room-${conf.rooms.findIndex((r) => r.id === x.room)})` }} />
                        <span>
                          <button type="button" aria-haspopup="dialog" onClick={() => show(x)} className={cn("max-w-full cursor-pointer rounded-sm text-left font-semibold underline decoration-1 underline-offset-4 hover:decoration-2", focusRing)}>
                            {x.title}
                          </button>{" "}
                          <span className="whitespace-nowrap text-muted-foreground tabular-nums">
                            {dayLabel(x.day, conf.locale, { weekday: "short" })} {readIn(x.day, startOf(x), conf.timeZone, zone).time}
                            {x.left === 0 && ", full"}
                            {ids.includes(x.id) && <span className="font-semibold text-foreground">, in your days</span>}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="tickets" className={cn(wrap, "scroll-mt-4 pt-24")}>
          <Tickets conf={conf} picked={picked} onOrder={onOrder} onReturns={onReturns} heading={h2} />
        </section>

        <section id="venue" aria-labelledby="venue-title" className={cn(wrap, "scroll-mt-4 pt-24 pb-20")}>
          <h2 id="venue-title" className={h2}>
            {conf.venue.name}
          </h2>
          <p className="mt-3 text-[17px] leading-7">{conf.venue.address}</p>
          <div className="mt-8 grid gap-x-16 gap-y-10 @min-[60rem]/cf:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div>
              {plan === undefined ? <Plan conf={conf} /> : plan}
              <p className="mt-5 max-w-[58ch] text-[16px] leading-[26px] text-pretty">{conf.venue.about}</p>
              <p className="mt-3 max-w-[58ch] text-[16px] leading-[26px] text-pretty">{conf.venue.access}</p>
            </div>
            <div>
              <dl className="border-t-2 border-foreground">
                {conf.travel.map((t) => (
                  <div key={t.by} className="grid gap-x-6 border-b border-border py-4 @min-[40rem]/cf:grid-cols-[7rem_minmax(0,1fr)]">
                    <dt className="text-[17px] leading-[26px] font-bold">{t.by}</dt>
                    <dd className="text-[16px] leading-[26px] text-pretty">{t.how}</dd>
                  </div>
                ))}
              </dl>
              <h3 className={cn(DISPLAY, "mt-10 text-[28px] leading-8")}>Where to sleep</h3>
              <ul className="mt-3">
                {conf.stay.map((h) => (
                  <li key={h.name} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 border-b border-border py-3 text-[16px] leading-6">
                    <span className="font-bold">{h.name}</span>
                    <span className="text-right tabular-nums">{h.price}</span>
                    <span className="text-[15px] text-muted-foreground">{h.note}</span>
                    <span className="text-right text-[15px] text-muted-foreground">{h.walk}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-foreground">
        <div className={cn(wrap, "flex flex-wrap justify-between gap-x-10 gap-y-2 py-6 text-[15px] leading-6")}>
          <p>
            {conf.name} {conf.year}, {conf.city}
          </p>
          <p>
            <a href={`mailto:${conf.email}`} className={cn(link, "underline")}>
              {conf.email}
            </a>
          </p>
        </div>
      </footer>

      <Sheet open={sheet} onOpenChange={setSheet} side="bottom" title="Your days" description={summary}>
        <div className="pb-6">{days(true)}</div>
      </Sheet>

      <ResponsiveDialog
        open={open !== null}
        onOpenChange={(v) => !v && setOpen(null)}
        size="lg"
        title={<span className={cn(DISPLAY, "block pt-1 text-[26px] leading-7")}>{s?.title}</span>}
        description={
          s
            ? `${dayLabel(s.day, conf.locale)}, ${s.start}–${s.end}${zone !== conf.timeZone ? ` in ${conf.city} (${readIn(s.day, startOf(s), conf.timeZone, zone).time} in ${splitZone(zone).city})` : ""}, ${conf.rooms.find((r) => r.id === s.room)?.name}`
            : undefined
        }
        footer={(close) =>
          s && (
            <>
              <Button variant="secondary" size="lg" onClick={close}>
                Close
              </Button>
              {pickable(s) ? (
                <Button size="lg" icon={<Plus on={on} />} aria-pressed={on} onClick={() => toggle(s)}>
                  {on ? "In your days" : "Add to your days"}
                </Button>
              ) : (
                swap && (
                  <Button
                    size="lg"
                    onClick={() => {
                      if (!ids.includes(swap.id)) toggle(swap);
                      close();
                    }}
                  >
                    Add {dayLabel(swap.day, conf.locale, { weekday: "long" })} {swap.start} instead
                  </Button>
                )
              )}
            </>
          )
        }
      >
        {s && (
          <div className="grid gap-3 pb-3 text-[16px] leading-[26px]">
            <p className="text-pretty">{s.about}</p>
            {s.bring && <p className="text-pretty">{s.bring}</p>}
            <p className="text-[15px] leading-6 text-muted-foreground">
              {s.kind !== "break" && KINDS[s.kind]}
              {s.streamed && ", streamed"}
              {s.left !== undefined && (s.left === 0 ? ", full" : `, ${s.left} places left`)}
            </p>
            {hits.length > 0 && (
              <p className="border-l-4 border-(--clash) pl-3 text-[15px] leading-6">
                {hits.map((h) => `Overlaps “${h.title}” by ${overlap(h, s)} minutes.`).join(" ")}
              </p>
            )}
            <ul className="mt-1 grid gap-4 border-t border-border pt-4">
              {(s.by ?? []).map((id) => {
                const p = conf.speakers.find((x) => x.id === id);
                return (
                  p && (
                    <li key={id} className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-x-4">
                      <Swatch cloth={p.cloth} className="h-auto w-full" />
                      <p className="text-[15px] leading-[22px]">
                        <strong className="block">{p.name}</strong>
                        {p.does}
                      </p>
                    </li>
                  )
                );
              })}
            </ul>
          </div>
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default ConferenceTemplate;

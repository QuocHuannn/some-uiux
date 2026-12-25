"use client";
/** @registry name="template-band" type="block" title="Band" description="A working band's site where you hear the record from the place you would stand: the page is the floor plan of the next room, and dragging yourself across it changes the mix." */

/**
 * BandTemplate: the floor plan is the player. Choosing a show puts its room on the floor, with one dot for each ticket
 * sold; the visitor's cross decides how loud each of the four players is. A sold-out show leaves the cross in the queue
 * outside, hearing the band through the wall. The songs are played by music.ts, so there are no files to load.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import type { CardInputDetails } from "@/components/ui/some-uiux/card-input/card-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Select } from "@/components/ui/some-uiux/select";
import { Slider } from "@/components/ui/some-uiux/slider";
import { BAND, demoShows, type Band, type Line, type Order, type Room, type Show, type Town } from "./band-data";
import { arrange, dayIn, dayText, firstSpot, hearing, mixAt, openShow, priced, setLine, ticketState, type Spot } from "./band-utils";
import { Basket, type Placed } from "./basket";
import { Merch } from "./merch";
import { createPlayer, secondsOf, type Player } from "./music";
import { Ears, Floor, viewOf } from "./room";
import { DISPLAY, Shows } from "./shows";
import { useFocusAfter } from "./use-focus-after";

export { BAND } from "./band-data";

export interface BandTemplateProps {
  /** Everything on the page, songs included. Default: a made-up surf band from Brno. */
  band?: Band;
  /** The tour, with what is sold. Read again after an order. Reject to show a retry. Default: made-up dates from today on. */
  getShows?: (today: string) => Promise<Show[]>;
  /** Charges the card and returns the order number. Reject with an Error to keep the basket and show its message. */
  onOrder?: (order: Order, card: CardInputDetails) => Promise<string>;
  /** Joins a waiting list and returns the place on it. */
  onWait?: (show: Show, email: string, count: number) => Promise<number>;
  /** Opens on this show, as from a poster. Default the nearest one, or the first. */
  defaultShow?: string;
  /** Where the visitor is, when you know. */
  defaultTown?: Town;
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Black ink on the fluorescent orange of a fly-poster. After dark the paper goes and the ink glows. */
const INK = { light: "#160b06", dark: "#ffe8da" };
const PAPER = { light: "#ff6a2a", dark: "#1b0f0a" };
const lightOf = (paper: string, ink: string): PaletteVars => ({
  "--background": paper,
  "--foreground": ink,
  "--card": "#fffaf6",
  "--card-foreground": "#160b06",
  "--popover": "#fffaf6",
  "--popover-foreground": "#160b06",
  "--muted": `color-mix(in srgb, ${paper} 84%, ${ink})`,
  "--muted-foreground": `color-mix(in srgb, ${ink} 86%, ${paper})`,
  "--ink-soft": `color-mix(in srgb, ${ink} 90%, ${paper})`,
  "--border": `color-mix(in srgb, ${ink} 30%, transparent)`,
  "--input": `color-mix(in srgb, ${ink} 45%, transparent)`,
  "--secondary": `color-mix(in srgb, ${paper} 84%, ${ink})`,
  "--secondary-foreground": ink,
  "--accent": `color-mix(in srgb, ${paper} 84%, ${ink})`,
  "--accent-foreground": ink,
  "--primary": ink,
  "--primary-foreground": "#ffffff",
  "--destructive": "#6b0012",
  "--color-red-600": "#6b0012",
  "--ring": ink,
  "--hover": `color-mix(in srgb, ${paper} 88%, ${ink})`,
  "--vinyl": `color-mix(in srgb, ${paper} 62%, white)`,
  "--print": paper,
  "--cloth": "#17120f",
  "--cloth-in": "#3a302a",
});
const darkOf = (paper: string, ink: string, glow: string, onGlow: string): PaletteVars => ({
  "--background": paper,
  "--foreground": ink,
  "--card": `color-mix(in srgb, ${paper} 93%, ${ink})`,
  "--card-foreground": ink,
  "--popover": `color-mix(in srgb, ${paper} 91%, ${ink})`,
  "--popover-foreground": ink,
  "--muted": `color-mix(in srgb, ${paper} 86%, ${ink})`,
  "--muted-foreground": `color-mix(in srgb, ${ink} 76%, ${paper})`,
  "--ink-soft": `color-mix(in srgb, ${ink} 76%, ${paper})`,
  "--border": `color-mix(in srgb, ${ink} 20%, transparent)`,
  "--input": `color-mix(in srgb, ${ink} 34%, transparent)`,
  "--secondary": `color-mix(in srgb, ${paper} 86%, ${ink})`,
  "--secondary-foreground": ink,
  "--accent": `color-mix(in srgb, ${paper} 86%, ${ink})`,
  "--accent-foreground": ink,
  "--primary": glow,
  "--primary-foreground": onGlow,
  "--destructive": "#ff9f98",
  "--ring": glow,
  "--hover": `color-mix(in srgb, ${paper} 93%, ${ink})`,
  "--vinyl": glow,
  "--print": glow,
  "--cloth": `color-mix(in srgb, ${paper} 60%, black)`,
  "--cloth-in": `color-mix(in srgb, ${paper} 72%, ${ink})`,
});
/* The floor is dark whatever the page does: the lights are on the stage. */
const nightOf = (glow: string, onGlow: string) => `--background:#120e0d;--foreground:#fff6ef;--card:#1f1917;--card-foreground:#fff6ef;--muted:#2e2623;--muted-foreground:#bfb0a8;--border:rgb(255 246 239/.2);--input:rgb(255 246 239/.36);--secondary:#2e2623;--secondary-foreground:#fff6ef;--accent:#2e2623;--accent-foreground:#fff6ef;--popover:#241d1a;--popover-foreground:#fff6ef;--primary:${glow};--primary-foreground:${onGlow};--destructive:#ff9f98;--ring:#ffffff;--floor:#1e1816;--floor-off:#4a403b;--stage:#2c2320;--stage-off:#5a4f49;--wall:#fff6ef;--crowd:#7a6a62;--you:#ffffff;--tape-drums:#ffdb3a;--tape-bass:#45c8ff;--tape-guitar:#5bea84;--tape-organ:#ff6fb5;color-scheme:dark`;
const cssOf = (paper: { light: string; lightInk: string; dark: string; darkInk: string }) => `${paletteCss("band", lightOf(paper.light, paper.lightInk), darkOf(paper.dark, paper.darkInk, paper.light, paper.lightInk))}
[data-palette="band"] .su-band-night{${nightOf(paper.light, paper.lightInk)}}
@keyframes su-band-in{from{opacity:0}to{opacity:1}}
@keyframes su-band-bob{0%,100%{transform:translateY(-.05px)}50%{transform:translateY(.07px)}}
@keyframes su-band-open{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@keyframes su-band-spin{to{transform:rotate(360deg)}}
.su-band-in{animation:su-band-in 380ms ease-out both}
.su-band-bob{animation:su-band-bob .8s ease-in-out infinite}
.su-band-open{animation:su-band-open 260ms cubic-bezier(.2,.85,.3,1) both}
[data-playing="true"] .su-band-spin{animation:su-band-spin 1.34s linear infinite}
@media (prefers-reduced-motion:reduce){.su-band-in,.su-band-bob,.su-band-open,[data-playing="true"] .su-band-spin{animation:none}}`;

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const REFUSED = "4000000000000002";
/** Where the record is heard while there is no show to stand in: a plain room, a little back from the middle. */
const REHEARSAL: Room = { width: 9, depth: 12, stage: [6, 2.8], door: 0.5, tail: 0.6, note: "" };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const PlayGlyph = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="size-4">
    {on ? <path d="M3.5 2.5h3v11h-3ZM9.5 2.5h3v11h-3Z" /> : <path d="M4 2.2v11.6L13.5 8Z" />}
  </svg>
);

export function BandTemplate({ band: b = BAND, getShows, onOrder, onWait, defaultShow, defaultTown, now: fixedNow, theme = "auto", className }: BandTemplateProps) {
  const root = useRef<HTMLDivElement>(null);
  const floor = useRef<HTMLElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const focusSoon = useFocusAfter();
  const [clockNow, setClock] = useState<Date | null>(null);
  useEffect(() => {
    if (fixedNow) return;
    const read = () => setClock(new Date());
    const first = requestAnimationFrame(read);
    const every = setInterval(read, 30000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(every);
    };
  }, [fixedNow]);
  const now = fixedNow ?? clockNow;
  const money = useMemo(() => {
    const full = new Intl.NumberFormat(b.locale, { style: "currency", currency: b.currency });
    const whole = new Intl.NumberFormat(b.locale, { style: "currency", currency: b.currency, maximumFractionDigits: 0 });
    return (cents: number) => (cents % 100 ? full : whole).format(cents / 100);
  }, [b.locale, b.currency]);

  /* ── The tour ── */
  const today = now ? dayIn("UTC", now) : null;
  const [turn, setTurn] = useState(0);
  const [tour, setTour] = useState<{ status: "loading" | "error" | "ready"; shows: Show[] }>({ status: "loading", shows: [] });
  const ask = useRef(getShows);
  useLayoutEffect(() => {
    ask.current = getShows;
  });
  useEffect(() => {
    if (!today) return;
    let stale = false;
    const read = ask.current ?? (async (day: string) => pause(500).then(() => demoShows(day)));
    read(today).then(
      (shows) => !stale && setTour({ status: "ready", shows }),
      // A list that was read once is worth more than an error; an order is checked again anyway.
      () => !stale && setTour((t) => (t.shows.length ? { ...t, status: "ready" } : { status: "error", shows: [] })),
    );
    return () => {
      stale = true;
    };
  }, [today, turn]);
  /** What was bought on this page, on top of a demo that forgets it. */
  const [bought, setBought] = useState<Line[]>([]);
  const gone = useCallback((id: string) => bought.reduce((a, l) => a + (l.id === id ? l.count : 0), 0), [bought]);
  const shows = useMemo(() => (getShows ? tour.shows : tour.shows.map((s) => ({ ...s, sold: Math.min(s.capacity, s.sold + gone(`show:${s.id}`)) }))), [tour.shows, gone, getShows]);
  const stocked = useMemo(() => (onOrder ? b : { ...b, items: b.items.map((i) => ({ ...i, variants: i.variants.map((v) => ({ ...v, stock: Math.max(0, v.stock - gone(`${i.id}:${v.id}`)) })) })) }), [b, gone, onOrder]);

  /* ── Where the visitor is ── */
  const [town, setTown] = useState<Town | null>(defaultTown ?? null);
  const [finding, setFinding] = useState<"no" | "busy" | "denied">("no");
  const towns = useMemo(() => [...new Map([...b.towns, ...tour.shows.map((s) => s.town), ...(defaultTown ? [defaultTown] : [])].map((t) => [t.name, t])).values()].sort((x, y) => x.name.localeCompare(y.name, b.locale)), [b.towns, b.locale, tour.shows, defaultTown]);
  const list = useMemo(() => (now ? arrange(shows, town, now) : []), [shows, town, now]);
  const nearest = town && now ? list.find((x) => ticketState(x.show, now).is !== "cancelled") : undefined;
  const locate = () => {
    if (!navigator.geolocation) return setFinding("denied");
    setFinding("busy");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setFinding("no");
        setTown({ name: "Where you are", country: "", lat: p.coords.latitude, lon: p.coords.longitude });
        setPicked(null);
      },
      () => setFinding("denied"),
      { timeout: 10000, maximumAge: 600000 },
    );
  };

  /* ── The room ── */
  const [picked, setPicked] = useState<string | null>(defaultShow ?? null);
  const show = useMemo(() => (now ? openShow(list, picked, !!town, now) : null), [list, picked, town, now]);
  const view = useMemo(() => viewOf(tour.shows), [tour.shows]);
  // One spot a room, so going back to a room is going back to your place in it.
  const [spots, setSpots] = useState<Record<string, Spot>>({});
  const spot = useMemo(() => (show ? (spots[show.id] ?? firstSpot(show.room)) : { x: 0, y: 0 }), [show, spots]);
  const [waiting, setWaiting] = useState<Record<string, number>>({});
  const state = show && now ? ticketState(show, now) : null;
  const queue = show && state?.is === "full" ? (waiting[show.id] ?? (show.waiting ?? 0) + 1) - 1 : null;
  const off = state?.is === "cancelled";

  /* ── The record ── */
  const player = useRef<Player | null>(null);
  const [song, setSong] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [silent, setSilent] = useState(false);
  const [at, setAt] = useState(0);
  const lengths = useMemo(() => b.songs.map(secondsOf), [b.songs]);
  const current = b.songs[song]!;
  const outside = queue !== null;
  const mix = useMemo(() => (show ? mixAt(show.room, b.members, spot, outside) : mixAt(REHEARSAL, b.members, firstSpot(REHEARSAL))), [show, b.members, spot, outside]);
  useEffect(() => {
    player.current?.mix(mix);
  }, [mix]);
  useEffect(() => () => player.current?.close(), []);
  useEffect(() => {
    if (!playing) return;
    const every = setInterval(() => setAt(player.current?.at() ?? 0), 250);
    return () => clearInterval(every);
  }, [playing]);
  const stop = useCallback(() => {
    player.current?.pause();
    setAt(player.current?.at() ?? 0);
    setPlaying(false);
  }, []);
  const play = async (i: number, seconds: number) => {
    player.current ??= createPlayer(b.songs, mix, (n) => {
      setSong(n);
      setAt(0);
    }, () => {
      setPlaying(false);
      setSong(0);
      setAt(0);
    });
    setSilent(false);
    setStarted(true);
    setSong(i);
    setPlaying(true);
    // An empty stage has nobody on it: go to the next room where there is a band.
    if (off) setPicked(null);
    try {
      await player.current.play(i, seconds);
      setAt(player.current.at());
    } catch {
      setPlaying(false);
      setSilent(true);
    }
  };
  // From where the slider stands, also when it was moved before the first press.
  const toggle = (i = song) => (playing && i === song ? stop() : void play(i, i === song ? at : 0));
  const choose = (id: string) => {
    setPicked(id);
    const next = shows.find((s) => s.id === id);
    if (next?.cancelled && playing) stop();
    // The night that was open above folds up, which can carry the pressed one out of sight.
    requestAnimationFrame(() => requestAnimationFrame(() => root.current?.querySelector(`[data-show="${id}"] h3`)?.scrollIntoView({ block: "nearest" })));
  };

  // The small player at the foot of the page takes over when the one under the floor is out of sight.
  const [floorSeen, setFloorSeen] = useState(true);
  useEffect(() => {
    const el = controls.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setFloorSeen(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* ── The basket ── */
  const [lines, setLines] = useState<Line[]>([]);
  const [open, setOpen] = useState(false);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [said, setSaid] = useState("");
  const inBasket = (id: string) => lines.find((l) => l.id === id)?.count ?? 0;
  const basket = now ? priced(stocked, shows, lines, now) : [];
  const pieces = lines.reduce((a, l) => a + l.count, 0);
  const add = (id: string, count: number, most: number, what: string) => {
    setPlaced(null);
    setLines((all) => setLine(all, id, inBasket(id) + count, most));
    setSaid(`${what} in the basket.`);
  };
  const order = async (o: Order, card: CardInputDetails) => {
    try {
      let number: string;
      if (onOrder) number = await onOrder(o, card);
      else {
        await pause(1000);
        if (card.digits === REFUSED) throw new Error("Your bank said no to this card. Nothing was taken, and the basket is as you left it. Try another card.");
        number = `DL-${(Math.imul(o.total + o.name.length * 131, 2654435761) >>> 16).toString().padStart(5, "0")}`;
      }
      setPlaced({ order: o, number, lines: basket });
      setBought((all) => [...all, ...o.lines]);
      setLines([]);
    } finally {
      if (getShows) setTurn((n) => n + 1);
    }
  };
  const wait = async (s: Show, email: string, count: number) => {
    const place = onWait ? await onWait(s, email, count) : await pause(800).then(() => (s.waiting ?? 0) + 1);
    setWaiting((all) => ({ ...all, [s.id]: place }));
  };

  const paper = b.paper ?? { light: PAPER.light, lightInk: INK.light, dark: PAPER.dark, darkInk: INK.dark };
  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
  const playName = off ? `Play ${current.title} in another room` : playing ? `Pause ${current.title}` : `Play ${current.title}`;
  const dateOf = (s: Show) => dayText(s.day, b.locale, { weekday: "long", day: "numeric", month: "long" });

  return (
    <div
      ref={root}
      data-palette="band"
      data-theme={theme === "auto" ? undefined : theme}
      data-playing={playing}
      className={cn("@container/band min-h-full bg-background text-foreground [--display:var(--su-display,'Helvetica_Neue',Haettenschweiler,'Arial_Narrow','Liberation_Sans_Narrow',Impact,sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style>{cssOf(paper)}</style>
      <MotionStyle />

      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b-2 border-foreground px-5 py-3 @min-[60rem]/band:px-8">
        <p className={cn(DISPLAY, "text-[24px] leading-none")}>{b.name}</p>
        <nav aria-label="Page" className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px] font-medium">
          <a href="#shows" className={link}>
            Shows
          </a>
          <a href="#record" className={link}>
            Record
          </a>
          <a href="#table" className={link}>
            Table
          </a>
          <button type="button" onClick={() => setOpen(true)} className={cn("cursor-pointer rounded-[min(4px,calc(var(--radius,1rem)*99))] bg-foreground px-3 py-1.5 font-semibold text-background", focusRing)}>
            Basket{pieces ? ` (${pieces})` : ""}
          </button>
        </nav>
      </header>
      <p role="status" className="sr-only">
        {said}
      </p>

      <main>
        <div className="@min-[60rem]/band:grid @min-[60rem]/band:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
          <div className="px-5 pt-7 pb-6 @min-[60rem]/band:col-start-2 @min-[60rem]/band:row-start-1 @min-[60rem]/band:px-8 @min-[60rem]/band:pt-10">
            <h1 className={cn(DISPLAY, "text-[56px] leading-[0.86] text-balance @min-[44rem]/band:text-[84px] @min-[76rem]/band:text-[104px]")}>{b.headline}</h1>
            <p className="mt-5 max-w-[54ch] text-[17px] leading-relaxed">{b.lead}</p>
          </div>

          <section ref={floor} id="floor" aria-label="The room" className="su-band-night dark overflow-x-clip bg-background text-foreground @min-[60rem]/band:col-start-1 @min-[60rem]/band:row-span-2 @min-[60rem]/band:row-start-1">
            <div className="flex flex-col px-5 pt-4 pb-5 @min-[60rem]/band:sticky @min-[60rem]/band:top-0 @min-[60rem]/band:h-[calc(100svh-3.75rem)] @min-[60rem]/band:max-h-[68rem] @min-[60rem]/band:min-h-[44rem] @min-[60rem]/band:px-8">
              <div className="flex items-baseline justify-between gap-6">
                <h2 className={cn(DISPLAY, "min-w-0 text-[26px] leading-none")}>{show ? show.venue : tour.status === "loading" ? "Finding the room" : "No room yet"}</h2>
                {show && (
                  <p className="flex-none text-end text-[14px] tabular-nums text-muted-foreground">
                    {off ? "Nobody in" : state?.is === "soon" ? "Not on sale yet" : `${show.sold} of ${show.capacity} sold`}
                  </p>
                )}
              </div>
              <div className="mt-3 flex min-h-0 flex-1 items-start justify-center @min-[60rem]/band:[container-type:size]">
                <Floor band={b} show={show} view={view} spot={spot} onSpot={(s) => show && setSpots((all) => ({ ...all, [show.id]: s }))} queue={queue} playing={playing} beat={60 / current.bpm} player={player} className="w-full max-w-[31rem] @min-[60rem]/band:max-w-none @min-[60rem]/band:w-[min(100cqw,calc(100cqh*18.4/23))]" />
              </div>
              <p role="status" className="mt-3 min-h-[2.8em] text-[15px] leading-snug @min-[60rem]/band:min-h-[1.4em]">
                {!show ? "" : off ? "The lights are on and the stage is empty. Pick another night to hear us." : queue !== null ? `Sold out, so you’re outside with ${queue === 0 ? "nobody" : queue === 1 ? "one other" : `${queue} others`}, hearing it through the wall.` : hearing(show.room, b.members, spot)}
              </p>
              <div ref={controls} className="mt-3 flex items-center gap-4">
                <button type="button" aria-label={playName} onClick={() => toggle()} className={cn("grid size-12 flex-none cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-(--su-dur-fast) active:scale-95 motion-reduce:transform-none", focusRing)}>
                  <PlayGlyph on={playing} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline justify-between gap-4 text-[15px]">
                    <span className="truncate font-semibold">{current.title}</span>
                    <span className="flex-none text-[13px] text-muted-foreground tabular-nums">
                      {clock(at)} / {clock(lengths[song] ?? 0)}
                    </span>
                  </p>
                  <Slider
                    aria-label={`Place in ${current.title}`}
                    className="mt-1.5"
                    min={0}
                    max={Math.floor(lengths[song] ?? 1)}
                    value={Math.min(Math.floor(at), Math.floor(lengths[song] ?? 1))}
                    onValueChange={(v) => {
                      setAt(v);
                      player.current?.seek(v);
                    }}
                    formatValue={clock}
                  />
                </div>
              </div>
              {silent && (
                <p role="alert" className="mt-3 text-[14px] leading-relaxed font-medium text-destructive">
                  Your browser gave us no sound. Press play once more, or check whether this tab is muted.
                </p>
              )}
              {show && (
                <div className="mt-4">
                  <Ears band={b} show={show} spot={spot} outside={outside} />
                </div>
              )}
            </div>
          </section>

          <section id="shows" aria-labelledby="shows-title" className="scroll-mt-2 pb-14 @min-[60rem]/band:col-start-2 @min-[60rem]/band:row-start-2">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-5 pt-8 pb-5 @min-[60rem]/band:px-8 @min-[60rem]/band:pt-4">
              <h2 id="shows-title" className={cn(DISPLAY, "text-[40px] leading-none")}>
                {town ? "Nearest first" : "On the road"}
              </h2>
              <div className="flex w-full flex-wrap items-end gap-x-3 gap-y-2 @min-[30rem]/band:w-auto">
                <FormField label="Where are you?" reserve={false} className="min-w-0 flex-1 @min-[30rem]/band:w-52 @min-[30rem]/band:flex-none">
                  <Select
                    size="lg"
                    value={town ? town.name : ""}
                    onChange={(e) => {
                      setTown(towns.find((t) => t.name === e.target.value) ?? null);
                      setFinding("no");
                      setPicked(null);
                    }}
                    options={[{ value: "", label: "Anywhere, by date" }, ...(town && !towns.includes(town) && !towns.some((t) => t.name === town.name) ? [{ value: town.name, label: town.name }] : []), ...towns.map((t) => ({ value: t.name, label: `${t.name}, ${t.country}` }))]}
                  />
                </FormField>
                <Button size="lg" variant="secondary" loading={finding === "busy"} onClick={locate}>
                  Find me
                </Button>
              </div>
              {finding === "denied" && (
                <p role="alert" className="w-full text-[15px] leading-relaxed font-medium">
                  Your browser won’t say where you are. Pick the nearest town instead.
                </p>
              )}
              {town && nearest && (
                <p role="status" className="w-full text-[15px] leading-relaxed">
                  {nearest.km! > 600 ? `Nothing close, sorry: ${nearest.show.town.name} is ${nearest.km!.toLocaleString(b.locale)} km away. Write to us and we’ll look at a map.` : `${nearest.show.town.name} on ${dateOf(nearest.show)}, ${nearest.km! < 15 ? "right where you are" : `${nearest.km} km away`}.`}
                </p>
              )}
            </div>
            {tour.status === "error" ? (
              <div role="alert" className="mx-5 border-y-2 border-foreground py-8 @min-[60rem]/band:mx-8">
                <p className="max-w-[44ch] text-[17px] leading-relaxed">The list of shows didn’t load. We’re still going, honestly.</p>
                <Button
                  size="lg"
                  className="mt-4"
                  onClick={() => {
                    setTour({ status: "loading", shows: [] });
                    setTurn((n) => n + 1);
                  }}
                >
                  Try again
                </Button>
              </div>
            ) : tour.status === "loading" || !now ? (
              <ul aria-label="Loading the shows" aria-busy="true" className="border-t-2 border-foreground">
                {Array.from({ length: 6 }, (_, i) => (
                  <li key={i} className="flex h-[4.75rem] items-center gap-5 border-b-2 border-foreground px-5 @min-[60rem]/band:px-8">
                    <span className="h-9 w-10 bg-muted" />
                    <span className="h-8 bg-muted" style={{ width: `${34 + ((i * 17) % 30)}%` }} />
                  </li>
                ))}
              </ul>
            ) : list.length ? (
              <Shows
                band={b}
                shows={list}
                now={now}
                money={money}
                value={show?.id ?? null}
                onValueChange={choose}
                inBasket={(id) => inBasket(`show:${id}`)}
                onAdd={(s, n) => add(`show:${s.id}`, n, Math.min(b.tickets.perOrder, s.capacity - s.sold), `${n === 1 ? "One ticket" : `${n} tickets`} for ${s.town.name}`)}
                onBasket={() => setOpen(true)}
                waiting={waiting}
                onWait={wait}
                onLeave={(s) => {
                  setWaiting((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== s.id)));
                  focusSoon(() => root.current?.querySelector<HTMLElement>(`[data-show="${s.id}"] input`));
                }}
                onRoom={() => floor.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
              />
            ) : (
              <div className="mx-5 border-y-2 border-foreground py-8 @min-[60rem]/band:mx-8">
                <p className="max-w-[44ch] text-[17px] leading-relaxed">
                  No shows right now. We’re writing. If you have a room, a socket and forty friends, write to{" "}
                  <a href={`mailto:${b.contact.email}`} className={cn("rounded-sm font-semibold underline underline-offset-4", focusRing)}>
                    {b.contact.email}
                  </a>
                  .
                </p>
              </div>
            )}
          </section>
        </div>

        <section id="record" aria-labelledby="record-title" className="scroll-mt-0 border-t-2 border-foreground px-5 py-14 @min-[60rem]/band:px-8 @min-[60rem]/band:py-20">
          <div className="grid gap-x-16 gap-y-8 @min-[60rem]/band:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <div className="min-w-0">
              <h2 id="record-title" className={cn(DISPLAY, "text-[56px] leading-[0.88] @min-[44rem]/band:text-[76px]")}>
                {b.record.title}
              </h2>
              <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed">{b.record.text}</p>
              <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-muted-foreground">{b.record.made}</p>
            </div>
            <ol className="border-t-2 border-foreground">
              {b.songs.map((s, i) => {
                const on = i === song && started;
                return (
                  <li key={s.id} className="border-b-2 border-foreground">
                    <button type="button" aria-label={`${playing && i === song ? "Pause" : "Play"} ${s.title}, ${clock(lengths[i]!)}`} onClick={() => toggle(i)} className={cn("grid w-full cursor-pointer grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-4 py-3.5 text-start transition-colors hover:bg-(--hover)", focusRing)}>
                      <span className="grid size-8 place-items-center rounded-full bg-foreground text-background">
                        <PlayGlyph on={playing && i === song} />
                      </span>
                      <span className="min-w-0">
                        <span className={cn(DISPLAY, "block text-[24px] leading-[1.05]", on && "underline decoration-[3px] underline-offset-4")}>{s.title}</span>
                        <span className="mt-1 block text-[14.5px] leading-snug text-(--ink-soft)">{s.note}</span>
                      </span>
                      <span className="text-[15px] font-semibold tabular-nums">{clock(lengths[i]!)}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section id="table" aria-labelledby="table-title" className="scroll-mt-0 border-t-2 border-foreground px-5 py-14 @min-[60rem]/band:px-8 @min-[60rem]/band:py-20">
          <h2 id="table-title" className={cn(DISPLAY, "text-[56px] leading-[0.88] @min-[44rem]/band:text-[76px]")}>
            The table by the door
          </h2>
          <p className="mt-4 max-w-[54ch] text-[17px] leading-relaxed">{b.itemsLead}</p>
          <div className="mt-10">
            <Merch band={stocked} money={money} inBasket={inBasket} onAdd={(id, most) => add(id, 1, most, priced(b, shows, [{ id, count: 1 }], now ?? new Date(0))[0]?.name ?? "It")} onBasket={() => setOpen(true)} />
          </div>
        </section>

        <section aria-labelledby="about-title" className="grid gap-x-16 gap-y-8 border-t-2 border-foreground px-5 py-14 @min-[60rem]/band:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] @min-[60rem]/band:px-8 @min-[60rem]/band:py-20">
          <div className="min-w-0">
            <h2 id="about-title" className={cn(DISPLAY, "text-[40px] leading-[0.92]")}>
              Before you come
            </h2>
            <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed">{b.about.text}</p>
          </div>
          <dl className="grid h-fit gap-x-10 gap-y-6 text-[16px] leading-relaxed @min-[44rem]/band:grid-cols-2">
            {b.about.facts.map((f) => (
              <div key={f.q} className="min-w-0">
                <dt className="font-semibold">{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 border-t-2 border-foreground px-5 py-6 text-[15px] @min-[60rem]/band:px-8">
        <p>{b.what}</p>
        <p>
          {b.contact.booking}.{" "}
          <a href={`mailto:${b.contact.email}`} className={cn(link, "inline-block max-w-full font-medium wrap-anywhere")}>
            {b.contact.email}
          </a>
        </p>
      </footer>

      {started && !floorSeen && (
        <div className="su-band-night dark sticky bottom-0 z-20 flex items-center gap-4 bg-background px-5 py-2.5 text-foreground @min-[60rem]/band:px-8">
          <button type="button" aria-label={playName} onClick={() => toggle()} className={cn("grid size-10 flex-none cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground", focusRing)}>
            <PlayGlyph on={playing} />
          </button>
          <p className="min-w-0 flex-1 truncate text-[15px]">
            <span className="font-semibold">{current.title}</span>
            {show && <span className="text-muted-foreground"> from {queue !== null ? "outside" : "your place at"} {show.venue}</span>}
          </p>
          <a href="#floor" className={cn(link, "flex-none text-[15px] font-medium underline")}>
            Move
          </a>
        </div>
      )}

      <Basket band={b} lines={basket} money={money} open={open} onOpenChange={setOpen} onCount={(id, n) => setLines((all) => setLine(all, id, n))} onOrder={order} placed={placed} />
    </div>
  );
}

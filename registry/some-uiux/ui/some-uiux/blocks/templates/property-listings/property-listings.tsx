"use client";
/** @registry name="template-property-listings" type="block" title="Property Listings" description="The website of a local estate agency where the street answers your filters: every home is drawn as the front of its building at one scale, and the shutters open on the ones that fit while you are still choosing. Counts before you apply and ways out of an empty search, a list and a drawn map that follow each other, saved homes side by side, a home page with a floor plan and a bill you can turn up and down, and viewings on real times." */

/**
 * PropertyListingsTemplate: two wishes drive the page. The draft is what the filters say now, and the street shows it at
 * once; the applied one fills the list and the map when the button with the count is pressed. A home opens at its own
 * address (#home/via-ripa-14), so Back, a shared link and a reload work without a router. Saved homes and booked
 * viewings are kept in localStorage.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { RangeHistogramSlider } from "@/components/ui/some-uiux/range-histogram-slider/range-histogram-slider";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Compare } from "./compare";
import { FACADE_CSS, Facade, ShutterMark, facadeWidth } from "./facade";
import { HomePage, SaveButton } from "./home-page";
import { LAKE, type Agency, type Home } from "./property-listings-data";
import {
  ANY,
  MOST_SIDE,
  NOTHING,
  area,
  bedrooms,
  bedsLabel,
  dayText,
  demoViewings,
  fits,
  floorLabel,
  headline,
  isOver,
  isoDay,
  money,
  parseKept,
  readKept,
  sameWish,
  subscribeKept,
  timeText,
  waysOut,
  wishWords,
  writeKept,
  type Kept,
  type Viewing,
  type ViewingDay,
  type ViewingRequest,
  type Wish,
} from "./property-listings-utils";
import { RegionMap, inView, wholeMap, type MapView } from "./region-map";
import { ViewingForm, useNow } from "./viewing";

export interface PropertyListingsTemplateProps {
  /** The agency, its map and its homes. Default: a made-up agency on a made-up lake. */
  agency?: Agency;
  /** What the filters say on a first visit. */
  defaultWish?: Wish;
  /** Homes saved on a first visit. */
  defaultSaved?: string[];
  /** The diary for one home: days with their times. A rejection shows a message with Try again. */
  getViewings?: (homeId: string) => Promise<ViewingDay[]>;
  /** Books a viewing, or moves `previous`, and returns its reference. Reject with an Error to keep the form and show its message. */
  onRequest?: (request: ViewingRequest, previous: Viewing | null) => Promise<string>;
  onCancel?: (viewing: Viewing, home: Home) => Promise<void>;
  /** Puts an address on the list of a home that is under offer. */
  onWait?: (home: Home, email: string) => Promise<void>;
  /** localStorage key for saved homes and viewings. Null keeps them in memory only. */
  storageKey?: string | null;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Lake air, shutter green, and the yellow of a lit window. */
const LIGHT: PaletteVars = {
  "--background": "#f3f7f6",
  "--foreground": "#0c2a33",
  "--card": "#ffffff",
  "--card-foreground": "#0c2a33",
  "--popover": "#ffffff",
  "--popover-foreground": "#0c2a33",
  "--muted": "#e1ebe9",
  "--muted-foreground": "#48626a",
  "--border": "rgb(12 42 51 / 0.2)",
  "--input": "rgb(12 42 51 / 0.32)",
  "--secondary": "#e1ebe9",
  "--secondary-foreground": "#0c2a33",
  "--accent": "#e1ebe9",
  "--accent-foreground": "#0c2a33",
  "--primary": "#1c6248",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a92a1c",
  "--ring": "#0d5a69",
  "--sky": "#d3e6ec",
  "--hill": "#a9c79a",
  "--hill-far": "#c0d8c4",
  "--tree": "#3f7a52",
  "--quay": "#b7b2a3",
  "--quay-ink": "#17262a",
  "--shutter": "#1c6248",
  "--sun": "#ffcb4d",
  "--sun-soft": "#fdebb8",
  "--plan-wall": "#0c2a33",
  "--plan-line": "#3c5a63",
  "--plan-floor": "#ffffff",
  "--plan-out": "#dfeadb",
  "--land": "#dbe7c6",
  "--land-2": "#c9dbae",
  "--land-3": "#b3cb96",
  "--roofs": "#9db27f",
  "--shore": "#f1f3e2",
  "--lake": "#7fc3cc",
  "--lake-line": "#ffffff",
  "--lake-ink": "#0b3f4a",
  "--road": "#ffffff",
  "--rail": "#6f7a6a",
  "--map-ink": "#0c2a33",
  "--marker": "#1c6248",
  "--marker-ink": "#ffffff",
  "--marker-on": "#0c2a33",
  "--marker-on-ink": "#ffffff",
  "--shut": "#6d8465",
};
const DARK: PaletteVars = {
  "--background": "#08161f",
  "--foreground": "#e6f0ee",
  "--card": "#10232e",
  "--card-foreground": "#e6f0ee",
  "--popover": "#152c39",
  "--popover-foreground": "#e6f0ee",
  "--muted": "#17303d",
  "--muted-foreground": "#9db5ba",
  "--border": "rgb(214 238 240 / 0.18)",
  "--input": "rgb(214 238 240 / 0.28)",
  "--secondary": "#17303d",
  "--secondary-foreground": "#e6f0ee",
  "--accent": "#17303d",
  "--accent-foreground": "#e6f0ee",
  "--primary": "#ffcf73",
  "--primary-foreground": "#271a00",
  "--destructive": "#ff9d8a",
  "--ring": "#ffcf73",
  "--sky": "#0d2231",
  "--hill": "#10302f",
  "--hill-far": "#122c38",
  "--tree": "#1d4d40",
  "--quay": "#2b3b40",
  "--quay-ink": "#e6f0ee",
  "--shutter": "#4f9a78",
  "--sun": "#ffcf73",
  "--sun-soft": "#3a3118",
  "--plan-wall": "#c9dcdc",
  "--plan-line": "#8fa9ae",
  "--plan-floor": "#0d1f29",
  "--plan-out": "#16302c",
  "--land": "#13302c",
  "--land-2": "#193b34",
  "--land-3": "#20473d",
  "--roofs": "#33594d",
  "--shore": "#294b45",
  "--lake": "#0a2836",
  "--lake-line": "#3b6a78",
  "--lake-ink": "#a9ced6",
  "--road": "#3d5f58",
  "--rail": "#6f8f86",
  "--map-ink": "#e6f0ee",
  "--marker": "#ffcf73",
  "--marker-ink": "#271a00",
  "--marker-on": "#ffffff",
  "--marker-on-ink": "#08161f",
  "--shut": "#54766d",
};
/* Gill Sans draws its 1 as a bare stroke, which turns €1,011 into a fence. Its letters are used, and figures come from the next face. */
const CSS = `@font-face{font-family:"su-enamel";src:local("GillSans-SemiBold"),local("Gill Sans SemiBold"),local("Gill Sans Nova SemiBold"),local("Gill Sans MT Bold");font-weight:600;unicode-range:U+20-2F,U+3A-24F,U+2010-2026}@font-face{font-family:"su-figures";src:local("Seravek-Medium"),local("Seravek Medium"),local("Calibri Bold");font-weight:600;unicode-range:U+30-39,U+20AC}
${paletteCss("property", LIGHT, DARK)}${FACADE_CSS}
[data-su-ground]{--background:var(--ground);--foreground:#eefaf9;--card:color-mix(in oklab,var(--ground) 86%,#fff);--muted:color-mix(in oklab,var(--ground) 78%,#000);--muted-foreground:#dff1f1;--border:rgb(255 255 255/.34);--input:rgb(255 255 255/.4);--secondary:color-mix(in oklab,var(--ground) 82%,#fff);--secondary-foreground:#eefaf9;--accent:color-mix(in oklab,var(--ground) 82%,#fff);--accent-foreground:#eefaf9;--primary:#ffcb4d;--primary-foreground:#271a00;--su-accent:#ffcb4d;--su-accent-foreground:#271a00;--ring:#ffcb4d;--ground:var(--ground-day);color:var(--foreground);background:var(--ground)}
:where(.dark) [data-su-ground],[data-theme="dark"] [data-su-ground]{--ground:var(--ground-night);--card:color-mix(in oklab,var(--ground) 82%,#fff)}
[data-theme="light"] [data-su-ground]{--ground:var(--ground-day)}
[data-su-ground] [role=slider]{background:#f4fbfa}
[data-palette="property"]{--m:9px}
[data-palette="property"] [data-su-street]{--m:clamp(10.5px,calc((100cqw - 4.5rem)/var(--long)),17px)}`;

/** The humanist sans of enamel signs and old tourist maps, from the system where it has one. */
const DISPLAY = "[font-family:su-enamel,su-figures,Seravek,Cabin,Ubuntu,Calibri,'Trebuchet_MS',ui-sans-serif,system-ui,sans-serif] font-semibold tracking-[-0.01em]";

const demoRequest = async (r: ViewingRequest) => {
  await new Promise((done) => setTimeout(done, 1100));
  return `V-${r.homeId.length}${String(Math.floor(r.start.getTime() / 3600000) % 1000).padStart(3, "0")}`;
};
const demoWait = async () => {
  await new Promise((done) => setTimeout(done, 800));
};

const subscribeHash = (cb: () => void) => {
  addEventListener("hashchange", cb);
  return () => removeEventListener("hashchange", cb);
};
const readHash = () => {
  const text = location.hash.slice(1);
  try {
    return decodeURIComponent(text);
  } catch {
    // Half an escape, from a link that was cut off.
    return text;
  }
};
const hrefOf = (h: Home) => `#home/${h.id}`;

const homesWord = (k: number) => `${k} ${k === 1 ? "home" : "homes"}`;

const SORTS = [
  { value: "cheap", label: "Cheapest first" },
  { value: "large", label: "Largest first" },
  { value: "new", label: "Newest first" },
];

/** An empty search: the single changes that bring homes back, each with its count. */
function WaysOut({ agency, wish, onUse }: { agency: Agency; wish: Wish; onUse: (w: Wish) => void }) {
  const list = waysOut(wish, agency);
  return (
    <div>
      <p className="text-[16px] font-medium">{list.length ? "Nothing has all of that. Each of these changes one thing:" : "Nothing comes close to that. It asks for more than one thing we do not have."}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {list.map((o) => (
          <li key={o.id}>
            <Button variant="secondary" onClick={() => onUse(o.wish)}>
              {o.label}: {homesWord(o.count)}
            </Button>
          </li>
        ))}
        <li>
          <Button variant="ghost" onClick={() => onUse({ ...ANY, deal: wish.deal })}>
            Start again
          </Button>
        </li>
      </ul>
    </div>
  );
}

function Cypress({ h }: { h: number }) {
  return (
    <svg viewBox="0 0 10 40" aria-hidden="true" preserveAspectRatio="none" className="mb-0 flex-none text-(--tree)" style={{ height: `calc(var(--m) * ${h})`, width: `calc(var(--m) * ${h * 0.2})` }}>
      <path d="M5 0C7 9 9.5 20 9 30 8.6 36 7 38 5.6 38V40H4.4V38C3 38 1.4 36 1 30 .5 20 3 9 5 0Z" fill="currentColor" />
    </svg>
  );
}

export function PropertyListingsTemplate({ agency: a = LAKE, defaultWish = ANY, defaultSaved, getViewings, onRequest = demoRequest, onCancel = demoWait, onWait = demoWait, storageKey, theme = "auto", className }: PropertyListingsTemplateProps) {
  /* What is kept. */
  const key = storageKey ?? `su-property:${a.name}`;
  const stored = storageKey !== null;
  const raw = useSyncExternalStore(subscribeKept, () => readKept(key, stored), () => null);
  const kept = useMemo<Kept>(() => parseKept(raw, defaultSaved ? { ...NOTHING, saved: defaultSaved, side: defaultSaved.slice(0, MOST_SIDE) } : NOTHING, a.homes), [raw, defaultSaved, a.homes]);
  // Read fresh when writing: a booking answers late, and something else may have been kept meanwhile.
  const keep = (change: (k: Kept) => Partial<Kept>) => {
    const k = parseKept(readKept(key, stored), kept, a.homes);
    writeKept(key, stored, { ...k, ...change(k) });
  };
  const put = <T,>(o: Record<string, T>, id: string, v: T | null) => Object.fromEntries([...Object.entries(o).filter(([k]) => k !== id), ...(v === null ? [] : [[id, v] as const])]);
  const now = useNow();

  const [said, setSaid] = useState("");
  const toggleSave = (h: Home) => {
    const on = kept.saved.includes(h.id);
    keep((k) => ({
      saved: on ? k.saved.filter((i) => i !== h.id) : [...k.saved, h.id],
      side: on ? k.side.filter((i) => i !== h.id) : k.side.length < MOST_SIDE ? [...k.side, h.id] : k.side,
    }));
    setSaid(`${h.title} ${on ? "taken off your list" : "saved"}. ${kept.saved.length + (on ? -1 : 1)} saved.`);
  };

  /* What is wished for. */
  const [draft, setDraft] = useState(defaultWish);
  const [wish, setWish] = useState(defaultWish);
  const patch = (p: Partial<Wish>) => setDraft((d) => ({ ...d, ...p }));
  const count = (w: Wish) => a.homes.filter((h) => fits(h, w, a.loan)).length;
  const fitting = useMemo(() => new Set(a.homes.filter((h) => fits(h, draft, a.loan)).map((h) => h.id)), [a, draft]);
  const n = fitting.size;
  const prices = useMemo(() => a.homes.filter((h) => h.deal === draft.deal).map((h) => headline(h, a.loan)), [a, draft.deal]);
  const step = draft.deal === "rent" ? 50 : 10000;
  const least = Math.floor(Math.min(...prices) / step) * step;
  const most = Math.ceil(Math.max(...prices) / step) * step;
  const hasBoth = new Set(a.homes.map((h) => h.deal)).size > 1;
  const pending = !sameWish(draft, wish);

  /* The list and the map. */
  const [sort, setSort] = useState("cheap");
  const [tab, setTab] = useState<"all" | "saved">("all");
  const [active, setActive] = useState<string | null>(null);
  const [view, setView] = useState<MapView>(() => wholeMap(a.region));
  const results = useMemo(() => {
    const by: Record<string, (x: Home, y: Home) => number> = {
      cheap: (x, y) => headline(x, a.loan) - headline(y, a.loan),
      large: (x, y) => area(y) - area(x),
      new: (x, y) => Number(!!y.isNew) - Number(!!x.isNew) || headline(x, a.loan) - headline(y, a.loan),
    };
    return a.homes.filter((h) => fits(h, wish, a.loan)).sort(by[sort]);
  }, [a, wish, sort]);
  const savedHomes = kept.saved.flatMap((id) => a.homes.find((h) => h.id === id) ?? []);
  const shown = tab === "saved" ? savedHomes : results.filter((h) => inView(view, a.region, h.map));
  const listHeading = useRef<HTMLHeadingElement>(null);
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Ways out and Clear go away once pressed: the button they lead to takes the focus. */
  const filters = useRef<HTMLDivElement>(null);
  const retry = (w: Wish) => {
    setDraft(w);
    requestAnimationFrame(() => filters.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }));
  };

  const apply = (w: Wish) => {
    setDraft(w);
    setWish(w);
    setTab("all");
    setView(wholeMap(a.region));
    requestAnimationFrame(() => {
      listHeading.current?.focus({ preventScroll: true });
      listHeading.current?.closest("section")?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
    });
  };

  /* Where we are. */
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const [route, setRoute] = useState("");
  // #viewing and the page's own sections keep the home that is open.
  const asked = hash.startsWith("home/") || hash === "compare" ? hash : hash === "" || hash === "homes" ? "" : route;
  if (asked !== route) setRoute(asked);
  const home = asked.startsWith("home/") ? (a.homes.find((h) => h.id === asked.slice(5)) ?? null) : null;
  const gone = asked.startsWith("home/") && !home;
  const heading = useRef<HTMLHeadingElement>(null);
  const formHeading = useRef<HTMLHeadingElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const left = useRef<{ y: number; by: "row" | "front" | "home" } | null>(null);
  const place = home ? `home/${home.id}` : asked === "compare" ? "compare" : "";
  const before = useRef<string | null>(null);
  useEffect(() => {
    const was = before.current;
    before.current = place;
    if (was === null || was === place) return;
    if (place) {
      top.current?.scrollIntoView({ block: "start" });
      heading.current?.focus({ preventScroll: true });
    } else {
      // Back in the list, where you left it, or at the home you stepped on to from there.
      const from = left.current;
      if (from) scrollTo({ top: from.y, behavior: "instant" });
      const el = (was.startsWith("home/") && document.querySelector<HTMLElement>(`[data-${from?.by ?? "row"}="${was.slice(5)}"]`)) || listHeading.current;
      el?.focus({ preventScroll: true });
      const box = el?.getBoundingClientRect();
      if (box && (!from || box.bottom < 0 || box.top > innerHeight)) el!.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }, [place]);
  const leave = (by: "row" | "front" | "home") => {
    left.current = { y: scrollY, by };
  };

  /* The street: one tab stop, arrow keys along it. */
  const [stop, setStop] = useState(a.homes[0]?.id);
  const walk = (e: KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const at = a.homes.findIndex((h) => h.id === (e.target as HTMLElement).dataset.front);
    if (at < 0 || (!by && e.key !== "Home" && e.key !== "End")) return;
    e.preventDefault();
    const to = by ? a.homes[Math.min(a.homes.length - 1, Math.max(0, at + by))]! : e.key === "Home" ? a.homes[0]! : a.homes[a.homes.length - 1]!;
    setStop(to.id);
    e.currentTarget.querySelector<HTMLElement>(`[data-front="${to.id}"]`)?.focus();
  };
  // The longer street in metres, gaps and trees included: the scale follows from it, so both fit a wide window whole.
  const long = Math.max(...(["upper", "lower"] as const).map((s) => a.homes.filter((h) => h.street === s).reduce((sum, h) => sum + facadeWidth(h.building) + 1.8, 0)));
  const [front, setFront] = useState<string | null>(null);
  const pointed = a.homes.find((h) => h.id === front);
  const placeName = (h: Home) => a.places.find((p) => p.id === h.place)?.name ?? "";
  const told = (h: Home) => `${h.title}, ${placeName(h)}: ${bedsLabel(bedrooms(h)).toLowerCase()}, ${h.deal === "rent" ? `${money(headline(h, a.loan), a)} a month all in` : money(h.price, a)}${h.reserved ? ", under offer" : ""}`;

  const viewings = useCallback((id: string) => (getViewings ? getViewings(id) : demoViewings(id, new Date(), a.timeZone)), [getViewings, a.timeZone]);

  const wrap = "mx-auto max-w-[84rem] px-5 @min-[40rem]/pl:px-8";
  const link = cn("rounded-[2px] py-1 underline-offset-[5px] hover:underline", focusRing);
  const field = "text-[13px] font-medium";

  const row = (street: Home["street"]) =>
    a.homes
      .filter((h) => h.street === street)
      .map((h, i) => (
        <div key={h.id} className="contents">
          {i % 3 === 2 && <Cypress h={street === "upper" ? 6.5 : 5} />}
          <a
            href={hrefOf(h)}
            data-front={h.id}
            tabIndex={h.id === stop ? 0 : -1}
            aria-label={`${told(h)}${fitting.has(h.id) ? "" : ". Shutters closed"}`}
            onClick={() => leave("front")}
            onPointerEnter={() => setFront(h.id)}
            onPointerLeave={() => setFront(null)}
            onFocus={() => {
              setStop(h.id);
              setFront(h.id);
            }}
            onBlur={() => setFront(null)}
            className={cn("relative block flex-none", focusRing)}
          >
            <Facade building={h.building} open={fitting.has(h.id)} />
          </a>
        </div>
      ));

  const at = results.findIndex((h) => h.id === home?.id);

  return (
    <div
      data-palette="property"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/pl min-h-dvh bg-background text-foreground", theme === "dark" && "dark", className)}
      style={{ "--ground-day": a.ground.day, "--ground-night": a.ground.night, "--su-accent": "var(--primary)", "--su-accent-foreground": "var(--primary-foreground)" } as CSSProperties}
    >
      <style href="su-property-listings" precedence="default">
        {CSS}
      </style>
      <p role="status" className="sr-only">
        {said}
      </p>

      <div ref={top}>
        <header className={cn("bg-(--sky)")}>
          <div className={cn(wrap, "flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-4 text-[16px]")}>
            <a href="#homes" className={cn(DISPLAY, "flex items-center gap-2 rounded-[2px] text-[24px]", focusRing)}>
              <ShutterMark open className="size-6 text-(--shutter)" />
              {a.name}
            </a>
            <nav aria-label="Main">
              <ul className="flex items-center gap-x-5 @min-[40rem]/pl:gap-x-7">
                <li className="hidden @min-[40rem]/pl:block">
                  <a href="#how" className={link}>
                    How we work
                  </a>
                </li>
                <li>
                  <a href="#compare" className={link} onClick={() => place === "" && leave("row")}>
                    Saved{kept.saved.length ? ` (${kept.saved.length})` : ""}
                  </a>
                </li>
                <li>
                  <a href={a.phoneHref} aria-label={`Call ${a.phone}`} className={cn(link, "tabular-nums")}>
                    <span className="@min-[40rem]/pl:hidden">Call us</span>
                    <span className="hidden @min-[40rem]/pl:inline">{a.phone}</span>
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </header>

        <main>
          {gone && (
            <p role="status" className="bg-(--sun-soft)">
              <span className={cn(wrap, "block py-3 text-[15px]")}>That link was to a home that is no longer on our list. These are the ones we have.</span>
            </p>
          )}
          {home ? (
            <HomePage
              agency={a}
              home={home}
              saved={kept.saved.includes(home.id)}
              onSave={() => toggleSave(home)}
              headingRef={heading}
              backLabel={at >= 0 ? `Back to ${results.length === 1 ? "the home" : `the ${homesWord(results.length)}`}` : "Back to the homes"}
              previous={at > 0 ? results[at - 1]! : null}
              next={at >= 0 ? (results[at + 1] ?? null) : null}
              hrefOf={hrefOf}
              display={DISPLAY}
            >
              <ViewingForm
                key={home.id}
                agency={a}
                home={home}
                booked={kept.viewings[home.id] ?? null}
                onBooked={(v) => keep((k) => ({ viewings: put(k.viewings, home.id, v) }))}
                waiting={kept.waiting[home.id] ?? null}
                onWaiting={(email) => keep((k) => ({ waiting: put(k.waiting, home.id, email) }))}
                getViewings={viewings}
                onRequest={onRequest}
                onCancel={onCancel}
                onWait={onWait}
                headingRef={formHeading}
                display={DISPLAY}
              />
            </HomePage>
          ) : asked === "compare" ? (
            <Compare agency={a} saved={savedHomes} side={kept.side.flatMap((id) => a.homes.find((h) => h.id === id) ?? [])} onSide={(side) => keep(() => ({ side }))} hrefOf={hrefOf} headingRef={heading} display={DISPLAY} />
          ) : (
            <>
              <div className="bg-(--sky)">
                <div className={cn(wrap, "grid items-end gap-x-16 gap-y-4 pt-5 pb-2 @min-[60rem]/pl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)] @min-[60rem]/pl:pt-6")}>
                  <h1 ref={heading} className={cn(DISPLAY, "text-[34px] leading-[1.02] text-balance @min-[40rem]/pl:text-[44px] @min-[80rem]/pl:text-[47px]")}>
                    {a.headline}
                  </h1>
                  <p className="max-w-[50ch] text-[16px] leading-relaxed text-pretty @min-[60rem]/pl:pb-2">{a.lead}</p>
                </div>

                {/* The street: every front at one scale. It answers the filters as they change. */}
                <div data-su-street="" className="relative overflow-x-auto overflow-y-hidden [scrollbar-width:none]" style={{ "--long": long } as CSSProperties} onKeyDown={walk}>
                  <div role="group" aria-label={`The street, ${homesWord(a.homes.length)}. Arrow keys walk along it.`} className="relative isolate w-max min-w-full">
                    <svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[78%] w-full">
                      <path d="M0 120C120 40 210 70 330 30S560 90 680 40 900 10 1000 70V300H0Z" fill="var(--hill-far)" />
                      <path d="M0 160C140 120 260 150 400 118S700 150 820 112 940 120 1000 138V300H0Z" fill="var(--hill)" />
                    </svg>
                    <div className="flex items-end justify-between gap-[calc(var(--m)*1.1)] px-5 pt-3 @min-[40rem]/pl:px-8">{row("upper")}</div>
                    <div className="h-2.5 bg-(--quay)" />
                    <div className="h-[calc(var(--m)*1.6)]" />
                    <div className="flex items-end justify-between gap-[calc(var(--m)*1.1)] px-5 @min-[40rem]/pl:px-8">{row("lower")}</div>
                  </div>
                </div>
                <div className="bg-(--quay) text-(--quay-ink)">
                  <p className={cn(wrap, "min-h-11 py-2.5 text-[15px] leading-6")}>{pointed ? <span className="font-medium">{told(pointed)}</span> : `${n} of ${prices.length} homes ${draft.deal === "rent" ? "to rent" : "for sale"} have their shutters open.`}</p>
                </div>
              </div>

              <section data-su-ground="" aria-labelledby="filter-title">
                <div className={cn(wrap, "pt-8 pb-9")}>
                  <h2 id="filter-title" className="sr-only">
                    What you need
                  </h2>
                  <div className="grid gap-x-12 gap-y-7 @min-[48rem]/pl:grid-cols-2 @min-[72rem]/pl:grid-cols-[17rem_minmax(0,1fr)_minmax(0,1.15fr)]">
                    <div className="grid content-start gap-6">
                      {hasBoth && (
                        <SegmentedControl
                          aria-label="Rent or buy"
                          value={draft.deal}
                          onValueChange={(v) => patch({ deal: v as Wish["deal"], range: null })}
                          options={[
                            { value: "rent", label: "Rent" },
                            { value: "buy", label: "Buy" },
                          ]}
                          className="w-full"
                        />
                      )}
                      <div className="grid gap-2">
                        <span className={field}>Bedrooms, at least</span>
                        <SegmentedControl
                          aria-label="Bedrooms, at least"
                          value={String(draft.beds)}
                          onValueChange={(v) => patch({ beds: Number(v) })}
                          options={[0, 1, 2, 3].map((b) => ({
                            value: String(b),
                            ariaLabel: `${b === 0 ? "Any" : b}, ${homesWord(count({ ...draft, beds: b }))}`,
                            label: (
                              <span>
                                {b === 0 ? "Any" : b} <span className="font-normal text-muted-foreground tabular-nums">({count({ ...draft, beds: b })})</span>
                              </span>
                            ),
                          }))}
                          className="w-full"
                        />
                      </div>
                    </div>
                    <RangeHistogramSlider
                      key={draft.deal}
                      label={draft.deal === "rent" ? "A month, all in" : "Price"}
                      data={prices}
                      min={least}
                      max={most}
                      step={step}
                      bins={12}
                      value={draft.range ?? [least, most]}
                      onValueChange={([lo, hi]) => patch({ range: lo <= least && hi >= most ? null : [lo, hi] })}
                      formatValue={(v) => money(v, a)}
                    />
                    <div className="grid content-start gap-5 @min-[48rem]/pl:@max-[72rem]/pl:col-span-2 @min-[48rem]/pl:@max-[72rem]/pl:grid-cols-2 @min-[48rem]/pl:@max-[72rem]/pl:gap-x-12">
                      <div className="grid content-start gap-2">
                        <span className={field}>Where</span>
                        <ChipGroup label="Where" options={a.places.map((p) => ({ value: p.id, label: `${p.name} (${count({ ...draft, places: [p.id] })})` }))} value={draft.places} onValueChange={(places) => patch({ places })} />
                      </div>
                      <div className="grid content-start gap-2">
                        <span className={field}>It must have</span>
                        <ChipGroup label="It must have" options={a.needs.map((x) => ({ value: x.id, label: `${x.label} (${count({ ...draft, needs: [...new Set([...draft.needs, x.id])] })})` }))} value={draft.needs} onValueChange={(needs) => patch({ needs })} />
                      </div>
                    </div>
                  </div>

                  <div ref={filters} className="mt-8 min-h-[5.5rem] border-t border-border pt-6">
                    {n === 0 ? (
                      <WaysOut agency={a} wish={draft} onUse={retry} />
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                        <Button size="lg" onClick={() => apply(draft)} className="min-w-44">
                          Show {homesWord(n)}
                        </Button>
                        {!sameWish(draft, { ...ANY, deal: draft.deal }) && (
                          <Button variant="ghost" size="lg" onClick={() => retry({ ...ANY, deal: draft.deal })}>
                            Clear
                          </Button>
                        )}
                        <p role="status" className="text-[15px] text-muted-foreground">
                          {pending ? `${homesWord(n)} would fit. The list below still shows ${results.length}.` : `The list and the map below show ${n === 1 ? "it" : `these ${n}`}.`}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <section id="homes" aria-labelledby="list-title" className={cn(wrap, "scroll-mt-2 pt-10 pb-24")}>
                <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-5">
                  <div>
                    <h2 ref={listHeading} tabIndex={-1} id="list-title" className={cn(DISPLAY, "rounded-[2px] text-[32px] leading-[1.05] outline-none")}>
                      {tab === "saved" ? `${homesWord(savedHomes.length)} saved` : results.length ? `${homesWord(results.length)} ${wish.deal === "rent" ? "to rent" : "for sale"}` : "No home fits yet"}
                    </h2>
                    {tab === "all" && wishWords(wish, a) && <p className="mt-1.5 text-[15px] text-muted-foreground">{wishWords(wish, a)}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <SegmentedControl
                      aria-label="Which homes"
                      value={tab}
                      onValueChange={(v) => {
                        setTab(v as typeof tab);
                        setView(wholeMap(a.region));
                      }}
                      options={[
                        { value: "all", label: "That fit" },
                        { value: "saved", label: `Saved ${kept.saved.length}` },
                      ]}
                    />
                    {tab === "all" && <Select aria-label="Order" className="w-44" value={sort} onChange={(e) => setSort(e.target.value)} options={SORTS} />}
                  </div>
                </div>

                <div className="grid items-start gap-x-10 gap-y-8 @min-[60rem]/pl:grid-cols-[minmax(0,1fr)_minmax(0,0.82fr)]">
                  <div className="min-w-0 @max-[60rem]/pl:order-2">
                    {tab === "all" && results.length > 0 && view.k > 1 && (
                      <p role="status" className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 bg-(--sun-soft) px-4 py-2.5 text-[15px]">
                        {shown.length === results.length ? "All of them are in this part of the map." : `${shown.length} of ${results.length} are in this part of the map.`}
                        <button type="button" onClick={() => {
                          setView(wholeMap(a.region));
                          listHeading.current?.focus({ preventScroll: true });
                        }} className={cn("rounded-[2px] font-semibold underline underline-offset-4", focusRing)}>
                          Show the whole map
                        </button>
                      </p>
                    )}
                    {tab === "all" && results.length === 0 && <WaysOut agency={a} wish={wish} onUse={apply} />}
                    {tab === "saved" && savedHomes.length === 0 && <p className="border-t border-border py-8 text-[16px] leading-relaxed">Nothing saved yet. Press Save on a home and it waits here, on this device, with no account.</p>}
                    <ul aria-label={tab === "saved" ? "Saved homes" : "Homes that fit"} className="[--m:7px]">
                      {shown.map((h) => {
                        const viewing = kept.viewings[h.id];
                        const v = headline(h, a.loan);
                        return (
                          <li
                            key={h.id}
                            onPointerEnter={() => setActive(h.id)}
                            onPointerLeave={() => setActive(null)}
                            className={cn("relative grid grid-cols-[6.75rem_minmax(0,1fr)] gap-x-4 border-t border-border transition-colors duration-100 @min-[40rem]/pl:grid-cols-[7.5rem_minmax(0,1fr)_auto] @min-[40rem]/pl:gap-x-6", active === h.id && "bg-muted/70")}
                          >
                            <div className="flex items-end justify-center border-b-4 border-(--quay) pt-5">
                              <Facade building={h.building} open />
                            </div>
                            <div className="min-w-0 py-5">
                              <h3 className={cn(DISPLAY, "text-[21px] leading-6")}>
                                <a href={hrefOf(h)} data-row={h.id} onClick={() => leave("row")} onFocus={() => setActive(h.id)} onBlur={() => setActive(null)} className="outline-none before:absolute before:inset-0 before:rounded-[2px] focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-ring focus-visible:before:outline-solid hover:underline hover:underline-offset-4">
                                  {h.title}
                                </a>
                              </h3>
                              <p className="mt-0.5 text-[15px] text-muted-foreground">
                                {placeName(h)}, {floorLabel(h).toLowerCase()}
                              </p>
                              <p className="mt-2 max-w-[44ch] text-[16px] leading-[1.45] text-pretty">{h.line}</p>
                              <p className="mt-2 text-[15px]">
                                {bedsLabel(bedrooms(h))}, {area(h)} m². {h.free}.
                              </p>
                              {(h.isNew || h.reserved || viewing) && (
                                <p className="mt-2 text-[14px] font-semibold">
                                  <span className="bg-(--sun-soft) px-1.5 py-0.5">{viewing ? `${isOver(viewing, a, now) ? "You saw it" : "You see it"} ${dayText(isoDay(new Date(viewing.start), a.timeZone), a.locale, { weekday: "short", day: "numeric", month: "short" })}, ${timeText(new Date(viewing.start), a)}` : h.reserved ? "Under offer" : "New this week"}</span>
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 pb-5 @max-[40rem]/pl:col-start-2 @min-[40rem]/pl:flex-col @min-[40rem]/pl:flex-nowrap @min-[40rem]/pl:justify-start @min-[40rem]/pl:gap-3 @min-[40rem]/pl:pt-5 @min-[40rem]/pl:text-right">
                              <p>
                                <span className={cn(DISPLAY, "block text-[26px] leading-7 tabular-nums")}>{money(v, a)}</span>
                                <span className="text-[14px] text-muted-foreground">{h.deal === "rent" ? `${money(h.price, a)} rent + ${money(v - h.price, a)}` : `energy class ${h.energy}`}</span>
                              </p>
                              <SaveButton saved={kept.saved.includes(h.id)} onToggle={() => {
                                toggleSave(h);
                                // Among the saved, the row goes with it.
                                if (tab === "saved") listHeading.current?.focus({ preventScroll: true });
                              }} title={h.title} className="relative" />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    {shown.length > 0 && <div className="border-t border-border" />}
                  </div>

                  <RegionMap
                    agency={a}
                    open={tab === "saved" ? savedHomes : results}
                    shut={tab === "saved" ? [] : a.homes.filter((h) => h.deal === wish.deal && !results.includes(h))}
                    saved={kept.saved}
                    active={active}
                    onActive={setActive}
                    onLeave={() => leave("home")}
                    hrefOf={hrefOf}
                    view={view}
                    onViewChange={setView}
                    className="@max-[60rem]/pl:order-1 @min-[60rem]/pl:sticky @min-[60rem]/pl:top-4"
                  />
                </div>
              </section>

              {kept.saved.length > 0 && (
                <div className="pointer-events-none sticky bottom-0 z-20">
                  <div className={cn(wrap, "pb-3")}>
                    <div className="pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-4 rounded-[8px] bg-foreground py-2 pr-2 pl-4 text-[15px] text-background shadow-lg">
                      <span className="min-w-0">{kept.saved.length === 1 ? "One saved. Save another to compare them." : `${kept.saved.length} saved`}</span>
                      {kept.saved.length > 1 && (
                        <a href="#compare" onClick={() => leave("row")} className={buttonClass("primary", "md", false, "whitespace-nowrap")}>
                          {kept.side.length < 2 ? "Choose two to compare" : `Put ${kept.side.length === 3 ? "three" : kept.saved.length > 2 ? "two" : "them"} side by side`}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>

        <section id="how" aria-labelledby="how-title" className="border-t border-border">
          <div className={cn(wrap, "py-14")}>
            <h2 id="how-title" className={cn(DISPLAY, "text-[32px] leading-[1.05]")}>
              How we work
            </h2>
            <div className="mt-6 grid gap-x-12 gap-y-8 @min-[48rem]/pl:grid-cols-3">
              {a.about.map((x) => (
                <div key={x.title}>
                  <h3 className="text-[17px] font-semibold">{x.title}</h3>
                  <p className="mt-1.5 max-w-[52ch] text-[16px] leading-relaxed text-pretty text-muted-foreground">{x.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <footer data-su-ground="">
          <div className={cn(wrap, "flex flex-wrap items-start justify-between gap-x-14 gap-y-6 py-10 text-[15px] leading-relaxed")}>
            <address className="not-italic">
              {a.office.map((l) => (
                <span key={l} className="block">
                  {l}
                </span>
              ))}
              <a href={a.phoneHref} className={cn(link, "tabular-nums underline")}>
                {a.phone}
              </a>
            </address>
            <blockquote className="max-w-[34ch]">
              <p className={cn(DISPLAY, "text-[20px] leading-snug")}>{a.agent.says}</p>
              <footer className="mt-1 text-muted-foreground">{a.agent.name}, who does the viewings</footer>
            </blockquote>
            <p className="max-w-[38ch] text-muted-foreground">{a.smallPrint}</p>
          </div>
        </footer>
      </div>
    </div>
  );
}

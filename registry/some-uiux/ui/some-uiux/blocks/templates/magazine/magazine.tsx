"use client";
/** @registry name="template-magazine" type="block" title="Magazine" description="The website of an independent quarterly about public things, held together by a handrail: it runs under the name, turns down beside the cover and carries the contents, each stretch as long as its article takes to read. Reading paints it, and it keeps your place, so the front knows where you let go. Eight full articles with margin notes, pull quotes, measured figures and three text sizes, a search over every word with an answer when nothing fits, and a choice of print, digital or one copy with postage." */

/**
 * MagazineTemplate: four views on one address (#front, #read/…, #browse/…?q=…, #subscribe), so Back, a shared link and a
 * reload work without a router. Places and text size are kept in localStorage and only read after hydration.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Browse } from "./browse";
import { ART, type ArtMap } from "./magazine-art";
import { MAGAZINE, type Article, type Magazine } from "./magazine-data";
import { browseHref, headingOf, isOpen, minutesLeft, minutesOf, money, parsePlaces, parseView, plain, type Place } from "./magazine-utils";
import { Reader, type TextSize } from "./reader";
import { Subscribe, type Subscription } from "./subscribe";

export interface MagazineTemplateProps {
  /** Everything on the page. Default: a made-up quarterly about public things. */
  magazine?: Magazine;
  /** Drawings by the names articles use: components that fill their box in currentColor, --spot and --plate. */
  art?: ArtMap;
  /** Takes a subscription. Reject with an Error to keep the form filled in and show its message. */
  onSubscribe?: (s: Subscription) => Promise<void>;
  /** Places a first visit starts with, by article id. */
  defaultPlaces?: Record<string, Place>;
  /** localStorage key for places and text size. Null keeps them in memory only. */
  storageKey?: string | null;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Black, paper, and the one colour the issue is printed with. */
const LIGHT: PaletteVars = {
  "--background": "#f3f4f1",
  "--foreground": "#141614",
  "--card": "#fcfdfb",
  "--card-foreground": "#141614",
  "--popover": "#fcfdfb",
  "--popover-foreground": "#141614",
  "--muted": "#dee2da",
  "--muted-foreground": "#535952",
  "--border": "rgb(20 22 20 / 0.24)",
  "--input": "rgb(20 22 20 / 0.34)",
  "--secondary": "#dee2da",
  "--secondary-foreground": "#141614",
  "--accent": "#dee2da",
  "--accent-foreground": "#141614",
  "--primary": "#141614",
  "--primary-foreground": "#fcfdfb",
  "--ring": "#141614",
  "--plate": "#dee2da",
  // The kit's error red, darker: this paper is not white.
  "--color-red-600": "#b0180c",
};
const DARK: PaletteVars = {
  "--background": "#151816",
  "--foreground": "#e9ece6",
  "--card": "#1f2320",
  "--card-foreground": "#e9ece6",
  "--popover": "#242925",
  "--popover-foreground": "#e9ece6",
  "--muted": "#2a302b",
  "--muted-foreground": "#a7aea4",
  "--border": "rgb(233 236 230 / 0.22)",
  "--input": "rgb(233 236 230 / 0.3)",
  "--secondary": "#2a302b",
  "--secondary-foreground": "#e9ece6",
  "--accent": "#2a302b",
  "--accent-foreground": "#e9ece6",
  "--primary": "#e9ece6",
  "--primary-foreground": "#151816",
  "--ring": "#e9ece6",
  "--plate": "#2a302b",
};
/**
 * Slab for what is said loudly, as cast into iron plates: Rockwell on Apple and with Office, Cambria on Windows, Noto Serif
 * on Android. A sturdy book face for what is read: Charter, or Cambria. All from the system.
 */
const SLAB_FACES = "Rockwell,'Rockwell Nova','Roboto Slab',Cambria,'Noto Serif','DejaVu Serif',serif";
const CSS = `${paletteCss("magazine", LIGHT, DARK)}
[data-palette="magazine"] :is([class*="rounded-[8px]"],[class*="rounded-[9px]"],[class*="rounded-[10px]"],[class*="rounded-[min(8px"],[class*="rounded-[min(9px"],[class*="rounded-[min(10px"]){border-radius:2px}
[data-su-name]{line-height:1.05;margin-bottom:-.16em}
@supports (text-box:trim-both cap alphabetic){[data-su-name]{text-box:trim-both cap alphabetic;margin-bottom:0}}
[data-su-initial]::first-letter{float:left;margin:.31em .07em 0 0;font-size:5.6em;line-height:.54;font-weight:700;font-family:${SLAB_FACES}}
@supports (initial-letter:3) or (-webkit-initial-letter:3){[data-su-initial]::first-letter{float:none;margin:0 .3em 0 0;font-size:inherit;line-height:inherit;-webkit-initial-letter:3;initial-letter:3}}`;

const SLAB = "[font-family:Rockwell,'Rockwell_Nova','Roboto_Slab',Cambria,'Noto_Serif','DejaVu_Serif',serif] font-bold tracking-[-0.02em]";
const SERIF = "[font-family:Charter,'Bitstream_Charter',Cambria,'Sitka_Text',Georgia,'Noto_Serif',serif]";

/* ── Address and storage ── */

const listeners = new Set<() => void>();
const memory = new Map<string, string>();
const tellAll = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  addEventListener("storage", cb);
  addEventListener("hashchange", cb);
  return () => {
    listeners.delete(cb);
    removeEventListener("storage", cb);
    removeEventListener("hashchange", cb);
  };
};
const readHash = () => location.hash.slice(1);
function readStored(key: string, stored: boolean): string | null {
  try {
    // Memory holds only what storage would not take.
    return memory.get(key) ?? (stored ? localStorage.getItem(key) : null);
  } catch {
    // Storage is blocked: places last as long as the page.
    return null;
  }
}
function writeStored(key: string, stored: boolean, value: string) {
  memory.set(key, value);
  try {
    if (stored) {
      localStorage.setItem(key, value);
      memory.delete(key);
    }
  } catch {
    // Blocked or full: it stays in memory.
  }
  tellAll();
}

/** How far down each entry of the history was left. Without the Navigation API, Back shows a view from its top. */
const leftAt = new Map<string, number>();
const entryKey = () => (window as { navigation?: { currentEntry?: { key: string } | null } }).navigation?.currentEntry?.key ?? "";

const demoSubscribe = async () => {
  await new Promise((done) => setTimeout(done, 1100));
};

/* ── The front ── */

type Shared = { m: Magazine; art: ArtMap; places: Record<string, Place> };

const hrefOf = (a: Article, place: Place | undefined) => `#${isOpen(place) ? "resume" : "read"}/${a.id}`;
const lengthOf = (a: Article, place: Place | undefined) => (place?.done ? "Read" : isOpen(place) ? `${minutesLeft(a, place)} min left` : `${minutesOf(a)} min`);

/** The issue as a stretch of rail per article, as long as it takes to read. What you read is painted. */
function Contents({ m, places, articles }: Shared & { articles: Article[] }) {
  return (
    <ol className="flex h-full flex-col">
      {articles.map((a) => {
        const place = places[a.id];
        const share = place?.done ? 1 : (place?.share ?? 0);
        return (
          <li key={a.id} className="group relative flex pr-5 pb-4 pl-3 @min-[64rem]/mz:pr-8 @min-[64rem]/mz:pl-0" style={{ flexGrow: minutesOf(a), minHeight: 62 + minutesOf(a) * 22 }}>
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-3 bg-foreground @min-[64rem]/mz:-left-3" />
            {share > 0 && <span aria-hidden="true" className="absolute top-0 left-[2.5px] w-[7px] bg-(--spot) @min-[64rem]/mz:left-[-9.5px]" style={{ height: `${share * 100}%` }} />}
            {isOpen(place) && <span aria-hidden="true" className="absolute left-1.5 size-6 -translate-1/2 rounded-full border-[5px] border-foreground bg-background @min-[64rem]/mz:-left-1.5" style={{ top: `${share * 100}%` }} />}
            <span aria-hidden="true" className="mt-[11px] h-1.5 w-6 flex-none bg-foreground" />
            <div className="ml-3 min-w-0">
              <a href={hrefOf(a, place)} className={cn("block rounded-sm text-[17px] leading-[22px] font-bold text-balance decoration-4 underline-offset-[5px] group-hover:underline group-hover:decoration-(--spot) after:absolute after:inset-0", focusRing)}>
                {a.title}
              </a>
              <p className="mt-0.5 text-[15px] leading-5 text-muted-foreground">
                {a.section}, {lengthOf(a, place).toLowerCase()}
              </p>
            </div>
          </li>
        );
      })}
      <li aria-hidden="true" className="relative h-10 flex-none @min-[64rem]/mz:hidden">
        <span className="absolute top-0 left-0 h-6 w-3 rounded-b-full bg-foreground" />
      </li>
      <li className="sr-only">{m.issue.next}</li>
    </ol>
  );
}

function Front({ m, art, places }: Shared) {
  const by = (id: string) => m.articles.find((a) => a.id === id);
  const lead = by(m.front.lead) ?? m.articles[0]!;
  const second = by(m.front.second);
  const third = by(m.front.third);
  const shorts = m.front.shorts.map(by).filter((a): a is Article => !!a);
  const older = m.front.older.map(by).filter((a): a is Article => !!a);
  const current = m.articles.filter((a) => a.issue === m.issue.number);
  // The place you left most recently is last in the record.
  const lastOpen = Object.keys(places).reverse().map(by).find((a) => a && isOpen(places[a.id]));
  const [ask, setAsk] = useState("");
  // The second story starts right here on the front.
  const start = second?.body.find((b) => "p" in b);
  const opening = start && plain(start);
  const LeadArt = art[lead.art ?? ""];
  const SecondArt = art[second?.art ?? ""];
  const ThirdArt = art[third?.art ?? ""];
  const wrap = "mx-auto max-w-[90rem] px-5 @min-[40rem]/mz:px-8";
  const big = "decoration-[6px] underline-offset-[8px] outline-none after:absolute after:inset-0 group-hover:underline group-hover:decoration-(--spot) focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring focus-visible:after:outline-solid";
  const cheapest = Math.min(...m.plans.map((p) => p.price));
  const yearly = Math.min(...m.plans.filter((p) => p.per !== "once").map((p) => p.price));

  return (
    <>
      {lastOpen && isOpen(places[lastOpen.id]) && (
        <div className={cn(wrap, "pb-5")}>
          <p className="text-[16px] leading-6 text-pretty">
            You let go of “{lastOpen.title}”{headingOf(lastOpen, places[lastOpen.id]!.block) ? ` in “${headingOf(lastOpen, places[lastOpen.id]!.block)}”` : ""}.{" "}
            <a href={`#resume/${lastOpen.id}`} className={cn("rounded-[2px] bg-(--spot) px-1.5 py-0.5 font-bold whitespace-nowrap text-(--on-spot) underline-offset-4 hover:underline", focusRing)}>
              Take hold again
            </a>
          </p>
        </div>
      )}

      <div className="@min-[64rem]/mz:grid @min-[64rem]/mz:grid-cols-[minmax(0,1fr)_21rem]">
        {/* The rail comes in from the left, turns the corner, and goes down past the contents. */}
        <article className="group relative overflow-hidden border-t-[12px] border-foreground bg-(--spot) text-(--on-spot) [--plate:#fff] @min-[64rem]/mz:rounded-tr-[64px] @min-[64rem]/mz:border-r-[12px]">
          <div className="px-5 pt-8 @min-[40rem]/mz:px-8 @min-[64rem]/mz:pt-10 @min-[88rem]/mz:grid @min-[88rem]/mz:grid-cols-[minmax(0,1fr)_19rem] @min-[88rem]/mz:gap-x-10 @min-[100rem]/mz:grid-cols-[minmax(0,1fr)_22rem] @min-[90rem]/mz:pl-[max(2rem,calc((100cqw-90rem)/2+2rem))]">
            <h2 className={cn(SLAB, "max-w-[11ch] text-[52px] leading-[0.94] text-balance [overflow-wrap:anywhere] @min-[40rem]/mz:text-[84px] @min-[80rem]/mz:text-[100px] @min-[88rem]/mz:text-[108px]")}>
              <a href={hrefOf(lead, places[lead.id])} className={cn("outline-none after:absolute after:inset-0 after:z-10 focus-visible:after:outline-3 focus-visible:after:-outline-offset-8 focus-visible:after:outline-(--on-spot) focus-visible:after:outline-solid")}>
                {lead.title}
              </a>
            </h2>
            <p className={cn(SERIF, "mt-5 max-w-[36ch] text-[20px] leading-[1.42] text-pretty @min-[40rem]/mz:max-w-[52ch] @min-[80rem]/mz:text-[21px] @min-[88rem]/mz:mt-1")}>
              {lead.standfirst}
              <span className="mt-3 block font-sans text-[15px] leading-6">
                {lead.by}, {lengthOf(lead, places[lead.id]).toLowerCase()}
              </span>
            </p>
          </div>
          {LeadArt && <LeadArt className="-mt-4 block h-auto w-full @min-[64rem]/mz:-mt-[5%] @min-[88rem]/mz:-mt-[7%]" />}
        </article>
        <section aria-labelledby="contents-title" className="flex flex-col px-5 pt-8 @min-[40rem]/mz:px-8 @min-[64rem]/mz:px-0 @min-[64rem]/mz:pt-[76px]">
          <h2 id="contents-title" className="sr-only">
            In issue {m.issue.number}
          </h2>
          <div className="flex-1">
            <Contents m={m} art={art} places={places} articles={current} />
          </div>
        </section>
      </div>

      <div className={cn(wrap, "grid gap-x-12 gap-y-14 pt-16 @min-[64rem]/mz:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] @min-[64rem]/mz:pt-24")}>
        {second && (
          <article className="group relative grid items-start gap-x-10 gap-y-6 @min-[48rem]/mz:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)]">
            <div className="bg-(--plate) px-6 pt-6 @max-[48rem]/mz:order-2">{SecondArt && <SecondArt className="mx-auto block h-auto max-h-[440px] w-full" />}</div>
            <div>
              <h2 className={cn(SLAB, "text-[38px] leading-[1.03] text-balance @min-[40rem]/mz:text-[52px]")}>
                <a href={hrefOf(second, places[second.id])} className={big}>
                  {second.title}
                </a>
              </h2>
              <p className={cn(SERIF, "mt-5 max-w-[40ch] text-[21px] leading-[1.45] text-pretty")}>{second.standfirst}</p>
              {opening && <p className={cn(SERIF, "mt-4 max-w-[48ch] text-[18px] leading-[1.55] text-pretty @max-[48rem]/mz:hidden")}>{opening}</p>}
              <p className="mt-4 text-[15px] leading-6 text-muted-foreground">
                {second.by}, {lengthOf(second, places[second.id]).toLowerCase()}
              </p>
            </div>
          </article>
        )}
        {third && (
          <article className="group relative self-end @min-[64rem]/mz:pb-2">
            <div className="aspect-[4/3] overflow-hidden bg-(--plate)">{ThirdArt && <ThirdArt fit="slice" className="block size-full" />}</div>
            <h2 className={cn(SLAB, "mt-5 text-[29px] leading-[1.1] text-balance")}>
              <a href={hrefOf(third, places[third.id])} className={big}>
                {third.title}
              </a>
            </h2>
            <p className={cn(SERIF, "mt-3 text-[18px] leading-[1.5] text-pretty")}>{third.standfirst}</p>
            <p className="mt-3 text-[15px] leading-6 text-muted-foreground">
              {third.by}, {lengthOf(third, places[third.id]).toLowerCase()}
            </p>
          </article>
        )}
      </div>

      {shorts.length > 0 && (
        <section aria-labelledby="shorts-title" className={cn(wrap, "pt-20 @min-[64rem]/mz:pt-28")}>
          <div className="border-t-[12px] border-foreground pt-6 @min-[64rem]/mz:grid @min-[64rem]/mz:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] @min-[64rem]/mz:gap-x-12">
            <h2 id="shorts-title" className={cn(SLAB, "max-w-[12ch] text-[29px] leading-[1.1]")}>
              {m.front.shortsTitle}
            </h2>
            <ul className="@max-[64rem]/mz:mt-4">
              {shorts.map((a) => {
                const Drawing = art[a.art ?? ""];
                return (
                  <li key={a.id} className="group relative grid grid-cols-[minmax(0,1fr)_84px] items-start gap-x-6 border-b border-border py-5 first:pt-0 @min-[48rem]/mz:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_96px] @min-[48rem]/mz:gap-x-8">
                    <h3 className={cn(SLAB, "text-[23px] leading-[1.15] text-balance")}>
                      <a href={hrefOf(a, places[a.id])} className={big}>
                        {a.title}
                      </a>
                    </h3>
                    <div className="@max-[48rem]/mz:col-start-1">
                      <p className={cn(SERIF, "text-[17px] leading-[1.5] text-pretty @max-[48rem]/mz:mt-2")}>{a.standfirst}</p>
                      <p className="mt-1.5 text-[15px] leading-6 text-muted-foreground">
                        {a.section}, {lengthOf(a, places[a.id]).toLowerCase()}
                      </p>
                    </div>
                    <div className="aspect-square overflow-hidden bg-(--plate) @max-[48rem]/mz:col-start-2 @max-[48rem]/mz:row-span-2 @max-[48rem]/mz:row-start-1">{Drawing && <Drawing fit="slice" className="block size-full" />}</div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <section aria-labelledby="find-title" className={cn(wrap, "grid gap-x-12 gap-y-10 pt-20 @min-[64rem]/mz:grid-cols-2 @min-[64rem]/mz:pt-24")}>
        <div>
          <h2 id="find-title" className={cn(SLAB, "text-[29px] leading-[1.1]")}>
            Looking for something in particular?
          </h2>
          <form
            role="search"
            className="mt-5 flex max-w-[30rem] gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              location.hash = browseHref("", ask.trim());
            }}
          >
            <Input type="search" size="lg" aria-label="Search every issue" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder={`${m.tryThese.slice(0, 3).join(", ")}…`} className="h-12 min-w-0 flex-1 pointer-coarse:h-12 [&_input]:text-[17px]" />
            <Button type="submit" size="lg" className="h-12 px-5 text-[16px] pointer-coarse:h-12">
              Search
            </Button>
          </form>
          <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-[16px] leading-7">
            {[...new Set(m.articles.map((a) => a.section))].map((s) => (
              <a key={s} href={browseHref(s)} className={cn("rounded-sm underline underline-offset-4", focusRing)}>
                {s}
              </a>
            ))}
          </p>
        </div>
        {older.length > 0 && (
          <div>
            <h2 className={cn(SLAB, "text-[29px] leading-[1.1]")}>Still worth it, from issue {older[0]!.issue}</h2>
            <ul className="mt-4">
              {older.map((a) => (
                <li key={a.id} className="border-b border-border py-3">
                  <a href={hrefOf(a, places[a.id])} className={cn("rounded-sm text-[18px] leading-6 font-bold decoration-4 underline-offset-[5px] hover:underline hover:decoration-(--spot)", focusRing)}>
                    {a.title}
                  </a>
                  <p className="text-[15px] leading-6 text-muted-foreground">
                    {a.by}, {lengthOf(a, places[a.id]).toLowerCase()}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="sub-title" className="mt-24 bg-(--spot) text-(--on-spot)">
        <div className={cn(wrap, "grid items-end gap-x-12 gap-y-6 py-14 @min-[64rem]/mz:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] @min-[64rem]/mz:py-20")}>
          <h2 id="sub-title" className={cn(SLAB, "max-w-[16ch] text-[42px] leading-[1] text-balance @min-[40rem]/mz:text-[64px]")}>
            {m.issue.next.split(". ")[0]}.
          </h2>
          <div>
            <p className={cn(SERIF, "max-w-[46ch] text-[19px] leading-[1.5] text-pretty")}>{m.why}</p>
            <a href="#subscribe" className="mt-6 inline-flex h-12 items-center bg-(--on-spot) px-6 text-[17px] font-semibold text-(--spot) outline-none hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--on-spot) focus-visible:outline-solid">
              Subscribe from {money(Number.isFinite(yearly) ? yearly : cheapest, m)}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

/* ── The page ── */

export function MagazineTemplate({ magazine: m = MAGAZINE, art = ART, onSubscribe = demoSubscribe, defaultPlaces, storageKey, theme = "auto", className }: MagazineTemplateProps) {
  const key = storageKey ?? `su-magazine:${m.name}`;
  const stored = storageKey !== null;
  const hash = useSyncExternalStore(subscribe, readHash, () => "");
  const raw = useSyncExternalStore(subscribe, () => readStored(key, stored), () => null);
  const size = (useSyncExternalStore(subscribe, () => readStored(`${key}:size`, stored), () => null) ?? "m") as TextSize;
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const places = useMemo(() => (raw === null ? (ready ? (defaultPlaces ?? {}) : {}) : parsePlaces(raw)), [raw, ready, defaultPlaces]);

  const asked = parseView(hash);
  const article = asked.at === "read" ? m.articles.find((a) => a.id === asked.id) : undefined;
  const view = asked.at === "read" && !article ? ({ at: "front" } as const) : asked;
  const name = view.at === "read" ? `read/${article!.id}` : view.at;

  const top = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef<string | null>(null);
  // A new view starts at its top with focus on its heading. Not on the first render, and not when a kept place takes over.
  const [arrival, setArrival] = useState({ hash: "", resume: false });
  if (arrival.hash !== hash) setArrival({ hash, resume: asked.at === "read" && asked.resume && isOpen(places[asked.id]) });
  const { resume } = arrival;
  useEffect(() => {
    const before = shown.current;
    shown.current = name;
    if (before === null || before === name) return;
    if (resume) return;
    const y = leftAt.get(entryKey());
    if (y === undefined) top.current?.scrollIntoView({ block: "start" });
    else window.scrollTo(0, y);
    heading.current?.focus({ preventScroll: true });
  }, [name, resume]);
  useEffect(() => {
    const note = () => {
      const entry = entryKey();
      if (entry) leftAt.set(entry, window.scrollY);
    };
    addEventListener("scroll", note, { passive: true });
    return () => removeEventListener("scroll", note);
  }, []);

  const latest = useRef(places);
  useEffect(() => {
    latest.current = places;
  });
  const keep = useCallback(
    (id: string, p: Place) => {
      // Moved to the end of the record: the front offers the last one you read first.
      const rest = Object.fromEntries(Object.entries(latest.current).filter(([k]) => k !== id));
      latest.current = p.share > 0 ? { ...rest, [id]: p } : rest;
      writeStored(key, stored, JSON.stringify(latest.current));
    },
    [key, stored],
  );

  const issue = m.articles.filter((a) => a.issue === m.issue.number);
  const at = article ? issue.indexOf(article) : -1;
  const next = [...issue.slice(at + 1), ...issue.slice(0, Math.max(0, at))].find((a) => a !== article && !places[a.id]?.done) ?? null;

  const link = cn("rounded-sm py-1 decoration-[3px] underline-offset-[6px] hover:underline aria-[current]:underline", focusRing);
  const front = view.at === "front";

  return (
    <div
      ref={top}
      data-palette="magazine"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/mz min-h-dvh bg-background wrap-break-word text-foreground", theme === "dark" && "dark", className)}
      style={{ "--spot": m.issue.spot[0], "--on-spot": m.issue.spot[1], "--su-accent": "var(--primary)", "--su-accent-foreground": "var(--primary-foreground)" } as CSSProperties}
    >
      <style href="su-magazine" precedence="default">
        {CSS}
      </style>

      <header className={cn("mx-auto max-w-[90rem] px-5 @min-[40rem]/mz:px-8", front ? "pt-7 pb-5" : "py-4")}>
        <div className={cn("flex flex-wrap justify-between gap-x-10", front ? "items-end gap-y-5" : "items-baseline gap-y-1")}>
          {front ? (
            <h1
              ref={heading}
              tabIndex={-1}
              data-su-name=""
              // Eight letters fill a phone. A longer name is set smaller, down to a size where it may take two lines.
              style={{ "--fit": Math.min(1, 8 / m.name.length) } as CSSProperties}
              className={cn(SLAB, "text-[max(calc(21cqw*var(--fit)),2.75rem)] tracking-[-0.05em] [overflow-wrap:anywhere] outline-none @min-[64rem]/mz:text-[max(calc(min(13.5cqw,200px)*var(--fit)),4rem)]")}
            >
              {m.name}
            </h1>
          ) : (
            <a href="#front" className={cn(SLAB, "rounded-sm text-[30px] leading-8 tracking-[-0.04em]", focusRing)}>
              {m.name}
            </a>
          )}
          <div className={cn("text-[16px] leading-6", front && "pb-1 @max-[64rem]/mz:w-full")}>
            {front && (
              <p className="max-w-[24rem] text-pretty">
                {m.about}. <span className="whitespace-nowrap">Issue {m.issue.number},</span> <strong>{m.issue.theme}</strong>, {m.issue.date}.
              </p>
            )}
            <nav aria-label="Main" className={cn(front && "mt-2")}>
              <ul className="flex gap-x-6 font-semibold">
                <li>
                  <a href="#browse" aria-current={view.at === "browse" ? "page" : undefined} className={link}>
                    Browse and search
                  </a>
                </li>
                <li>
                  <a href="#subscribe" aria-current={view.at === "subscribe" ? "page" : undefined} className={link}>
                    Subscribe
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </header>

      <main>
        {view.at === "front" && <Front m={m} art={art} places={places} />}
        {view.at === "read" && article && (
          <Reader
            key={`${article.id}${ready}`}
            magazine={m}
            article={article}
            art={art}
            place={places[article.id]}
            onPlace={(p) => keep(article.id, p)}
            resume={resume}
            size={size in { s: 1, m: 1, l: 1 } ? size : "m"}
            onSize={(s) => writeStored(`${key}:size`, stored, s)}
            next={next}
            headingRef={heading}
            slab={SLAB}
            serif={SERIF}
          />
        )}
        {view.at === "browse" && (
          <Browse
            magazine={m}
            art={art}
            places={places}
            section={m.articles.some((a) => a.section === view.section) ? view.section : ""}
            query={view.query}
            onChange={(section, query) => {
              // Not replaceState: a router that keeps its own state in the history would lose track of this entry.
              location.replace(browseHref(section, query));
              tellAll();
            }}
            headingRef={heading}
            slab={SLAB}
            serif={SERIF}
          />
        )}
        {view.at === "subscribe" && <Subscribe magazine={m} art={art} onSubscribe={onSubscribe} headingRef={heading} slab={SLAB} serif={SERIF} />}
      </main>

      <footer className={cn("border-border", !front && "border-t")}>
        <div className="mx-auto flex max-w-[90rem] flex-wrap justify-between gap-x-10 gap-y-2 px-5 py-7 text-[15px] leading-6 @min-[40rem]/mz:px-8">
          <p className="max-w-[60ch] text-pretty">{m.imprint}</p>
          <p>
            <a href={`mailto:${m.email}`} className={cn("rounded-sm underline underline-offset-4", focusRing)}>
              {m.email}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

export default MagazineTemplate;

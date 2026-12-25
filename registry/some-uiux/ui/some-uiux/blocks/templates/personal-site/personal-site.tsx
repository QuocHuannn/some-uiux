"use client";
/** @registry name="template-personal-site" type="block" title="Personal Site" description="One person's site built around writing: every sentence of the introduction is the first sentence of something they wrote, and opens in place." */

/**
 * PersonalSiteTemplate: a stranger wants to know who this is and whether there is anything worth reading. Both are the
 * same paragraph: it is made of the first sentences of posts, set large, and a post unfolds right where its sentence
 * stands. When it is read, the introduction goes on underneath. The archive finds any of a few hundred entries by a word.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { ReadingButton, useReadingComfort } from "@/components/ui/some-uiux/reading-comfort/reading-comfort";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Archive, Rows } from "./archive";
import { Follow, H2, Write, type Letter } from "./contact";
import { Moquette } from "./moquette";
import { RUMEN, type Block, type Entry, type Site, type Telling } from "./personal-site-data";
import { hashOf, lengthText, minutesOf, routeOf, tellingWith, type Filter, type Route } from "./personal-site-utils";
import { LINK, Post, SAY } from "./post";
import { useFocusAfter } from "./use-focus-after";

export { RUMEN } from "./personal-site-data";

export interface PersonalSiteTemplateProps {
  /** The person, the introductions and everything they wrote. Default: a made-up planner of bus timetables, with 195 entries. */
  site?: Site;
  /** Fetches the text of an entry that came without one. Reject to show a retry. */
  getBody?: (slug: string) => Promise<Block[]>;
  /** Puts an address on the list. Reject with an Error to keep it in the field and show its message. */
  onSubscribe?: (email: string) => Promise<void>;
  /** Sends a letter. Reject with an Error to keep it and show its message. */
  onLetter?: (letter: Letter) => Promise<void>;
  /** The introduction shown first, by id. */
  defaultTelling?: string;
  /** What is open when the address has nothing after #: a slug, or "all" for the archive. */
  defaultOpen?: string;
  /** Where read entries and an unsent letter are kept in this browser. Null keeps nothing. Default "su:personal-site". */
  storageKey?: string | null;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* The sky over a bus station, aubergine ink, and the cloth of the seats. At night it is the last bus, with the lights on. */
const LIGHT: PaletteVars = {
  "--background": "#fbfdff",
  "--foreground": "#2b1238",
  "--card": "#ffffff",
  "--card-foreground": "#2b1238",
  "--popover": "#ffffff",
  "--popover-foreground": "#2b1238",
  "--muted": "#e6eff9",
  "--muted-foreground": "#5d4a6b",
  "--border": "rgb(43 18 56 / 0.16)",
  "--input": "rgb(43 18 56 / 0.36)",
  "--secondary": "#ffffff",
  "--secondary-foreground": "#2b1238",
  "--accent": "#d9e8f7",
  "--accent-foreground": "#2b1238",
  "--primary": "#2b1238",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a81a1a",
  "--color-red-600": "#a81a1a",
  "--ring": "#2b1238",
  "--sky": "#bfdcf6",
  "--line": "rgb(43 18 56 / 0.24)",
  "--seam": "rgb(43 18 56 / 0.26)",
  "--thread": "#dc3f22",
  "--read": "#69558a",
  "--mark": "#ffd34d",
  "--mark-ink": "#2b1238",
  "--cloth": "#2b1238",
  "--cloth-a": "#dc3f22",
  "--cloth-b": "#ffd34d",
  "--cloth-c": "#4f94da",
};
const DARK: PaletteVars = {
  "--background": "#150f20",
  "--foreground": "#dcebfa",
  "--card": "#211832",
  "--card-foreground": "#dcebfa",
  "--popover": "#261c39",
  "--popover-foreground": "#dcebfa",
  "--muted": "#2c2142",
  "--muted-foreground": "#aeb7d0",
  "--border": "rgb(220 235 250 / 0.16)",
  "--input": "rgb(220 235 250 / 0.34)",
  "--secondary": "#2c2142",
  "--secondary-foreground": "#dcebfa",
  "--accent": "#392b54",
  "--accent-foreground": "#dcebfa",
  "--primary": "#bfdcf6",
  "--primary-foreground": "#1d1229",
  "--destructive": "#ffa39b",
  "--ring": "#bfdcf6",
  "--sky": "#221736",
  "--line": "rgb(220 235 250 / 0.22)",
  "--seam": "rgb(220 235 250 / 0.28)",
  "--thread": "#ff7d5f",
  "--read": "#a294c6",
  "--mark": "#f2c437",
  "--mark-ink": "#1d1229",
  "--cloth": "#0d0816",
  "--cloth-a": "#c04a32",
  "--cloth-b": "#d9ab2b",
  "--cloth-c": "#3f76b3",
};
const STYLE = `${paletteCss("site", LIGHT, DARK)}
[data-palette="site"]{--su-serif:Charter,"Bitstream Charter","Sitka Text",Cambria,Georgia,serif}
@keyframes su-unfold{from{opacity:0;transform:translateY(-10px)}}
.su-unfold{animation:su-unfold 320ms var(--su-ease-out,cubic-bezier(.22,1,.36,1)) both}
@media (prefers-reduced-motion:reduce){.su-unfold{animation:none}}`;

const WRAP = "mx-auto w-full max-w-[88rem] px-5 @min-[44rem]/site:px-10 @min-[70rem]/site:px-16";
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const demoPost = () => pause(900);
/** A press that is not asking for a new tab or window. */
const plainClick = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

/* ── What this browser remembers ── */

interface Kept {
  read: string[];
  letter: Letter;
}
const NOTHING: Kept = { read: [], letter: { email: "", text: "" } };

function useKept(key: string | null): [Kept, (change: (k: Kept) => Kept) => void] {
  const [kept, setKept] = useState(NOTHING);
  const now = useRef(NOTHING);
  useEffect(() => {
    if (!key) return;
    const read = () => {
      try {
        const v = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<Kept> | null;
        now.current = { read: Array.isArray(v?.read) ? v.read : [], letter: { ...NOTHING.letter, ...v?.letter } };
      } catch {
        // Refused or broken: it lasts as long as the page.
        return;
      }
      setKept(now.current);
    };
    read();
    const other = (e: StorageEvent) => (e.key === key || e.key === null) && read();
    window.addEventListener("storage", other);
    return () => window.removeEventListener("storage", other);
  }, [key]);
  const change = useCallback(
    (f: (k: Kept) => Kept) => {
      now.current = f(now.current);
      setKept(now.current);
      try {
        if (key) localStorage.setItem(key, JSON.stringify(now.current));
      } catch {
        // Same as above.
      }
    },
    [key],
  );
  return [kept, change];
}

/* ── The introduction ── */

interface SayingProps {
  site: Site;
  parts: Telling["parts"];
  read: ReadonlySet<string>;
  onOpen: (e: MouseEvent<HTMLAnchorElement>, slug: string) => void;
}
/** Sentences that open. The small number after each is how many minutes it takes. */
function Saying({ site, parts, read, onOpen }: SayingProps) {
  return (
    <p className={cn(SAY, "text-pretty")}>
      {parts.map((p, i) => {
        if (typeof p === "string") return <span key={i}>{p} </span>;
        const e = site.entries.find((x) => x.slug === p.open);
        if (!e) return null;
        const n = minutesOf(e);
        return (
          <span key={i}>
            <a
              href={hashOf({ at: "entry", slug: e.slug })}
              data-entry={e.slug}
              onClick={(ev) => onOpen(ev, e.slug)}
              className={cn("rounded-[4px] underline decoration-(--seam) decoration-[0.055em] underline-offset-[0.13em] transition-[text-decoration-color,color] duration-(--su-dur-fast) hover:decoration-(--thread) motion-reduce:transition-none", e.kind === "draft" && "decoration-dashed", read.has(e.slug) && "text-(--read)", focusRing)}
            >
              {e.line}
              <span className="sr-only">{`, ${e.kind === "piece" ? lengthText(e) : e.kind}${read.has(e.slug) ? ", read" : ""}`}</span>
            </a>
            <sup aria-hidden="true" className="ms-[0.18em] align-super whitespace-nowrap font-sans text-[0.34em] leading-none font-semibold tracking-normal">
              {n < 1 ? e.kind : `${n} min`}
            </sup>{" "}
          </span>
        );
      })}
    </p>
  );
}

/** How far down the text the reader is, 0 to 1, drawn as seat cloth. */
function Progress({ of }: { of: () => HTMLElement | null }) {
  const bar = useRef<HTMLDivElement>(null);
  const get = useRef(of);
  useLayoutEffect(() => {
    get.current = of;
  });
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = 0;
      const el = get.current();
      if (!el || !bar.current) return;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight * 0.7;
      const share = span <= 0 ? 1 : Math.min(1, Math.max(0, -(r.top - 60) / span));
      bar.current.style.clipPath = `inset(0 ${((1 - share) * 100).toFixed(2)}% 0 0)`;
    };
    const soon = () => (frame ||= requestAnimationFrame(draw));
    soon();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, []);
  return (
    <div aria-hidden="true" className="h-3 bg-muted">
      <div ref={bar} className="h-full" style={{ clipPath: "inset(0 100% 0 0)" }}>
        <Moquette size={24} />
      </div>
    </div>
  );
}

export function PersonalSiteTemplate({ site = RUMEN, getBody, onSubscribe = demoPost, onLetter = demoPost, defaultTelling, defaultOpen, storageKey = "su:personal-site", theme = "auto", className }: PersonalSiteTemplateProps) {
  const root = useRef<HTMLDivElement>(null);
  const postTitle = useRef<HTMLHeadingElement>(null);
  const post = useRef<HTMLElement>(null);
  const allTitle = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const letterTitle = useRef<HTMLHeadingElement>(null);
  const focusSoon = useFocusAfter();
  const reading = useReadingComfort({ storageKey: "su:personal-site:reading" });
  const [kept, change] = useKept(storageKey);
  const read = useMemo(() => new Set(kept.read), [kept.read]);
  const [telling, setTelling] = useState(defaultTelling ?? site.tellings[0]!.id);
  const [filter, setFilter] = useState<Filter>({ query: "", kind: "all", topic: null });

  /* ── Where we are ── */
  const [first] = useState<Route>(() => (defaultOpen === "all" ? { at: "all" } : defaultOpen ? { at: "entry", slug: defaultOpen } : { at: "home" }));
  const [route, setRoute] = useState<Route>(first);
  /** How the reader got here, so that nothing jumps: the line they pressed stays where it was, and Back goes back. */
  const step = useRef<{ how: "link" | "back" | "none"; top: number | null; from: string | null; search?: boolean }>({ how: "none", top: null, from: null });
  const places = useRef(new Map<string, number>());
  const here = useRef(hashOf(first));
  const last = useRef(0);

  useEffect(() => {
    const go = () => {
      const next = routeOf(location.hash);
      if (!next) return;
      // Nothing after # is the page as it was handed over.
      const to = location.hash === "" ? first : next;
      const hash = hashOf(to);
      if (hash === here.current) return;
      places.current.set(here.current, last.current);
      // A page that was never left has no place to go back to: a link inside a text, or an address typed over this one.
      if (step.current.how !== "link") step.current = { how: places.current.has(hash) ? "back" : "link", top: null, from: here.current };
      here.current = hash;
      setRoute(to);
    };
    const scrolled = () => (last.current = window.scrollY);
    if (location.hash) {
      const at = routeOf(location.hash);
      if (at && hashOf(at) !== here.current) {
        here.current = hashOf(at);
        step.current = { how: "link", top: null, from: null };
        setRoute(at);
      }
    }
    window.addEventListener("hashchange", go);
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      window.removeEventListener("hashchange", go);
      window.removeEventListener("scroll", scrolled);
    };
  }, [first]);

  const entry = route.at === "entry" ? (site.entries.find((e) => e.slug === route.slug) ?? null) : null;
  const missing = route.at === "entry" && !entry;
  const chosen = site.tellings.find((t) => t.id === telling) ?? site.tellings[0]!;
  const around = entry && tellingWith(site, entry.slug, chosen);
  const cut = around ? around.parts.findIndex((p) => typeof p !== "string" && p.open === entry.slug) : -1;

  useLayoutEffect(() => {
    // The address has moved on and this is still the page before it.
    if (hashOf(route) !== here.current) return;
    const { how, top, from, search: looking } = step.current;
    step.current = { how: "none", top: null, from: null };
    if (how === "none") return;
    const pressed = from?.replace("#/", "");
    const link = pressed ? root.current?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(pressed)}"]`) : null;
    if (how === "back") {
      window.scrollTo({ top: places.current.get(hashOf(route)) ?? 0, behavior: "instant" });
      (link ?? (route.at === "entry" ? postTitle.current : route.at === "all" ? allTitle.current : null))?.focus({ preventScroll: true });
      return;
    }
    if (route.at === "entry") {
      const h = postTitle.current;
      if (!h) return;
      if (top !== null) window.scrollBy({ top: h.getBoundingClientRect().top - top, behavior: "instant" });
      // From a link or the archive: when the sentence is near the top of the page anyway, the name above it stays in sight.
      else if (h.getBoundingClientRect().top + window.scrollY < window.innerHeight * 0.45) {
        window.scrollTo({ top: 0, behavior: "instant" });
        h.focus({ preventScroll: true });
        return;
      }
      // Low on the screen there would be no room for the text, so it comes up; higher, it stays where it was pressed.
      const now = h.getBoundingClientRect().top;
      if (top === null || now > window.innerHeight * 0.3 || now < 84) window.scrollBy({ top: now - 96, behavior: top === null || prefersReducedMotion() ? "instant" : "smooth" });
      h.focus({ preventScroll: true });
      return;
    }
    if (route.at === "home" && link && top !== null) {
      window.scrollBy({ top: link.getBoundingClientRect().top - top, behavior: "instant" });
      link.focus({ preventScroll: true });
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    (route.at === "all" ? (looking ? search.current : allTitle.current) : null)?.focus({ preventScroll: true });
  }, [route]);

  const slug = entry?.slug;
  useEffect(() => {
    if (slug) change((k) => (k.read.includes(slug) ? k : { ...k, read: [...k.read, slug] }));
  }, [slug, change]);

  const follow = useCallback((to: Route, top: number | null, looking = false) => {
    if (hashOf(to) === here.current) return;
    step.current = { how: "link", top, from: here.current, search: looking };
    location.hash = hashOf(to);
  }, []);
  // The same function every time, so that the archive’s rows can stay as they are while somebody types.
  const open = useCallback(
    (e: MouseEvent<HTMLAnchorElement>, to: string) => {
      if (!plainClick(e)) return;
      e.preventDefault();
      follow({ at: "entry", slug: to }, e.currentTarget.closest("p") ? e.currentTarget.getBoundingClientRect().top : null);
    },
    [follow],
  );
  const visit = (e: MouseEvent, to: Route) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    follow(to, null);
  };
  const close = () => follow({ at: "home" }, postTitle.current?.getBoundingClientRect().top ?? null);
  const toSection = (e: MouseEvent, id: string) => {
    if (!plainClick(e)) return;
    // The part after # belongs to the entry that is open, so sections are reached without it.
    e.preventDefault();
    const el = root.current?.querySelector<HTMLElement>(`#${id}`);
    el?.scrollIntoView({ block: "start" });
    el?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  };
  const writeBack = (e: Entry) => {
    change((k) => ({ ...k, letter: { ...k.letter, about: e.line } }));
    root.current?.querySelector("#write")?.scrollIntoView({ block: "start" });
    focusSoon(() => letterTitle.current);
  };

  const saying = (parts: Telling["parts"]) => <Saying site={site} parts={parts} read={read} onOpen={open} />;
  const index = entry ? site.entries.indexOf(entry) : -1;
  const older = index >= 0 ? site.entries[index + 1] : undefined;
  const since = site.entries[site.entries.length - 1]?.day.slice(0, 4);
  const Name = route.at === "home" ? "h1" : "p";

  return (
    <div ref={root} data-palette="site" data-theme={theme === "auto" ? undefined : theme} className={cn("@container/site min-h-full bg-background font-sans text-foreground", theme === "dark" && "dark", className)}>
      <style>{STYLE}</style>

      <div className="bg-(--sky)">
        <div className="h-6 overflow-hidden">
          <Moquette />
        </div>
        <header className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-5")}>
          <Name className="font-(family-name:--su-serif) text-[22px] leading-tight font-bold">
            <a href="#/" onClick={(e) => visit(e, { at: "home" })} className={cn("rounded-[2px]", focusRing)}>
              {site.name}
            </a>
          </Name>
          <nav aria-label="Main" className="-mx-2 flex flex-wrap text-[16px]">
            <a href="#/all" aria-current={route.at === "all" ? "page" : undefined} onClick={(e) => visit(e, { at: "all" })} className={cn("rounded-[3px] px-2 py-2 decoration-(--thread) decoration-2 underline-offset-4 hover:underline aria-[current]:underline pointer-coarse:py-3", focusRing)}>
              Everything
            </a>
            {[
              ["follow", "Follow"],
              ["write", "Write to me"],
            ].map(([id, label]) => (
              <a key={id} href={`#${id}`} onClick={(e) => toSection(e, id!)} className={cn("rounded-[3px] px-2 py-2 decoration-(--thread) decoration-2 underline-offset-4 hover:underline pointer-coarse:py-3", focusRing)}>
                {label}
              </a>
            ))}
          </nav>
        </header>

        {route.at === "home" && (
          <main className={cn(WRAP, "pt-10 pb-16 @min-[44rem]/site:pt-14 @min-[44rem]/site:pb-24")}>
            {site.tellings.length > 1 && (
              <div className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="text-[16px] font-medium">Who’s asking?</span>
                <SegmentedControl aria-label="Who’s asking?" value={chosen.id} onValueChange={setTelling} options={site.tellings.map((t) => ({ value: t.id, label: t.label }))} />
              </div>
            )}
            {saying(chosen.parts)}
            <p className="mt-8 max-w-[52ch] text-[17px] leading-relaxed">Every underlined sentence is the start of something longer. Press one, and the rest unfolds right there.</p>
          </main>
        )}

        {route.at === "all" && (
          <div className={cn(WRAP, "pt-12 pb-10")}>
            <h1 ref={allTitle} tabIndex={-1} className={cn(SAY, "outline-none")}>
              Everything{since && since !== site.entries[0]?.day.slice(0, 4) ? `, since ${since}` : ""}
            </h1>
          </div>
        )}

        {missing && (
          <main className={cn(WRAP, "pt-12 pb-20")}>
            <h1 ref={postTitle} tabIndex={-1} className={cn(SAY, "max-w-[18em] outline-none")}>
              There’s nothing at this address any more.
            </h1>
            <p className="mt-6 max-w-[52ch] text-[17px] leading-relaxed">Or the link lost a letter on the way. Look for a word you remember, or begin at the beginning.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => follow({ at: "all" }, null, true)}>
                Look for it
              </Button>
              <Button size="lg" variant="secondary" onClick={() => follow({ at: "home" }, null)}>
                Who is this?
              </Button>
            </div>
          </main>
        )}

        {entry && around && cut > 0 && <div className={cn(WRAP, "pt-10 pb-10 @min-[44rem]/site:pt-14")}>{saying(around.parts.slice(0, cut))}</div>}
        {entry && cut <= 0 && <div className="h-10" />}
      </div>

      {entry && (
        <main ref={post} className="relative bg-background">
          <div className="sticky top-0 z-20 border-b border-border bg-background">
            <Progress of={() => post.current} />
            <div className={cn(WRAP, "flex items-center justify-between gap-3 py-2")}>
              <Button variant="ghost" className="-ms-3 pointer-coarse:h-11" onClick={close}>
                Close
              </Button>
              <ReadingButton reading={reading} hide={["width", "paper"]} className="pointer-coarse:h-11" />
            </div>
          </div>
          <div className={cn(WRAP, "pt-9 pb-16 @min-[44rem]/site:pt-12 @min-[44rem]/site:pb-20")}>
            <Post key={entry.slug} site={site} entry={entry} getBody={getBody} settings={reading.settings} heading={postTitle}>
              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-[16px]">
                <Button size="lg" variant="secondary" onClick={() => writeBack(entry)}>
                  Write back about this
                </Button>
                {older && (
                  <a href={hashOf({ at: "entry", slug: older.slug })} onClick={(e) => visit(e, { at: "entry", slug: older.slug })} className={cn(LINK, "py-1")}>
                    The one before: {older.line}
                  </a>
                )}
              </div>
            </Post>
          </div>
        </main>
      )}

      {entry && (
        <div className="bg-(--sky)">
          {around ? (
            cut < around.parts.length - 1 && <div className={cn(WRAP, "py-14 @min-[44rem]/site:py-20")}>{saying(around.parts.slice(cut + 1))}</div>
          ) : (
            <section aria-labelledby="who" className={cn(WRAP, "py-14 @min-[44rem]/site:py-20")}>
              <h2 id="who" className="mb-6 text-[17px] font-medium">
                Who wrote that?
              </h2>
              {saying(chosen.parts)}
            </section>
          )}
        </div>
      )}

      {route.at === "all" ? (
        <main className={cn(WRAP, "pt-10 pb-20")}>
          <Archive site={site} read={read} onOpen={open} filter={filter} onFilter={(f) => setFilter((o) => ({ ...o, ...f }))} search={search} />
        </main>
      ) : (
        !entry && (
          <section aria-labelledby="lately" className={cn(WRAP, "pt-16 pb-20")}>
            <h2 id="lately" className={H2}>
              Lately
            </h2>
            <div className="mt-6">
              <Rows site={site} hits={site.entries.slice(0, 7).map((e) => ({ entry: e }))} read={read} onOpen={open} />
            </div>
            {site.entries.length > 7 && (
              <p className="border-t border-border pt-5 text-[18px]">
                <a href="#/all" onClick={(e) => visit(e, { at: "all" })} className={cn(LINK, "font-semibold")}>
                  All {site.entries.length}, since {since}
                </a>
              </p>
            )}
          </section>
        )
      )}

      <div className="bg-(--sky)">
        <div className={cn(WRAP, "grid gap-x-16 gap-y-16 py-16 @min-[60rem]/site:grid-cols-2 @min-[44rem]/site:py-24")}>
          <div id="follow" className="scroll-mt-8">
            <Follow site={site} onSubscribe={onSubscribe} />
          </div>
          <div id="write" className="scroll-mt-8">
            <Write site={site} letter={kept.letter} onLetter={(l) => change((k) => ({ ...k, letter: { ...k.letter, ...l } }))} onSend={onLetter} heading={letterTitle} />
          </div>
        </div>
        <footer>
          <p className={cn(WRAP, "pb-8 text-[14px] leading-relaxed")}>{site.small}</p>
          <div className="h-24 overflow-hidden">
            <Moquette />
          </div>
        </footer>
      </div>
    </div>
  );
}

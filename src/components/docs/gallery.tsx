"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useDeferredValue, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Contrast, Heart, Link2, SearchX, SlidersHorizontal } from "lucide-react";
import type { MotionTag } from "@/content/motion.generated";
import { Button } from "@/components/ui/some-uiux/button";
import { DocsLayout } from "@/components/ui/some-uiux/blocks/docs/docs-layout";
import { DocsPageHeader } from "@/components/ui/some-uiux/blocks/docs/docs-page-header";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { useSiteTheme } from "@/components/site/client-hooks";
import { KITS_LIVE } from "@/content/kits.generated";
import { START_HREF } from "@/lib/kit-paths";
import { cn } from "@/lib/utils";
import { CategoryIndex, ChoiceGroup, chipClass, FOCUS, SearchField, ToggleChip, type Choice } from "./gallery-controls";
import { useSaved } from "./gallery-saved";
import { GallerySpotlight, type Spotlight } from "./gallery-spotlight";
import { Tile, TilePlaceholder } from "./gallery-tile";
import { NextLink } from "./next-link";

export interface GalleryItem {
  slug: string;
  title: string;
  description: string;
  isNew?: boolean;
  usedFor: string[];
  /** Example rendered as the thumbnail (the page's first preview). */
  example: number;
  /** Previews on the page. */
  examples: number;
  /** How it moves (content/motion.generated.ts), when it does. */
  motion?: MotionTag[];
}

export interface GalleryGroup {
  /** The category's group slug (its `cat` value in the URL). */
  id: string;
  /** The sidebar section's id (its `section` value in the URL). */
  sectionId: string;
  section: string;
  label: string;
  /** The category's own page. */
  href: string;
  /** Pages the category's own page lists. */
  total: number;
  items: GalleryItem[];
}


/** Tiles drawn into the server HTML: the first categories up to about this many; the rest mount near the screen. */
const FIRST_TILES = 24;
/**
 * Tiles a category shows before "Show more" while nothing narrows the gallery: two rows of four, or of three (the last
 * two are hidden there, see CAPPED). The whole kit at once was a page of 78,000 px, 320,000 on a phone.
 */
const PER_CATEGORY = 8;
const CAPPED = "[&>li:nth-child(n+7)]:hidden @min-[66rem]:[&>li:nth-child(n+7)]:block";

/** How well an item answers a search, 0 best: its name, then what it is used for, then anywhere else. */
function matchRank(i: GalleryItem, words: string[]): number {
  const title = i.title.toLowerCase();
  const q = words.join(" ");
  if (title === q) return 0;
  if (title.startsWith(q)) return 1;
  if (words.every((w) => title.includes(w))) return 2;
  if (i.usedFor.some((u) => u.toLowerCase().includes(q))) return 3;
  return 4;
}

/** Searches the empty state offers, each shown only when it finds something under the other filters. */
const SUGGEST = ["chat", "agent", "table", "chart", "form", "pricing", "login", "upload", "dashboard"];

/** The motion facets: an item shows under a facet when it has any of its tags; several facets show any of them. */
const FACETS = [
  { id: "animated", label: "Animated", tags: ["animated"] },
  { id: "scroll", label: "Scroll", tags: ["scroll"] },
  { id: "pointer", label: "Pointer", tags: ["pointer"] },
  { id: "canvas", label: "Canvas/WebGL", tags: ["canvas", "webgl"] },
  { id: "3d", label: "3D", tags: ["3d"] },
] as const satisfies { id: string; label: string; tags: MotionTag[] }[];
type Facet = (typeof FACETS)[number]["id"];
const hasFacet = (i: GalleryItem, f: Facet) => FACETS.find((x) => x.id === f)!.tags.some((t) => i.motion?.includes(t));

/**
 * The address bar's query, handed to `onChange` after hydration and on every change since: a link to the gallery with
 * other filters, Back and Forward. Its own Suspense boundary keeps the rest of the page in the server HTML.
 */
function UrlQuery({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  const apply = useEffectEvent(onChange);
  useEffect(() => apply(search), [search]);
  return null;
}

/**
 * Every item with a picture of its first example (the live preview on mouse rest, or its looping clip), filterable by
 * text, section, category, newness, motion (Animated, Scroll, Pointer, Canvas/WebGL, 3D) and the items saved in
 * this browser. The filters live in the URL (`q`, `section`, `cat`, `new`, `motion`, `saved`, `compare`), and so do the
 * categories opened past their first rows (`open`), so Back from an item returns to the tile it was opened from:
 * read after hydration so the first render matches the server's, and again whenever the address changes (a link with
 * other filters, Back, Forward). Desktop has the motion facets and a category index beside the results; narrower
 * screens get the filters in a sheet. Above them, the latest release's Spotlight.
 */
export function Gallery({ groups, spotlight }: { groups: GalleryGroup[]; spotlight: Spotlight | null }) {
  const theme = useSiteTheme();
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());
  const [section, setSection] = useState("all");
  const [category, setCategory] = useState("all");
  const [onlyNew, setOnlyNew] = useState(false);
  const [motion, setMotion] = useState<readonly Facet[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);
  const saved = useSaved();
  const [compare, setCompare] = useState(false);
  // Categories opened past their first rows. A search or any filter but the section shows everything it finds.
  const [opened, setOpened] = useState<readonly string[]>([]);
  // False until the URL's filters were applied: writing the URL before that would wipe them.
  const [fromUrl, setFromUrl] = useState(false);
  // The query this page last wrote to the address bar: reading it back changes nothing (and would undo a trailing
  // space the box still holds).
  const written = useRef<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => [...new Map(groups.map((g) => [g.sectionId, g.section])).entries()].map(([value, label]) => ({ value, label })), [groups]);
  const newCount = useMemo(() => new Set(groups.flatMap((g) => g.items.filter((i) => i.isNew).map((i) => i.slug))).size, [groups]);
  const all = useMemo(() => new Set(groups.flatMap((g) => g.items.map((i) => i.slug))).size, [groups]);
  // Everything a word may match, per item (an item in two categories matches either's name).
  const hay = useMemo(() => {
    const m = new Map<string, string>();
    for (const g of groups) for (const i of g.items) m.set(i.slug, `${m.get(i.slug) ?? ""} ${[i.title, i.slug, i.description, g.label, g.section, ...i.usedFor].join(" ")}`.toLowerCase());
    return m;
  }, [groups]);

  // The URL's filters, every one (an absent filter is cleared). Unknown values are ignored; a category wins over a
  // section it is not in.
  const fromQuery = (qs: string) => {
    if (qs === written.current) return;
    written.current = qs;
    const p = new URLSearchParams(qs);
    const s = p.get("section");
    const cat = groups.find((g) => g.id === p.get("cat"));
    setSection(s && groups.some((g) => g.sectionId === s) ? (cat && s !== cat.sectionId ? cat.sectionId : s) : "all");
    setCategory(cat ? cat.id : "all");
    setOnlyNew(p.get("new") === "1");
    const asked = new Set(p.get("motion")?.split(","));
    setMotion(FACETS.filter((f) => asked.has(f.id)).map((f) => f.id));
    setOnlySaved(p.get("saved") === "1");
    setCompare(p.get("compare") === "1");
    setQuery(p.get("q") ?? "");
    const open = p.get("open")?.split(",") ?? [];
    setOpened(groups.map((g) => g.id).filter((id) => open.includes(id)));
    setFromUrl(true);
  };

  // The filters as a query string, for the address bar and "Copy link".
  const filterQuery = () => {
    const p = new URLSearchParams();
    if (query.trim()) p.set("q", query.trim());
    if (section !== "all") p.set("section", section);
    if (category !== "all") p.set("cat", category);
    if (onlyNew) p.set("new", "1");
    if (motion.length) p.set("motion", motion.join(","));
    if (onlySaved) p.set("saved", "1");
    if (compare) p.set("compare", "1");
    if (opened.length) p.set("open", opened.join(","));
    return p.toString();
  };
  const params = () => {
    const s = filterQuery();
    return `${window.location.pathname}${s ? `?${s}` : ""}`;
  };
  // Typing settles before the URL follows (browsers throttle frequent history writes).
  useEffect(() => {
    if (!fromUrl) return;
    const t = window.setTimeout(() => {
      const url = params();
      written.current = filterQuery();
      if (url !== window.location.pathname + window.location.search) window.history.replaceState(null, "", url + window.location.hash);
    }, 300);
    return () => window.clearTimeout(t);
    // params reads exactly these values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromUrl, query, section, category, onlyNew, motion, onlySaved, compare, opened]);

  // The layout's script hid the unfiltered page (html[data-filtered]) until the address's filters are read and drawn.
  const settled = fromUrl && q === query.trim().toLowerCase();
  useLayoutEffect(() => {
    if (settled) delete document.documentElement.dataset.filtered;
  }, [settled]);

  const words = useMemo(() => q.split(/\s+/).filter(Boolean), [q]);
  const inSection = useMemo(() => groups.filter((g) => section === "all" || g.sectionId === section), [groups, section]);
  // Every word must appear somewhere in the item (in any order), as in the ⌘K search. `passesBase` leaves the motion
  // facets out, for their counts.
  const passesBase = useMemo(
    () => (i: GalleryItem, w: string[]) => {
      if (onlyNew && !i.isNew) return false;
      if (onlySaved && !saved.has(i.slug)) return false;
      const h = hay.get(i.slug) ?? "";
      return w.every((x) => h.includes(x));
    },
    [hay, onlyNew, onlySaved, saved],
  );
  const passes = useMemo(() => (i: GalleryItem, w: string[]) => passesBase(i, w) && (!motion.length || motion.some((f) => hasFacet(i, f))), [passesBase, motion]);
  // What each facet would show under the other filters (each item once).
  const facetCounts = useMemo(() => {
    const base = new Map<string, GalleryItem>();
    for (const g of inSection) for (const i of g.items) if (!base.has(i.slug) && (category === "all" || g.id === category) && passesBase(i, words)) base.set(i.slug, i);
    return Object.fromEntries(FACETS.map((f) => [f.id, [...base.values()].filter((i) => hasFacet(i, f.id)).length])) as Record<Facet, number>;
  }, [inSection, category, passesBase, words]);
  const savedCount = useMemo(() => new Set(groups.flatMap((g) => g.items.filter((i) => saved.has(i.slug)).map((i) => i.slug))).size, [groups, saved]);
  const toggleFacet = (f: Facet, on: boolean) => setMotion((m) => (on ? FACETS.map((x) => x.id).filter((id) => id === f || m.includes(id)) : m.filter((x) => x !== f)));
  // Matches per category (an item in two categories counts in both): what choosing that category would show.
  const perCategory = useMemo(() => inSection.map((g) => ({ ...g, items: g.items.filter((i) => passes(i, words)) })), [inSection, passes, words]);
  const cat = perCategory.some((g) => g.id === category) ? category : "all";
  // The page: every match of the chosen category, or else each match once (under its first category).
  const shown = useMemo(() => {
    if (cat !== "all") return perCategory.filter((g) => g.id === cat && g.items.length > 0);
    const seen = new Set<string>();
    return perCategory
      .map((g) => ({
        ...g,
        items: g.items.filter((i) => {
          if (seen.has(i.slug)) return false;
          seen.add(i.slug);
          return true;
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [perCategory, cat]);
  const total = shown.reduce((n, g) => n + g.items.length, 0);
  // A search puts the best answers first: the items by match, the categories by their best item.
  const ranked = useMemo(() => {
    if (!words.length) return shown;
    const best = shown.map((g) => {
      const items = g.items.map((i) => ({ i, rank: matchRank(i, words) })).sort((a, b) => a.rank - b.rank);
      return { g: { ...g, items: items.map((x) => x.i) }, rank: items[0].rank };
    });
    return best.sort((a, b) => a.rank - b.rank).map((x) => x.g);
  }, [shown, words]);
  const catLabel = groups.find((g) => g.id === cat)?.label;
  const narrowing = (section !== "all" ? 1 : 0) + (cat !== "all" ? 1 : 0) + (onlyNew ? 1 : 0) + (motion.length ? 1 : 0) + (onlySaved ? 1 : 0);
  const filtered = narrowing > 0 || query.trim() !== "";
  const capped = narrowing === (section !== "all" ? 1 : 0) && !words.length;
  const openCategory = (id: string) => {
    setOpened((o) => [...o, id]);
    // The button goes away: focus moves on to the first tile it brought in (the seventh where two were hidden).
    const tiles = [...document.querySelectorAll<HTMLElement>(`#gallery-${id} li`)];
    const first = tiles.filter((t) => t.offsetParent !== null).length;
    requestAnimationFrame(() => document.querySelectorAll<HTMLElement>(`#gallery-${id} li > a`)[first]?.focus({ preventScroll: true }));
  };

  // The button pressed goes away with the filters, so focus moves on to the search box.
  const clearAll = () => {
    setQuery("");
    setSection("all");
    setCategory("all");
    setOnlyNew(false);
    setMotion([]);
    setOnlySaved(false);
    if (!sheetOpen) search.current?.focus({ preventScroll: true });
  };
  const chooseSection = (s: string) => {
    setSection(s);
    if (s !== "all" && groups.find((g) => g.id === category)?.sectionId !== s) setCategory("all");
  };

  // Tiles are drawn per section: the first few with the page, every other one once it comes near the screen (a
  // placeholder of the same height holds its place, so jumps and scroll positions stay exact).
  const [mounted, setMounted] = useState<ReadonlySet<string>>(() => {
    const first = new Set<string>();
    let n = 0;
    for (const g of groups) {
      if (n >= FIRST_TILES && first.size >= 2) break;
      first.add(g.id);
      n += g.items.length;
    }
    return first;
  });
  useEffect(() => {
    const root = results.current;
    if (!root) return;
    const near = new Set<string>();
    const timers = new Map<string, number>();
    // A section passed in a fast scroll or a long jump is not drawn: it has to stay near for a moment first.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.gsec!;
          if (!e.isIntersecting) {
            near.delete(id);
            continue;
          }
          near.add(id);
          if (timers.has(id)) continue;
          timers.set(
            id,
            window.setTimeout(() => {
              timers.delete(id);
              if (near.has(id)) setMounted((m) => (m.has(id) ? m : new Set(m).add(id)));
            }, 120),
          );
        }
      },
      { rootMargin: "1000px 0px" },
    );
    for (const el of root.querySelectorAll<HTMLElement>("[data-gsec]")) if (!mounted.has(el.dataset.gsec!)) io.observe(el);
    return () => {
      io.disconnect();
      for (const t of timers.values()) window.clearTimeout(t);
    };
  }, [shown, mounted]);

  // The category in view, for the index: the first section crossing a band below the sticky bars.
  const [inView, setInView] = useState<string | null>(null);
  // While a jump scrolls past other sections, the index keeps its target marked; it re-reads the page once it lands.
  const holding = useRef(false);
  const pick = useRef<() => void>(() => {});
  useEffect(() => {
    const root = results.current;
    if (!root) return;
    const els = [...root.querySelectorAll<HTMLElement>("[data-gsec]")];
    const on = new Set<Element>();
    pick.current = () => {
      const first = els.find((el) => on.has(el));
      if (first) setInView(first.dataset.gsec!);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) on.add(e.target);
          else on.delete(e.target);
        }
        if (!holding.current) pick.current();
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    for (const el of els) io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  const jump = (id: string) => {
    const el = document.getElementById(`gallery-${id}`);
    if (!el) return;
    setInView(id);
    holding.current = true;
    let done = 0;
    const land = () => {
      window.clearTimeout(done);
      window.removeEventListener("scrollend", land);
      holding.current = false;
      pick.current();
    };
    window.addEventListener("scrollend", land);
    // Browsers without scrollend, or a jump that does not move the page.
    done = window.setTimeout(land, 1600);
    el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    // Keyboard users continue from the section: the next Tab reaches its first tile.
    el.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  };

  // Below 768px the filter bar slides away while scrolling down and comes back on any scroll up.
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const small = window.matchMedia("(max-width: 767.98px)");
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        if (Math.abs(y - last) < 8) return;
        const hide = small.matches && y > last && y > 320 && !el.contains(document.activeElement);
        el.toggleAttribute("data-hidden", hide);
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetSide, setSheetSide] = useState<"bottom" | "right">("bottom");
  // The sheet is created on first use, so the page's HTML does not carry it.
  const [sheetUsed, setSheetUsed] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const sectionChoices: Choice<string>[] = [{ value: "all", label: "All" }, ...sections];
  const categoryChoices: Choice<string>[] = [
    { value: "all", label: "All categories", count: perCategory.length ? new Set(perCategory.flatMap((g) => g.items.map((i) => i.slug))).size : 0 },
    ...perCategory.filter((g) => g.items.length > 0 || g.id === cat).map((g) => ({ value: g.id, label: g.label, count: g.items.length })),
  ];
  const sectionOf = new Map(groups.map((g) => [g.id, g.section]));
  // No heading over an empty row when nothing found moves.
  const anyFacet = motion.length > 0 || FACETS.some((f) => facetCounts[f.id] > 0);
  // The motion facets as on/off chips with what each would show; a facet with nothing to show is left out unless on.
  const facetChips = (size?: string) => (
    <div className="flex flex-wrap gap-1.5">
      {FACETS.filter((f) => facetCounts[f.id] > 0 || motion.includes(f.id)).map((f) => (
        <ToggleChip key={f.id} on={motion.includes(f.id)} onChange={(on) => toggleFacet(f.id, on)} count={facetCounts[f.id]} className={size}>
          {f.label}
        </ToggleChip>
      ))}
    </div>
  );

  // Empty results: searches that would find something under the other filters, and the same search everywhere.
  const empty = total === 0;
  const suggestions = empty
    ? SUGGEST.filter((s) => !words.includes(s))
        .map((s) => ({ s, n: new Set(inSection.flatMap((g) => g.items.filter((i) => passes(i, [s])).map((i) => i.slug))).size }))
        .filter((x) => x.n > 0)
        .slice(0, 5)
    : [];
  const everywhere = empty && words.length && narrowing ? new Set(groups.flatMap((g) => g.items.filter((i) => words.every((w) => (hay.get(i.slug) ?? "").includes(w))).map((i) => i.slug))).size : 0;

  return (
    <DocsLayout width="wide">
      <Suspense fallback={null}>
        <UrlQuery onChange={fromQuery} />
      </Suspense>
      <div className="flex min-w-0 flex-col gap-6">
        <DocsPageHeader
          title="Gallery"
          lead={
            <>
              Every component, block and template, pictured in your theme. Open one to run it live and get its code
              {/* Only a mouse can rest on a tile; touch screens read the sentence without it. */}
              <span className="hidden pointer-fine:inline">, or rest the pointer on it for a live preview right here</span>.
            </>
          }
        />
        {KITS_LIVE && !filtered && (
          <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-3 text-[14px] [html[data-filtered]_&]:hidden">
            <span>
              <span className="font-medium">Not sure where to start?</span> <span className="text-muted-foreground">A style kit is a whole page whose items, colours and fonts already go together.</span>
            </span>
            <NextLink href={START_HREF} className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-md font-medium underline-offset-4 hover:underline pointer-coarse:min-h-11", FOCUS)}>
              Pick a kit
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </NextLink>
          </p>
        )}
        <a
          href="#gallery-results"
          className="sr-only rounded-md bg-foreground px-3 py-1.5 text-[13px] font-medium text-background focus:not-sr-only focus:self-start focus:outline-2 focus:outline-offset-2 focus:outline-ring"
        >
          Skip to results
        </a>
        <div className="xl:grid xl:grid-cols-[176px_minmax(0,1fr)] xl:gap-8">
          <aside className="hidden xl:block [html[data-filtered]_&]:invisible">
            <div className="sticky top-20 flex flex-col gap-4">
              {anyFacet && (
                <div role="group" aria-labelledby="gallery-motion-h" className="flex flex-col gap-2 px-0.5">
                  <p id="gallery-motion-h" className="px-2 text-[12px] font-semibold text-foreground">
                    Motion
                  </p>
                  {facetChips("h-7 px-2.5 text-[12px] pointer-coarse:h-9")}
                </div>
              )}
              <CategoryIndex
                className="max-h-[calc(100dvh-15rem)]"
                entries={shown.map((g) => ({ id: g.id, label: g.label, section: g.section, count: g.items.length }))}
                active={inView}
                onJump={jump}
                allLabel={cat !== "all" ? { label: "All categories", onClick: () => setCategory("all") } : undefined}
              />
            </div>
          </aside>
          <div className="flex min-w-0 flex-col gap-3">
            <div
              ref={bar}
              onFocus={(e) => e.currentTarget.removeAttribute("data-hidden")}
              className={cn(
                "sticky top-16 z-20 -mx-2 flex flex-wrap items-center gap-2 rounded-b-xl bg-background/88 px-2 py-2 backdrop-blur-md supports-[backdrop-filter]:bg-background/75",
                "transition-[translate,opacity] duration-(--su-dur-base) ease-(--su-ease-out) motion-reduce:transition-none",
                "max-md:data-[hidden]:pointer-events-none max-md:data-[hidden]:-translate-y-full max-md:data-[hidden]:opacity-0",
              )}
            >
              <SearchField inputRef={search} value={query} onChange={setQuery} placeholder="Search items…" className="min-w-[160px] flex-1 xl:max-w-[300px]" />
              <ChoiceGroup label="Type" choices={sectionChoices} value={section} fallback="all" onChange={chooseSection} className="max-xl:hidden" />
              <div className="flex items-center gap-2 max-xl:hidden xl:ml-auto">
                {(savedCount > 0 || onlySaved) && (
                  <ToggleChip on={onlySaved} onChange={setOnlySaved} count={savedCount} icon={<Heart aria-hidden="true" />}>
                    Saved
                  </ToggleChip>
                )}
                {newCount > 0 && (
                  <ToggleChip on={onlyNew} onChange={setOnlyNew} count={newCount}>
                    New
                  </ToggleChip>
                )}
              </div>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  setSheetSide(window.matchMedia("(min-width: 768px)").matches ? "right" : "bottom");
                  setSheetUsed(true);
                  setSheetOpen(true);
                }}
                className={cn(
                  "inline-flex h-8 flex-none items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors hover:bg-muted pointer-coarse:h-10 xl:hidden",
                  FOCUS,
                  narrowing ? "border-foreground/50 text-foreground" : "bg-background text-foreground",
                )}
              >
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                Filters
                {narrowing > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[11px] text-background tabular-nums">{narrowing}</span>}
              </button>
            </div>

            <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
              <p role="status" aria-live="polite" aria-atomic="true">
                {total === all ? (
                  <>
                    <span className="font-medium text-foreground tabular-nums">{all}</span> items
                  </>
                ) : (
                  <>
                    <span className="font-medium text-foreground tabular-nums">{total}</span> of <span className="tabular-nums">{all}</span> items
                  </>
                )}
                {catLabel && (
                  <>
                    {" "}
                    in <span className="text-foreground">{catLabel}</span>
                  </>
                )}
                {words.length > 0 && <> matching “{query.trim()}”</>}
              </p>
              <span className="ml-auto flex items-center gap-1">
                {filtered && (
                  <>
                  <Button
                    variant="ghost"
                    size="xs"
                    icon={copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
                    onClick={() => {
                      void navigator.clipboard?.writeText(window.location.origin + params()).then(() => setCopied(true));
                    }}
                  >
                    {copied ? "Copied" : "Copy link"}
                  </Button>
                  <Button variant="ghost" size="xs" onClick={clearAll}>
                    Clear filters
                  </Button>
                  </>
                )}
                {/* A view option, not a filter: beside the results it changes. Phones have it in the sheet. */}
                <ToggleChip on={compare} onChange={setCompare} icon={<Contrast aria-hidden="true" />} className="ml-1 h-7 max-md:hidden">
                  Compare themes
                </ToggleChip>
                <span role="status" className="sr-only">
                  {copied ? "Link copied" : ""}
                </span>
              </span>
            </div>

            {/* What is new, only while nothing narrows the page: whoever filters is after something else. */}
            {spotlight && !filtered && (
              <div className="mb-4 [html[data-filtered]_&]:hidden">
                <GallerySpotlight spotlight={spotlight} theme={theme} />
              </div>
            )}
            {section === "templates" && !empty && (
              <p className="mb-2 text-[13.5px] text-muted-foreground">
                Know what you are building?{" "}
                <NextLink href="/templates" className={cn("rounded-sm font-medium text-foreground underline underline-offset-4 hover:no-underline", FOCUS)}>
                  See the templates by kind of site
                </NextLink>
                , with larger pictures.
              </p>
            )}

            {/* scroll-mt clears the filter bar; the page's own scroll padding already clears the top bar. */}
            <div id="gallery-results" ref={results} tabIndex={-1} className="@container flex scroll-mt-20 flex-col gap-10 outline-none [html[data-filtered]_&]:invisible">
              {ranked.map((g) => {
                const some = capped && !opened.includes(g.id) && g.items.length > PER_CATEGORY;
                const items = some ? g.items.slice(0, PER_CATEGORY) : g.items;
                return (
                <section key={g.id} id={`gallery-${g.id}`} data-gsec={g.id} aria-labelledby={`gallery-h-${g.id}`} className="flex scroll-mt-20 flex-col gap-3">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <h2 id={`gallery-h-${g.id}`} tabIndex={-1} className="text-[17px] font-semibold tracking-tight outline-none">
                      {g.label}
                    </h2>
                    <span className="text-[12.5px] text-muted-foreground">
                      {g.section} · <span className="tabular-nums">{g.items.length}</span>
                    </span>
                    <NextLink
                      href={g.href}
                      aria-label={`${g.label}, category page`}
                      className={cn("group/all ml-auto inline-flex items-center gap-1 rounded-md text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground pointer-coarse:py-2.5", FOCUS)}
                    >
                      Category page
                      <ArrowRight aria-hidden="true" className="size-3.5 transition-transform duration-(--su-dur-fast) group-hover/all:translate-x-0.5 motion-reduce:transition-none" />
                    </NextLink>
                  </div>
                  <ul className={cn("grid grid-cols-2 gap-3 @xl:gap-4 @min-[52rem]:grid-cols-3 @min-[66rem]:grid-cols-4", some && CAPPED)}>
                    {mounted.has(g.id) ? items.map((i) => <Tile key={i.slug} item={i} theme={theme} compare={compare} />) : items.map((i) => <TilePlaceholder key={i.slug} />)}
                  </ul>
                  {some && (
                    <Button variant="secondary" size="sm" className="self-start pointer-coarse:h-11" onClick={() => openCategory(g.id)}>
                      Show all {g.items.length}
                      <span className="sr-only"> in {g.label}</span>
                    </Button>
                  )}
                </section>
                );
              })}
              {empty && (
                <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-14 text-center">
                  <span className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
                    <SearchX aria-hidden="true" className="size-5" />
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="text-[15px] font-semibold">{words.length ? `Nothing matches “${query.trim()}”` : "Nothing matches these filters"}</p>
                    <p className="text-[13px] text-muted-foreground">{words.length ? "Try fewer or shorter words, or one of these searches." : "Loosen a filter or start again."}</p>
                  </div>
                  {suggestions.length > 0 && (
                    <ul aria-label="Suggested searches" className="flex flex-wrap justify-center gap-2">
                      {suggestions.map(({ s, n }) => (
                        <li key={s}>
                          <button
                            type="button"
                            className={chipClass(false)}
                            onClick={() => {
                              setQuery(s);
                              setCategory("all");
                              search.current?.focus({ preventScroll: true });
                            }}
                          >
                            {s} <span className="text-muted-foreground tabular-nums">{n}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button variant="secondary" size="sm" onClick={clearAll}>
                      Clear filters
                    </Button>
                    {everywhere > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSection("all");
                          setCategory("all");
                          setOnlyNew(false);
                          setMotion([]);
                          setOnlySaved(false);
                        }}
                      >
                        Search everything ({everywhere})
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {sheetUsed && (
        <Sheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          side={sheetSide}
          size="sm"
          title="Filters"
          description={`${total} of ${all} items match.`}
          footer={
            <>
              <Button variant="ghost" size="md" onClick={clearAll} disabled={!filtered}>
                Clear all
              </Button>
              <Button size="md" onClick={() => setSheetOpen(false)}>
                Show {total} items
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-5 pb-2">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-[12px] font-semibold text-muted-foreground">Type</legend>
              <ChoiceGroup label="Type" look="chips" choices={sectionChoices} value={section} fallback="all" onChange={chooseSection} />
            </fieldset>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-[12px] font-semibold text-muted-foreground">Show</legend>
              <div className="flex flex-wrap gap-2">
                {newCount > 0 && (
                  <ToggleChip on={onlyNew} onChange={setOnlyNew} count={newCount}>
                    New only
                  </ToggleChip>
                )}
                {(savedCount > 0 || onlySaved) && (
                  <ToggleChip on={onlySaved} onChange={setOnlySaved} count={savedCount} icon={<Heart aria-hidden="true" />}>
                    Saved
                  </ToggleChip>
                )}
                <ToggleChip on={compare} onChange={setCompare} icon={<Contrast aria-hidden="true" />}>
                  Compare themes
                </ToggleChip>
              </div>
            </fieldset>
            {anyFacet && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[12px] font-semibold text-muted-foreground">Motion</legend>
                {facetChips()}
              </fieldset>
            )}
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-[12px] font-semibold text-muted-foreground">Category</legend>
              <ChoiceGroup
                label="Category"
                look="list"
                choices={categoryChoices}
                value={cat}
                fallback="all"
                onChange={setCategory}
                heading={(v) => {
                  const i = categoryChoices.findIndex((c) => c.value === v);
                  const s = sectionOf.get(v);
                  return s && sectionOf.get(categoryChoices[i - 1]?.value) !== s ? <p className="mt-3 mb-1 px-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{s}</p> : null;
                }}
              />
            </fieldset>
          </div>
        </Sheet>
      )}
    </DocsLayout>
  );
}

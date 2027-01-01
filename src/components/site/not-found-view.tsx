"use client";

import { NextLink } from "@/components/docs/next-link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { ProwlingLettersHandle } from "@/components/ui/some-uiux/prowling-letters/prowling-letters";
import { SITE_NAME } from "@/lib/site";
import { useHydrated } from "./client-hooks";
import { HeadGround } from "./head-ground";
import { Icon } from "./icons";
import { retryable, useLazyPart } from "./lazy-part";
import { closeMatches, type SearchEntry, type SearchIndex } from "./search-index";
import { SiteFooter } from "./site-footer";
import { ALL_TEMPLATES_HREF } from "./site-links";
import type { SiteNav } from "./site-nav";
import { SiteShell, useSite } from "./site-shell";
import { useSearchIndex } from "./search-state";
import { groundVars, type Ground } from "./thing";
import { ThingPic } from "./thing-pic";
import "@/components/docs/docs.css";

/** Shown when nothing is a close match: the first page to read, and two things to play with. */
const START_HERE = ["installation", "gift-unwrap", "chat-composer"];

/** Prowling Letters' own ground (content/grounds.json), written here: this page carries no server data. */
const GROUND: Ground = { l: [82, 0.35, "c"], d: [79, 0.36, "c"] };
const loadHeron = retryable(() => import("@/components/ui/some-uiux/prowling-letters/prowling-letters").then((m) => m.ProwlingLetters));

/** The words of a missing path's last part, for the search box: "/docs/chat-composr" → "chat composr". */
function pathWords(path: string): string {
  let text = path;
  try {
    text = decodeURIComponent(path);
  } catch {
    /* kept as it is */
  }
  return (text.split("/").filter(Boolean).pop() ?? "").replace(/[-_.+]+/g, " ").trim();
}

/** "404" with the kit's heron behind it, looking for the page. The letters stand there from the HTML on, in place and size. */
function Heron() {
  const { View } = useLazyPart(loadHeron, useHydrated());
  const bird = useRef<ProwlingLettersHandle>(null);
  const [tries, setTries] = useState(0);
  return (
    <div className="site-lost-heron">
      <div className="site-demo">
        {View ? (
          <View ref={bird} as="p" side="center" callLabel={null} onStrike={() => setTries((n) => n + 1)} className="site-lost-404">
            404
          </View>
        ) : (
          // The room the item keeps for its bird, so that its coming moves nothing.
          <div className="site-lost-404 pt-[1.1em] pb-[0.17em]">
            <p>404</p>
          </div>
        )}
      </div>
      <button type="button" className="site-btn" onClick={() => bird.current?.call()} disabled={!View}>
        Look again
      </button>
      {/* Its line is kept from the first paint on. */}
      <p role="status" className="min-h-6 text-(--site-soft)">
        {tries ? `Looked ${tries === 1 ? "once" : `${tries} times`}. It isn’t behind the letters.` : null}
      </p>
    </div>
  );
}

/** A page as a tile; with no entry, an empty one of the same size (while the index loads). */
function PageTile({ entry }: { entry?: SearchEntry }) {
  if (!entry)
    return (
      <div aria-hidden="true" className="site-tile site-g" data-big="2 4 w">
        <span className="site-pic" />
        <span className="site-cap" />
      </div>
    );
  const where = entry.group ? `${entry.section} category` : [entry.section, entry.category].filter(Boolean).join(" / ") || "Docs";
  return (
    <NextLink href={entry.href ?? `/docs/${entry.slug}`} className="site-tile site-g" data-big="2 4 w" style={groundVars(entry.ground)}>
      <span className="site-pic">
        {entry.picture && entry.ground ? <ThingPic thing={{ slug: entry.picture, n: 0, ground: entry.ground }} sizes="(min-width: 720px) 32vw, 96vw" /> : <span className="site-lost-text">{entry.description}</span>}
      </span>
      <span className="site-cap">
        <b>{entry.title}</b>
        <span>{where}</span>
      </span>
    </NextLink>
  );
}

/**
 * The body of a 404: our heron looking for the page, what was asked for, the pages it most likely meant ("Did you mean", only
 * for a name or use that matches, or a name with a typo) or else good places to start, a search box holding the words of
 * the address, and the main ways in. It works in the docs and on its own (the root 404).
 *
 * The address is read only once hydrated: a static host serves the same 404 file for every missing path, and its HTML
 * was rendered for none of them.
 */
export function NotFoundBody() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const path = hydrated ? pathname : "";
  const { openSearch, markLost } = useSite();
  const { index, failed } = useSearchIndex(true);
  const matches = useMemo(() => (index && path ? closeMatches(index.entries, path) : []), [index, path]);
  const start = useMemo(() => (index ? START_HERE.map((slug) => index.entries.find((e) => e.slug === slug)).filter((e): e is SearchEntry => Boolean(e)) : []), [index]);
  const ready = Boolean(index && path);
  const shown = matches.length ? matches : start;
  const words = pathWords(path);
  const fieldId = useId();

  // Before the paint: by its address alone the header would take /docs/anything for a page of the library.
  useLayoutEffect(() => markLost(pathname), [markLost, pathname]);

  // Only the root 404 can set the title through metadata; a docs 404 renders inside the docs layout.
  useEffect(() => {
    document.title = `Page not found · ${SITE_NAME}`;
  }, []);

  return (
    <>
      <section aria-labelledby="nf-title" className="site-lost site-g site-live" style={groundVars(GROUND)}>
        <HeadGround ground={GROUND} live />
        <Heron />
        <div>
          <h1 id="nf-title" className="site-h2">
            This page isn’t here
          </h1>
          <p className="site-page-lead mt-3 text-(--site-soft)">Nothing lives at this address. It may have moved, or the link has a typo.</p>
          {/* One line, its height kept from the first paint, so the address arriving after hydration moves nothing. */}
          <p className="mt-4 flex h-8 max-w-full items-center">
            <code title={path || undefined} className="site-code-word max-w-full truncate">
              {path || "\u00a0"}
            </code>
          </p>
          <form
            role="search"
            aria-label="Search the site"
            onSubmit={(e) => {
              e.preventDefault();
              openSearch(String(new FormData(e.currentTarget).get("q") ?? "").trim());
            }}
            className="site-lost-find"
          >
            <label htmlFor={fieldId} className="sr-only">
              Search the site
            </label>
            <Icon name="search" />
            {/* Remounted once hydrated, to hold the address's words (the server HTML knows no address). */}
            <input key={hydrated ? "path" : "server"} id={fieldId} name="q" type="search" defaultValue={words} placeholder="Search the site" autoComplete="off" />
            <button type="submit" className="site-btn" data-fill="">
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Three tiles of the same size from the first paint (empty while the index loads), so nothing below jumps. */}
      <section aria-labelledby="nf-guess" aria-live="polite" aria-busy={!ready && !failed} className="px-(--site-gutter) pt-10">
        <h2 id="nf-guess" className="site-h3 mb-4">
          {failed ? "Good places to start" : !ready ? "Looking for close matches" : matches.length ? "Did you mean" : "Good places to start"}
        </h2>
        {!failed && (
          <ul className="site-lost-near" data-n={ready ? shown.length : 3} style={{ "--n": ready ? shown.length : 3 } as CSSProperties}>
            {(ready ? shown : [undefined, undefined, undefined]).map((m, i) => (
              <li key={m?.slug ?? i}>
                <PageTile entry={m} />
              </li>
            ))}
          </ul>
        )}
        <nav aria-label="Ways in" className="flex flex-wrap gap-2 pt-4">
          {[
            { label: "The library", href: "/docs/gallery" },
            { label: "Components", href: "/docs/group/components" },
            { label: "Blocks", href: "/docs/group/blocks" },
            { label: "Templates", href: ALL_TEMPLATES_HREF },
            { label: "What’s new", href: "/docs/whats-new" },
            { label: "Home", href: "/" },
          ].map((l) => (
            <NextLink key={l.href} href={l.href} className="site-btn">
              {l.label}
            </NextLink>
          ))}
        </nav>
      </section>
    </>
  );
}

/** The library's parts and categories from the search index: the root 404 has no server data of its own. */
function navOf(index: SearchIndex): SiteNav {
  const pages = index.entries.filter((e) => !e.group);
  const href: Record<string, string> = { Components: "/docs/group/components", Blocks: "/docs/group/blocks", Templates: ALL_TEMPLATES_HREF, Flows: "/flows" };
  return {
    parts: Object.keys(href).map((label) => ({
      label,
      href: href[label],
      count: pages.filter((e) => e.section === label).length,
      categories: index.entries.filter((e) => e.group && e.section === label).map((e) => ({ label: e.title, href: e.href ?? `/docs/${e.slug}`, count: e.count ?? 0 })),
    })),
    docs: pages.filter((e) => e.section === "Docs").map((e) => ({ label: e.title, href: `/docs/${e.slug}` })),
    total: pages.filter((e) => e.section !== "Docs").length,
    templates: [],
  };
}

/**
 * The root 404 (also what a static host serves for any missing path, docs included): the site's frame around the 404 body.
 * It renders no data on the server, since Next sends the root not-found with every page: the menus fill in from the search
 * index once it loads.
 */
export function NotFoundPage() {
  const { index } = useSearchIndex(true);
  const nav = useMemo(() => (index ? navOf(index) : undefined), [index]);
  return (
    <SiteShell nav={nav}>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <NotFoundBody />
      </main>
      <SiteFooter />
    </SiteShell>
  );
}

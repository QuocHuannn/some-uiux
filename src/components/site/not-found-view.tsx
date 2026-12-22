"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useContext, useEffect, useId, useMemo, useState } from "react";
import { PicFallback, Thumb } from "@/components/landing/wall/thumb";
import { REPO_URL, SITE_NAME } from "@/lib/site";
import { useHydrated } from "./client-hooks";
import { closeMatches, type SearchEntry, type SearchIndex } from "./search-index";
import { SiteFooterView } from "./site-footer-client";
import type { NavCount, SiteCounts } from "./site-data";
import { siteFooterColumns } from "./site-links";
import { SiteSearch, SiteTopBar } from "./site-top-bar";
import { SearchOpener, useSearchIndex } from "./search-state";

/** Shown when nothing is a close match: the first page to read, and two of the kit's centrepieces. */
const START_HERE = ["introduction", "chat-composer", "agent-plan"];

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

const button =
  "inline-flex h-10 items-center gap-2 rounded-[10px] px-3.5 text-[13.5px] font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:h-11";

const cardLink =
  "group flex h-full flex-row items-center overflow-hidden rounded-xl border bg-card sm:flex-col sm:items-stretch shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow,translate] duration-(--su-dur) ease-(--su-ease-out) hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-14px_rgb(0_0_0/0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0";

/** A page as a picture card; with no entry, an empty card of the same size (while the index loads). */
function PageCard({ entry }: { entry?: SearchEntry }) {
  const picture = (
    <div className="aspect-[16/10] w-28 shrink-0 border-r sm:w-auto sm:border-r-0 sm:border-b">
      {entry?.picture ? (
        <Thumb slug={entry.picture} n={0} small fallback={<PicFallback category={entry.category || entry.title} />} className="size-full" />
      ) : (
        <div aria-hidden="true" className="size-full bg-muted/40">
          {entry && <PicFallback category={entry.category || entry.title} shape="page" />}
        </div>
      )}
    </div>
  );
  if (!entry)
    return (
      <div aria-hidden="true" className="flex h-full flex-row items-center overflow-hidden rounded-xl border bg-card sm:flex-col sm:items-stretch">
        {picture}
        <span className="flex flex-col gap-1.5 p-3">
          <span className="h-[18px] w-24 rounded bg-muted" />
          <span className="h-4 w-32 rounded bg-muted/60" />
        </span>
      </div>
    );
  return (
    <Link href={entry.href ?? `/docs/${entry.slug}`} className={cardLink}>
      {picture}
      <span className="flex flex-col gap-0.5 p-3">
        <span className="text-[13.5px] font-medium text-foreground">{entry.title}</span>
        <span className="text-[12px] text-muted-foreground">{entry.group ? `${entry.section} category` : [entry.section, entry.category].filter(Boolean).join(" / ") || "Docs"}</span>
      </span>
    </Link>
  );
}

/**
 * The body of a 404: what was asked for, the pages it most likely meant ("Did you mean", only for a name or use that
 * matches, or a name with a typo) or else good places to start, a search box holding the words of the address, and the
 * main ways in. It works inside the docs shell and on its own (the root 404).
 *
 * The address is read only once hydrated: a static host serves the same 404 file for every missing path, and its HTML
 * was rendered for none of them.
 */
export function NotFoundBody() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const path = hydrated ? pathname : "";
  const openSearch = useContext(SearchOpener);
  const { index } = useSearchIndex(true);
  const matches = useMemo(() => (index && path ? closeMatches(index.entries, path) : []), [index, path]);
  const start = useMemo(() => (index ? START_HERE.map((slug) => index.entries.find((e) => e.slug === slug)).filter((e): e is SearchEntry => Boolean(e)) : []), [index]);
  const ready = Boolean(index && path);
  const shown = matches.length ? matches : start;
  const words = pathWords(path);
  const fieldId = useId();

  // Only the root 404 can set the title through metadata; a docs 404 renders inside the docs layout.
  useEffect(() => {
    document.title = `Page not found · ${SITE_NAME}`;
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-5 py-16 sm:px-8 sm:py-24">
      <div className="flex flex-col gap-4">
        <p className="text-[13px] font-medium text-muted-foreground tabular-nums">404</p>
        <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] leading-tight font-semibold tracking-[-0.02em] text-balance">This page isn’t here</h1>
        <p className="max-w-xl text-[15px] leading-relaxed text-pretty text-muted-foreground">Nothing lives at this address. It may have moved, or the link has a typo.</p>
        {/* One line, its height kept from the first paint, so the address arriving after hydration moves nothing. */}
        <p className="flex h-8 max-w-full items-center">
          <code title={path || undefined} className="max-w-full truncate rounded-md bg-muted px-2 py-1 font-mono text-[13px] text-foreground">
            {path || "\u00a0"}
          </code>
        </p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
          {openSearch && (
            <form
              role="search"
              aria-label="Search the docs"
              onSubmit={(e) => {
                e.preventDefault();
                openSearch(String(new FormData(e.currentTarget).get("q") ?? "").trim());
              }}
              className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-md"
            >
              <label htmlFor={fieldId} className="sr-only">
                Search the docs
              </label>
              <span className="relative min-w-0 flex-1">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground">
                  <circle cx="7" cy="7" r="4.5" />
                  <path d="M10.5 10.5 13.5 13.5" />
                </svg>
                <input
                  // Remounted once hydrated, to hold the address's words (the server HTML knows no address).
                  key={hydrated ? "path" : "server"}
                  id={fieldId}
                  name="q"
                  type="search"
                  defaultValue={words}
                  placeholder="Search the docs"
                  autoComplete="off"
                  className="h-10 w-full min-w-0 rounded-[10px] bg-card pr-3 pl-9 text-[14px] text-foreground shadow-[0_0_0_1px_var(--border)] outline-none placeholder:text-muted-foreground focus-visible:shadow-[0_0_0_2px_var(--ring)] pointer-coarse:h-11"
                />
              </span>
              <button type="submit" className={`${button} bg-primary text-primary-foreground hover:bg-primary/90`}>
                Search
              </button>
            </form>
          )}
          <Link href="/docs/gallery" className={`${button} bg-card text-foreground shadow-[0_0_0_1px_var(--border)] hover:bg-muted`}>
            Browse the Gallery
          </Link>
        </div>
      </div>

      {/* Three cards of the same size from the first paint (empty while the index loads), so nothing below jumps. */}
      <section aria-labelledby="nf-guess" aria-live="polite" aria-busy={!ready}>
        <h2 id="nf-guess" className="mb-3 text-[13px] font-medium text-muted-foreground">
          {!ready ? "Looking for close matches…" : matches.length ? "Did you mean" : "No close match. Good places to start"}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {(ready ? shown : [undefined, undefined, undefined]).map((m, i) => (
            <li key={m?.slug ?? i}>
              <PageCard entry={m} />
            </li>
          ))}
        </ul>
      </section>

      <nav aria-label="Ways in" className="flex flex-col gap-3 border-t pt-6">
        <p className="text-[13px] font-medium text-muted-foreground">Or start from</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "Components", href: "/docs/group/components" },
            { label: "Blocks", href: "/docs/group/blocks" },
            { label: "What’s new", href: "/docs/whats-new" },
            { label: "Home", href: "/" },
          ].map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="flex h-10 items-center justify-between rounded-[10px] border bg-card px-3 text-[13.5px] text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:h-11"
              >
                {l.label}
                <span aria-hidden="true" className="text-muted-foreground">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/** The kinds of template, the groups' counts and the newest release's from the search index (the root 404 has no server data of its own). */
function navOf(index: SearchIndex): { templates: NavCount[]; counts: SiteCounts } {
  const pages = new Map(index.entries.filter((e) => !e.group).map((e) => [e.slug, e]));
  const sum = (section: string) => index.entries.filter((e) => e.group && e.section === section).reduce((n, e) => n + (e.count ?? 0), 0);
  return {
    templates: index.entries
      .filter((e) => e.group && e.section === "Templates")
      .map((e) => ({
        label: e.title,
        href: e.href ?? `/docs/${e.slug}`,
        count: e.count ?? 0,
        side: e.side,
        pages: (e.pictures ?? (e.picture ? [e.picture] : [])).map((slug) => ({ slug, title: pages.get(slug)?.title ?? slug, picture: true })),
      })),
    counts: { components: sum("Components"), blocks: sum("Blocks"), templates: sum("Templates"), new: [...pages.values()].filter((p) => p.isNew).length },
  };
}

/**
 * The root 404 (also what a static host serves for any missing path, docs included): the site header, the 404 body and
 * the footer. It renders no data on the server, since Next sends the root not-found with every page: the header's
 * Templates menu and the footer's counts fill in from the search index once it loads.
 */
export function NotFoundPage() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { index } = useSearchIndex(true);
  const nav = useMemo(() => (index ? navOf(index) : null), [index]);
  const columns = useMemo(() => siteFooterColumns(nav?.counts), [nav]);
  return (
    <SearchOpener.Provider
      value={(q) => {
        setQuery(q ?? "");
        setOpen(true);
      }}
    >
      <a
        href="#main"
        className="sr-only rounded-lg bg-background px-3 py-2 text-[14px] font-medium shadow-[0_0_0_2px_var(--ring)] focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Skip to content
      </a>
      <SiteTopBar
        currentHref=""
        templates={nav?.templates ?? null}
        counts={nav?.counts}
        onSearch={() => setOpen(true)}
        repoUrl={REPO_URL}
        cta={{ label: "Get started", href: "/docs/installation" }}
        solid
      />
      <main id="main" tabIndex={-1} className="outline-none">
        <NotFoundBody />
      </main>
      <SiteFooterView columns={columns} copyright={`© 2026 ${SITE_NAME}`} />
      <SiteSearch
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          // The next ⌘K opens empty.
          if (!o) setQuery("");
        }}
        initialQuery={query}
      />
    </SearchOpener.Provider>
  );
}

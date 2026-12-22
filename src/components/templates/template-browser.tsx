"use client";

import { Suspense, useDeferredValue, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FOCUS, SearchField } from "@/components/docs/gallery-controls";
import { NextLink } from "@/components/docs/next-link";
import { rankEntries, type SearchEntry } from "@/components/site/search-index";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { ISSUES_URL } from "@/lib/site";
import { SIDES } from "@/lib/template-kinds";
import type { TemplateGroup } from "@/lib/templates";
import { cn } from "@/lib/utils";
import { TemplateCard } from "./template-card";

/** Cards a kind shows on /templates before "See all": two rows. */
const PREVIEW = 4;

const GRID = "grid gap-x-6 gap-y-9 sm:grid-cols-2";
const href = (id: string) => `/templates/${id}`;

/** The address bar's `q`, handed over after hydration and on Back and Forward. Its own Suspense keeps the page in the server HTML. */
function UrlQuery({ onChange }: { onChange: (q: string) => void }) {
  const q = useSearchParams().get("q") ?? "";
  const apply = useEffectEvent(onChange);
  useEffect(() => apply(q), [q]);
  return null;
}

/** The kinds of site as links: a list beside the templates from 1024px, one row that scrolls sideways below. */
function KindNav({ groups, current, total, searching }: { groups: TemplateGroup[]; current?: string; total: number; searching: boolean }) {
  const row = useRef<HTMLUListElement>(null);
  // The current kind may sit past the row's right edge: bring it in, moving only the row.
  useEffect(() => {
    const on = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (row.current && on) row.current.scrollLeft = on.offsetLeft - 20;
  }, [current]);
  const chip = (id: string | undefined, label: string, count: number) => (
    <li key={id ?? "all"} className="flex-none">
      <NextLink
        href={id ? href(id) : "/templates"}
        aria-current={current === id && !searching ? "page" : undefined}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-full border bg-background px-3.5 text-[13.5px] font-medium whitespace-nowrap aria-[current=page]:border-foreground aria-[current=page]:bg-foreground aria-[current=page]:text-background pointer-coarse:h-11",
          FOCUS,
        )}
      >
        {label}
        <span className="text-[12px] tabular-nums opacity-65">{count}</span>
      </NextLink>
    </li>
  );
  const line = (id: string | undefined, label: string, count: number) => (
    <li key={id ?? "all"}>
      <NextLink
        href={id ? href(id) : "/templates"}
        aria-current={current === id && !searching ? "page" : undefined}
        className={cn(
          "flex h-8 items-center justify-between gap-3 rounded-lg px-2.5 text-[13.5px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted/70 hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground pointer-coarse:h-11",
          FOCUS,
        )}
      >
        {label}
        <span className="text-[12px] tabular-nums">{count}</span>
      </NextLink>
    </li>
  );
  return (
    <>
      <nav aria-label="Kinds of site" className="hidden flex-col gap-5 lg:flex">
        <ul>{line(undefined, "All templates", total)}</ul>
        {SIDES.map((s) => (
          <div key={s.id} role="group" aria-labelledby={`kinds-${s.id}`}>
            <p id={`kinds-${s.id}`} className="mb-1 px-2.5 text-[12px] font-semibold text-foreground">
              {s.label}
            </p>
            <ul className="flex flex-col gap-px">{groups.filter((g) => g.side === s.id).map((g) => line(g.id, g.label, g.items.length))}</ul>
          </div>
        ))}
      </nav>
      <nav aria-label="Kinds of site" className="-mx-5 lg:hidden">
        <ul ref={row} className="relative flex gap-2 overflow-x-auto px-5 py-1 [mask-image:linear-gradient(to_right,transparent,#000_20px,#000_calc(100%-48px),transparent)] [scrollbar-width:none]">
          {chip(undefined, "All", total)}
          {groups.map((g) => chip(g.id, g.label, g.items.length))}
        </ul>
      </nav>
    </>
  );
}

/**
 * The body of /templates and /templates/<kind>: the kinds of site beside large pictures of the templates, and a search
 * over all of them by what they are for (`q` in the address). Without `current` every kind shows its first two rows;
 * with it, all of that kind.
 */
export function TemplateBrowser({ groups, current, items }: { groups: TemplateGroup[]; current?: string; /** How many items the whole kit has, for the empty search's way out. */ items: number }) {
  const [query, setQuery] = useState("");
  const [read, setRead] = useState(false);
  const q = useDeferredValue(query.trim());
  const search = useRef<HTMLInputElement>(null);
  const total = useMemo(() => groups.reduce((n, g) => n + g.items.length, 0), [groups]);
  const shown = current ? groups.filter((g) => g.id === current) : groups;

  // Ranked as the ⌘K search ranks: the name, then what it is for and its kind, then the description.
  const { entries, bySlug } = useMemo(() => {
    const entries: SearchEntry[] = [];
    const bySlug = new Map<string, { item: TemplateGroup["items"][number]; kind: string }>();
    for (const g of groups)
      for (const i of g.items) {
        entries.push({ slug: i.slug, title: i.title, section: "", category: g.label, description: i.description, keywords: [...i.uses, ...g.words] });
        bySlug.set(i.slug, { item: i, kind: g.label });
      }
    return { entries, bySlug };
  }, [groups]);
  const found = useMemo(() => (q ? rankEntries(entries, q).map((e) => bySlug.get(e.slug)!) : null), [q, entries, bySlug]);

  // The layout's script hid the unfiltered page (html[data-filtered]) until the address's search is read and drawn.
  const settled = read && q === query.trim();
  useLayoutEffect(() => {
    if (settled) delete document.documentElement.dataset.filtered;
  }, [settled]);

  // Typing settles before the address follows; it is only written once it was read.
  useEffect(() => {
    if (!read) return;
    const t = window.setTimeout(() => {
      const url = `${window.location.pathname}${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`;
      if (url !== window.location.pathname + window.location.search) window.history.replaceState(null, "", url + window.location.hash);
    }, 300);
    return () => window.clearTimeout(t);
  }, [read, query]);

  return (
    <div className="grid gap-x-10 gap-y-5 lg:grid-cols-[212px_minmax(0,1fr)]">
      <Suspense fallback={null}>
        <UrlQuery
          onChange={(v) => {
            // The box may hold a trailing space the address dropped: only another search replaces it.
            setQuery((now) => (now.trim() === v ? now : v));
            setRead(true);
          }}
        />
      </Suspense>
      {/* Below lg only the kinds stay: the search slides under the header (and back while it has focus). -m/p from lg:
          room for the focus rings the scroll box would cut. */}
      <aside className="z-20 flex min-w-0 flex-col gap-3 max-lg:sticky max-lg:top-2 max-lg:has-[input:focus]:top-16 max-lg:-mx-5 max-lg:bg-background/90 max-lg:px-5 max-lg:py-2 max-lg:backdrop-blur-md lg:sticky lg:top-20 lg:-m-1 lg:max-h-[calc(100dvh-6rem)] lg:gap-5 lg:self-start lg:overflow-y-auto lg:p-1 lg:[scrollbar-width:thin]">
        <SearchField inputRef={search} value={query} onChange={setQuery} placeholder="Restaurant, shop, CRM…" label="Search the templates" className="pointer-coarse:[&_input]:h-11" />
        <KindNav groups={groups} current={current} total={total} searching={Boolean(found)} />
      </aside>

      <div className="flex min-w-0 flex-col gap-14 [html[data-filtered]_&]:invisible">
        <p role="status" className={cn(found ? "-mb-9 text-[13.5px] text-muted-foreground" : "sr-only")}>
          {found && (found.length ? `${found.length} of ${total} templates match “${q}”` : `No template matches “${q}”`)}
        </p>
        {found ? (
          found.length ? (
            <ul aria-label="Matching templates" className={GRID}>
              {found.map(({ item }) => (
                <TemplateCard key={item.slug} item={item} heading="h2" />
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed px-6 py-10 sm:px-10">
              <div className="flex flex-col gap-1">
                <h2 className="text-[17px] font-semibold tracking-tight">Nothing here for “{q}” yet</h2>
                <p className="max-w-[56ch] text-[14px] leading-relaxed text-muted-foreground">
                  Try the kind of business instead of its name, or build it from sections: the gallery holds {items} pieces, from heroes and pricing to booking and checkout.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <NextLink href={`/docs/gallery?q=${encodeURIComponent(q)}`} className={buttonClass("primary", "md")}>
                  Search the whole gallery
                </NextLink>
                <a href={`${ISSUES_URL}/new?title=${encodeURIComponent(`Template request: ${q}`)}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md")}>
                  Ask for this template
                  <span className="sr-only"> (opens GitHub in a new tab)</span>
                </a>
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    setQuery("");
                    search.current?.focus({ preventScroll: true });
                  }}
                >
                  Clear the search
                </Button>
              </div>
            </div>
          )
        ) : current ? (
          <ul aria-label={shown[0]?.title} className={GRID}>
            {shown[0]?.items.map((i, k) => (
              <TemplateCard key={i.slug} item={i} heading="h2" priority={k < 2} wide={shown[0].items.length === 1} />
            ))}
          </ul>
        ) : (
          shown.map((g, gi) => (
            <section key={g.id} aria-labelledby={`kind-${g.id}`} className="flex flex-col gap-5">
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <h2 id={`kind-${g.id}`} className="text-[20px] font-semibold tracking-tight">
                    {g.label}
                  </h2>
                  <p className="max-w-[64ch] text-[14px] leading-relaxed text-pretty text-muted-foreground">{g.blurb}</p>
                </div>
                {g.items.length > PREVIEW && (
                  <NextLink href={href(g.id)} className={cn("inline-flex min-h-8 items-center gap-1 rounded-md text-[13.5px] font-medium underline-offset-4 hover:underline pointer-coarse:min-h-11", FOCUS)}>
                    See all {g.items.length}
                    <span className="sr-only"> in {g.label}</span>
                    <span aria-hidden="true">→</span>
                  </NextLink>
                )}
              </div>
              <ul aria-label={g.label} className={GRID}>
                {g.items.slice(0, PREVIEW).map((i, k) => (
                  <TemplateCard key={i.slug} item={i} priority={gi === 0 && k < 2} wide={g.items.length === 1} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

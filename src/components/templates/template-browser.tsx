"use client";

import { Suspense, useDeferredValue, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { NextLink } from "@/components/docs/next-link";
import { Icon } from "@/components/site/icons";
import { rankEntries, type SearchEntry } from "@/components/site/search-index";
import { ISSUES_URL } from "@/lib/site";
import { SIDES } from "@/lib/template-kinds";
import type { TemplateGroup } from "@/lib/templates";
import { TemplateWall, type TemplateThing } from "./template-wall";

export interface TemplateKindThings extends Omit<TemplateGroup, "items"> {
  items: TemplateThing[];
}

/** How many of a kind stand on /templates: one row. The others are named under it. */
const SHOWN = 3;

/** The address bar's `q`, handed over after hydration and on Back and Forward. Its own Suspense keeps the page in the server HTML. */
function UrlQuery({ onChange }: { onChange: (q: string) => void }) {
  const q = useSearchParams().get("q") ?? "";
  const apply = useEffectEvent(onChange);
  useEffect(() => apply(q), [q]);
  return null;
}

/** The kinds of site as links: a list beside the templates from 1020px, one row that scrolls sideways below. */
function KindNav({ groups, current, total, searching }: { groups: TemplateKindThings[]; current?: string; total: number; searching: boolean }) {
  const row = useRef<HTMLElement>(null);
  // The current kind may sit past the row's right edge: bring it in, moving only the row.
  useEffect(() => {
    const on = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (row.current && on) row.current.scrollLeft = on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2;
  }, [current]);
  const kind = (id: string | undefined, label: ReactNode, count: number) => (
    <li key={id ?? "all"} className="flex-none">
      <NextLink href={id ? `/templates/${id}` : "/templates"} aria-current={current === id && !searching ? "page" : undefined} className="tpl-kind">
        {label}
        <span>{count}</span>
      </NextLink>
    </li>
  );
  return (
    <div className="tpl-kinds">
      <nav ref={row} aria-label="Kinds of site" className="tpl-row">
        <ul>{kind(undefined, "All templates", total)}</ul>
        {SIDES.map((s) => (
          <div key={s.id} role="group" aria-labelledby={`kinds-${s.id}`} className="contents lg:block">
            <h2 id={`kinds-${s.id}`}>{s.label}</h2>
            <ul>{groups.filter((g) => g.side === s.id).map((g) => kind(g.id, g.label, g.items.length))}</ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

/**
 * The body of /templates and /templates/<kind>: the title beside a search over all templates by what they are for (`q` in
 * the address), then the kinds of site beside the sites themselves. Without `current` every kind shows one row and names
 * the rest; with it, all of that kind.
 */
export function TemplateBrowser({ groups, current, items, children }: { groups: TemplateKindThings[]; current?: string; /** How many items the whole kit has, for the empty search's way out. */ items: number; /** The title. */ children: ReactNode }) {
  const [query, setQuery] = useState("");
  const [read, setRead] = useState(false);
  const q = useDeferredValue(query.trim());
  const search = useRef<HTMLInputElement>(null);
  const total = useMemo(() => groups.reduce((n, g) => n + g.items.length, 0), [groups]);
  const at = groups.findIndex((g) => g.id === current);
  const here = at < 0 ? undefined : groups[at];
  // A kind's page goes on with the next kind.
  const rows = here ? [groups[(at + 1) % groups.length]] : groups;

  // Ranked as the ⌘K search ranks: the name, then what it is for and its kind, then the description.
  const { entries, bySlug } = useMemo(() => {
    const entries: SearchEntry[] = [];
    const bySlug = new Map<string, TemplateThing>();
    for (const g of groups)
      for (const i of g.items) {
        entries.push({ slug: i.slug, title: i.title, section: "", category: g.label, description: i.description, keywords: [...i.uses, ...g.words] });
        bySlug.set(i.slug, i);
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

  const clear = () => {
    setQuery("");
    search.current?.focus({ preventScroll: true });
  };

  return (
    <div className="tpl-page">
      <Suspense fallback={null}>
        <UrlQuery
          onChange={(v) => {
            // The box may hold a trailing space the address dropped: only another search replaces it.
            setQuery((now) => (now.trim() === v ? now : v));
            setRead(true);
          }}
        />
      </Suspense>
      <header className="tpl-top">
        {children}
        <label className="tpl-find">
          <Icon name="search" />
          <span className="sr-only">Search the templates</span>
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Escape" || !query) return;
              e.preventDefault();
              setQuery("");
            }}
            placeholder="Restaurant, shop, CRM…"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button type="button" className="site-ib" aria-label="Clear the search" onClick={clear}>
              <Icon name="close" />
            </button>
          )}
        </label>
      </header>

      <div className="tpl-grid">
        <KindNav groups={groups} current={current} total={total} searching={Boolean(found)} />

        <div className="tpl-body [html[data-filtered]_&]:invisible">
          <div>
            <p role="status" className={found ? "pb-3 text-[1.0625rem] text-(--site-soft)" : "sr-only"}>
              {found && (found.length ? `${found.length} of ${total} templates match “${q}”` : `No template matches “${q}”`)}
            </p>
            {found && found.length > 0 && <TemplateWall items={found} label="Matching templates" heading="h2" single first />}
            {found && !found.length && (
              <div className="flex max-w-[640px] flex-col items-start gap-4 pt-2">
                <h2 className="site-h2">Nothing here for “{q}” yet</h2>
                <p className="site-lead">Try the kind of business instead of its name, or build it from sections: the library holds {items.toLocaleString("en-US")} pieces, from heroes and pricing to booking and checkout.</p>
                <div className="flex flex-wrap gap-2">
                  <NextLink href={`/docs/gallery?q=${encodeURIComponent(q)}`} className="site-btn" data-fill="">
                    Search the whole library
                  </NextLink>
                  <a href={`${ISSUES_URL}/new?title=${encodeURIComponent(`Template request: ${q}`)}`} target="_blank" rel="noopener noreferrer" className="site-btn">
                    Ask for this template
                    <span className="sr-only"> (opens GitHub in a new tab)</span>
                  </a>
                  <button type="button" className="site-btn" onClick={clear}>
                    Clear the search
                  </button>
                </div>
              </div>
            )}
            {!found && here && <TemplateWall items={here.items} label={here.title} heading="h2" single first />}
          </div>
          {!found &&
            rows.map((g, gi) => (
              <section key={g.id} aria-labelledby={`kind-${g.id}`} className={gi === 0 && !here ? "-mt-[clamp(48px,6vw,96px)]" : undefined}>
                <div className="tpl-head">
                  <h2 id={`kind-${g.id}`} className="site-h3">
                    {g.label}
                  </h2>
                  <p className="max-[719px]:hidden">{g.blurb}</p>
                  {g.items.length > SHOWN && (
                    <NextLink href={`/templates/${g.id}`} className="site-link">
                      All {g.items.length}
                      <span className="sr-only"> in {g.label}</span>
                    </NextLink>
                  )}
                </div>
                <TemplateWall items={g.items.slice(0, SHOWN)} label={g.label} mirror={gi % 2 === 1} first={gi === 0 && !here} />
                {g.items.length > SHOWN && (
                  <ul aria-label={`More in ${g.label}`} className="tpl-rest">
                    {g.items.slice(SHOWN).map((i) => (
                      <li key={i.slug}>
                        <NextLink href={`/docs/${i.slug}`}>{i.title}</NextLink>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { Suspense, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { NextLink } from "@/components/docs/next-link";
import { rankEntries, type SearchEntry } from "@/components/site/search-index";
import { ISSUES_URL } from "@/lib/site";
import { SIDES } from "@/lib/template-kinds";
import type { TemplateGroup } from "@/lib/templates";
import { TemplateWall, type TemplateThing } from "./template-wall";
import "./templates.css";

export interface TemplateKindThings extends Omit<TemplateGroup, "items"> {
  items: TemplateThing[];
}

/** How many of a kind stand on /templates: a row of three, or four where they fill the rows. The others are named under it. */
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
 * The body of /templates and /templates/<kind>: the title, then the kinds of site beside the sites themselves. Without
 * `current` every kind shows one row and names the rest; with it, all of that kind. One searches with the site's search in the
 * header; an address with a search (`q`) still shows what it finds here.
 */
export function TemplateBrowser({ groups, current, items, children }: { groups: TemplateKindThings[]; current?: string; /** How many items the whole kit has, for the empty search's way out. */ items: number; /** The title. */ children: ReactNode }) {
  // Null until the address is read.
  const [q, setQ] = useState<string | null>(null);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const at = groups.findIndex((g) => g.id === current);
  const here = at < 0 ? undefined : groups[at];
  // A kind's page goes on with the next kind.
  const rows = here ? [groups[(at + 1) % groups.length]] : groups;

  // Ranked as the site's search ranks: the name, then what it is for and its kind, then the description.
  const found = useMemo(() => {
    if (!q) return null;
    const entries: SearchEntry[] = [];
    const bySlug = new Map<string, TemplateThing>();
    for (const g of groups)
      for (const i of g.items) {
        entries.push({ slug: i.slug, title: i.title, section: "", category: g.label, description: i.description, keywords: [...i.uses, ...g.words] });
        bySlug.set(i.slug, i);
      }
    return rankEntries(entries, q).map((e) => bySlug.get(e.slug)!);
  }, [q, groups]);

  // The layout's script hid the unfiltered page (html[data-filtered]) until the address's search is read and drawn.
  useLayoutEffect(() => {
    if (q !== null) delete document.documentElement.dataset.filtered;
  }, [q]);

  return (
    <div className="shelf-page">
      <Suspense fallback={null}>
        <UrlQuery onChange={(v) => setQ(v.trim())} />
      </Suspense>
      <header className="shelf-head">{children}</header>

      <div className="tpl-grid">
        <KindNav groups={groups} current={current} total={total} searching={Boolean(found)} />

        <div className="tpl-body [html[data-filtered]_&]:invisible">
          {found && (
            <div>
              <div className="tpl-part">
                <h2 role="status">{found.length ? `${found.length} of ${total} templates match “${q}”` : `No template matches “${q}”`}</h2>
                <NextLink href="/templates" className="site-btn">
                  Show all
                </NextLink>
              </div>
              {found.length > 0 ? (
                <TemplateWall items={found} label="Matching templates" first />
              ) : (
                <div className="flex max-w-[640px] flex-col items-start gap-4">
                  <p className="site-lead">Choose a kind of site, or build it from sections: the library holds {items.toLocaleString("en-US")} pieces, from heroes and pricing to booking and checkout.</p>
                  <div className="flex flex-wrap gap-2">
                    <NextLink href={`/docs/gallery?q=${encodeURIComponent(q!)}`} className="site-btn" data-fill="">
                      Search the whole library
                    </NextLink>
                    <a href={`${ISSUES_URL}/new?title=${encodeURIComponent(`Template request: ${q}`)}`} target="_blank" rel="noopener noreferrer" className="site-btn">
                      Ask for this template
                      <span className="sr-only"> (opens GitHub in a new tab)</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
          {!found && here && <TemplateWall items={here.items} label={here.title} heading="h2" first />}
          {!found &&
            rows.map((g, gi) => (
              <section key={g.id} aria-labelledby={`kind-${g.id}`}>
                <div className="tpl-part">
                  <h2 id={`kind-${g.id}`}>{here ? `Next: ${g.label}` : g.label}</h2>
                  {g.items.length > SHOWN && (
                    <NextLink href={`/templates/${g.id}`} className="site-link">
                      See all {g.items.length}
                      <span className="sr-only"> in {g.label}</span>
                    </NextLink>
                  )}
                </div>
                <TemplateWall items={g.items.slice(0, SHOWN + 1)} label={g.label} swipe first={gi === 0 && !here} />
                {g.items.length > SHOWN && (
                  <ul aria-label={`More in ${g.label}`} className="tpl-rest">
                    {g.items.slice(SHOWN).map((i, k) => (
                      <li key={i.slug} data-fourth={k === 0 ? "" : undefined}>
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

"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { searchItems } from "../../blocks/content/content-utils";
import { SearchResults } from "../../blocks/content/search-results";
import { FooterMinimal } from "../../blocks/marketing/footer-minimal";
import { SiteHeader } from "../../blocks/site/site-header";
import { Button } from "../../button";
import { FOOTER, NAME, NAV, SEARCH_HINTS, SEARCH_TYPES, SEARCHABLE } from "./plain-docs-content";

const BRAND = <span className="font-heading text-[15px] font-semibold tracking-[-0.01em]">{NAME}</span>;

/** Code in the page's one ink; only comments step back. These are the colours the code blocks write in. */
const ONE_INK = Object.fromEntries(
  ["violet-700", "violet-300", "sky-700", "sky-300", "blue-700", "blue-300", "rose-700", "rose-300", "amber-800", "amber-200", "teal-700", "teal-300", "emerald-700", "emerald-400", "emerald-300", "amber-700", "amber-300"].map((c) => [`--color-${c}`, "var(--foreground)"]),
) as CSSProperties;

/** What both screens share: the bar, the search over docs and help, and the last line. `wide` lines the bar and the last line up with a docs page. */
export function PlainDocsFrame({ active, wide = false, children }: { active: string; wide?: boolean; children: ReactNode }) {
  const [query, setQuery] = useState<string | null>(null);
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground" style={ONE_INK}>
      <SiteHeader variant="minimal" solid brand={BRAND} brandLabel={NAME} nav={NAV} currentHref={active} search={{ onOpen: () => setQuery("") }} onNavigate={() => setQuery(null)} containerClassName={wide ? "max-w-[1440px] px-5 sm:px-5 lg:px-10" : undefined} />
      <main className="flex-1">
        {query === null ? (
          children
        ) : (
          <div className="mx-auto w-full max-w-4xl px-5 py-10">
            <h1 className="sr-only">Search</h1>
            <SearchResults title="Search docs and help" placeholder="Search" query={query} onQueryChange={setQuery} results={searchItems(SEARCHABLE, query)} types={SEARCH_TYPES} suggestions={SEARCH_HINTS} onSelect={() => setQuery(null)} />
            <Button variant="secondary" className="mt-8" onClick={() => setQuery(null)}>
              Back to the page
            </Button>
          </div>
        )}
      </main>
      <FooterMinimal brand={BRAND} brandLabel={NAME} links={FOOTER} copyright={`© 2026 ${NAME}`} className={wide ? "[&>div]:max-w-[1440px] [&>div]:px-5 lg:[&>div]:px-10" : undefined} />
    </div>
  );
}

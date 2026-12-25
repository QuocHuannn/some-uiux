"use client";
/** @registry part-of="template-personal-site" */
import { memo, useDeferredValue, useMemo, useRef, type MouseEvent, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { Kind, Site } from "./personal-site-data";
import { byYear, dayText, find, hashOf, lengthText, marked, type Filter, type Hit } from "./personal-site-utils";

const Marked = ({ text, query }: { text: string; query: string }) =>
  marked(text, query).map((p, i) =>
    p.hit ? (
      <mark key={i} className="rounded-[2px] bg-(--mark) text-(--mark-ink)">
        {p.text}
      </mark>
    ) : (
      p.text
    ),
  );

export interface RowsProps {
  site: Site;
  hits: readonly Hit[];
  query?: string;
  read: ReadonlySet<string>;
  /** The year stands above the list, so the rows leave it out. */
  dated?: boolean;
  onOpen: (e: MouseEvent<HTMLAnchorElement>, slug: string) => void;
}

/** One line for each entry. A piece is set heavier than a note, so the long ones can be picked out without a label. */
export const Rows = memo(function Rows({ site, hits, query = "", read, dated = false, onOpen }: RowsProps) {
  return (
    <ul>
      {hits.map(({ entry: e, snippet }) => (
        <li key={e.slug} className="border-t border-border">
          <a href={hashOf({ at: "entry", slug: e.slug })} data-entry={e.slug} onClick={(ev) => onOpen(ev, e.slug)} className={cn("group -mx-3 grid gap-x-6 gap-y-1 px-3 py-3.5 @min-[44rem]/site:grid-cols-[6.5rem_minmax(0,1fr)_auto] @min-[44rem]/site:items-baseline", focusRing, "focus-visible:-outline-offset-2")}>
            <span className="text-[14px] text-muted-foreground tabular-nums">
              {dayText(e.day, site.locale, dated ? { day: "numeric", month: "long" } : { day: "numeric", month: "short", year: "numeric" })}
              <span className="@min-[44rem]/site:hidden">, {e.kind === "piece" ? lengthText(e) : e.kind}</span>
            </span>
            <span className="min-w-0">
              <span className={cn("block font-(family-name:--su-serif) leading-snug decoration-(--thread) decoration-2 underline-offset-[0.18em] group-hover:underline", e.kind === "piece" ? "text-[21px] font-bold" : "text-[18px]", e.kind === "draft" && "italic", read.has(e.slug) && "text-(--read)")}>
                <Marked text={e.line} query={query} />
              </span>
              {snippet && (
                <span className="mt-1 block text-[15px] leading-relaxed text-muted-foreground">
                  <Marked text={snippet} query={query} />
                </span>
              )}
              {read.has(e.slug) && <span className="sr-only"> (read)</span>}
            </span>
            <span className="hidden text-[14px] text-muted-foreground @min-[44rem]/site:block">{e.kind === "piece" ? lengthText(e) : e.kind}</span>
          </a>
        </li>
      ))}
    </ul>
  );
});

export interface ArchiveProps extends Pick<RowsProps, "site" | "read" | "onOpen"> {
  filter: Filter;
  onFilter: (next: Partial<Filter>) => void;
  search: Ref<HTMLInputElement>;
}

const KINDS: { value: Kind | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "piece", label: "Pieces" },
  { value: "note", label: "Notes" },
  { value: "draft", label: "Drafts" },
];

export function Archive({ site, read, onOpen, filter: wanted, onFilter, search }: ArchiveProps) {
  const root = useRef<HTMLDivElement>(null);
  // The list and the count follow the field a moment later on a slow phone, together, and never hold up a key.
  const filter = useDeferredValue(wanted);
  const hits = useMemo(() => find(site.entries, filter, site.topics), [site, filter]);
  const query = filter.query.trim();
  const years = useMemo(() => byYear(hits), [hits]);
  const narrowed = query || filter.kind !== "all" || filter.topic;
  const elsewhere = hits.length === 0 && query ? find(site.entries, { query, kind: "all", topic: null }, site.topics).length : 0;
  const kinds = KINDS.filter((k) => k.value === "all" || site.entries.some((e) => e.kind === k.value));
  const jump = (year: string) => {
    const h = root.current?.querySelector<HTMLElement>(`#y${year}`);
    h?.scrollIntoView({ block: "start" });
    h?.focus({ preventScroll: true });
  };
  const all = () => {
    onFilter({ query: "", kind: "all", topic: null });
    root.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
  };
  return (
    <div ref={root}>
      <div className="grid gap-4">
        <Input ref={search} type="search" size="lg" aria-label="Search everything" placeholder="A word, a month or a year" value={wanted.query} onChange={(e) => onFilter({ query: e.target.value })} className="h-12! w-full max-w-xl text-[17px]!" />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {kinds.length > 2 && <SegmentedControl aria-label="Length" value={wanted.kind} onValueChange={(v) => onFilter({ kind: v as Filter["kind"] })} options={kinds} />}
          {site.topics.length > 1 && <ChipGroup label="Topic" multiple={false} options={site.topics.map((t) => ({ value: t.id, label: t.label }))} value={wanted.topic ? [wanted.topic] : []} onValueChange={(v) => onFilter({ topic: v[0] ?? null })} />}
        </div>
      </div>
      <p role="status" className="mt-6 text-[16px]">
        {hits.length === 0 ? (
          <span className="block max-w-[52ch] text-[17px] leading-relaxed">
            {query ? `Nothing here with “${query.replace(/^["“”]+|["“”]+$/g, "")}”.` : "Nothing here yet."} {elsewhere > 0 ? `Without the filters there ${elsewhere === 1 ? "is one" : `are ${elsewhere}`}.` : query && "Try a shorter word, or write to me: it may be in a notebook."}
          </span>
        ) : narrowed ? (
          `${hits.length} of ${site.entries.length}${query ? ", closest first" : ""}`
        ) : (
          `${site.entries.length} in all, newest first`
        )}
      </p>
      {hits.length === 0 && narrowed && (
        <div className="mt-4 flex flex-wrap gap-3">
          {elsewhere > 0 && (
            <Button size="lg" onClick={() => {
              onFilter({ kind: "all", topic: null });
              root.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
            }}>
              Look everywhere
            </Button>
          )}
          <Button size="lg" variant="secondary" onClick={all}>
            Show everything
          </Button>
        </div>
      )}
      {query ? (
        <div className="mt-4">
          <Rows site={site} hits={hits} query={query} read={read} onOpen={onOpen} />
        </div>
      ) : (
        <div className="mt-6 grid gap-x-12 @min-[60rem]/site:grid-cols-[7rem_minmax(0,1fr)]">
          {years.length > 1 && (
            <nav aria-label="Years" className="sticky top-0 z-10 -mx-5 self-start overflow-x-auto border-b border-border bg-background px-5 [scrollbar-width:none] @min-[60rem]/site:top-6 @min-[60rem]/site:mx-0 @min-[60rem]/site:border-0 @min-[60rem]/site:px-0">
              <ul className="flex gap-1 py-1.5 @min-[60rem]/site:grid @min-[60rem]/site:gap-0 @min-[60rem]/site:py-0">
                {years.map((y) => (
                  <li key={y.year}>
                    <button type="button" onClick={() => jump(y.year)} aria-label={`${y.year}, ${y.hits.length} ${y.hits.length === 1 ? "entry" : "entries"}`} className={cn("flex h-9 w-full cursor-pointer items-baseline justify-between gap-2 rounded-[4px] px-2.5 pt-1.5 text-[16px] tabular-nums hover:bg-muted pointer-coarse:h-11 pointer-coarse:pt-2.5", focusRing, "focus-visible:-outline-offset-2")}>
                      <span className="font-bold">{y.year}</span>
                      <span className="text-[13px] text-muted-foreground">{y.hits.length}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div className={cn("min-w-0 pt-7 @min-[60rem]/site:pt-0", years.length <= 1 && "@min-[60rem]/site:col-span-2")}>
            {years.map((y) => (
              <section key={y.year} aria-labelledby={`y${y.year}`} className="mb-12">
                <h2 id={`y${y.year}`} tabIndex={-1} className="scroll-mt-20 pb-3 font-(family-name:--su-serif) text-[30px] leading-none font-bold outline-none @min-[60rem]/site:scroll-mt-6">
                  {y.year}
                </h2>
                <Rows site={site} hits={y.hits} read={read} dated onOpen={onOpen} />
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

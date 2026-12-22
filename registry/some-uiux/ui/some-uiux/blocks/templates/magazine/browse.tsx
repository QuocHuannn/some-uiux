"use client";
/** @registry part-of="template-magazine" */
/** Everything there is to read: a search over titles, names and full text, sections, and an answer when nothing fits. */
import { useId } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { ArtMap } from "./magazine-art";
import type { Magazine } from "./magazine-data";
import { isOpen, marked, minutesLeft, minutesOf, search, wordsOf, type Places } from "./magazine-utils";

export interface BrowseProps {
  magazine: Magazine;
  art: ArtMap;
  places: Places;
  section: string;
  query: string;
  onChange: (section: string, query: string) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  slab: string;
  serif: string;
}

export function Browse({ magazine: m, art, places, section, query, onChange, headingRef, slab, serif }: BrowseProps) {
  const id = useId();
  const sections = [...new Set(m.articles.map((a) => a.section))];
  const hits = search(m.articles, query, section);
  const elsewhere = section ? search(m.articles, query, "").length : 0;
  const mark = (text: string) => marked(text, query).map((p, i) => (p.hit ? <mark key={i} className="bg-(--spot) text-(--on-spot)">{p.text}</mark> : p.text));

  return (
    <div className="mx-auto max-w-[90rem] px-5 pt-10 pb-24 @min-[40rem]/mz:px-8 @min-[60rem]/mz:pt-14">
      <h1 ref={headingRef} tabIndex={-1} className={cn(slab, "text-[42px] leading-[1.02] text-balance outline-none @min-[40rem]/mz:text-[60px]")}>
        Find something to read
      </h1>
      <div className="mt-8 grid items-end gap-x-8 gap-y-4 @min-[56rem]/mz:grid-cols-[minmax(0,30rem)_auto] @min-[56rem]/mz:justify-start">
        <div>
          <label htmlFor={id} className="mb-2 block text-[15px] leading-5 font-semibold">
            A word, a name, a thing on the street
          </label>
          <Input
            id={id}
            type="search"
            size="lg"
            value={query}
            onChange={(e) => onChange(section, e.target.value)}
            className="h-12 text-[17px] pointer-coarse:h-12 [&_input]:text-[17px]"
            icon={
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" />
              </svg>
            }
          />
        </div>
        <SegmentedControl aria-label="Section" className="max-w-full [&_button]:text-[15px]" options={[{ value: "", label: "All" }, ...sections.map((s) => ({ value: s, label: s }))]} value={section} onValueChange={(s) => onChange(s, query)} />
      </div>
      <p role="status" className="mt-6 [overflow-wrap:anywhere] text-[15px] leading-6 text-muted-foreground">
        {hits.length} {hits.length === 1 ? "piece" : "pieces"}
        {section && ` in ${section}`}
        {wordsOf(query).length > 0 && ` with “${query.trim()}”`}
      </p>

      {hits.length > 0 ? (
        <ul className="mt-3 border-t-[12px] border-foreground">
          {hits.map(({ article: a, snippet }) => {
            const place = places[a.id];
            const Drawing = a.art ? art[a.art] : undefined;
            return (
              <li key={a.id} className="group relative grid grid-cols-[minmax(0,1fr)_72px] items-start gap-x-6 border-b border-border py-6 @min-[48rem]/mz:grid-cols-[9rem_minmax(0,1fr)_112px] @min-[48rem]/mz:gap-x-8">
                <p className="col-span-2 text-[15px] leading-[22px] text-muted-foreground @max-[48rem]/mz:mb-2 @min-[48rem]/mz:col-span-1 @min-[48rem]/mz:pt-1">
                  {a.section}, issue {a.issue}
                </p>
                <div>
                  <h2 className={cn(slab, "text-[25px] leading-[1.14] text-balance @min-[48rem]/mz:text-[31px]")}>
                    <a href={`#${isOpen(place) ? "resume" : "read"}/${a.id}`} className={cn("rounded-sm decoration-[5px] underline-offset-[6px] outline-none after:absolute after:inset-0 group-hover:underline group-hover:decoration-(--spot) focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring focus-visible:after:outline-solid")}>
                      {mark(a.title)}
                    </a>
                  </h2>
                  <p className={cn(serif, "mt-2 max-w-[60ch] text-[18px] leading-[1.5] text-pretty")}>{mark(a.standfirst)}</p>
                  {snippet && <p className={cn(serif, "mt-2 max-w-[60ch] text-[17px] leading-[1.5] text-pretty text-muted-foreground")}>{mark(snippet)}</p>}
                  <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
                    {mark(a.by)}, {place?.done ? "read" : isOpen(place) ? `${minutesLeft(a, place)} min left` : `${minutesOf(a)} min`}
                  </p>
                </div>
                <div className="aspect-square overflow-hidden bg-(--plate)">{Drawing && <Drawing fit="slice" className="block size-full p-1.5" />}</div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-3 border-t-[12px] border-foreground pt-8">
          <p className={cn(slab, "max-w-[22ch] [overflow-wrap:anywhere] text-[30px] leading-[1.15] text-balance")}>We have not written about “{query.trim()}”{section && ` in ${section}`} yet.</p>
          {elsewhere > 0 ? (
            <Button size="lg" className="mt-5" onClick={() => onChange("", query)}>
              Show {elsewhere} in other sections
            </Button>
          ) : (
            <>
              <p className="mt-6 text-[16px] leading-6">Things people do find here:</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {m.tryThese.map((t) => (
                  <Button key={t} variant="secondary" size="lg" onClick={() => onChange("", t)}>
                    {t}
                  </Button>
                ))}
              </div>
            </>
          )}
          <p className="mt-7 max-w-[52ch] text-[16px] leading-6 text-pretty">
            If there is one on your street and it has a story,{" "}
            <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Please write about: ${query.trim()}`)}`} className={cn("rounded-sm font-semibold underline underline-offset-4", focusRing)}>
              tell us about it
            </a>
            . {m.tips}
          </p>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { GLYPH } from "../icons";
import { centreInRow } from "../row-scroll";
import { FOCUS } from "../section";
import { PicFallback, Thumb } from "../wall/thumb";
import { SHOT_SIZES, useHero } from "./hero-motion";

/** The kinds of site as buttons: one swipeable row on a phone, wrapped rows beside the window. */
export function HeroKinds() {
  const { sites, want, pick, hold } = useHero();
  const row = useRef<HTMLUListElement>(null);
  // The chosen chip stays in sight in the phone's row.
  useEffect(() => centreInRow(row.current, row.current?.children[want]), [want]);
  return (
    <ul
      ref={row}
      aria-label="Kind of site"
      {...hold}
      className="relative -mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {sites.map((s, i) => (
        <li key={s.slug} className="flex-none">
          <button
            type="button"
            aria-pressed={i === want}
            onClick={() => pick(i)}
            className={cn(
              "h-8 cursor-pointer rounded-full px-3.5 text-[13.5px] font-medium whitespace-nowrap ring-1 ring-inset transition-[background-color,box-shadow,color] duration-(--su-dur) ease-(--su-ease-out) pointer-coarse:h-11",
              i === want
                ? "bg-[color-mix(in_oklab,var(--su-accent,#7c6cff)_16%,var(--card))] text-foreground ring-[color-mix(in_oklab,var(--su-accent,#7c6cff)_55%,transparent)]"
                : "bg-card/80 text-foreground/75 ring-foreground/10 hover:text-foreground hover:ring-foreground/25",
              FOCUS,
            )}
          >
            {s.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** How many strips a page lands in. */
const STRIPS = 5;

/**
 * The window: the chosen kind's template, a real page of the library. A new one is put together over the old one in
 * strips, top to bottom, the way an agent lays sections; the first is a plain picture in the server HTML, loaded with
 * the page. The line at the foot says what was asked and what that added, counted from the registry.
 */
export function HeroWindow() {
  const { sites, at, prev, stopped, reduced, toggle, hold } = useHero();
  const site = sites[at];
  return (
    <figure aria-label={`${site.title}, a template from the library`} {...hold} className="su-hero-window relative min-w-0">
      <div className="overflow-hidden rounded-[18px] border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.05),0_40px_90px_-40px_color-mix(in_oklab,var(--su-accent,#7c6cff)_45%,rgb(0_0_0/0.5))] sm:rounded-[22px]">
        <div className="flex h-11 items-center gap-2 border-b pr-1.5 pl-4">
          <span aria-hidden="true" className="hidden gap-1.5 sm:flex">
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
          </span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium sm:ml-2">{site.title}</span>
          {!reduced && (
            <button
              type="button"
              onClick={toggle}
              aria-label={stopped ? "Play the animations" : "Pause the animations"}
              title={stopped ? "Play the animations" : "Pause the animations"}
              className={cn("grid size-8 flex-none cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground pointer-coarse:size-11", FOCUS)}
            >
              <svg {...GLYPH} className="size-3.5">
                {stopped ? <path d="M5 3.5v9l7-4.5-7-4.5Z" fill="currentColor" stroke="none" /> : <path d="M5.5 3.5v9M10.5 3.5v9" strokeWidth={2} />}
              </svg>
            </button>
          )}
          <a
            href={`/preview/${site.slug}/${site.n}`}
            target="_blank"
            rel="noopener"
            className={cn("inline-flex h-8 flex-none items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors duration-(--su-dur-fast) hover:bg-muted pointer-coarse:h-11", FOCUS)}
          >
            Open it live
            <span className="sr-only">: {site.title} (opens a new tab)</span>
            <svg {...GLYPH} className="size-3 text-muted-foreground">
              <path d="M4.5 11.5l7-7M6 4.5h5.5V10" />
            </svg>
          </a>
        </div>
        <div className="relative aspect-[16/10] overflow-hidden bg-background">
          {[prev, at].map((i) => {
            if (i === null) return null;
            const s = sites[i];
            const fallback = <PicFallback category={s.category} shape="page" />;
            const shot = <Thumb slug={s.slug} n={s.n} small sizes={SHOT_SIZES} priority clip={false} fallback={fallback} className="absolute! inset-0" />;
            // The page's first picture is one image; every later one lands in strips.
            if (prev === null || reduced) return <div key={s.slug}>{shot}</div>;
            return (
              <div key={s.slug} className={cn("absolute inset-0", i === at && "su-hero-build z-10")}>
                {Array.from({ length: STRIPS }, (_, k) => (
                  <div
                    key={k}
                    className="su-hero-strip absolute inset-0"
                    style={{ "--k": k, clipPath: `inset(${(k * 100) / STRIPS}% 0 ${Math.max(0, 100 - ((k + 1) * 100) / STRIPS - 0.3)}% 0)` } as CSSProperties}
                  >
                    {shot}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <figcaption key={site.slug} data-still={prev === null || undefined} className="su-hero-line grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 border-t px-4 py-2.5 text-[13px] leading-5">
          <span className="su-hero-ask truncate font-medium">
            <span aria-hidden="true" className="mr-1.5 max-[359px]:hidden text-[color-mix(in_oklab,var(--su-accent,#7c6cff)_80%,var(--foreground))]">
              ›
            </span>
            Build my {site.ask}
          </span>
          <span className="su-hero-done truncate text-right text-muted-foreground">
            <span aria-hidden="true" className="mr-1.5 max-[359px]:hidden text-emerald-600 dark:text-emerald-400">
              ✓
            </span>
            {site.items} <span className="max-sm:sr-only">kit </span>items, {site.files} files<span className="max-sm:sr-only"> in your repo</span>
          </span>
        </figcaption>
      </div>
    </figure>
  );
}

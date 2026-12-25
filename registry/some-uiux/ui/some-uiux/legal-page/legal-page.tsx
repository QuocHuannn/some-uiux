"use client";
import type { ReactNode } from "react";
/*
 * Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/layout/legal-page.tsx @ade00ed.
 *
 * LegalPage: the layout a privacy policy or terms share. The title, when it last changed (with the version and a link to
 * earlier versions), an optional plain-language overview, then each section with an "In short" box beside the legal
 * text. A sticky table of contents (ScrollSpy) marks the section in view: a sidebar on wide screens, a bar that scrolls
 * sideways on narrow ones. Works on the page or inside a scrolling container.
 */

import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import type { MarketingAction } from "../blocks/marketing/marketing-utils";
import { ScrollSpy, type ScrollSpyContainer } from "../scroll-spy/scroll-spy";

export interface LegalSection {
  /** Element id: the table of contents links to it. Unique on the page. */
  id: string;
  title: string;
  /** A plain-language summary, shown in an "In short" box. It does not replace the text. */
  summary?: ReactNode;
  /** The legal text: paragraphs, lists, links. */
  body: ReactNode;
}

export interface LegalPageProps {
  title: string;
  /** Last change as an ISO date ("2026-11-03"). */
  updated: string;
  /** "Version 4.2". */
  version?: string;
  /** "Earlier versions" link. */
  history?: MarketingAction;
  /** A short overview above the sections. */
  intro?: ReactNode;
  sections: LegalSection[];
  /** Who to write to, under the last section: "Questions? privacy@…". */
  contact?: ReactNode;
  /** Show the table of contents. Default true with three or more sections. */
  toc?: boolean;
  /** The scroller, when the page sits inside one (a ref or element). Leave out for the window. */
  container?: ScrollSpyContainer;
  /** Height of a sticky site header over the scroller, px. The table of contents sticks below it. Default 0. */
  offset?: number;
  /** Label for the summary boxes. Default "In short". */
  summaryLabel?: string;
  className?: string;
}

/** "2026-11-03" → "November 3, 2026", read the same on the server and in any browser timezone. */
export function legalDate(iso: string, locale = "en-US"): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return dateText(new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), d);
}

/** A privacy policy or terms page: last updated, version, sticky contents, and a plain-language summary per section. */
export function LegalPage({ title, updated, version, history, intro, sections, contact, toc, container, offset = 0, summaryLabel = "In short", className }: LegalPageProps) {
  const showToc = toc ?? sections.length >= 3;
  const items = sections.map((s) => ({ id: s.id, label: s.title }));
  // The bar on narrow screens covers the top of the scroller too: sections scroll in under both.
  const spy = { container, offset: offset + 8 };

  return (
    <article data-slot="legal-page" className={cn("@container mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16", className)}>
      <header className="flex max-w-2xl flex-col gap-3">
        <h1 className="font-heading text-[32px] leading-10 font-semibold text-balance sm:text-[36px] sm:leading-[44px]">{title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-muted-foreground">
          <span>
            Last updated <time dateTime={updated.slice(0, 10)}>{legalDate(updated)}</time>
          </span>
          {version && (
            <>
              <span aria-hidden="true">·</span>
              <span>{version}</span>
            </>
          )}
          {history && (
            <>
              <span aria-hidden="true">·</span>
              <a href={history.href} onClick={history.onClick} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>
                {history.label}
              </a>
            </>
          )}
        </p>
        {intro && <div className="mt-2 rounded-xl border bg-muted/40 p-5 text-[15px] leading-7 text-pretty">{intro}</div>}
      </header>

      <div className={cn("mt-10 grid grid-cols-[minmax(0,1fr)] gap-8", showToc && "@4xl:grid-cols-[200px_minmax(0,1fr)] @4xl:gap-12")}>
        {showToc && (
          <>
            <div className="sticky z-10 -mx-4 border-b bg-background/95 px-2 backdrop-blur-sm @4xl:hidden" style={{ top: offset }}>
              <ScrollSpy items={items} orientation="horizontal" {...spy} offset={offset + 48} />
            </div>
            <div className="hidden @4xl:block">
              <div className="sticky" style={{ top: offset + 24 }}>
                <ScrollSpy items={items} title="On this page" {...spy} maxHeight={`calc(100vh - ${offset + 48}px)`} />
              </div>
            </div>
          </>
        )}

        <div className="flex min-w-0 flex-col gap-12">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="flex scroll-mt-4 flex-col gap-4">
              <h2 id={`${s.id}-title`} className="font-heading text-[20px] leading-7 font-semibold">
                <span className="mr-2 text-muted-foreground tabular-nums">{i + 1}.</span>
                {s.title}
              </h2>
              {s.summary && (
                <aside aria-label={`${summaryLabel}: ${s.title}`} className="flex flex-col gap-1 rounded-lg border-l-2 border-foreground bg-muted/50 px-4 py-3">
                  <span className="text-[12px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">{summaryLabel}</span>
                  <div className="text-[14px] leading-6 text-pretty">{s.summary}</div>
                </aside>
              )}
              <div className="flex flex-col gap-4 text-[15px] leading-7 text-pretty text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
                {s.body}
              </div>
            </section>
          ))}
          {contact && <div className="border-t pt-6 text-[14px] leading-6 text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4">{contact}</div>}
        </div>
      </div>
    </article>
  );
}

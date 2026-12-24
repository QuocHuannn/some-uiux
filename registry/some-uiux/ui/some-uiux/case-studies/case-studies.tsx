"use client";
/**
 * Adapted from shadcnblocks/kibo (MIT, © 2023 shadcnblocks) apps/docs/examples/case-studies.tsx and
 * apps/docs/examples/case-study.tsx @3d63cdb.
 *
 * Customer stories for a marketing site. `CaseStudies` is the index: cards with the customer, a one-line outcome and a big
 * headline number, filtered by industry chips ("grid"), or the stories one under another with the quote beside their
 * numbers ("spotlight"). `CaseStudy` is one story's page: the outcome numbers in a band, then challenge, solution and
 * results with a pull quote, beside a sidebar of facts about the customer. Customers without a logo get a neutral monogram.
 */
import { useId, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ActionButton, ArrowLink, SectionHeading } from "../blocks/marketing/section-heading";
import type { MarketingAction } from "../blocks/marketing/marketing-utils";

export interface CaseStudyMetric {
  /** The number as it should read: "62%", "3.4x", "$1.2M", "11 days". */
  value: string;
  /** What it measures: "fewer escalations". */
  label: string;
  /** A muted line under it: "in the first quarter". */
  detail?: string;
}

export interface CaseStudyQuote {
  text: ReactNode;
  name: string;
  role?: string;
  /** A portrait URL. Without one, the initials are drawn. */
  avatar?: string;
}

export interface CaseStudyStory {
  /** Unique; keys the list and names the card. */
  id: string;
  customer: string;
  /** The customer's logo (an <img> or inline SVG). Without one, a monogram is drawn. */
  logo?: ReactNode;
  monogram?: string;
  /** A picture of the work, across the top of the grid card at 3 / 2. */
  image?: { src: string; alt: string };
  industry?: string;
  /** The outcome in one line, the card's title: "Cut first-response time from hours to minutes". */
  title: string;
  /** One or two sentences under the title. */
  summary?: ReactNode;
  /** The first metric is the card's headline number. */
  metrics?: CaseStudyMetric[];
  quote?: CaseStudyQuote;
  /** Makes the card a link to the full story. */
  href?: string;
}

/** "Larkhollow Health" → "LH", "Ledger" → "Le". */
export function customerMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  const w = words[0] ?? "?";
  return w.slice(0, 1).toUpperCase() + w.slice(1, 2).toLowerCase();
}

/** The industries named in the stories, in first-seen order. */
export function industriesOf(stories: CaseStudyStory[]): string[] {
  return [...new Set(stories.map((s) => s.industry).filter((i): i is string => Boolean(i)))];
}

/** A customer's mark: their logo, or a monogram on a neutral tile. Decorative; the name is always beside it. */
export function CustomerMark({ story, size = "md", className }: { story: Pick<CaseStudyStory, "customer" | "logo" | "monogram">; size?: "sm" | "md" | "lg"; className?: string }) {
  const box = { sm: "size-8 rounded-[min(8px,calc(var(--radius,1rem)*99))] text-[11px]", md: "size-10 rounded-[min(10px,calc(var(--radius,1rem)*99))] text-[13px]", lg: "size-12 rounded-[min(12px,calc(var(--radius,1rem)*99))] text-[15px]" }[size];
  return (
    <span aria-hidden="true" className={cn("grid flex-none place-items-center border bg-background font-semibold tracking-[-0.01em] text-foreground shadow-xs [&>img]:size-3/5 [&>img]:object-contain [&>svg]:size-3/5", box, className)}>
      {story.logo ?? story.monogram ?? customerMonogram(story.customer)}
    </span>
  );
}

function Person({ quote, className }: { quote: CaseStudyQuote; className?: string }) {
  const initials = quote.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <figcaption className={cn("flex items-center gap-3", className)}>
      {quote.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- a registry item must work outside Next.js
        <img src={quote.avatar} alt="" loading="lazy" decoding="async" className="size-10 flex-none rounded-full border object-cover" />
      ) : (
        <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full border bg-muted text-[13px] font-semibold text-muted-foreground">
          {initials}
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <span className="text-[14px] leading-5 font-semibold">{quote.name}</span>
        {quote.role && <span className="text-[13px] leading-5 text-muted-foreground">{quote.role}</span>}
      </span>
    </figcaption>
  );
}

function Metric({ metric, size = "md" }: { metric: CaseStudyMetric; size?: "md" | "lg" }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="sr-only">{metric.label}</dt>
      <dd className={cn("font-semibold tracking-[-0.02em] tabular-nums", size === "lg" ? "text-[40px] leading-[48px]" : "text-[32px] leading-10")}>{metric.value}</dd>
      <dd aria-hidden="true" className="text-[14px] leading-5 font-semibold">
        {metric.label}
      </dd>
      {metric.detail && <dd className="text-[13px] leading-5 text-muted-foreground">{metric.detail}</dd>}
    </div>
  );
}

const ALL = "All";

export interface CaseStudiesProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  stories: CaseStudyStory[];
  /** "grid": cards with the headline number, filtered by industry. "spotlight": each story's quote beside its numbers. Default "grid". */
  variant?: "grid" | "spotlight";
  /** Grid: industry chips over the cards. Default true when the stories name two or more industries. */
  filter?: boolean;
  /** Read-story link text on grid cards with an href. Default "Read the story". */
  readLabel?: string;
  /** A call to action under the stories, e.g. "All customer stories". */
  action?: MarketingAction;
  align?: "start" | "center";
  spacing?: "default" | "tight";
  className?: string;
}

/** An index of customer stories: filterable cards with a headline number, or quotes beside their results. */
export function CaseStudies({ eyebrow, title, lead, stories, variant = "grid", filter, readLabel = "Read the story", action, align = "center", spacing = "default", className }: CaseStudiesProps) {
  return (
    <section data-slot="case-studies" className={cn("@container mx-auto w-full max-w-6xl px-4 sm:px-6", spacing === "tight" ? "py-10 sm:py-14" : "py-14 sm:py-20", className)}>
      <SectionHeading eyebrow={eyebrow} title={title} lead={lead} align={align} className="mb-8 sm:mb-10" />
      {variant === "spotlight" ? <Spotlight stories={stories} /> : <Grid stories={stories} filter={filter} readLabel={readLabel} />}
      {action && (
        <div className={cn("mt-8 flex", align === "center" ? "justify-center" : "justify-start")}>
          <ActionButton action={action} variant="secondary" size="md" />
        </div>
      )}
    </section>
  );
}

function Grid({ stories, filter, readLabel }: { stories: CaseStudyStory[]; filter?: boolean; readLabel: string }) {
  const industries = industriesOf(stories);
  const showFilter = (filter ?? industries.length > 1) && industries.length > 1;
  const [active, setActive] = useState(ALL);
  const shown = active === ALL ? stories : stories.filter((s) => s.industry === active);
  const listId = useId();

  return (
    <>
      {showFilter && (
        <div role="group" aria-label="Filter by industry" className="mb-6 flex flex-wrap justify-center gap-1.5">
          {[ALL, ...industries].map((c) => {
            const on = c === active;
            const count = c === ALL ? stories.length : stories.filter((s) => s.industry === c).length;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                aria-controls={listId}
                onClick={() => setActive(c)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-10",
                  on ? "border-foreground bg-foreground text-background" : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                  focusRing,
                )}
              >
                {c}
                <span className={cn("tabular-nums", on ? "text-background/70" : "text-muted-foreground/80")}>{count}</span>
              </button>
            );
          })}
        </div>
      )}
      <p role="status" className="sr-only">
        {showFilter ? `${shown.length} ${shown.length === 1 ? "story" : "stories"}${active === ALL ? "" : ` in ${active}`}` : ""}
      </p>
      <ul id={listId} className="grid grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
        {shown.map((s) => {
          const headline = s.metrics?.[0];
          return (
            <li key={s.id} className="group/card relative flex min-w-0 flex-col rounded-xl border bg-card p-5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) has-[a:hover]:bg-muted/40 sm:p-6">
              {s.image && (
                // eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL
                <img src={s.image.src} alt={s.image.alt} loading="lazy" decoding="async" className="-mx-5 -mt-5 mb-5 aspect-[3/2] w-[calc(100%+2.5rem)] max-w-none rounded-t-[inherit] bg-muted object-cover sm:-mx-6 sm:-mt-6 sm:mb-6 sm:w-[calc(100%+3rem)]" />
              )}
              <div className="flex items-center gap-3">
                <CustomerMark story={s} size="sm" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[14px] leading-5 font-semibold">{s.customer}</span>
                  {s.industry && <span className="truncate text-[12px] leading-4 text-muted-foreground">{s.industry}</span>}
                </span>
              </div>
              {headline && (
                <dl className="mt-6">
                  <div className="flex flex-col">
                    <dt className="sr-only">{headline.label}</dt>
                    <dd className="text-[36px] leading-[44px] font-semibold tracking-[-0.02em] tabular-nums">{headline.value}</dd>
                    <dd aria-hidden="true" className="text-[13px] leading-5 text-muted-foreground">
                      {headline.label}
                    </dd>
                  </div>
                </dl>
              )}
              <h3 className="font-heading mt-4 text-[16px] leading-6 font-semibold text-pretty">
                {s.href ? (
                  <a href={s.href} className={cn("rounded-sm outline-none after:absolute after:inset-0 after:rounded-xl", "focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring")}>
                    {s.title}
                  </a>
                ) : (
                  s.title
                )}
              </h3>
              {s.summary && <p className="mt-2 text-[14px] leading-6 text-pretty text-muted-foreground">{s.summary}</p>}
              {s.href && (
                <span aria-hidden="true" className="mt-auto inline-flex items-center gap-1 pt-5 text-[14px] font-semibold">
                  {readLabel}
                  <span className="text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) group-has-[a:hover]/card:text-foreground">→</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Spotlight({ stories }: { stories: CaseStudyStory[] }) {
  return (
    <ul className="flex flex-col divide-y">
      {stories.map((s) => (
        <li key={s.id} className="grid gap-8 py-10 first:pt-0 last:pb-0 @4xl:grid-cols-3 @4xl:gap-16">
          <figure className="flex flex-col justify-between gap-8 @4xl:col-span-2 @4xl:border-r @4xl:pr-16">
            <div className="flex flex-col gap-4">
              {s.image && (
                // eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL
                <img src={s.image.src} alt={s.image.alt} loading="lazy" decoding="async" className="-mx-5 -mt-5 mb-5 aspect-[3/2] w-[calc(100%+2.5rem)] max-w-none rounded-t-[inherit] bg-muted object-cover sm:-mx-6 sm:-mt-6 sm:mb-6 sm:w-[calc(100%+3rem)]" />
              )}
              <div className="flex items-center gap-3">
                <CustomerMark story={s} size="sm" />
                <span className="text-[14px] font-semibold">{s.customer}</span>
                {s.industry && <span className="text-[13px] text-muted-foreground">· {s.industry}</span>}
              </div>
              {s.quote ? (
                <blockquote className="text-[18px] leading-8 text-pretty sm:text-[20px]">
                  <p>
                    <span aria-hidden="true">“</span>
                    {s.quote.text}
                    <span aria-hidden="true">”</span>
                  </p>
                </blockquote>
              ) : (
                <p className="text-[18px] leading-8 font-semibold text-pretty sm:text-[20px]">{s.title}</p>
              )}
            </div>
            <div className="flex flex-wrap items-end justify-between gap-4">
              {s.quote && <Person quote={s.quote} />}
              {s.href && <ArrowLink action={{ label: "Read the story", href: s.href }} />}
            </div>
          </figure>
          {s.metrics && s.metrics.length > 0 && (
            <dl className="grid grid-cols-2 gap-6 self-center @4xl:grid-cols-1 @4xl:gap-8">
              {s.metrics.slice(0, 2).map((m) => (
                <Metric key={m.label} metric={m} />
              ))}
            </dl>
          )}
        </li>
      ))}
    </ul>
  );
}

/* ── One story ── */

export interface CaseStudyFact {
  label: string;
  value: ReactNode;
}

export interface CaseStudySection {
  /** "The challenge", "What they built", "Results". */
  title: string;
  body: ReactNode;
}

export interface CaseStudyProps {
  story: CaseStudyStory;
  /** Challenge, solution, results… in order. The quote sits after the second section (or the last, with fewer). */
  sections: CaseStudySection[];
  /** The sidebar: company size, region, team, products used, time to launch. */
  facts?: CaseStudyFact[];
  /** A link above the title back to the index. */
  back?: MarketingAction;
  /** A call to action at the foot of the sidebar, e.g. "Talk to sales". */
  action?: MarketingAction;
  /** A lead image or product shot between the header and the article (any node, e.g. a MediaFrame). */
  media?: ReactNode;
  className?: string;
}

/** A customer story page: outcome numbers, challenge / solution / results with a pull quote, and a sidebar of facts. */
export function CaseStudy({ story, sections, facts, back, action, media, className }: CaseStudyProps) {
  const quoteAfter = Math.min(1, sections.length - 1);
  return (
    <article data-slot="case-study" className={cn("@container mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20", className)}>
      <header className="flex max-w-3xl flex-col gap-4">
        {back && (
          <a href={back.href} onClick={back.onClick} className={cn("inline-flex w-fit items-center gap-1 rounded-lg text-[14px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground", focusRing)}>
            <span aria-hidden="true">←</span>
            {back.label}
          </a>
        )}
        <div className="flex items-center gap-3">
          <CustomerMark story={story} size="sm" />
          <span className="text-[14px] font-semibold">{story.customer}</span>
          {story.industry && <span className="text-[13px] text-muted-foreground">· {story.industry}</span>}
        </div>
        <h1 className="font-heading text-[32px] leading-10 font-semibold text-balance sm:text-[40px] sm:leading-[48px]">{story.title}</h1>
        {story.summary && <p className="text-[16px] leading-7 text-pretty text-muted-foreground sm:text-[18px] sm:leading-8">{story.summary}</p>}
      </header>

      {story.metrics && story.metrics.length > 0 && (
        <dl aria-label="Results" className="mt-10 grid grid-cols-1 gap-6 rounded-xl border bg-muted/40 p-6 @xl:grid-cols-3 sm:p-8">
          {story.metrics.slice(0, 3).map((m) => (
            <Metric key={m.label} metric={m} size="lg" />
          ))}
        </dl>
      )}

      {media && <div className="mt-10">{media}</div>}

      <div className="mt-12 grid gap-10 @4xl:grid-cols-[minmax(0,1fr)_280px] @4xl:gap-16">
        <div className="flex min-w-0 flex-col gap-10">
          {sections.map((sec, i) => (
            <div key={sec.title} className="flex flex-col gap-10">
              <section className="flex flex-col gap-3">
                <h2 className="font-heading text-[22px] leading-8 font-semibold">{sec.title}</h2>
                <div className="flex flex-col gap-4 text-[16px] leading-7 text-pretty text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">{sec.body}</div>
              </section>
              {i === quoteAfter && story.quote && (
                <figure className="flex flex-col gap-5 border-l-2 border-foreground py-1 pl-6">
                  <blockquote className="text-[20px] leading-8 font-semibold text-pretty">
                    <p>
                      <span aria-hidden="true">“</span>
                      {story.quote.text}
                      <span aria-hidden="true">”</span>
                    </p>
                  </blockquote>
                  <Person quote={story.quote} />
                </figure>
              )}
            </div>
          ))}
        </div>

        {(facts?.length || action) && (
          <aside aria-label={`About ${story.customer}`} className="h-fit rounded-xl border bg-card @4xl:sticky @4xl:top-6">
            <div className="flex items-center gap-3 border-b p-5">
              <CustomerMark story={story} />
              <span className="text-[15px] font-semibold">{story.customer}</span>
            </div>
            {facts && facts.length > 0 && (
              <dl className="grid grid-cols-1 gap-4 p-5 @md:grid-cols-2 @4xl:grid-cols-1">
                {facts.map((f) => (
                  <div key={f.label} className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-[12px] leading-4 font-semibold text-muted-foreground">{f.label}</dt>
                    <dd className="text-[14px] leading-5 break-words">{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {action && (
              <div className="border-t p-5">
                <ActionButton action={action} size="md" className="w-full" />
              </div>
            )}
          </aside>
        )}
      </div>
    </article>
  );
}

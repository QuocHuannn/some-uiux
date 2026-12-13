"use client";
/** @registry name="testimonials-quote" type="block" title="Testimonials Quote" description="One customer quote set large, with the person, their role and an optional rating. Builds on testimonials." */

/**
 * One customer quote set large in a card: the company on top, the quote, then the person with their role and a
 * line of context. Up to three `metrics` (figures that back the quote) sit beside it, or under it on a narrow
 * container. `index` picks which quote shows; by default the first highlighted one, else the first.
 */
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Stars, TestimonialsSection, type Testimonial, type TestimonialsSectionProps } from "@/components/ui/some-uiux/blocks/marketing/testimonials";

export interface TestimonialsQuoteProps extends TestimonialsSectionProps {
  items: Testimonial[];
  /** Which quote to show. Default: the first highlighted one, else the first. */
  index?: number;
}

export function TestimonialsQuote({ items, index, ...section }: TestimonialsQuoteProps) {
  const first = items.findIndex((t) => t.highlight);
  const t = items[index ?? (first >= 0 ? first : 0)];
  if (!t) return <TestimonialsSection {...section} layout="quote" />;
  const metrics = t.metrics?.slice(0, 3) ?? [];
  return (
    <TestimonialsSection {...section} layout="quote">
      <div className="@container mx-auto w-full max-w-4xl">
        <figure className={`grid overflow-hidden rounded-3xl border bg-card shadow-sm ${metrics.length ? "@[640px]:grid-cols-[minmax(0,1fr)_16rem]" : ""}`}>
          <div className="flex flex-col gap-6 p-6 @[640px]:p-10">
            {t.company && (
              <div className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight">
                <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-lg bg-foreground text-[13px] text-background">
                  {t.company.trim().charAt(0).toUpperCase()}
                </span>
                {t.company}
              </div>
            )}
            {t.rating !== undefined && <Stars value={t.rating} />}
            <blockquote className="text-balance text-[21px] leading-snug font-medium tracking-tight @[640px]:text-[28px]">
              <p>{t.quote}</p>
            </blockquote>
            <div className="flex flex-col gap-1">
              <figcaption className="flex min-w-0 items-center gap-3">
                <Avatar label={t.name} src={t.avatar} size="lg" shape="circle" decorative />
                <span className="min-w-0">
                  <span className="block text-[14px] font-medium">{t.name}</span>
                  {t.role && <span className="block text-[13px] text-muted-foreground">{t.role}</span>}
                </span>
              </figcaption>
              {t.context && <p className="pl-14 text-[13px] text-muted-foreground">{t.context}</p>}
            </div>
          </div>
          {metrics.length > 0 && (
            <dl className="grid grid-cols-3 gap-px border-t bg-border @[640px]:grid-cols-1 @[640px]:border-t-0 @[640px]:border-l">
              {metrics.map((m) => (
                <div key={m.label} className="flex flex-col justify-center gap-1 bg-card px-4 py-5 @[640px]:px-7 @[640px]:py-6">
                  <dd className="order-1 text-[22px] leading-none font-semibold tracking-tight tabular-nums @[640px]:text-[30px]">{m.value}</dd>
                  <dt className="order-2 text-[12.5px] leading-snug text-muted-foreground">{m.label}</dt>
                </div>
              ))}
            </dl>
          )}
        </figure>
      </div>
    </TestimonialsSection>
  );
}

export default TestimonialsQuote;

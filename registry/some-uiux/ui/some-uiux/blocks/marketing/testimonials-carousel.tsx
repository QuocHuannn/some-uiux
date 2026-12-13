"use client";
/** @registry name="testimonials-carousel" type="block" title="Testimonials Carousel" description="Customer quotes one slide at a time: auto-advance that pauses on hover, focus, off screen or the pause button, arrow keys and dots, reduced motion respected. Builds on testimonials." */

/**
 * Customer quotes one slide at a time. Auto-advances every `interval` ms (0 turns it off) and pauses while the
 * pointer is over it, keyboard focus is inside, it is off screen, or the Pause button is pressed. Arrow keys,
 * Home and End move between slides; the dots name the person. Reduced motion shows no slide animation and no autoplay.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { carouselKey, carouselStep, wrapIndex } from "@/components/ui/some-uiux/blocks/marketing/marketing-2b-utils";
import { Stars, TestimonialsSection, type Testimonial, type TestimonialsSectionProps } from "@/components/ui/some-uiux/blocks/marketing/testimonials";
import { useAutoplay } from "./testimonials-autoplay";

export interface TestimonialsCarouselProps extends TestimonialsSectionProps {
  items: Testimonial[];
  /** Auto-advance in ms; 0 turns it off. Default 6000. */
  interval?: number;
}

const byline = (t: Testimonial) => [t.role, t.company].filter(Boolean).join(", ");

const round = "grid size-8 cursor-pointer place-items-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground";

export function TestimonialsCarousel({ items, interval = 6000, ...section }: TestimonialsCarouselProps) {
  const root = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = items.length;
  const at = wrapIndex(index, n);
  const running = useAutoplay(root, { interval, count: n, paused });

  // Re-armed on every slide change, so a manual move gives the next quote its full time.
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setIndex((i) => wrapIndex(i + 1, n)), interval);
    return () => clearTimeout(t);
  }, [running, at, interval, n]);

  const onKey = (e: KeyboardEvent) => {
    const k = carouselKey(e.key);
    if (!k) return;
    e.preventDefault();
    setIndex(carouselStep(at, n, k));
  };
  const label = typeof section.title === "string" ? section.title : "Customer quotes";

  return (
    <TestimonialsSection {...section} layout="carousel">
      <div ref={root} role="region" aria-roledescription="carousel" aria-label={label} onKeyDown={onKey} className="relative">
        <div className="overflow-hidden rounded-2xl">
          <div className="flex transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" aria-live={running ? "off" : "polite"} style={{ transform: `translateX(-${at * 100}%)` }}>
            {items.map((t, i) => (
              <div key={t.id ?? i} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`} aria-hidden={i !== at} inert={i !== at} className="w-full flex-none px-px">
                <figure className="mx-auto flex max-w-4xl flex-col items-center gap-8 rounded-2xl border border-border bg-card px-6 py-12 text-center sm:px-16 sm:py-16">
                  {t.rating !== undefined && <Stars value={t.rating} />}
                  <blockquote className="text-balance text-[22px] leading-snug font-medium tracking-tight sm:text-[30px]">
                    <p>“{t.quote}”</p>
                  </blockquote>
                  <figcaption className="flex min-w-0 items-center gap-3">
                    <Avatar label={t.name} src={t.avatar} size="md" shape="circle" decorative />
                    <span className="min-w-0">
                      <span className="block text-[14px] font-medium">{t.name}</span>
                      {byline(t) && <span className="block text-[13px] text-muted-foreground">{byline(t)}</span>}
                    </span>
                  </figcaption>
                </figure>
              </div>
            ))}
          </div>
        </div>
        {n > 1 && (
          <div className="mt-4 flex items-center justify-center gap-3">
            <button type="button" aria-label="Previous testimonial" onClick={() => setIndex(carouselStep(at, n, "prev"))} className={cn(round, focusRing)}>
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 3.5 5.5 8 10 12.5" />
              </svg>
            </button>
            <div className="flex items-center gap-2">
              {items.map((t, i) => (
                <button key={t.id ?? i} type="button" aria-label={`Show testimonial ${i + 1}: ${t.name}`} aria-current={i === at ? "true" : undefined} onClick={() => setIndex(i)} className={cn("group/dot grid size-6 cursor-pointer place-items-center rounded-full", focusRing)}>
                  <span className={cn("block size-2.5 rounded-full transition-[transform,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", i === at ? "scale-110 bg-foreground" : "bg-foreground/25 group-hover/dot:bg-foreground/45")} />
                </button>
              ))}
            </div>
            <button type="button" aria-label="Next testimonial" onClick={() => setIndex(carouselStep(at, n, "next"))} className={cn(round, focusRing)}>
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </button>
            {interval > 0 && (
              <button
                type="button"
                aria-pressed={paused}
                aria-label={paused ? "Play testimonials" : "Pause testimonials"}
                onClick={() => setPaused((p) => !p)}
                className={cn("ml-1 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-card px-3 text-[13px] font-medium text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground", focusRing)}
              >
                <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
                  {paused ? <path d="M5 3.5v9l7.5-4.5z" /> : <><rect x="4" y="3" width="2.6" height="10" rx=".8" /><rect x="9.4" y="3" width="2.6" height="10" rx=".8" /></>}
                </svg>
                {paused ? "Play" : "Pause"}
              </button>
            )}
          </div>
        )}
      </div>
    </TestimonialsSection>
  );
}

export default TestimonialsCarousel;

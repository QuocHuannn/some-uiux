"use client";
/** @registry name="testimonials-stage" type="block" title="Testimonials Stage" description="A portrait-led story: a large portrait beside one big quote, switched with tabs, arrows and a progress row. Crossfade, a live region, optional autoplay that pauses on hover, focus and off screen. Builds on testimonials." */

/**
 * A portrait-led story. The large portrait crossfades with the quote; the person's name is the tab. Arrows, the
 * tab list (arrow keys, Home, End) and a progress row switch stories. With `interval` > 0 it advances on its own
 * and pauses on hover, keyboard focus, off screen and with the pause button. The quote area is sized for the
 * longest quote, so nothing below it moves. Reduced motion swaps without animation.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Avatar, initials } from "@/components/ui/some-uiux/avatar";
import { carouselKey, carouselStep, wrapIndex } from "@/components/ui/some-uiux/blocks/marketing/marketing-2b-utils";
import { TestimonialsSection, type Testimonial, type TestimonialsSectionProps } from "@/components/ui/some-uiux/blocks/marketing/testimonials";
import { useAutoplay } from "./testimonials-autoplay";

export interface TestimonialsStageProps extends TestimonialsSectionProps {
  items: Testimonial[];
  /** ms per story; 0 keeps it manual. Default 0. */
  interval?: number;
}

const byline = (t: Testimonial) => [t.role, t.company].filter(Boolean).join(", ");
const round = "grid size-9 cursor-pointer place-items-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground";
const KEYFRAMES = `@keyframes su-stage-in-next{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}@keyframes su-stage-in-prev{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}`;

export function TestimonialsStage({ items, interval = 0, ...section }: TestimonialsStageProps) {
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const uid = useId();
  const [state, setState] = useState({ i: 0, dir: "next" as "next" | "prev" });
  const [paused, setPaused] = useState(false);
  const n = items.length;
  const at = wrapIndex(state.i, n);
  const t = items[at];
  const running = useAutoplay(root, { interval, count: n, paused });

  const go = (i: number, dir: "next" | "prev" = i >= at ? "next" : "prev") => setState({ i: wrapIndex(i, n), dir });
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setState((s) => ({ i: wrapIndex(s.i + 1, n), dir: "next" })), interval);
    return () => clearTimeout(timer);
  }, [running, at, interval, n]);

  if (!t) return <TestimonialsSection {...section} layout="stage" />;
  const onKey = (e: KeyboardEvent) => {
    const k = carouselKey(e.key);
    if (!k) return;
    e.preventDefault();
    const next = carouselStep(at, n, k);
    go(next, k === "prev" ? "prev" : "next");
    tabs.current[next]?.focus();
  };
  const label = typeof section.title === "string" ? section.title : "Customer stories";

  return (
    <TestimonialsSection {...section} layout="stage">
      <div ref={root} role="region" aria-roledescription="carousel" aria-label={label} className="@container">
        <div className="grid gap-6 @[720px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @[720px]:gap-12">
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-muted @[720px]:aspect-[4/5]">
            {items.map((p, i) => (
              <div key={p.id ?? i} aria-hidden="true" className={cn("absolute inset-0 transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", i === at ? "opacity-100" : "opacity-0")}>
                {p.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL
                  <img src={p.avatar} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                ) : (
                  <span className="grid size-full place-items-center text-[40px] font-semibold text-muted-foreground">{initials(p.name)}</span>
                )}
              </div>
            ))}
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-10">
            <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${at}`} aria-live={running ? "off" : "polite"} aria-atomic="true" className="grid">
              {items.map((p, i) => (
                <div key={p.id ?? i} aria-hidden="true" className="invisible col-start-1 row-start-1 select-none">
                  <p className="text-[22px] leading-snug font-medium @[720px]:text-[28px]">“{p.quote}”</p>
                  <div className="mt-6 h-10" />
                </div>
              ))}
              <figure key={at} className="col-start-1 row-start-1 flex flex-col gap-6 motion-reduce:[animation:none]" style={{ animation: `su-stage-in-${state.dir} var(--su-dur-slow) var(--su-ease-out) both` }}>
                <blockquote className="text-pretty text-[22px] leading-snug font-medium @[720px]:text-[28px]">
                  <p>“{t.quote}”</p>
                </blockquote>
                <figcaption className="flex min-w-0 items-center gap-3">
                  <Avatar label={t.name} src={t.avatar} size="lg" shape="circle" decorative />
                  <span className="min-w-0">
                    <span className="block text-[14px] font-medium">{t.name}</span>
                    {byline(t) && <span className="block text-[13px] text-muted-foreground">{byline(t)}</span>}
                  </span>
                </figcaption>
              </figure>
            </div>
            <div className="flex flex-col gap-5">
              <div role="tablist" aria-label="Choose a story" onKeyDown={onKey} className="flex flex-wrap gap-x-5 gap-y-1">
                {items.map((p, i) => (
                  <button
                    key={p.id ?? i}
                    ref={(el) => {
                      tabs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`${uid}-tab-${i}`}
                    aria-selected={i === at}
                    aria-controls={`${uid}-panel`}
                    tabIndex={i === at ? 0 : -1}
                    onClick={() => go(i)}
                    className={cn("cursor-pointer rounded-md py-1 text-[15px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", focusRing, i === at ? "font-semibold text-foreground" : "text-foreground/70 hover:text-foreground")}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <button type="button" aria-label="Previous story" onClick={() => go(carouselStep(at, n, "prev"), "prev")} className={cn(round, focusRing)}>
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M10 3.5 5.5 8 10 12.5" />
                  </svg>
                </button>
                <button type="button" aria-label="Next story" onClick={() => go(carouselStep(at, n, "next"), "next")} className={cn(round, focusRing)}>
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 3.5 10.5 8 6 12.5" />
                  </svg>
                </button>
                <div className="flex flex-1 items-center gap-1.5" role="presentation">
                  {items.map((p, i) => (
                    <span key={p.id ?? i} aria-hidden="true" className="h-0.5 flex-1 overflow-hidden rounded-full bg-foreground/15">
                      <span className={cn("block h-full w-full origin-left bg-foreground transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", i <= at ? "scale-x-100" : "scale-x-0")} />
                    </span>
                  ))}
                </div>
                <span className="text-[13px] tabular-nums text-muted-foreground">
                  {at + 1} / {n}
                </span>
                {interval > 0 && (
                  <button type="button" aria-pressed={paused} aria-label={paused ? "Play stories" : "Pause stories"} onClick={() => setPaused((p) => !p)} className={cn("grid size-9 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
                    <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
                      {paused ? <path d="M5 3.5v9l7.5-4.5z" /> : <><rect x="4" y="3" width="2.6" height="10" rx=".8" /><rect x="9.4" y="3" width="2.6" height="10" rx=".8" /></>}
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        <style>{KEYFRAMES}</style>
      </div>
    </TestimonialsSection>
  );
}

export default TestimonialsStage;

"use client";
/** @registry name="testimonials-faces" type="block" title="Testimonials Faces" description="One quote above a row of faces: picking a face brings its quote in with a soft cross-fade, and a thin ring around the active face times autoplay. Tabs with arrow keys, pause on hover, focus and off screen, a polite live region. Builds on testimonials." */

/**
 * One quote above a row of faces. Picking a face brings its quote in with a soft cross-fade. With `interval` > 0 a
 * thin ring around the active face fills over that time and the next quote follows when it closes; it stops on
 * hover, keyboard focus, off screen and with the Pause button. The faces are tabs (arrow keys, Home, End). The
 * quote area is sized for the longest quote. Reduced motion swaps without a fade and runs no ring.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { initials } from "@/components/ui/some-uiux/avatar";
import { carouselKey, carouselStep, wrapIndex } from "@/components/ui/some-uiux/blocks/marketing/marketing-2b-utils";
import { TestimonialsSection, type Testimonial, type TestimonialsSectionProps } from "@/components/ui/some-uiux/blocks/marketing/testimonials";
import { useAutoplay } from "./testimonials-autoplay";

export interface TestimonialsFacesProps extends TestimonialsSectionProps {
  items: Testimonial[];
  /** ms per quote; 0 keeps it manual. Default 6000. */
  interval?: number;
}

const CSS = `
@keyframes su-fc-in{from{opacity:0;filter:blur(4px)}to{opacity:1;filter:none}}
@keyframes su-fc-out{from{opacity:1;filter:none}to{opacity:0;filter:blur(4px)}}
@keyframes su-fc-ring{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
[data-sufc="in"]{animation:su-fc-in var(--su-dur-slow,280ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)) both}
[data-sufc="out"]{animation:su-fc-out var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)) both;pointer-events:none}
@media (prefers-reduced-motion:reduce){[data-sufc="in"]{animation:none}[data-sufc="out"]{display:none}}
`;

function Quote({ t, phase }: { t: Testimonial; phase?: "in" | "out" }) {
  return (
    <figure data-sufc={phase} aria-hidden={phase === "out" || undefined} className="col-start-1 row-start-1 flex flex-col items-center gap-5 text-center">
      <blockquote className="text-pretty text-[20px] leading-snug font-medium @[640px]:text-[26px]">
        <p>“{t.quote}”</p>
      </blockquote>
      <figcaption className="text-[14px]">
        <span className="font-medium">{t.name}</span>
        {[t.role, t.company].filter(Boolean).length > 0 && <span className="text-muted-foreground"> · {[t.role, t.company].filter(Boolean).join(", ")}</span>}
      </figcaption>
    </figure>
  );
}

export function TestimonialsFaces({ items, interval = 6000, ...section }: TestimonialsFacesProps) {
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const uid = useId();
  const n = items.length;
  const [view, setView] = useState<{ at: number; from: number | null }>({ at: 0, from: null });
  const [paused, setPaused] = useState(false);
  const at = wrapIndex(view.at, n);
  const running = useAutoplay(root, { interval, count: n, paused });

  const go = (i: number) => setView((v) => (wrapIndex(i, n) === wrapIndex(v.at, n) ? v : { at: wrapIndex(i, n), from: wrapIndex(v.at, n) }));
  // The cross-fade's outgoing quote goes away once its animation has run.
  useEffect(() => {
    if (view.from === null) return;
    const t = setTimeout(() => setView((v) => ({ ...v, from: null })), 200);
    return () => clearTimeout(t);
  }, [view]);

  const t = items[at];
  if (!t) return <TestimonialsSection {...section} layout="faces" />;
  const out = view.from !== null ? items[view.from] : undefined;
  const onKey = (e: KeyboardEvent) => {
    const k = carouselKey(e.key);
    if (!k) return;
    e.preventDefault();
    const next = carouselStep(at, n, k);
    go(next);
    tabs.current[next]?.focus();
  };
  const label = typeof section.title === "string" ? section.title : "Customer quotes";

  return (
    <TestimonialsSection {...section} layout="faces">
      <div ref={root} role="region" aria-roledescription="carousel" aria-label={label} data-autoplay={interval > 0 ? (running ? "running" : "paused") : "off"} className="@container mx-auto flex w-full max-w-3xl flex-col items-center gap-9">
        <style>{CSS}</style>
        <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${at}`} aria-live={running ? "off" : "polite"} aria-atomic="true" className="grid w-full">
          {items.map((p, i) => (
            <div key={p.id ?? i} aria-hidden="true" className="invisible col-start-1 row-start-1 select-none">
              <Quote t={p} />
            </div>
          ))}
          {out && <Quote key={`out-${view.from}`} t={out} phase="out" />}
          <Quote key={`in-${at}`} t={t} phase={out ? "in" : undefined} />
        </div>
        <div className="flex flex-col items-center gap-4">
          <div role="tablist" aria-label="Choose a quote" onKeyDown={onKey} className="flex flex-wrap justify-center gap-2 px-1 pt-2 @[480px]:gap-3">
            {items.map((p, i) => {
              const active = i === at;
              return (
                <button
                  key={p.id ?? i}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${uid}-tab-${i}`}
                  aria-selected={active}
                  aria-controls={`${uid}-panel`}
                  aria-label={[p.name, [p.role, p.company].filter(Boolean).join(", ")].filter(Boolean).join(", ")}
                  tabIndex={active ? 0 : -1}
                  onClick={() => go(i)}
                  className={cn("relative grid size-11 cursor-pointer place-items-center rounded-full transition-[translate,scale,opacity,filter] duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none @[480px]:size-12 @[640px]:size-14", focusRing, active ? "-translate-y-1 scale-[1.08] opacity-100" : "opacity-75 grayscale hover:opacity-100 hover:grayscale-0")}
                >
                  <span aria-hidden="true" className="grid size-[calc(100%-8px)] place-items-center overflow-hidden rounded-full bg-muted text-[13px] font-semibold text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_18%,transparent)]">
                    {p.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL
                      <img src={p.avatar} alt="" width={56} height={56} loading="lazy" decoding="async" className="size-full object-cover object-[50%_22%]" />
                    ) : (
                      initials(p.name)
                    )}
                  </span>
                  {active && (
                    <svg aria-hidden="true" viewBox="0 0 48 48" className="pointer-events-none absolute inset-0 size-full -rotate-90">
                      <circle cx="24" cy="24" r="23" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-foreground/12" />
                      <circle
                        key={`ring-${at}`}
                        data-face-ring=""
                        cx="24"
                        cy="24"
                        r="23"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        pathLength={1}
                        strokeDasharray={1}
                        strokeDashoffset={interval > 0 ? undefined : 0}
                        className="text-foreground"
                        style={interval > 0 ? { animation: `su-fc-ring ${interval}ms linear both`, animationPlayState: running ? "running" : "paused" } : undefined}
                        onAnimationEnd={() => go(at + 1)}
                      />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
          {interval > 0 && (
            <button type="button" aria-pressed={paused} aria-label={paused ? "Play quotes" : "Pause quotes"} onClick={() => setPaused((p) => !p)} className={cn("inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[12.5px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}>
              <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
                {paused ? <path d="M5 3.5v9l7.5-4.5z" /> : <><rect x="4" y="3" width="2.6" height="10" rx=".8" /><rect x="9.4" y="3" width="2.6" height="10" rx=".8" /></>}
              </svg>
              {paused ? "Play" : "Pause"}
            </button>
          )}
        </div>
      </div>
    </TestimonialsSection>
  );
}

export default TestimonialsFaces;

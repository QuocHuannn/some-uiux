"use client";

/**
 * A title that stays pinned while the page scrolls, as a product window peeks under it, then rises to full size
 * while the title fades, lifts and shrinks. Progress is read from the section's own window (so it works in a
 * preview frame as well as the top page) and written once per frame to one CSS variable: scrolling renders no
 * React and moves only transform and opacity. Falls back to a plain stack under reduced motion, on short screens
 * and before JavaScript.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { ActionButton } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import type { MarketingAction } from "@/components/ui/some-uiux/blocks/marketing/marketing-utils";

export interface ScrollOverHeroProps {
  /** A short line above the title, in the accent colour. */
  eyebrow?: ReactNode;
  /** The heading (an h1). It is the part that fades and lifts. */
  title: ReactNode;
  description?: ReactNode;
  /** Buttons under the lead; the first is primary. */
  actions?: MarketingAction[];
  /** What rises over the title: an image, a video or live content. */
  media?: ReactNode;
  /** Breadcrumb in the window bar, e.g. ["Relaybox", "Agent team"]. */
  windowTitle?: string[];
  /** Extra scroll while the stage is pinned, in viewport heights. */
  scrollLength?: number;
  /** Accent for the eyebrow and the glow. */
  accent?: string;
  className?: string;
}

const CSS = `
.su-soh[data-live]{height:calc(var(--soh-vh,100svh)*(1 + var(--soh-len,1)))}
.su-soh[data-live] .su-soh-stage{position:sticky;top:0;height:var(--soh-vh,100svh);overflow:hidden}
.su-soh-glow{pointer-events:none;position:absolute;inset:auto -10% -25% -10%;height:70%;
  background:radial-gradient(60% 60% at 50% 60%,color-mix(in srgb,var(--su-accent,#6366f1) 20%,transparent),transparent 70%)}
.dark .su-soh-glow{background:radial-gradient(60% 60% at 50% 60%,color-mix(in srgb,var(--su-accent,#6366f1) 16%,transparent),transparent 70%)}
.su-soh[data-live] .su-soh-title{position:absolute;inset:0 0 auto 0;will-change:transform,opacity;transform-origin:50% 0;
  --t:clamp(0, var(--soh-p,0) / 0.35, 1);opacity:calc(1 - var(--t));
  transform:translateY(calc(-40px * var(--t))) scale(calc(1 - 0.08 * var(--t)))}
.su-soh[data-live] .su-soh-panel{position:absolute;inset:48px 0 0 0;will-change:transform;transform-origin:50% 0;
  --t:clamp(0, var(--soh-p,0) / 0.5, 1);
  transform:translateY(calc(var(--soh-from,0px) * (1 - var(--t)))) scale(calc(0.95 + 0.05 * var(--t)))}
.su-soh[data-live] .su-soh-media{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 3rem),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 3rem),transparent)}
`;

export function ScrollOverHero({ eyebrow, title, description, actions, media, windowTitle, scrollLength = 1, accent, className }: ScrollOverHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [from, setFrom] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const titleEl = titleRef.current;
    if (!section || !titleEl) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    // the scroll root: the nearest scrolling ancestor (a preview frame) or the window
    let scroller: HTMLElement | null = section.parentElement;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    const target: HTMLElement | Window = scroller ?? window;
    const viewport = () => (scroller ? scroller.clientHeight : window.innerHeight);
    const top = () => section.getBoundingClientRect().top - (scroller ? scroller.getBoundingClientRect().top : 0);
    let raf = 0;
    const measure = () => {
      const vh = viewport();
      section.style.setProperty("--soh-vh", `${vh}px`);
      const h = titleEl.offsetHeight;
      // the title nearly fills the viewport, or motion is reduced: a plain stack
      setLive(!mq.matches && h < vh * 0.78);
      setFrom(Math.max(0, h - 48));
    };
    const write = () => {
      raf = 0;
      const vh = viewport();
      const p = Math.min(1, Math.max(0, -top() / Math.max(1, section.offsetHeight - vh)));
      section.style.setProperty("--soh-p", p.toFixed(4));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(write);
    };
    const remeasure = () => {
      measure();
      on();
    };
    measure();
    write();
    const ro = new ResizeObserver(remeasure);
    ro.observe(titleEl);
    if (scroller) ro.observe(scroller);
    target.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", remeasure);
    mq.addEventListener("change", remeasure);
    return () => {
      ro.disconnect();
      target.removeEventListener("scroll", on);
      window.removeEventListener("resize", remeasure);
      mq.removeEventListener("change", remeasure);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [scrollLength]);

  const vars = { "--soh-len": scrollLength, "--soh-from": `${from}px`, ...(accent ? { "--su-accent": accent } : {}) } as CSSProperties;

  return (
    <section ref={sectionRef} data-live={live ? "" : undefined} className={cn("su-soh relative overflow-x-clip", className)} style={vars}>
      <style>{CSS}</style>
      <div className="su-soh-stage">
        <div aria-hidden="true" className="su-soh-glow" />
        <div ref={titleRef} className="su-soh-title px-6 pt-20 pb-12 sm:pt-24">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
            {eyebrow && <p className="text-[14px] font-semibold text-[color:var(--su-accent,var(--color-indigo-600))] dark:text-[color:var(--su-accent,var(--color-indigo-400))]">{eyebrow}</p>}
            <h1 className="font-heading text-balance text-[36px] leading-[1.1] font-semibold tracking-tight sm:text-[56px]">{title}</h1>
            {description && <p className="max-w-xl text-pretty text-[16px] leading-7 text-muted-foreground">{description}</p>}
            {actions && actions.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                {actions.map((a, i) => (
                  <ActionButton
                    key={a.label}
                    action={a}
                    variant={i === 0 ? "primary" : "secondary"}
                    className={i === 0 ? "bg-[color:var(--su-accent,var(--color-indigo-600))] text-white hover:bg-[color:var(--su-accent,var(--color-indigo-600))] hover:opacity-90 dark:bg-[color:var(--su-accent,var(--color-indigo-400))] dark:text-primary-foreground dark:hover:bg-[color:var(--su-accent,var(--color-indigo-400))]" : undefined}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="su-soh-panel mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
          <div className="su-soh-media flex max-h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-[0_40px_90px_-30px_rgb(0_0_0/0.35),0_8px_24px_-12px_rgb(0_0_0/0.2)]">
            <div className="flex h-9 flex-none items-center gap-3 border-b bg-muted/50 px-4">
              <span aria-hidden="true" className="flex gap-1.5">
                <span className="size-2.5 rounded-full bg-foreground/15" />
                <span className="size-2.5 rounded-full bg-foreground/15" />
                <span className="size-2.5 rounded-full bg-foreground/15" />
              </span>
              {windowTitle && windowTitle.length > 0 && <span className="truncate text-[12px] text-muted-foreground">{windowTitle.join("  /  ")}</span>}
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">{media}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

export interface ScaledScreenProps {
  /** A whole app page, laid out at width x height. Shown, not used: no pointer input. */
  children?: ReactNode;
  width?: number;
  height?: number;
  /** A phone layout of the same page, shown at 1x when the box is narrower than compactBelow. */
  compact?: ReactNode;
  compactBelow?: number;
  compactAspect?: string;
}

/** An app page laid out at a fixed size, scaled to the width of its box. */
export function ScaledScreen({ children, width = 1280, height = 800, compact, compactBelow = 640, compactAspect = "9 / 19" }: ScaledScreenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const small = compact !== undefined && w > 0 && w < compactBelow;
  return (
    <div ref={ref} aria-hidden="true" inert className="relative w-full overflow-hidden" style={{ aspectRatio: small ? compactAspect : `${width} / ${height}` }}>
      {small ? (
        <div className="pointer-events-none absolute inset-0">{compact}</div>
      ) : (
        <div className="pointer-events-none absolute top-0 left-0 origin-top-left" style={{ width, height, transform: `scale(${w ? w / width : 1})` }}>
          {children}
        </div>
      )}
    </div>
  );
}

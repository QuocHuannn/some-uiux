"use client";
/**
 * A full-bleed editorial hero: a quiet floating top bar, a display headline, lead copy and pill actions held in the
 * pale upper sky of a landscape artwork, with a soft sky veil that keeps the type legible, a faint film grain, an
 * optional bottom caption over a scrim, and opt-in scroll and pointer parallax. A { light, dark } image pair swaps with
 * the page theme through CSS, so there is no hydration flash.
 */

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface HeroAtmosphericProps {
  /** Landscape artwork: one URL, or a light and dark pair that follows the page theme when tone is "auto". */
  image: string | { light: string; dark: string };
  /** The centred display headline. */
  title: ReactNode;
  /** One or two lines of lead copy, kept to a 46ch measure. */
  subtitle?: ReactNode;
  /** Centred actions under the subtitle: usually a solid pill and a quiet link (see HeroAtmosphericAction). */
  actions?: ReactNode;
  /** A quiet wordmark on the left of the top bar. */
  brand?: ReactNode;
  /** Top-bar links, centred from medium screens up. */
  nav?: { label: string; href: string }[];
  /** A pill button on the right of the top bar. */
  navAction?: ReactNode;
  /** A quiet uppercase line above the headline. */
  eyebrow?: ReactNode;
  /** Ink, frame hairline and sky veil. "auto" follows the page theme. Default "auto". */
  tone?: "auto" | "light" | "dark";
  /** Headline type: an editorial serif (set --su-font-editorial to change it) or a tight display sans. Default "editorial". */
  font?: "editorial" | "sans";
  /** The top-to-middle veil that keeps text legible over any artwork. Default true. */
  skyVeil?: boolean;
  /** A faint inline film grain. Default true. */
  grain?: boolean;
  /** Gentle scroll and pointer drift of the artwork. Still on first render and under reduced motion. Default false. */
  parallax?: boolean;
  /** "card": a rounded poster with a hairline ring. "bleed": edge to edge. Default "card". */
  frame?: "card" | "bleed";
  /** Minimum height classes of the stage. Default "min-h-[580px] sm:min-h-[660px]". */
  minHeight?: string;
  /** The heading element of the title. Default "h1". */
  as?: "h1" | "h2" | "h3";
  /** Describes the artwork. Empty (the default) hides it from assistive tech as decoration. */
  imageAlt?: string;
  /** A caption at the lower edge over a soft scrim. */
  footer?: ReactNode;
  className?: string;
}

/** The tone tokens: sky veil, ink, muted ink, hairline and the solid pill. Scoped by data-su-atmo; auto follows .dark. */
const LIGHT =
  "--su-atmo-sky:248 246 241;--su-atmo-ink:oklch(0.2 0.01 60);--su-atmo-muted:oklch(0.4 0.012 60);--su-atmo-line:rgb(0 0 0/.08);--su-atmo-solid:oklch(0.18 0.005 60);--su-atmo-on-solid:oklch(0.98 0.004 80);--su-atmo-chip:rgb(0 0 0/.07);--su-atmo-chip-hover:rgb(0 0 0/.11)";
const DARK =
  "--su-atmo-sky:10 13 20;--su-atmo-ink:oklch(0.97 0.006 85);--su-atmo-muted:oklch(0.8 0.01 85);--su-atmo-line:rgb(255 255 255/.1);--su-atmo-solid:oklch(0.97 0.006 85);--su-atmo-on-solid:oklch(0.18 0.01 260);--su-atmo-chip:rgb(255 255 255/.1);--su-atmo-chip-hover:rgb(255 255 255/.16)";
const STYLE = `
[data-su-atmo=light],[data-su-atmo=auto]{${LIGHT}}
[data-su-atmo=dark],.dark [data-su-atmo=auto]{${DARK}}
[data-su-atmo] .su-atmo-dark{display:none}
[data-su-atmo=dark] .su-atmo-light,.dark [data-su-atmo=auto] .su-atmo-light{display:none}
[data-su-atmo=dark] .su-atmo-dark,.dark [data-su-atmo=auto] .su-atmo-dark{display:block}
`;

const GRAIN =
  "url(\"data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.4 -.2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")";

const EDITORIAL = 'var(--su-font-editorial, "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif)';

export function HeroAtmospheric({
  image,
  title,
  subtitle,
  actions,
  brand,
  nav,
  navAction,
  eyebrow,
  tone = "auto",
  font = "editorial",
  skyVeil = true,
  grain = true,
  parallax = false,
  frame = "card",
  minHeight = "min-h-[580px] sm:min-h-[660px]",
  as: Heading = "h1",
  imageAlt = "",
  footer,
  className,
}: HeroAtmosphericProps) {
  const root = useRef<HTMLElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const pair = typeof image === "string" ? null : image;

  // Transform-only drift: scroll moves the art a little against the page, the pointer a few px. Nothing moves until
  // the first scroll or pointer move, and never under reduced motion.
  useEffect(() => {
    const el = root.current;
    const layer = art.current;
    if (!parallax || !el || !layer || prefersReducedMotion()) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    let sy = 0;
    const apply = () => {
      raf = 0;
      layer.style.transform = `translate3d(${px.toFixed(2)}px, ${(sy + py).toFixed(2)}px, 0) scale(1.06)`;
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    // The nearest scrolling ancestor, so it also drifts inside a scrolling preview.
    let scroller: HTMLElement | Window = window;
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowY;
      if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) {
        scroller = p;
        break;
      }
    }
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      const view = scroller === window ? window.innerHeight : (scroller as HTMLElement).getBoundingClientRect().height;
      const top = scroller === window ? 0 : (scroller as HTMLElement).getBoundingClientRect().top;
      const off = r.top - top + r.height / 2 - view / 2;
      sy = Math.max(-1, Math.min(1, off / view)) * -(r.height * 0.025);
      queue();
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width - 0.5) * -10;
      py = ((e.clientY - r.top) / r.height - 0.5) * -6;
      queue();
    };
    const onLeave = () => {
      px = 0;
      py = 0;
      queue();
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      scroller.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      layer.style.transform = "";
    };
  }, [parallax]);

  const decorative = !imageAlt;
  const img = (src: string, cls?: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={decorative ? "" : imageAlt} draggable={false} className={cn("absolute inset-0 size-full object-cover object-[50%_100%] select-none", cls)} />
  );

  return (
    <section
      ref={root}
      data-su-atmo={tone}
      className={cn(
        "relative isolate flex flex-col overflow-hidden bg-[rgb(var(--su-atmo-sky))] text-[var(--su-atmo-ink)] @container",
        frame === "card" && "rounded-[28px] shadow-[0_0_0_1px_var(--su-atmo-line),0_24px_48px_-28px_rgb(0_0_0/.35)]",
        minHeight,
        className,
      )}
    >
      <style>{STYLE}</style>
      <div aria-hidden={decorative || undefined} className="absolute inset-0 -z-10 overflow-hidden">
        <div ref={art} className={cn("absolute inset-0", parallax && "scale-[1.06] will-change-transform")}>
          {pair ? (
            <>
              {img(pair.light, "su-atmo-light")}
              {img(pair.dark, "su-atmo-dark")}
            </>
          ) : (
            img(image as string)
          )}
        </div>
        {skyVeil && (
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to bottom, rgb(var(--su-atmo-sky)) 0%, rgb(var(--su-atmo-sky)/.94) 16%, rgb(var(--su-atmo-sky)/.78) 34%, rgb(var(--su-atmo-sky)/.42) 52%, rgb(var(--su-atmo-sky)/.12) 66%, rgb(var(--su-atmo-sky)/0) 76%)",
            }}
          />
        )}
        {grain && <div className="absolute inset-0 opacity-[0.05] mix-blend-multiply dark:mix-blend-screen" style={{ backgroundImage: GRAIN, backgroundSize: "160px 160px" }} />}
        {footer && <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/40 to-transparent" />}
      </div>

      {(brand || nav?.length || navAction) && (
        <header className="relative grid grid-cols-[1fr_auto] items-center gap-4 px-6 pt-6 sm:px-8 sm:pt-7 @[600px]:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-w-0 items-center gap-2 text-[15px] font-semibold tracking-tight">{brand}</div>
          {nav?.length ? (
            <nav aria-label="Primary" className="hidden @[600px]:block">
              <ul className="flex items-center gap-1">
                {nav.map((l) => (
                  <li key={l.href + l.label}>
                    <a
                      href={l.href}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-[14px] text-[var(--su-atmo-muted)] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-[var(--su-atmo-ink)]",
                        focusRing,
                      )}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : (
            <span className="hidden @[600px]:block" />
          )}
          <div className="flex justify-end">{navAction}</div>
        </header>
      )}

      <div className="relative mx-auto flex w-full max-w-[720px] flex-col items-center px-6 pt-12 pb-40 text-center sm:pt-[52px]">
        {eyebrow && <p className="mb-4 text-[12.5px] font-medium tracking-[0.16em] text-[var(--su-atmo-muted)] uppercase">{eyebrow}</p>}
        <Heading
          className={cn(
            "text-balance text-[var(--su-atmo-ink)]",
            font === "editorial" ? "text-[clamp(2.4rem,7.2cqw+0.6rem,4.4rem)] leading-[1.06] font-normal tracking-[-0.018em]" : "text-[clamp(2.2rem,6.4cqw+0.5rem,4rem)] leading-[1.04] font-semibold tracking-[-0.04em]",
          )}
          style={font === "editorial" ? ({ fontFamily: EDITORIAL } as CSSProperties) : undefined}
        >
          {title}
        </Heading>
        {subtitle && <p className="mt-5 max-w-[46ch] text-pretty text-[clamp(15px,1.4cqw+9px,17.5px)] leading-[1.6] text-[var(--su-atmo-muted)]">{subtitle}</p>}
        {actions && <div className="mt-9 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">{actions}</div>}
      </div>

      {footer && <div className="relative mt-auto px-6 pb-6 text-center text-[13px] text-white/90 [text-shadow:0_1px_8px_rgb(0_0_0/.35)]">{footer}</div>}
    </section>
  );
}

export interface HeroAtmosphericActionProps {
  href: string;
  children: ReactNode;
  /** "solid": the high-contrast pill. "quiet": a soft link. "chip": the small top-bar pill. Default "solid". */
  variant?: "solid" | "quiet" | "chip";
  className?: string;
}

/** A link styled for the hero's tone: the solid pill, the quiet link or the top-bar chip. */
export function HeroAtmosphericAction({ href, children, variant = "solid", className }: HeroAtmosphericActionProps) {
  return (
    <a
      href={href}
      className={cn(
        "inline-flex items-center justify-center rounded-full whitespace-nowrap transition-[background-color,color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out)",
        variant === "solid" && "h-11 bg-[var(--su-atmo-solid)] px-6 text-[15px] font-medium text-[var(--su-atmo-on-solid)] hover:opacity-90",
        variant === "quiet" && "h-11 px-3 text-[15px] font-medium text-[var(--su-atmo-ink)]/85 hover:text-[var(--su-atmo-ink)]",
        variant === "chip" && "h-9 bg-[var(--su-atmo-chip)] px-4 text-[13.5px] font-medium text-[var(--su-atmo-ink)] hover:bg-[var(--su-atmo-chip-hover)]",
        focusRing,
        className,
      )}
    >
      {children}
    </a>
  );
}

export default HeroAtmospheric;

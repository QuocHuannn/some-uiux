"use client";
/** @registry name="hero-product" type="block" title="Hero Product" description="Hero with a framed product shot and a glow that tilts flat as you scroll. Builds on hero." */

/**
 * Hero with a product shot: centred copy, then a framed window (image, video or a live component) that starts
 * tilted back and settles flat as it scrolls into view, with an optional glow behind it. The bottom edge fades
 * out so the shot reads as larger than the screen. The tilt is a transform driven by scroll position; reduced
 * motion shows it flat.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Actions, Backdrop, CommandChip, Eyebrow, Lead, Proof, Title, type HeroCopy } from "@/components/ui/some-uiux/blocks/marketing/hero";
import { MediaFrame, type MediaFrameProps } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import { scrollProgress, tiltFor } from "@/components/ui/some-uiux/blocks/marketing/marketing-utils";

export interface HeroProductProps extends Omit<HeroCopy, "facts"> {
  /** The product shot: image or video props for a MediaFrame, or any node (a live component) to put in the window. */
  media: MediaFrameProps | ReactNode;
  /** Aspect of the shot, as a CSS aspect-ratio. Default "16/9". */
  mediaAspect?: string;
  /** Window chrome (three dots) above the shot. Default true. */
  chrome?: boolean;
  /** Starting tilt in degrees; the shot is flat once it has scrolled up. Default 14. 0 keeps it flat. */
  tilt?: number;
  /** A soft accent glow behind the shot that fades as the shot settles. Default false. */
  glow?: boolean;
  /** Opt-in: behind everything, one of our Backgrounds sized to fill. */
  background?: ReactNode;
  /** Called after the install command is copied. */
  onCommandCopy?: () => void;
  className?: string;
}

const isFrame = (m: unknown): m is MediaFrameProps => !!m && typeof m === "object" && !("$$typeof" in (m as object)) && ("src" in (m as object) || "video" in (m as object) || "children" in (m as object));

export function HeroProduct({ eyebrow, title, as, rotate, rotateAuto, lead, primary, secondary, proof, command, media, mediaAspect = "16/9", chrome = true, tilt = 14, glow = false, background, onCommandCopy, className }: HeroProductProps) {
  const stage = useRef<HTMLDivElement>(null);
  const shot = useRef<HTMLDivElement>(null);
  const halo = useRef<HTMLDivElement>(null);

  // One passive scroll listener, one rAF per frame: writes the transform straight to the element, no re-render.
  useEffect(() => {
    const el = stage.current;
    const box = shot.current;
    if (!el || !box || tilt <= 0) return;
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.style.transform = "rotateX(0deg)";
      return;
    }
    let raf = 0;
    const write = () => {
      raf = 0;
      const p = scrollProgress(el.getBoundingClientRect().top, window.innerHeight);
      box.style.transform = `rotateX(${tiltFor(p, tilt)}deg)`;
      if (halo.current) halo.current.style.opacity = String(0.9 - 0.5 * p);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(write);
    };
    write();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [tilt]);

  return (
    <section data-slot="hero" data-variant="product" className={cn("relative isolate overflow-hidden", className)}>
      <Backdrop>{background}</Backdrop>
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 pt-16 text-center sm:px-6 sm:pt-24">
        {eyebrow && <Eyebrow eyebrow={eyebrow} />}
        <Title title={title} rotate={rotate} rotateAuto={rotateAuto} as={as} className="max-w-4xl text-[48px] leading-[1.04] sm:text-[56px] lg:text-[64px]" />
        <Lead balance>{lead}</Lead>
        <div className="mt-2 flex w-full min-w-0 flex-col items-center gap-6">
          {proof ? (
            <div className="flex flex-col items-center gap-3">
              <Actions primary={primary} secondary={secondary} center />
              <Proof proof={proof} center />
            </div>
          ) : (
            <Actions primary={primary} secondary={secondary} center />
          )}
          {command && <CommandChip command={command} onCopy={onCommandCopy} />}
        </div>
      </div>
      <div ref={stage} className="relative mx-auto mt-12 max-w-6xl px-4 sm:mt-16 sm:px-6 [perspective:1600px]">
        {glow && <div ref={halo} aria-hidden="true" className="pointer-events-none absolute inset-x-[10%] -top-10 -z-10 h-2/3 rounded-full bg-[color:var(--su-accent,var(--primary))] opacity-90 blur-3xl [mask-image:radial-gradient(closest-side,rgb(0_0_0/0.22),transparent)]" />}
        <div ref={shot} className="relative [transform-origin:50%_0%] will-change-transform">
          {isFrame(media) ? (
            <MediaFrame aspect={mediaAspect} chrome={chrome} {...media} className={cn("rounded-b-none border-b-0 [mask-image:linear-gradient(to_bottom,#000_72%,transparent)]", media.className)} />
          ) : (
            <MediaFrame aspect={mediaAspect} chrome={chrome} className="rounded-b-none border-b-0 [mask-image:linear-gradient(to_bottom,#000_72%,transparent)]">
              {media}
            </MediaFrame>
          )}
        </div>
      </div>
    </section>
  );
}

export default HeroProduct;

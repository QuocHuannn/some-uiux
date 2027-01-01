"use client";

/**
 * Glass Card: a photo card for one featured person, place or product, with a glass panel along its foot. Under a mouse
 * the card leans a few degrees toward the pointer and the panel's rim catches a highlight where the pointer is; a press
 * on the header (or anywhere on the photo) grows the panel upward into a detail sheet.
 *
 * Pointer tracking drives four springs that write CSS variables, so nothing renders per frame. The panel is
 * GlassSurface (solid for reduced transparency); the detail region unfolds with the kit's Fold and is unmounted when
 * closed, so hidden buttons are never focusable.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MOTION, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { GlassSurface } from "@/components/ui/some-uiux/glass-surface/glass-surface";

export interface GlassCardProps {
  /** The photo behind the glass. */
  image: string;
  /** Alt text for the photo; an empty string when it is decorative. */
  imageAlt: string;
  /** The main line of the panel: a name, a place, a product. */
  title: string;
  /** A second line under the title. */
  subtitle?: ReactNode;
  /** A small element at the end of the header: a price, a rating, a status. */
  aside?: ReactNode;
  /** Detail content shown when the card is open. Buttons inside work and do not toggle the card. */
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Largest lean in degrees; 0 turns it off. Default 6. */
  tilt?: number;
  /** On the card. Set its width here; it keeps a 4:5 ratio. */
  className?: string;
  style?: CSSProperties;
}

/** A soft spring for the lean and the highlight: eases in and settles without a wobble. */
const LEAN = { stiffness: 170, damping: 24, rest: 0.002 };

export function GlassCard({ image, imageAlt, title, subtitle, aside, children, open: openProp, defaultOpen = false, onOpenChange, tilt = 6, className, style }: GlassCardProps) {
  const id = useId().replace(/:/g, "");
  const [own, setOwn] = useState(defaultOpen);
  const open = (openProp ?? own) && !!children;
  const card = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLButtonElement>(null);
  const springs = useRef<{ rx: SpringHandle; ry: SpringHandle; gx: SpringHandle; gy: SpringHandle; glow: SpringHandle } | null>(null);
  const tiltRef = useRef(tilt);
  useLayoutEffect(() => {
    tiltRef.current = tilt;
  });

  useEffect(() => {
    const el = card.current;
    if (!el) return;
    const write = (name: string, unit: string) => (v: number) => el.style.setProperty(name, `${v}${unit}`);
    const make = (initial: number, name: string, unit: string) => createSpring(initial, { config: LEAN, onUpdate: write(name, unit) });
    const s = { rx: make(0, "--su-gc-rx", "deg"), ry: make(0, "--su-gc-ry", "deg"), gx: make(50, "--su-gc-gx", "%"), gy: make(0, "--su-gc-gy", "%"), glow: make(0, "--su-gc-glow", "") };
    springs.current = s;
    return () => Object.values(s).forEach((h) => h.stop());
  }, []);

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = springs.current;
    const el = card.current;
    if (!s || !el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    const max = prefersReducedMotion() ? 0 : tiltRef.current;
    s.ry.set((px - 0.5) * 2 * max);
    s.rx.set(-(py - 0.5) * 2 * max);
    s.gx.set(px * 100);
    s.gy.set(py * 100);
    s.glow.set(1);
  };
  const onPointerLeave = () => {
    const s = springs.current;
    if (!s) return;
    s.rx.set(0);
    s.ry.set(0);
    s.glow.set(0);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape" || !open) return;
    e.stopPropagation();
    setOpen(false);
    header.current?.focus();
  };

  const headerBody = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] leading-5 font-semibold tracking-tight text-foreground">{title}</span>
        {subtitle && <span className="block truncate text-[13px] leading-5 text-foreground/75">{subtitle}</span>}
      </span>
      {aside && <span className="flex flex-none items-center gap-1 text-[13.5px] font-medium text-foreground">{aside}</span>}
    </>
  );

  return (
    <div data-slot="glass-card" className={cn("w-full [perspective:1000px]", className)} style={style}>
      <div
        ref={card}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onKeyDown={onKeyDown}
        data-su-open={open ? "" : undefined}
        style={{ transform: "rotateX(var(--su-gc-rx, 0deg)) rotateY(var(--su-gc-ry, 0deg))" }}
        className={cn(
          "group/gc relative isolate aspect-[4/5] w-full overflow-hidden rounded-[28px] bg-muted [transform-style:flat]",
          "shadow-[0_2px_6px_color-mix(in_oklab,black_10%,transparent),0_24px_48px_-20px_color-mix(in_oklab,black_40%,transparent)]",
        )}
      >
        {/* The photo: a press on it is a pointer shortcut for the header button. */}
        <div aria-hidden={imageAlt ? undefined : true} onClick={children ? () => setOpen(!open) : undefined} className={cn("absolute inset-0 -z-10", children && "cursor-pointer")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={imageAlt}
            draggable={false}
            className="size-full object-cover transition-transform duration-(--su-dur-travel) ease-(--su-ease-out) group-data-[su-open]/gc:scale-[1.06] motion-reduce:transition-none"
          />
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(to_top,color-mix(in_oklab,black_45%,transparent),transparent)] opacity-40 transition-opacity duration-(--su-dur-slow) group-data-[su-open]/gc:opacity-100"
          />
        </div>

        <GlassSurface material="regular" elevation="md" className="absolute inset-x-3 bottom-3 max-h-[calc(100%-24px)] overflow-y-auto overscroll-contain rounded-[20px]">
          {/* The rim highlight: a gradient under the pointer, masked to the 1px edge. Not on paper: a PDF does not hold the mask. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-px rounded-[21px] p-px [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)] forced-colors:hidden print:hidden"
            style={{
              background: "radial-gradient(160px circle at var(--su-gc-gx, 50%) calc(var(--su-gc-gy, 0%) * 3 - 160%), color-mix(in oklab, white 95%, transparent), transparent 70%)",
              opacity: "var(--su-gc-glow, 0)",
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[20px] forced-colors:hidden"
            style={{
              background: "radial-gradient(220px circle at var(--su-gc-gx, 50%) 0%, color-mix(in oklab, white 22%, transparent), transparent 70%)",
              opacity: "calc(var(--su-gc-glow, 0) * 0.8)",
            }}
          />
          {children ? (
            <button
              ref={header}
              type="button"
              aria-expanded={open}
              aria-controls={open ? `${id}-detail` : undefined}
              onClick={() => setOpen(!open)}
              className="relative flex w-full cursor-pointer items-center gap-3 rounded-[20px] px-4 py-3 text-left outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            >
              {headerBody}
            </button>
          ) : (
            <div className="relative flex w-full items-center gap-3 px-4 py-3">{headerBody}</div>
          )}
          {children && (
            <Fold open={open} ms={MOTION.glide}>
              <div
                id={`${id}-detail`}
                role="region"
                aria-label={`${title} details`}
                className="relative px-4 pb-4 text-[13.5px] leading-[1.5] text-foreground motion-safe:animate-[su-glass-card-in_var(--su-dur-slow)_var(--su-ease-out)_80ms_backwards]"
              >
                {children}
              </div>
            </Fold>
          )}
        </GlassSurface>
      </div>
    </div>
  );
}

export default GlassCard;

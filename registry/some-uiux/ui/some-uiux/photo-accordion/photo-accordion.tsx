"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="photo-accordion" type="ui" title="Photo Accordion" description="A row of tall photos cut to strips, where the chosen one opens to its full width with a caption and a link. Point, press, Tab or use the arrow keys. Photos are uncovered, never stretched or rescaled, the block keeps its size, and in a narrow column the strips stack." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/hover-expand at dae24ee.
   Rewritten for some-uiux: the picture keeps its size and is uncovered around a focus point, captions can hold a link,
   opening waits for the pointer to settle, and narrow containers stack the strips. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface AccordionPhoto {
  id: string;
  src: string;
  /** What the photo shows. */
  alt: string;
  /** On the strip while it is closed, and the heading of the caption when it is open. */
  title: string;
  /** A sentence or two under the title. */
  text?: ReactNode;
  /** A link or a button at the end of the caption. */
  action?: ReactNode;
  /** The point the strip keeps while it is closed, in percent from the left and the top. Default [50, 50]. */
  focus?: readonly [number, number];
}

export interface PhotoAccordionProps {
  /** Three to seven photos work best. */
  photos: readonly AccordionPhoto[];
  /** Names the set for screen readers. */
  label: string;
  /** The open photo. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** A mouse resting on a strip opens it. Off, it takes a press. Default true. */
  openOnHover?: boolean;
  /** How many strips wide the open photo is, side by side. Default 6. */
  spread?: number;
  /** Heading level of the titles. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Set the heights with `[--su-pa-h:28rem]` (side by side) and `[--su-pa-open:20rem]` (stacked). */
  className?: string;
}

/** A mouse only passing over the strips opens none of them. */
const REST = 90;
const MOVE = "duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none";

export function PhotoAccordion({ photos, label, value, defaultValue, onValueChange, openOnHover = true, spread = 6, headingLevel = 3, className }: PhotoAccordionProps) {
  const base = useId();
  const [own, setOwn] = useState(defaultValue);
  const at = Math.max(0, photos.findIndex((p) => p.id === (value ?? own)));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Focus in a caption that has just closed goes on to the strip that opened, instead of getting lost.
  useLayoutEffect(() => {
    const strip = buttons.current[at];
    const closed = document.activeElement?.closest("[inert]");
    if (strip && closed && strip.closest("[data-slot=photo-accordion]")?.contains(closed)) strip.focus({ preventScroll: true });
  }, [at]);
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";

  const open = (i: number) => {
    window.clearTimeout(timer.current);
    const next = photos[i];
    if (!next || i === at) return;
    if (value === undefined) setOwn(next.id);
    onValueChange?.(next.id);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const side = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const step = { ArrowRight: side, ArrowLeft: -side, ArrowDown: 1, ArrowUp: -1 }[e.key];
    const to = e.key === "Home" ? 0 : e.key === "End" ? photos.length - 1 : step ? i + step : null;
    if (to === null) return;
    e.preventDefault();
    const next = Math.min(photos.length - 1, Math.max(0, to));
    buttons.current[next]?.focus();
    open(next);
  };

  const n = photos.length;
  return (
    <div role="group" aria-label={label} data-slot="photo-accordion" className={cn("@container w-full", className)}>
      <div
        style={{ "--su-pa-more": n - 1, "--su-pa-spread": spread } as CSSProperties}
        className={cn(
          "flex w-full flex-col gap-(--su-pa-gap) [--su-pa-gap:6px] [--su-pa-size:var(--su-pa-open,19rem)]",
          // Stacked: one open photo and a 56px strip for each of the others, whichever is open.
          "h-[calc(var(--su-pa-size)+var(--su-pa-more)*(3.5rem+var(--su-pa-gap)))]",
          "@xl:h-(--su-pa-tall) @xl:flex-row @xl:[--su-pa-gap:8px] @xl:[--su-pa-tall:var(--su-pa-h,26rem)]",
          "@xl:[--su-pa-size:calc((100cqw-var(--su-pa-more)*var(--su-pa-gap))*var(--su-pa-spread)/(var(--su-pa-spread)+var(--su-pa-more)))]",
        )}
      >
        {photos.map((p, i) => {
          const isOpen = i === at;
          const captionId = `${base}-${i}`;
          return (
            <div
              key={p.id}
              data-open={isOpen || undefined}
              onPointerEnter={(e) => {
                if (!openOnHover || e.pointerType !== "mouse") return;
                window.clearTimeout(timer.current);
                const set = e.currentTarget.parentElement;
                timer.current = window.setTimeout(() => {
                  // Somebody is in a caption with the keyboard: a mouse left lying there does not close it.
                  if (!set?.querySelector(":focus-visible:not([data-strip])")) open(i);
                }, REST);
              }}
              onPointerLeave={() => window.clearTimeout(timer.current)}
              style={{ "--su-pa-x": (p.focus?.[0] ?? 50) / 100, "--su-pa-y": (p.focus?.[1] ?? 50) / 100 } as CSSProperties}
              className={cn(
                "group/strip relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-xl bg-muted transition-[flex-grow] contain-strict has-[[data-strip]:focus-visible]:z-10 has-[[data-strip]:focus-visible]:overflow-visible has-[[data-strip]:focus-visible]:contain-none",
                MOVE,
                isOpen ? "grow-[calc(var(--su-pa-size)/3.5rem)] @xl:grow-(--su-pa-spread)" : "grow",
              )}
            >
              <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
                {/* As big as the open photo from the start, slid so the focus point sits in the strip: opening only uncovers it. */}
                <img
                  src={p.src}
                  alt={p.alt}
                  draggable={false}
                  className={cn(
                    "absolute top-[clamp(100%-var(--su-pa-size),50%-var(--su-pa-y)*var(--su-pa-size),0px)] left-0 h-(--su-pa-size) w-full max-w-none object-cover select-none",
                    "@xl:top-0 @xl:left-[clamp(100%-var(--su-pa-size),50%-var(--su-pa-x)*var(--su-pa-size),0px)] @xl:h-full @xl:w-(--su-pa-size)",
                  )}
                  style={{ objectPosition: `${p.focus?.[0] ?? 50}% ${p.focus?.[1] ?? 50}%` }}
                />
                <span aria-hidden="true" className={cn("absolute inset-0 bg-black/40 transition-opacity", MOVE, isOpen ? "opacity-0" : "opacity-100 group-hover/strip:opacity-60")} />
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-black/85 via-black/45 to-transparent" />
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-0 flex items-center px-4 text-[14px] font-medium text-white transition-opacity duration-(--su-dur) motion-reduce:transition-none @xl:items-end @xl:justify-center @xl:px-0 @xl:py-4",
                    isOpen ? "opacity-0" : "opacity-100 delay-100",
                  )}
                >
                  <span className="truncate @xl:max-h-full @xl:rotate-180 @xl:[writing-mode:vertical-rl]">{p.title}</span>
                </span>
              </div>
              <button
                ref={(el) => void (buttons.current[i] = el)}
                type="button"
                data-strip=""
                aria-label={p.title}
                aria-expanded={isOpen}
                aria-controls={captionId}
                onClick={() => open(i)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && open(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cn("absolute inset-0 rounded-[inherit]", isOpen ? "cursor-default" : "cursor-pointer", focusRing)}
              />
              <div
                id={captionId}
                inert={!isOpen}
                className={cn(
                  // As wide as the open photo from the start, so its lines never rewrap on the way. Its own shade grows with it.
                  "pointer-events-none absolute bottom-0 left-0 w-full bg-linear-to-t from-black/50 via-black/45 via-75% to-transparent p-4 pt-14 text-white transition-[opacity,translate] motion-reduce:transition-none @xl:w-(--su-pa-size) @xl:p-5 @xl:pt-14",
                  isOpen ? "translate-y-0 opacity-100 delay-100 duration-(--su-dur-slow)" : "translate-y-2 opacity-0 duration-(--su-dur-fast)",
                )}
              >
                <Heading className="text-[18px] leading-snug font-semibold text-balance @xl:text-[20px]">{p.title}</Heading>
                {p.text ? <div className="mt-1 max-w-[46ch] text-[13.5px] leading-relaxed text-pretty text-white/90">{p.text}</div> : null}
                {p.action ? <div className="pointer-events-auto mt-3 w-fit">{p.action}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default PhotoAccordion;

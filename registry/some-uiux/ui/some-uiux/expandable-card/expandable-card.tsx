"use client";
/** @registry name="expandable-card" type="ui" title="Expandable Card" description="A summary card whose header opens a details panel in place: width and height grow together on one curve, the details fade in once there is room and out before it shrinks, a second click reverses mid-way, and changed words in the summary line rise in." */
/*
 * Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/expandable-card/expandable-card.tsx via https://uiarc.dev/r/expandable-card.json (fetched 2026-12-15).
 * Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/expandable-card/expandable-card.module.css via https://uiarc.dev/r/expandable-card.json (fetched 2026-12-15).
 *
 * Changes: kit tokens and Tailwind, no motion library. The width is a px value with a CSS transition on the glide curve
 * and the height opens through grid rows (0fr to 1fr, like the kit Fold), so both move for real on one curve and a click
 * mid-way reverses from the current size. Changed summary words rise in with WAAPI. Controlled `expanded` is supported.
 */

import { useId, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";

export interface ExpandableCardProps extends Omit<ComponentProps<"article">, "title" | "children"> {
  /** Card heading, shown in the header button. */
  title: ReactNode;
  /** Summary line under the title. Changed words rise in when it updates. */
  description?: string;
  /** Details revealed when open. */
  children: ReactNode;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Collapsed width cap in px. The card is centred and never wider than its container. Fills the container when omitted. */
  width?: number;
  /** Open width cap in px, so the card grows sideways into more room. Defaults to `width`. */
  expandedWidth?: number;
  /** Classes on the details panel (padding, background). */
  panelClassName?: string;
}

/** A close that reverses an open still in flight within this many ms skips the hold, so it turns around at once. */
const SETTLE = 450;
/** On close the details fade first; the box waits this long before it shrinks. */
const CLOSE_HOLD = 60;

/** The summary as words; words whose text and place are unchanged hold still, new ones rise in. */
function RollingText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef<Set<string> | null>(null);
  const words = text.split(/(\s+)/);
  useLayoutEffect(() => {
    const spans = ref.current ? [...ref.current.querySelectorAll<HTMLElement>("[data-su-ec-word]")] : [];
    const keys = new Set(spans.map((el) => el.dataset.suEcWord!));
    const before = prev.current;
    prev.current = keys;
    if (!before || prefersReducedMotion()) return;
    let i = 0;
    for (const el of spans) {
      if (before.has(el.dataset.suEcWord!) || !el.textContent?.trim()) continue;
      el.animate([{ opacity: 0, transform: "translateY(0.35em)", filter: "blur(2px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], {
        duration: MOTION.slow,
        easing: EASE.out,
        delay: Math.min(i++, 6) * 24,
        fill: "backwards",
      });
    }
  }, [text]);
  return (
    <span className="relative block">
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true">
        {words.map((word, index) => (
          <span key={`${index}:${word}`} data-su-ec-word={`${index}:${word}`} className="inline-block whitespace-pre">
            {word}
          </span>
        ))}
      </span>
    </span>
  );
}

export function ExpandableCard({
  title,
  description,
  children,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  width,
  expandedWidth,
  className,
  panelClassName,
  style,
  onKeyDown,
  ...rest
}: ExpandableCardProps) {
  const [own, setOwn] = useState(defaultExpanded);
  const expanded = expandedProp ?? own;
  const [hold, setHold] = useState(true);
  const lastToggle = useRef(0);
  // The room the card may use, measured from its centring track. Until it is known, CSS caps the width.
  const [room, setRoom] = useState<number | null>(null);
  const [animated, setAnimated] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(() => setRoom(track.clientWidth));
    observer.observe(track);
    return () => observer.disconnect();
  }, []);
  // The first measured width lands without a transition; only later changes glide.
  useLayoutEffect(() => {
    if (room === null || animated) return;
    const id = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(id);
  }, [room, animated]);

  const openCap = expandedWidth ?? width;
  const fit = (cap: number | undefined) => (room === null ? undefined : Math.min(room, cap ?? room));
  const boxWidth = fit(expanded ? openCap : width);
  // The details are laid out at their open width the whole time, so text never reflows while the box changes size.
  const innerWidth = fit(openCap);

  const toggle = (next: boolean) => {
    const now = performance.now();
    setHold(now - lastToggle.current > SETTLE);
    lastToggle.current = now;
    if (expandedProp === undefined) setOwn(next);
    onExpandedChange?.(next);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== "Escape" || !expanded) return;
    event.preventDefault();
    toggle(false);
    triggerRef.current?.focus();
  };

  // One curve for width, height and the arrow; closing waits for the details to fade unless it reverses an open.
  const delay = !expanded && hold ? `${CLOSE_HOLD}ms` : "0ms";
  const vars = {
    "--su-ec-delay": delay,
    "--su-ec-cap": width ? `${width}px` : "100%",
    "--su-ec-open-cap": openCap ? `${openCap}px` : "100%",
  } as CSSProperties;

  return (
    <div ref={trackRef} data-slot="expandable-card" className="flex w-full min-w-0 justify-center">
      <article
        {...rest}
        data-expanded={expanded}
        className={cn(
          "w-full max-w-(--su-ec-cap) overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs data-[expanded=true]:max-w-(--su-ec-open-cap)",
          room !== null && "max-w-full data-[expanded=true]:max-w-full",
          animated && "transition-[width] delay-(--su-ec-delay) duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
          className,
        )}
        style={{ ...vars, ...style, width: boxWidth ?? undefined }}
        onKeyDown={handleKeyDown}
      >
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => toggle(!expanded)}
          className="group flex min-h-16 w-full cursor-pointer items-center justify-between gap-5 px-5 py-4 text-start outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--ring)] active:bg-muted motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted"
        >
          <span className="min-w-0">
            <span className="block text-sm font-medium">{title}</span>
            {description && (
              <span className="mt-1 block text-xs text-muted-foreground tabular-nums">
                <RollingText text={description} />
              </span>
            )}
          </span>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={cn(
              "size-[18px] flex-none text-muted-foreground transition-[rotate,color] delay-(--su-ec-delay) duration-(--su-dur-glide) ease-(--su-ease-glide) group-hover:text-foreground motion-reduce:transition-none",
              expanded && "rotate-180 text-foreground",
            )}
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
        {/* Stays mounted so a second click mid-way reverses from where it is; inert keeps closed details out of reach. */}
        <div
          id={panelId}
          inert={!expanded}
          className={cn(
            "grid grid-rows-[0fr] shadow-[inset_0_1px_0_var(--border)] transition-[grid-template-rows] delay-(--su-ec-delay) duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
            expanded && "grid-rows-[1fr]",
          )}
        >
          <div className="min-h-0 overflow-hidden bg-muted/50">
            <div
              className={cn(
                "px-5 pt-4 pb-5 text-sm text-muted-foreground opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                expanded && "opacity-100 delay-120 duration-(--su-dur-slow)",
                panelClassName,
              )}
              style={innerWidth === undefined ? undefined : { width: innerWidth - 2 }}
            >
              {children}
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

export default ExpandableCard;

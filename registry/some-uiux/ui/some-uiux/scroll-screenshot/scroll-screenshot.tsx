"use client";
/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/ui/hover-scroll-screenshot.tsx @2898c0d. */

/**
 * ScrollScreenshot: a frame onto a tall page capture that scrolls the whole page past on hover, then glides back to the
 * top, fast, when the pointer leaves. Keyboard focus plays it the same way, Enter or Space pauses and resumes it, and
 * Escape sends it back up. On touch, where there is no hover, a tap plays it and a second tap returns it. The content
 * is an image (`src`) or any tall element (`children`), shown as one picture to assistive tech.
 *
 * Under reduced motion nothing scrolls by itself: the frame becomes an ordinary scroll box that the wheel, a finger
 * or the arrow keys move through.
 *
 * Changes from the source: a children slot besides the image, tap and keyboard play/pause/reset, a hover that does not
 * stick on touch, a readable still state for reduced motion and kit tokens.
 */

import { useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type ScrollScreenshotVariant = "glide" | "bounce" | "zoom";

export interface ScrollScreenshotProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** URL of a tall page capture. Or pass `children`. */
  src?: string;
  /** What the capture shows; the frame's accessible name. */
  alt: string;
  /** A tall element to scroll instead of an image: it is shown as a picture (inert, hidden from assistive tech). */
  children?: ReactNode;
  /** `glide`: smooth ease; `bounce`: settles at the bottom with a small overshoot; `zoom`: starts slightly zoomed in. */
  variant?: ScrollScreenshotVariant;
  /** Time to travel from top to bottom, in ms. */
  duration?: number;
  /** How many times faster the way back up is. */
  returnSpeedup?: number;
  /** Extra classes for the image or the children's wrapper. */
  contentClassName?: string;
}

// The frame is a size container, so 100cqh is its height and 100% in translate is the content's height: the end offset
// needs no measuring. A transition takes its timing from the state it goes to: down uses --su-ss-in, back --su-ss-out.
const CSS = `@layer components{
[data-su-ss]{container-type:size;--su-ss-ease:cubic-bezier(.45,0,.2,1);--su-ss-ease-out:cubic-bezier(.3,0,.1,1)}
[data-su-ss] [data-ss-track]{transform-origin:top;transition:translate var(--su-ss-out) var(--su-ss-ease-out),scale var(--su-ss-out) var(--su-ss-ease-out)}
[data-su-ss][data-state=play] [data-ss-track],[data-su-ss][data-state=pause] [data-ss-track]{translate:0 calc(100cqh - 100%);transition:translate var(--su-ss-in) var(--su-ss-ease),scale var(--su-ss-in) var(--su-ss-ease)}
@media (hover:hover){[data-su-ss][data-state=idle]:hover [data-ss-track]{translate:0 calc(100cqh - 100%);transition:translate var(--su-ss-in) var(--su-ss-ease),scale var(--su-ss-in) var(--su-ss-ease)}}
[data-su-ss][data-variant=bounce]{--su-ss-ease:linear(0,.3 25%,.75 52%,1.03 76%,1.04 84%,1.012 94%,1)}
[data-su-ss][data-variant=zoom] [data-ss-track]{scale:1.1}
[data-su-ss][data-variant=zoom][data-state=play] [data-ss-track],[data-su-ss][data-variant=zoom][data-state=pause] [data-ss-track]{scale:1}
@media (hover:hover){[data-su-ss][data-variant=zoom][data-state=idle]:hover [data-ss-track]{scale:1}}
@media (prefers-reduced-motion:reduce){
[data-su-ss]{overflow-y:auto!important;overscroll-behavior:contain}
[data-su-ss] [data-ss-track]{translate:none!important;scale:none!important;transition:none!important}
}
}`;

type State = "idle" | "play" | "pause";

export function ScrollScreenshot({
  src,
  alt,
  children,
  variant = "glide",
  duration = 6000,
  returnSpeedup = 6,
  contentClassName,
  className,
  style,
  onFocus,
  onBlur,
  onKeyDown,
  onPointerUp,
  onPointerLeave,
  ...rest
}: ScrollScreenshotProps) {
  // idle: at the top (hover still plays it); play: travelling down or resting at the bottom; pause: frozen mid-way.
  const [state, setState] = useState<State>("idle");
  const [frozen, setFrozen] = useState<string | undefined>(undefined);

  const freeze = (el: HTMLElement) => {
    const track = el.querySelector<HTMLElement>("[data-ss-track]");
    if (!track) return;
    setFrozen(getComputedStyle(track).translate);
    setState("pause");
  };

  return (
    <div
      tabIndex={0}
      role="img"
      aria-label={alt}
      aria-roledescription="scrolling screenshot"
      data-su-ss=""
      data-slot="scroll-screenshot"
      data-variant={variant}
      data-state={state}
      onFocus={(e) => {
        onFocus?.(e);
        // Keyboard focus plays it; a click's focus is left to the hover or the tap.
        if (e.currentTarget.matches(":focus-visible") && state === "idle") setState("play");
      }}
      onBlur={(e) => {
        onBlur?.(e);
        setFrozen(undefined);
        setState("idle");
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (state === "play") freeze(e.currentTarget);
          else {
            setFrozen(undefined);
            setState("play");
          }
        } else if (e.key === "Escape" && state !== "idle") {
          e.preventDefault();
          setFrozen(undefined);
          setState("idle");
        }
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e);
        // Touch and pen have no hover: a tap plays it, the next tap sends it back up.
        if (e.pointerType === "mouse") return;
        setFrozen(undefined);
        setState((s) => (s === "idle" ? "play" : "idle"));
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        if (e.pointerType !== "mouse" || state === "idle" || e.currentTarget.matches(":focus-visible")) return;
        setFrozen(undefined);
        setState("idle");
      }}
      className={cn(
        "relative isolate aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-muted outline-none",
        "focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      style={{ "--su-ss-in": `${duration}ms`, "--su-ss-out": `${Math.round(duration / Math.max(returnSpeedup, 0.01))}ms`, ...style } as CSSProperties}
      {...rest}
    >
      <style href="su-scroll-screenshot" precedence="default">
        {CSS}
      </style>
      <div data-ss-track="" className="relative" style={state === "pause" && frozen ? { translate: frozen, transition: "none" } : undefined}>
        {children ? (
          <div inert aria-hidden="true" className={cn("pointer-events-none select-none", contentClassName)}>
            {children}
          </div>
        ) : src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" loading="lazy" decoding="async" draggable={false} className={cn("pointer-events-none block h-auto w-full select-none", contentClassName)} />
        ) : null}
      </div>
    </div>
  );
}

export default ScrollScreenshot;

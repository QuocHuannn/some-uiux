"use client";
/* Adapted from starc007/ui-components (MIT, © 2026 Saurabh Chauhan) components/motion/button/metallic.tsx @3dab42e. */

/**
 * MetallicButton: a quiet button in a polished chrome frame. The rim is a band of greys that drifts slowly, so the
 * metal seems to catch the room's light; hovering or focusing it sends one bright reflection across the face, and
 * pressing it sinks the button a little. The face is the page background, so the label keeps full contrast in light
 * and dark themes.
 *
 * Same props as the kit Button (size, icon, iconRight, loading, disabled, any button attribute) minus `variant`. The
 * drift pauses offscreen and in hidden tabs; `paused` stops it for good. Reduced motion: a still rim, no reflection.
 *
 * Changes from the source: CSS animations instead of a motion library, a reflection that also plays for keyboard
 * focus, pausing offscreen and in hidden tabs, the kit Button's sizes, icons and focusable loading state, and a press.
 */

import { useEffect, useRef, type MouseEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { buttonVariants, type ButtonProps } from "../button";
import { Spinner } from "../spinner";

const CSS = `
@keyframes su-metal-drift{from{transform:translateX(0)}to{transform:translateX(12%)}}
[data-su-metal] [data-rim]{animation:su-metal-drift 8s cubic-bezier(.45,0,.55,1) infinite alternate}
[data-su-metal][data-paused] [data-rim]{animation-play-state:paused}
[data-su-metal] [data-glint]{transform:translateX(0)}
[data-su-metal]:not(:disabled):hover [data-glint],[data-su-metal]:not(:disabled):focus-visible [data-glint]{transform:translateX(330%);transition:transform .9s cubic-bezier(.22,1,.36,1)}
@media (prefers-reduced-motion:reduce){[data-su-metal] [data-rim]{animation:none}[data-su-metal] [data-glint]{display:none}}
`;

export interface MetallicButtonProps extends Omit<ButtonProps, "variant"> {
  /** Stops the rim's drift; the chrome stays. The reflection on hover still plays. */
  paused?: boolean;
}

export function MetallicButton({ size = "md", loading = false, icon, iconRight, paused = false, className, children, onClick, type = "button", ...rest }: MetallicButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const square = children === undefined || children === null || children === false;
  const left = loading ? <Spinner className="size-[1.1em]" label="" /> : icon;

  // The drift pauses while offscreen, in a hidden tab, or when `paused`.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (paused) return void el.setAttribute("data-paused", "");
    let visible = true;
    const apply = () => el.toggleAttribute("data-paused", !visible || document.hidden);
    const io = typeof IntersectionObserver === "function" ? new IntersectionObserver(([e]) => ((visible = e.isIntersecting), apply())) : null;
    io?.observe(el);
    document.addEventListener("visibilitychange", apply);
    apply();
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", apply);
    };
  }, [paused]);

  return (
    <button
      ref={ref}
      type={type}
      data-su-metal=""
      aria-busy={loading || undefined}
      onClick={(e: MouseEvent<HTMLButtonElement>) => {
        if (loading) return e.preventDefault();
        onClick?.(e);
      }}
      className={cn(
        buttonVariants({ variant: "ghost", size, square }),
        "relative isolate text-foreground shadow-[0_6px_18px_-6px_rgb(0_0_0/0.28),0_1px_2px_rgb(0_0_0/0.12)] not-disabled:hover:bg-transparent not-disabled:hover:text-foreground not-disabled:active:scale-[.97] motion-reduce:transform-none dark:shadow-[0_6px_18px_-6px_rgb(0_0_0/0.7)]",
        loading && "cursor-progress",
        className,
      )}
      {...rest}
    >
      <style href="su-metallic-button" precedence="default">
        {CSS}
      </style>
      {/* The chrome: a wide band of greys behind everything, showing only as a thin rim. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        <span
          data-rim=""
          className="absolute inset-y-0 -left-[18%] w-[136%] bg-[linear-gradient(100deg,#1c1c1c_0%,#7a7a7a_12%,#f5f5f5_24%,#5c5c5c_36%,#141414_49%,#a8a8a8_62%,#ffffff_73%,#474747_86%,#1c1c1c_100%)]"
        />
      </span>
      {/* One reflection along the rim on hover or keyboard focus; it jumps back unseen when the pointer leaves. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        <span data-glint="" className="absolute inset-y-0 -left-[60%] w-[48%] -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.95)_50%,transparent)] blur-[2px]" />
      </span>
      {/* The face, inset from the rim, and its bevel: a lit top edge and a shaded bottom one. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-[1.5px] -z-10 rounded-[inherit] bg-[linear-gradient(180deg,color-mix(in_oklab,var(--background)_88%,#fff),var(--background)_55%,color-mix(in_oklab,var(--background)_94%,#000))] shadow-[inset_0_1px_0_rgb(255_255_255/0.5),inset_0_-1px_0_rgb(0_0_0/0.08)] dark:bg-[linear-gradient(180deg,color-mix(in_oklab,var(--background)_86%,#fff),var(--background)_60%)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.14),inset_0_-1px_0_rgb(0_0_0/0.5)]" />
      {left && (
        <span aria-hidden="true" className="contents">
          {left}
        </span>
      )}
      {!square && <span className="relative">{children}</span>}
      {iconRight && (
        <span aria-hidden="true" className="contents">
          {iconRight}
        </span>
      )}
    </button>
  );
}

export default MetallicButton;

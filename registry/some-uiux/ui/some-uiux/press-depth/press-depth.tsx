"use client";
/** @registry name="press-depth" type="ui" title="Press Depth" description="A press you can feel, wrapped around any control: the control stands on a thin plinth and sinks onto it while held, tilting a few degrees toward where the finger or pointer landed, then springs back on release. Sliding off while held lifts it, Space and Enter press it from the keyboard, disabled controls stay flat, and reduced motion keeps the sink without the tilt or the travel." */
/* Adapted from ddoemonn/interior (MIT, © 2026 ozzy) components/interior/press-depth.tsx @c4ff60a. */

/*
 * The wrapper listens to events bubbling up from the control inside, so it works around a Button, a link, a toggle or
 * a card without owning their semantics. While a pointer is held it follows the pointer on the window, so dragging off
 * the control lifts the cap and dragging back presses it again, as a physical key would.
 */

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface PressOrigin {
  /** -1 (left edge) to 1 (right edge). */
  x: number;
  /** -1 (top edge) to 1 (bottom edge). */
  y: number;
}

export interface UsePressDepthOptions {
  disabled?: boolean;
  onPressStart?: () => void;
  onPressEnd?: () => void;
}

const BLOCKED = ':disabled, [aria-disabled="true"]';

/**
 * Press state for any surface: `pressed` while a pointer is held on it (and still over it) or Space/Enter is down on
 * something focused inside; `origin` is where the pointer landed. Spread `bind` on the element and give it `ref`.
 */
export function usePressDepth({ disabled = false, onPressStart, onPressEnd }: UsePressDepthOptions = {}) {
  const [pressed, setPressed] = useState(false);
  const [origin, setOrigin] = useState<PressOrigin | null>(null);
  const [pointerId, setPointerId] = useState<number | null>(null);
  const node = useRef<HTMLElement | null>(null);
  const down = useRef(false);
  const callbacks = useRef({ onPressStart, onPressEnd });
  useEffect(() => {
    callbacks.current = { onPressStart, onPressEnd };
  });

  const setDown = useCallback((next: boolean) => {
    if (down.current === next) return;
    down.current = next;
    setPressed(next);
    (next ? callbacks.current.onPressStart : callbacks.current.onPressEnd)?.();
  }, []);

  const stop = useCallback(() => {
    setPointerId(null);
    setOrigin(null);
    setDown(false);
  }, [setDown]);

  // While a pointer is held: follow it on the window, so sliding off lifts and sliding back presses again.
  useEffect(() => {
    if (pointerId === null) return;
    const over = (e: PointerEvent) => {
      const r = node.current?.getBoundingClientRect();
      return !!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    };
    const move = (e: PointerEvent) => e.pointerId === pointerId && setDown(over(e));
    const lift = (e: PointerEvent) => e.pointerId === pointerId && stop();
    const hidden = () => document.hidden && stop();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [pointerId, setDown, stop]);

  // Disabling mid-press releases: state now, and onPressEnd once committed, so a sound or haptic started on press stops.
  useEffect(() => {
    if (!disabled || !down.current) return;
    down.current = false;
    callbacks.current.onPressEnd?.();
  }, [disabled]);
  const [wasDisabled, setWasDisabled] = useState(disabled);
  if (wasDisabled !== disabled) {
    setWasDisabled(disabled);
    if (disabled && (pressed || pointerId !== null)) {
      setPressed(false);
      setPointerId(null);
      setOrigin(null);
    }
  }

  const ref = useCallback((el: HTMLElement | null) => {
    node.current = el;
  }, []);

  const bind = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (disabled || (e.pointerType === "mouse" && e.button !== 0) || (e.target as Element).closest?.(BLOCKED)) return;
      down.current = pressed;
      const r = e.currentTarget.getBoundingClientRect();
      setOrigin({ x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)) });
      setPointerId(e.pointerId);
      setDown(true);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (disabled || e.repeat || (e.key !== " " && e.key !== "Enter") || (e.target as Element).closest?.(BLOCKED)) return;
      // Typing a space in a field inside a pressable card is not a press.
      if ((e.target as HTMLElement).isContentEditable || (e.target as Element).matches?.("input, textarea, select")) return;
      down.current = pressed;
      setOrigin(null);
      setDown(true);
    },
    onKeyUp: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === " " || e.key === "Enter" || e.key === "Escape") setDown(false);
    },
    // Focus leaving ends a key press. A pointer press ends on pointerup, pointercancel or the window losing focus:
    // pressing a button inside a card first blurs the card's field, and that blur must not cancel the press it caused.
    onBlur: () => {
      if (pointerId === null) stop();
    },
  };

  return { pressed, origin, ref, bind };
}

export interface PressDepthProps extends UsePressDepthOptions {
  /** The control: a Button, a link, a toggle, a card. It keeps its own role, focus ring and click handling. */
  children: ReactNode;
  /** How far it sinks, px. The plinth shows this much under the control at rest. Default 3. */
  depth?: number;
  /** Most degrees it leans toward the press point. 0 for none. Default 6. */
  tilt?: number;
  /** The plinth's corner radius, px: match the control's. Default 9 (a medium Button). */
  radius?: number;
  /** "neutral": a grey plinth. "accent": a deep shade of the accent, for a primary button. Default "neutral". */
  tone?: "neutral" | "accent";
  /** Stretch to the container's width (for a full-width button or a card). */
  block?: boolean;
  className?: string;
}

const PLINTH = {
  neutral: "bg-[color-mix(in_srgb,var(--foreground)_16%,var(--background))]",
  accent: "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_62%,#000)]",
};

/** Wraps a control in a physical press: it stands on a plinth and sinks onto it while held. */
export function PressDepth({ children, depth = 3, tilt = 6, radius = 9, tone = "neutral", block = false, disabled = false, onPressStart, onPressEnd, className }: PressDepthProps) {
  const { pressed, origin, ref, bind } = usePressDepth({ disabled, onPressStart, onPressEnd });
  // Read when the press starts, not during render, so the server and the first client render agree.
  const [reduced, setReduced] = useState(false);
  const lean = pressed && origin && !reduced && tilt > 0 ? origin : null;
  const transform = pressed ? `perspective(360px) translateY(${depth}px) rotateX(${lean ? -lean.y * tilt : 0}deg) rotateY(${lean ? lean.x * tilt : 0}deg)` : undefined;

  return (
    <span
      ref={ref}
      {...bind}
      onPointerDownCapture={() => setReduced(prefersReducedMotion())}
      onKeyDownCapture={() => setReduced(prefersReducedMotion())}
      data-pressed={pressed || undefined}
      className={cn("group/press relative isolate [-webkit-tap-highlight-color:transparent] touch-manipulation align-middle", block ? "flex w-full" : "inline-flex", className)}
      style={{ paddingBottom: depth, "--su-press-r": `${radius}px` } as CSSProperties}
    >
      <span aria-hidden="true" className={cn("absolute inset-x-0 bottom-0 -z-10 rounded-(--su-press-r)", PLINTH[tone])} style={{ top: depth }} />
      <span
        className={cn(
          "relative flex min-w-0 flex-1 rounded-(--su-press-r)",
          // Pressing is quick and plain; the release springs a touch past rest. Reduced motion: no travel, just the state.
          "transition-transform duration-[260ms] ease-(--su-ease-spring,cubic-bezier(0.34,1.56,0.64,1)) group-data-[pressed]/press:duration-[90ms] group-data-[pressed]/press:ease-(--su-ease-out) motion-reduce:transition-none",
          "[&>*]:flex-1",
        )}
        style={{ transform }}
      >
        {children}
      </span>
    </span>
  );
}

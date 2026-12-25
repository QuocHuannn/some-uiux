"use client";
/** @registry part-of="testimonials-carousel" */

/**
 * Auto-advance gate shared by the carousel and quote testimonial layouts. Tells you whether the quotes may advance now: switched
 * on (`interval` > 0), more than one quote, and nobody is reading (pointer over, keyboard focus inside), no pause
 * pressed, the section on screen and motion not reduced. Listens on `root`.
 */
import { useEffect, useState, type RefObject } from "react";
import { shouldAutoAdvance } from "@/components/ui/some-uiux/blocks/marketing/marketing-2b-utils";

export function useAutoplay(root: RefObject<HTMLElement | null>, o: { interval: number; count: number; paused: boolean }): boolean {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(true);
  const [reduced, setReduced] = useState(false);
  // Without quotes there is no section to listen on: listen once they come.
  const shown = o.count > 0;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const enter = () => setHovered(true);
    const leave = () => setHovered(false);
    // Only keyboard focus pauses: a click on a dot or face must not freeze the rotation until the next blur.
    const focusIn = (e: FocusEvent) => setFocused(e.target instanceof Element && e.target.matches(":focus-visible"));
    const focusOut = () => setFocused(false);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focusin", focusIn);
    el.addEventListener("focusout", focusOut);
    const mq = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    const syncMotion = () => setReduced(!!mq?.matches);
    syncMotion();
    mq?.addEventListener("change", syncMotion);
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((e) => setInView(e.some((x) => x.isIntersecting)), { threshold: 0.2 });
    io?.observe(el);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focusin", focusIn);
      el.removeEventListener("focusout", focusOut);
      mq?.removeEventListener("change", syncMotion);
      io?.disconnect();
    };
  }, [root, shown]);

  return shouldAutoAdvance({ interval: o.interval, count: o.count, hovered, focused, paused: o.paused, reduced, inView });
}

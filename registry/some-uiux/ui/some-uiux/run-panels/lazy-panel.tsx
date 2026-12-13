"use client";
/** @registry name="run-panels" type="ui" title="Run panels" description="LazyPanel: mounts a heavy panel when it comes near the viewport, with a same-height skeleton, shared by Run Overview and Run Trace." */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

/**
 * Mounts `children` when the placeholder comes within `margin` px of the viewport. Until then a skeleton of the
 * same `height` holds the place, so a page captured early is never blank and nothing jumps. `lazy={false}` mounts at once.
 */
export function LazyPanel({ lazy = true, height, margin = 400, label, className, children }: { lazy?: boolean; height: number; margin?: number; label?: string; className?: string; children: ReactNode }) {
  const [shown, setShown] = useState(!lazy);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (shown) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: `${margin}px` },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown, margin]);
  if (shown) return <>{children}</>;
  return (
    <div ref={ref} role="status" aria-label={label ? `Loading ${label}` : "Loading"} style={{ height }} className={cn("animate-pulse rounded-2xl border border-border bg-muted/30 motion-reduce:animate-none", className)} />
  );
}

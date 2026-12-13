"use client";

import { useRef, type ReactNode } from "react";
import { useReveal } from "@/components/ui/some-uiux/blocks/marketing/use-reveal";
import { cn } from "@/lib/some-uiux/utils";

/**
 * A gentle fade-up the first time a block scrolls into view. Visible on the server and before JavaScript; hidden
 * only when it mounts below the fold; never with reduced motion (the kit's useReveal decides all three).
 * `delay` staggers siblings, in ms.
 */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const phase = useReveal(ref);
  return (
    <div
      ref={ref}
      style={phase === "in" && delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn(
        "transition-[opacity,translate] duration-700 ease-(--su-ease-out) motion-reduce:transition-none",
        phase === "armed" && "translate-y-6 opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

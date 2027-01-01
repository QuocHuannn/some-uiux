"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { STRIPS, type LeafParts } from "./leaves";

const Shades = ({ face }: { face: "front" | "back" }) => (
  <>
    <span data-su-shade={face} className="absolute inset-0 bg-black opacity-0" />
    <span data-su-shade={face} className={cn("absolute inset-0 from-black to-transparent opacity-0", face === "front" ? "bg-linear-[calc(var(--su-side)*-90deg)_in_oklab]" : "bg-linear-[calc(var(--su-side)*90deg)_in_oklab]")} />
  </>
);

/**
 * One leaf in the air: strips side by side, each with a piece of the front and of the back. The two pages are drawn once
 * and copied into the strips, so a page full of entries costs React one page and not thirteen. Nothing on it takes input.
 * It is as tall as the binder at every moment, also while that one grows.
 */
export function PlannerLeaf({ front, back, width, edges, register }: { front: ReactNode; back: ReactNode; width: number; edges: readonly number[]; register: (parts: LeafParts | null) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const latest = useRef(register);
  useLayoutEffect(() => {
    latest.current = register;
  });
  useLayoutEffect(() => {
    const el = root.current;
    const [a, b] = Array.from(pages.current?.children ?? []);
    if (!el || !a || !b) return;
    const strips = [...el.querySelectorAll<HTMLElement>("[data-su-strip]")];
    for (const strip of strips) {
      strip.querySelector("[data-su-front]")!.replaceChildren(a.cloneNode(true));
      strip.querySelector("[data-su-back]")!.replaceChildren(b.cloneNode(true));
    }
    const shades = (strip: HTMLElement, face: string) => [...strip.querySelectorAll<HTMLElement>(`[data-su-shade="${face}"]`)];
    latest.current({ strips: strips.map((strip) => ({ root: strip, front: shades(strip, "front"), back: shades(strip, "back") })) });
    return () => latest.current(null);
  }, [width]);
  return (
    <div ref={root} aria-hidden="true" inert className="absolute inset-y-0 start-0 [transform-style:preserve-3d]">
      <div ref={pages} className="hidden">
        {[front, back].map((page, i) => (
          // On dark paper only a thin light at its edge tells a leaf from the page below.
          <div key={i} className="relative h-full after:absolute after:inset-0 after:rounded-[8px] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]" style={{ width }}>
            {page}
          </div>
        ))}
      </div>
      {edges.slice(0, -1).map((from, i) => {
        // Each strip reaches a little under the next one.
        const wide = edges[i + 1]! - from + (i === STRIPS - 1 ? 0 : 3);
        return (
          <div key={i} data-su-strip={i} className="absolute inset-y-0 start-0 origin-[calc(50%-var(--su-side)*50%)_0] will-change-transform [transform-style:preserve-3d]" style={{ width: wide }}>
            <div className="absolute inset-0 overflow-hidden [backface-visibility:hidden]">
              <div data-su-front="" className="absolute inset-y-0" style={{ insetInlineStart: -from, width }} />
              <Shades face="front" />
            </div>
            <div className="absolute inset-0 overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <div data-su-back="" className="absolute inset-y-0" style={{ insetInlineStart: from + wide - width, width }} />
              <Shades face="back" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

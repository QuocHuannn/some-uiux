"use client";
/** @registry part-of="template-tool-library" */
/* The shadow board: every thing hangs over its own outline. When it goes, the outline stays, with the day it comes back. */
import { cn } from "@/lib/some-uiux/utils";
import type { Library, Thing } from "./tool-library-data";
import { ART, ThingArt } from "./things";
import { copiesOn, dayText, latestReturn, nextFree, type Shelf } from "./tool-library-utils";

export const PEGS = "[background-image:radial-gradient(circle,var(--hole)_1.7px,transparent_2.1px)] [background-size:20px_20px]";
/** Label tape from a hand-held printer, letters pressed up from behind. */
export const TAPE = "inline-block max-w-full rounded-[2px] px-1.5 py-[3px] font-mono text-[11px] leading-[1.15] font-bold tracking-[0.04em] uppercase";

// Tailwind reads whole class names, so every span is written out.
const WIDE: Record<number, string> = { 1: "col-span-1", 2: "col-span-2", 3: "col-span-3" };
const TALL: Record<number, string> = { 1: "row-span-1", 2: "row-span-2", 3: "row-span-3" };

export interface WallProps {
  library: Library;
  shelf: Shelf;
  ready: boolean;
  /** The day it is about. */
  day: string;
  /** Things to look at; the others step back. Null: all of them. */
  lit: ReadonlySet<string> | null;
  bag: readonly string[];
  /** Things the visitor has, or has on hold, that day. */
  own: ReadonlySet<string>;
  onOpen: (thing: Thing) => void;
}

export function Wall({ library: lib, shelf, ready, day, lit, bag, own, onOpen }: WallProps) {
  return (
    <ul className="grid auto-rows-[92px] grid-cols-4 gap-x-2 gap-y-4 [grid-auto-flow:dense] @min-[44rem]/ss:grid-cols-8 @min-[44rem]/ss:gap-x-3 @min-[60rem]/ss:auto-rows-[84px] @min-[60rem]/ss:grid-cols-12">
      {lib.things.map((t) => {
        const { w, h, box } = ART[t.art];
        const inBag = bag.includes(t.id);
        const mine = own.has(t.id);
        const left = ready ? copiesOn(shelf, t, day) : 0;
        const here = ready && !inBag && !(mine && left < 1) && latestReturn(shelf, t, day) !== null;
        const next = !ready || here || inBag || mine ? null : nextFree(shelf, t, day);
        const faded = !!lit && !lit.has(t.id);
        const state = !ready ? "" : inBag ? "In your bag" : here ? (t.copies > 1 && left > 1 ? `${left} here` : "") : mine ? "Yours" : next ? `Back ${dayText(next, lib.locale, w < 2 ? { day: "numeric", month: "short" } : undefined)}` : "Out";
        return (
          <li key={t.id} className={cn("min-w-0", WIDE[w], TALL[h], faded && "@max-[44rem]/ss:hidden")}>
            <button
              type="button"
              data-thing={t.id}
              onClick={() => onOpen(t)}
              aria-label={`${t.name}${ready ? `, ${here ? "on the hook" : state.toLowerCase()}` : ""}`}
              className="group relative flex size-full cursor-pointer flex-col items-center rounded-[min(6px,calc(var(--radius,1rem)*99))] outline-offset-4 focus-visible:outline-3 focus-visible:outline-(--ring)"
            >
              <span aria-hidden="true" className="absolute top-0 left-1/2 z-1 h-2.5 w-2 -translate-x-1/2 rounded-b-full bg-(--hook) shadow-[0_2px_2px_rgb(0_0_0/0.35)]" />
              <span style={{ aspectRatio: `${box[0]} / ${box[1]}` }} className={cn("relative block min-h-0 w-full shrink transition-opacity duration-300 motion-reduce:transition-none", faded && "opacity-15")}>
                <span className="absolute inset-0 p-1" style={inBag || mine ? { ["--shadow" as string]: "var(--mine)" } : undefined}>
                  <ThingArt hang art={t.art} out className={cn("transition-opacity duration-300 motion-reduce:transition-none", (!ready || here) && "opacity-0")} />
                </span>
                <span
                  className={cn(
                    "absolute inset-0 p-1 drop-shadow-[2px_5px_3px_rgb(0_0_0/0.28)] transition-[opacity,translate,rotate] duration-300 ease-[cubic-bezier(.2,.8,.3,1)] motion-reduce:transition-none",
                    here ? "group-hover:-translate-y-1 group-hover:rotate-[-1.2deg] motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:rotate-0" : "-translate-y-4 opacity-0",
                  )}
                >
                  <ThingArt hang art={t.art} />
                </span>
              </span>
              <span aria-hidden="true" className={cn("mt-1.5 flex max-w-full flex-none flex-col items-center gap-0.5", w > 1 && "@min-[60rem]/ss:flex-row")}>
                <span className={cn(TAPE, faded ? "text-muted-foreground" : "bg-(--tape) text-(--tape-ink)")}>{t.label ?? t.name}</span>
                {state && !faded && <span className={cn(TAPE, "whitespace-nowrap", here ? "bg-(--tag) text-(--tag-ink)" : inBag || mine ? "bg-(--mine-tape) text-white" : "bg-(--out-tape) text-white")}>{state}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

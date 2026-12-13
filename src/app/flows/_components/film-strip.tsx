import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { FlowStep } from "../_lib/spec";
import { FlowFrame } from "./frame";

const pad2 = (n: number) => String(n).padStart(2, "0");

/** The sprocket holes along a film edge: small rounded rectangles, drawn as one background so they cost nothing. */
const SPROCKETS =
  "before:absolute before:inset-x-3 before:top-[7px] before:h-[5px] before:bg-[radial-gradient(circle_at_center,rgb(255_255_255/0.82)_0_2.2px,transparent_2.6px)] before:bg-[length:15px_5px] before:bg-repeat-x after:absolute after:inset-x-3 after:bottom-[7px] after:h-[5px] after:bg-[radial-gradient(circle_at_center,rgb(255_255_255/0.82)_0_2.2px,transparent_2.6px)] after:bg-[length:15px_5px] after:bg-repeat-x";

/** The strip itself: near-black film in both themes, the frames on it. */
export function Film({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-[10px] bg-[#131312] px-3 py-[22px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] dark:bg-[#0c0c0b] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]", SPROCKETS, className)}>
      {children}
    </div>
  );
}

const FRAME_LABEL = "mt-1.5 block truncate font-mono text-[10px] tracking-[0.08em] uppercase";

/**
 * A flow's frames as a film strip of links: each opens the flow at that step (`/flows/<slug>?step=<n>`). `marked` rings
 * one frame (the one a hero is showing). Scrolls sideways when the frames do not fit.
 */
export function FilmStripLinks({ slug, item, steps, marked, frameClassName, priority }: { slug: string; item: string; steps: FlowStep[]; marked?: number; frameClassName?: string; priority?: boolean }) {
  return (
    <Film>
      <ol className="flex gap-2.5 overflow-x-auto [scrollbar-width:none]">
        {steps.map((s, n) => (
          <li key={s.id} className={cn("w-[46%] flex-none sm:w-[23%]", frameClassName)}>
            <Link
              href={`/flows/${slug}?step=${n}`}
              aria-label={`${s.label}, step ${n + 1} of ${steps.length}`}
              className="group block rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:outline-solid"
            >
              <FlowFrame
                item={item}
                n={n}
                priority={priority}
                className={cn(
                  "rounded-[3px] transition-[box-shadow,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) group-hover:shadow-[0_0_0_2px_rgb(255_255_255/0.9)]",
                  marked === n && "shadow-[0_0_0_2px_#ff6b70]",
                )}
              />
              <span aria-hidden="true" className={cn(FRAME_LABEL, marked === n ? "text-[#ff8a8e]" : "text-white/55 group-hover:text-white/85")}>
                {pad2(n + 1)} {s.label}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Film>
  );
}

/** The same strip as a set of buttons that pick the step shown beside it (the flow page). */
export function FilmStripPicker({ item, steps, value, onChange }: { item: string; steps: FlowStep[]; value: number; onChange: (n: number) => void }) {
  return (
    <div>
      <Film>
        <div role="group" aria-label="Frames" className="flex gap-2.5 overflow-x-auto [scrollbar-width:none]">
          {steps.map((s, n) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={value === n}
              onClick={() => onChange(n)}
              className="group w-[46%] flex-none cursor-pointer rounded-[4px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:outline-solid sm:w-[calc((100%-30px)/4)] sm:max-w-[260px]"
            >
              <span className="sr-only">
                {s.label}, step {n + 1} of {steps.length}
              </span>
              <FlowFrame
                item={item}
                n={n}
                priority
                className={cn(
                  "rounded-[3px] transition-[box-shadow,opacity] duration-(--su-dur-fast) ease-(--su-ease-out)",
                  value === n ? "shadow-[0_0_0_2px_#ff6b70]" : "opacity-80 group-hover:opacity-100 group-hover:shadow-[0_0_0_2px_rgb(255_255_255/0.9)]",
                )}
              />
              <span aria-hidden="true" className={cn(FRAME_LABEL, value === n ? "text-[#ff8a8e]" : "text-white/55 group-hover:text-white/85")}>
                {pad2(n + 1)} {s.label}
              </span>
            </button>
          ))}
        </div>
      </Film>
      <ol aria-hidden="true" className="mt-3 hidden gap-2.5 px-3 sm:flex">
        {steps.map((s, n) => (
          <li key={s.id} className="w-[calc((100%-30px)/4)] max-w-[260px] flex-none">
            <span className={cn("block text-[13px] font-medium", value === n ? "text-[color:var(--flow-mark)]" : "text-foreground")}>{s.label}</span>
            <span className="block text-[12.5px] text-muted-foreground">{s.hint}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

"use client";
/** @registry name="memory-chips" type="ui" title="Memory Chips" description="The memories a reply touched as chips under it: saved, updated, used and forgotten, each forgettable on the spot with Undo." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/memory-chips.tsx @37792a4. */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

/** What this reply did with a memory: saved a new one, changed one, relied on one, or let one go. */
export type MemoryChange = "saved" | "updated" | "used" | "forgotten";

export interface MemoryChip {
  id: string;
  text: string;
  change: MemoryChange;
  /** For "updated": what it said before. */
  previous?: string;
}

export interface MemoryChipsProps {
  chips: MemoryChip[];
  /** Adds a forget button to every chip that is not forgotten. Mark the chip "forgotten" (or drop it) in response. */
  onForget?: (id: string) => void;
  /** Adds Undo to a forgotten chip. Give the chip back its old change in response. */
  onUndo?: (id: string) => void;
  /** Adds "Manage" to the header, e.g. to open the Agent Memory panel. */
  onManage?: () => void;
  /** Header label. Default "Memory". */
  title?: ReactNode;
  className?: string;
}

const ORDER: MemoryChange[] = ["saved", "updated", "used", "forgotten"];
const COUNT_WORD: Record<MemoryChange, string> = { saved: "saved", updated: "updated", used: "used", forgotten: "forgotten" };

function Glyph({ change }: { change: MemoryChange }) {
  const common = { "aria-hidden": true, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, className: "size-3 flex-none" };
  if (change === "saved")
    return (
      <svg {...common}>
        <path d="M8 3.5v9M3.5 8h9" />
      </svg>
    );
  if (change === "updated")
    return (
      <svg {...common}>
        <path d="M10.5 3.25 12.75 5.5 6 12.25H3.75V10L10.5 3.25Z" />
      </svg>
    );
  if (change === "used")
    return (
      <svg {...common}>
        <path d="M3.25 8a4.75 4.75 0 1 0 1.4-3.36M3.25 3v2.25H5.5" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M3.5 4.5h9M6.5 4.5V3.25h3V4.5M5 4.5l.6 8.25h4.8L11 4.5" />
    </svg>
  );
}

const quote = (s: string) => `“${s}”`;

/** The memories a reply touched, as a row of chips under it: saved, updated, used and forgotten, each one undoable. */
export function MemoryChips({ chips, onForget, onUndo, onManage, title = "Memory", className }: MemoryChipsProps) {
  const rootRef = useRef<HTMLElement>(null);
  const [said, setSaid] = useState("");
  // After Forget, focus moves to that chip's Undo; after Undo, back to its Forget. If the chip is gone, to the next one.
  const want = useRef<{ id: string; index: number } | null>(null);
  useEffect(() => {
    const w = want.current;
    const root = rootRef.current;
    if (!w || !root) return;
    want.current = null;
    const own = root.querySelector<HTMLElement>(`[data-chip="${CSS.escape(w.id)}"] button`);
    const rows = [...root.querySelectorAll<HTMLElement>("[data-chip] button")];
    (own ?? rows[Math.min(w.index, rows.length - 1)] ?? root.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });
  }, [chips]);

  if (chips.length === 0) return null;
  const counts = ORDER.map((c) => [c, chips.filter((x) => x.change === c).length] as const).filter(([, n]) => n > 0);
  const summary = counts.map(([c, n]) => `${n} ${COUNT_WORD[c]}`).join(" · ");

  return (
    <section ref={rootRef} aria-label="Memory changes" data-slot="memory-chips" className={cn("w-full", className)}>
      <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 flex-none">
          <path d="M4.75 2.75h6.5v10.5L8 10.9l-3.25 2.35V2.75Z" />
        </svg>
        <span className="font-medium text-foreground">{title}</span>
        {summary && <span className="min-w-0 truncate">{summary}</span>}
        {onManage && (
          <button type="button" onClick={onManage} className={cn("ml-auto flex-none rounded-[4px] text-[12.5px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline pointer-coarse:py-1.5", focusRing)}>
            Manage
          </button>
        )}
      </div>

      <ul className="mt-2 flex flex-wrap gap-1.5">
        {chips.map((chip, index) => {
          const gone = chip.change === "forgotten";
          const fresh = chip.change === "saved" || chip.change === "updated";
          const label =
            chip.change === "updated" && chip.previous
              ? `Updated from ${quote(chip.previous)} to ${quote(chip.text)}`
              : chip.change === "saved"
                ? `Saved ${quote(chip.text)}`
                : chip.change === "used"
                  ? `Used ${quote(chip.text)}`
                  : `Forgot ${quote(chip.text)}`;
          return (
            <li
              key={chip.id}
              data-chip={chip.id}
              data-change={chip.change}
              className={cn(
                "inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full py-1 pl-2.5 text-[12.5px] leading-5 motion-safe:animate-[su-pop_var(--su-dur)_var(--su-ease-out)_both]",
                (onForget && !gone) || (onUndo && gone) ? "pr-1" : "pr-2.5",
                fresh && "bg-[color-mix(in_srgb,var(--su-accent,var(--color-indigo-500))_11%,transparent)] text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--su-accent,var(--color-indigo-500))_22%,transparent)]",
                chip.change === "used" && "bg-muted text-foreground/80",
                gone && "text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]",
              )}
            >
              <span className={cn(fresh ? "text-[color:var(--su-accent,var(--color-indigo-500))]" : "text-muted-foreground")}>
                <Glyph change={chip.change} />
              </span>
              <span className="sr-only">{label}</span>
              <span aria-hidden="true" className="flex min-w-0 items-baseline gap-1.5">
                {chip.change === "updated" && chip.previous && (
                  <>
                    <del className="max-w-[9rem] min-w-0 truncate text-foreground/65 decoration-foreground/50">{chip.previous}</del>
                    <span className="flex-none text-foreground/65">→</span>
                  </>
                )}
                <span className={cn("min-w-0 truncate", gone && "line-through decoration-muted-foreground/70")}>{chip.text}</span>
              </span>
              {onForget && !gone && (
                <button
                  type="button"
                  aria-label={`Forget ${quote(chip.text)}`}
                  onClick={() => {
                    want.current = { id: chip.id, index };
                    setSaid(`Forgot ${quote(chip.text)}.${onUndo ? " Undo is next to it." : ""}`);
                    onForget(chip.id);
                  }}
                  className={cn(
                    "relative grid size-5 flex-none place-items-center rounded-full text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)] hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5",
                    focusRing,
                  )}
                >
                  <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5">
                    <path d="m3 3 6 6M9 3 3 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              )}
              {onUndo && gone && (
                <button
                  type="button"
                  aria-label={`Undo forgetting ${quote(chip.text)}`}
                  onClick={() => {
                    want.current = { id: chip.id, index };
                    setSaid(`Kept ${quote(chip.text)}.`);
                    onUndo(chip.id);
                  }}
                  className={cn("relative h-5 flex-none rounded-full px-2 text-[12px] font-medium text-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)] pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5", focusRing)}
                >
                  Undo
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </section>
  );
}

export default MemoryChips;

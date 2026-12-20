"use client";
/** @registry part-of="illustration-story" */

import { useRef, useState, type KeyboardEvent } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";

export interface ScrubberStep {
  /** One to three words, on the segment and as the caption title. */
  label: string;
  /** One sentence for the caption, also read out when the reader jumps to the step. */
  text: string;
}

export interface StepScrubberProps {
  steps: readonly ScrubberStep[];
  step: number;
  playing: boolean;
  onToggle: () => void;
  onStep: (step: number) => void;
  /** Accessible names: the play and pause button, and the group of steps. */
  labels: { play: string; pause: string; group: string };
  /** Accessible name of one step button, e.g. "Step 2 of 6: Gateway". */
  stepName: (index: number, count: number, label: string) => string;
  /** Hides the caption under the steps. */
  caption?: boolean;
  className?: string;
}

/**
 * Play or pause, one segment per step and a caption. The current segment fills with `--su-story-p` (written by
 * useStory on an ancestor) and every earlier one is full. Steps are buttons with one tab stop: arrows, Home and End
 * move and jump. The caption reserves the height of its longest line, so nothing below it moves.
 */
export function StepScrubber({ steps, step: stepIn, playing, onToggle, onStep, labels, stepName, caption = true, className }: StepScrubberProps) {
  const list = useRef<HTMLDivElement>(null);
  const [announce, setAnnounce] = useState("");
  const n = steps.length;
  // A step past a shortened list falls back to the last, so the group always keeps its tab stop.
  const step = Math.min(Math.max(0, stepIn), n - 1);
  const jump = (i: number, focus: boolean) => {
    const k = (i + n) % n;
    onStep(k);
    const s = steps[k];
    if (s) setAnnounce(`${s.label}. ${s.text}`);
    if (focus) list.current?.querySelectorAll<HTMLButtonElement>("button")[k]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowRight: step + 1, ArrowDown: step + 1, ArrowLeft: step - 1, ArrowUp: step - 1, Home: 0, End: n - 1 };
    const to = keys[e.key];
    if (to === undefined) return;
    e.preventDefault();
    jump(to, true);
  };
  const current = steps[step];

  return (
    <div className={cn("@container", className)}>
      <div className="flex items-center gap-3">
        <Button variant="secondary" size="sm" className="flex-none [&_svg]:size-3.5" aria-label={playing ? labels.pause : labels.play} icon={playing ? <Pause /> : <Play />} onClick={onToggle} />
        <div ref={list} role="group" aria-label={labels.group} className="flex min-w-0 flex-1 gap-1" onKeyDown={onKey}>
          {steps.map((s, i) => (
            <button
              key={i}
              type="button"
              tabIndex={i === step ? 0 : -1}
              aria-current={i === step ? "step" : undefined}
              aria-label={stepName(i, n, s.label)}
              onClick={() => jump(i, false)}
              className="group/seg relative flex h-8 min-w-0 flex-1 flex-col justify-end gap-1 rounded-[6px] px-0.5 pb-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/60 pointer-coarse:h-10"
            >
              <span aria-hidden="true" className={cn("hidden truncate text-[11.5px] leading-4 transition-colors duration-(--su-dur) @min-[520px]:block", i === step ? "text-foreground" : "text-muted-foreground group-hover/seg:text-foreground")}>
                {s.label}
              </span>
              <span aria-hidden="true" className="relative block h-[3px] overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)]">
                <span
                  className="absolute inset-0 origin-left rounded-full bg-(--su-story-accent,var(--primary))"
                  style={{ transform: i < step ? "scaleX(1)" : i === step ? "scaleX(var(--su-story-p, 0))" : "scaleX(0)" }}
                />
              </span>
            </button>
          ))}
        </div>
      </div>
      {caption && current && (
        <div aria-hidden="true" className="mt-3 grid text-center">
          {steps.map((s, i) => (
            <p key={i} className={cn("col-start-1 row-start-1 text-[13px] leading-5 text-muted-foreground transition-opacity motion-reduce:transition-none", i === step ? "opacity-100 delay-100 duration-(--su-dur)" : "opacity-0 duration-100")}>
              <span className="font-medium text-foreground">{s.label}.</span> {s.text}
            </p>
          ))}
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}

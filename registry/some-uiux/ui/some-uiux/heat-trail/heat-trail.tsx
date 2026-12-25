"use client";
/** @registry name="heat-trail" type="ui" title="Heat Trail" description="Reasoning that shows where the agent spent its effort: new words land warm and cool as they stream, and a strip of steps shaded by time or tokens jumps to the step that took the most." */

import { useId, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { coolingKeyframes, duration, level, stepValue, words, type HeatStep, type Measure } from "./heat-trail-utils";

export type { HeatStep, Measure } from "./heat-trail-utils";

export interface HeatTrailProps {
  steps: HeatStep[];
  /** The heading counts time and the last step reads Now. When it turns false the finish is announced once. */
  streaming?: boolean;
  /** Cooling constant in ms: 37% heat after this long, cold after three times it. Default 1200. */
  decay?: number;
  /** What the strip shades by. Default "time". */
  measure?: Measure;
  /** The heading. Default "Thinking" / "Thought for 12.4s". */
  title?: ReactNode;
  /** A strip segment was picked; it also scrolls to and flashes the step. */
  onStepSelect?: (id: string) => void;
  className?: string;
}

const CSS = `
.su-ht { --su-ht-hot: #c2410c; --su-ht-cool: var(--muted-foreground); }
.dark .su-ht, .su-ht:where(.dark *) { --su-ht-hot: #fdba74; }
${coolingKeyframes()}
.su-ht-w { animation: su-ht-cool var(--su-ht-life) linear both; border-radius: 3px; }
@media (prefers-reduced-motion: reduce) { .su-ht-w { animation: none; } }
`;

const SHADE = [
  "bg-muted",
  "bg-orange-500/20 dark:bg-orange-400/20",
  "bg-orange-500/40 dark:bg-orange-400/35",
  "bg-orange-500/65 dark:bg-orange-400/60",
  "bg-orange-600 dark:bg-orange-400",
] as const;

export function HeatTrail({ steps, streaming = false, decay = 1200, measure = "time", title, onStepSelect, className }: HeatTrailProps) {
  const hid = useId();
  // Words there on first render are cold: remember how many each step had.
  const counted = () => new Map(steps.map((s) => [s.id, words(s.text).length]));
  const [initial, setInitial] = useState(counted);
  // Finished steps that come after mount are cold too.
  const [waiting, setWaiting] = useState(!steps.length);
  if (waiting && steps.length) {
    setWaiting(false);
    if (!streaming) setInitial(counted());
  }
  const total = steps.reduce((n, s) => n + s.ms, 0);
  const values = steps.map((s) => stepValue(s, measure));
  const sum = values.reduce((a, b) => a + b, 0) || 1;
  const max = Math.max(0, ...values);
  const top = values.indexOf(max);
  const topStep = steps[top];
  const pct = (v: number) => Math.round((v / sum) * 100);
  const unit = (s: HeatStep, v: number) => (measure === "time" ? duration(s.ms) : `${v} tokens`);

  const [flash, setFlash] = useState<{ id: string; n: number } | null>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const select = (id: string) => {
    onStepSelect?.(id);
    rows.current.get(id)?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setFlash((f) => ({ id, n: (f?.n ?? 0) + 1 }));
  };

  // The finish, announced once.
  const [was, setWas] = useState(streaming);
  const [said, setSaid] = useState("");
  if (was !== streaming) {
    setWas(streaming);
    setSaid(streaming ? "" : `Finished thinking in ${duration(total)}.${topStep ? ` Most effort: ${topStep.label}, ${pct(values[top]!)}%.` : ""}`);
  }

  return (
    <section aria-labelledby={`${hid}-h`} className={cn("su-ht mx-auto flex w-full max-w-[640px] flex-col gap-3 rounded-2xl border border-border bg-card px-5 py-4 shadow-xs", className)} style={{ ["--su-ht-life" as string]: `${decay * 3}ms` }}>
      <style href="su-heat-trail" precedence="default">
        {CSS}
      </style>
      <MotionStyle />
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 id={`${hid}-h`} className="text-[14px] font-semibold">
          {title ?? (streaming ? "Thinking" : `Thought for ${duration(total)}`)}
        </h3>
        {streaming && title === undefined && <span className="text-[12.5px] text-muted-foreground tabular-nums">{duration(total)}</span>}
        {topStep && (
          <span className="ml-auto text-[12.5px] text-muted-foreground">
            Most effort: <span className="font-medium text-foreground">{topStep.label}</span> · {pct(max)}%
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <ul aria-label={measure === "time" ? "Effort by step, by time spent" : "Effort by step, by tokens written"} className="flex h-2.5 w-full gap-0.5">
          {steps.map((s, i) => (
            <li key={s.id} className="flex min-w-1.5" style={{ flexGrow: values[i]! / sum, flexBasis: 0 }}>
              <button
                type="button"
                aria-label={`${s.label}: ${unit(s, values[i]!)}, ${pct(values[i]!)}% of the effort`}
                title={`${s.label} · ${unit(s, values[i]!)} · ${pct(values[i]!)}%`}
                onClick={() => select(s.id)}
                className={cn("h-full w-full rounded-[3px] transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) hover:opacity-80", SHADE[level(values[i]!, max)], focusRing)}
              />
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="flex items-center justify-end gap-1 text-[11px] text-muted-foreground">
          Less
          {SHADE.map((c) => (
            <span key={c} className={cn("size-2 rounded-[2px]", c)} />
          ))}
          More
        </div>
      </div>
      <ol className="flex flex-col gap-3 border-t pt-3">
        {steps.map((s, i) => {
          const live = streaming && i === steps.length - 1;
          const cold = initial.get(s.id) ?? 0;
          return (
            <li key={s.id} ref={(el) => void (el ? rows.current.set(s.id, el) : rows.current.delete(s.id))} className="flex flex-col gap-1">
              <div className="flex items-baseline gap-2 text-[12.5px]">
                <span aria-hidden="true" className={cn("size-1.5 shrink-0 translate-y-[-1px] self-center rounded-full", SHADE[level(values[i]!, max)])} />
                <span key={flash?.id === s.id ? flash.n : 0} className={cn("min-w-0 truncate px-0.5 font-medium", flash?.id === s.id && "su-m-flash")}>
                  {s.label}
                </span>
                <span className="ml-auto shrink-0 text-muted-foreground tabular-nums">
                  {live && "Now · "}
                  {measure === "time" ? duration(s.ms) : `${values[i]} tok`}
                  {(steps.length > 1 || !live) && ` · ${pct(values[i]!)}%`}
                </span>
              </div>
              <p className="pl-3.5 text-[13px] leading-[1.6] text-muted-foreground">
                {words(s.text).map((w, j) => (
                  <span key={j} className={j >= cold ? "su-ht-w" : undefined}>
                    {w}
                  </span>
                ))}
              </p>
            </li>
          );
        })}
      </ol>
      <span role="status" className="sr-only">
        {said}
      </span>
    </section>
  );
}

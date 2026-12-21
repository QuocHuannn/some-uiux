"use client";
/** @registry name="step-layers" type="ui" title="Step Layers" description="Steps drawn as an isometric stack of plates beside a numbered list. Picking a step, in the list or on its plate, lifts that plate, tints it in the accent and opens the step's note; arrow keys walk the list." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/step-layers/index.tsx @dae24ee. */

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";

export interface StepLayer {
  id: string;
  label: string;
  /** A short note, shown under the active step in the list. */
  description?: ReactNode;
  /** A small glyph printed on the plate (16px icon). */
  mark?: ReactNode;
}

export interface StepLayersProps {
  /** Two to five steps; the first is the top plate. */
  steps: readonly StepLayer[];
  /** Active step (controlled). */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Accessible name of the list. */
  label?: string;
  className?: string;
}

const MAX = 5;
/** Plate box in px (before the isometric turn) and the vertical step between plates. */
const W = 200;
const H = 187;
const GAP = 56;
const LIFT = 10;

export function StepLayers({ steps: all, index: indexProp, defaultIndex = 0, onIndexChange, label = "Steps", className }: StepLayersProps) {
  const steps = all.slice(0, MAX);
  const [local, setLocal] = useState(defaultIndex);
  const last = Math.max(0, steps.length - 1);
  const active = Math.min(last, Math.max(0, indexProp ?? local));
  const list = useRef<HTMLOListElement>(null);
  const baseId = useId();

  const pick = (i: number, focus = false) => {
    const next = Math.min(last, Math.max(0, i));
    if (focus) list.current?.querySelectorAll<HTMLButtonElement>("[data-su-step]")[next]?.focus();
    if (next === active) return;
    setLocal(next);
    onIndexChange?.(next);
  };

  const onKey = (e: KeyboardEvent<HTMLOListElement>) => {
    // Left and Right follow the reading direction: in RTL, Left moves forward.
    const fwd = getComputedStyle(e.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const back = fwd === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
    const moves: Record<string, number> = { ArrowDown: active + 1, [fwd]: active + 1, ArrowUp: active - 1, [back]: active - 1, Home: 0, End: last };
    const to = moves[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(to, true);
  };

  if (steps.length === 0) return null;
  const stackH = last * GAP + H + LIFT;

  return (
    <div className={cn("grid w-full items-center gap-8 sm:grid-cols-[280px_minmax(0,1fr)]", className)} data-su-step-layers="">
      <MotionStyle />
      {/* The stack is a picture of the list: pointer users may click a plate, everyone else uses the list. */}
      <div aria-hidden="true" className="relative mx-auto w-[280px]" style={{ height: stackH }}>
        {steps.map((step, i) => {
          const on = i === active;
          return (
            <div
              key={step.id}
              onClick={() => pick(i)}
              className="absolute left-[40px] cursor-pointer transition-transform duration-[370ms] ease-(--su-ease-out) [transform-style:preserve-3d] motion-reduce:transition-none"
              style={{ top: LIFT, width: W, height: H, zIndex: steps.length - i, transform: `translateY(${i * GAP - (on ? LIFT : 0)}px) scale(${on ? 1.025 : 1})` }}
            >
              <div className="absolute inset-0 [transform-style:preserve-3d] [transform:rotateX(54.7356deg)_rotateZ(45deg)]">
                {/* Two slabs under the face give the plate its thickness. */}
                <div className={cn("absolute inset-0 rounded-3xl border [transform:translateZ(-7px)]", on ? "border-chart-1/45 bg-[color-mix(in_oklab,var(--chart-1)_30%,var(--card))]" : "border-border bg-[color-mix(in_oklab,var(--muted),var(--foreground)_7%)]")} />
                <div className={cn("absolute inset-0 rounded-3xl border [transform:translateZ(-3.5px)]", on ? "border-chart-1/35 bg-[color-mix(in_oklab,var(--chart-1)_18%,var(--card))]" : "border-border bg-card")} />
                <div className={cn("absolute inset-0 overflow-hidden rounded-3xl border bg-card transition-colors duration-(--su-dur) motion-reduce:transition-none", on ? "border-chart-1/50 text-foreground" : "border-[color-mix(in_oklab,var(--border),var(--foreground)_10%)] text-muted-foreground")}>
                  <div className={cn("pointer-events-none absolute inset-0 bg-linear-to-br from-chart-1/20 via-chart-1/10 to-chart-1/5 transition-opacity duration-[370ms] motion-reduce:transition-none", on ? "opacity-100" : "opacity-0")} />
                  <div className="pointer-events-none absolute inset-px rounded-[inherit] border border-background/45" />
                  <div className={cn("absolute left-3 top-3 grid size-7 place-items-center rounded-lg border border-border bg-card transition-opacity duration-[370ms] motion-reduce:transition-none [&_svg]:size-4", on ? "opacity-100" : "opacity-50")}>
                    {step.mark ?? <span className="text-[11px] font-semibold tabular-nums">{i + 1}</span>}
                  </div>
                  {on ? (
                    <p className="absolute inset-x-0 bottom-6 px-4 text-[15px] font-semibold leading-tight tracking-tight">{step.label}</p>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ol ref={list} aria-label={label} onKeyDown={onKey} className="grid gap-1">
        {steps.map((step, i) => {
          const on = i === active;
          const noteId = `${baseId}-${i}`;
          return (
            <li key={step.id} className={cn("rounded-xl transition-colors duration-(--su-dur) motion-reduce:transition-none", on && "bg-muted/60")}>
              <button
                type="button"
                data-su-step=""
                tabIndex={on ? 0 : -1}
                aria-current={on ? "step" : undefined}
                aria-describedby={on && step.description ? noteId : undefined}
                onClick={() => pick(i)}
                className={cn("flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-start", focusRing)}
              >
                <span className={cn("grid size-6 flex-none place-items-center rounded-full border text-[12px] font-semibold tabular-nums transition-colors duration-(--su-dur) motion-reduce:transition-none", on ? "border-chart-1 bg-chart-1/15 text-foreground" : "border-border text-muted-foreground")}>
                  {i + 1}
                </span>
                <span className={cn("min-w-0 text-[14px] leading-5", on ? "font-medium text-foreground" : "text-muted-foreground")}>{step.label}</span>
              </button>
              {step.description ? (
                <Fold open={on}>
                  <p id={noteId} className="pb-3 ps-12 pe-3 text-[13px] leading-5 text-muted-foreground">
                    {step.description}
                  </p>
                </Fold>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

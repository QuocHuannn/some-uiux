"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { count, fromFraction, parseTyped, stepValue, toFraction, type Tick } from "./pricing-calculator-utils";

export const RULE = "border-[color-mix(in_srgb,var(--foreground)_10%,transparent)]";

export interface CalcControlProps {
  label: string;
  /** Names the number box and buttons: "Team size, number of seats". */
  ariaLabel: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  scale: "linear" | "log";
  /** aria-valuetext, e.g. "20 seats, Team plan". */
  valueText: string;
  onChange: (v: number) => void;
  /** Where the recommended plan changes, with the plan names. */
  ticks: (Tick & { name: ReactNode })[];
  locale: string;
  /** A polite line under the slider. */
  notice?: ReactNode;
  /** Keep room for the notice under the slider (default). */
  reserve?: boolean;
  className?: string;
}

function StepButton({ dir, label, disabled, onClick }: { dir: "-" | "+"; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`${dir === "-" ? "Decrease" : "Increase"} ${label}`}
      disabled={disabled}
      onClick={onClick}
      className={cn("grid size-8 place-items-center rounded-[9px] border bg-background text-muted-foreground outline-none hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40", RULE, focusRing)}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d={dir === "-" ? "M3.5 8h9" : "M3.5 8h9M8 3.5v9"} />
      </svg>
    </button>
  );
}

function NumberBox({ value, min, max, ariaLabel, locale, onCommit, onStep }: { value: number; min: number; max: number; ariaLabel: string; locale: string; onCommit: (v: number) => void; onStep: (dir: 1 | -1) => void }) {
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text === null) return;
    const n = parseTyped(text);
    setText(null);
    if (n !== null) onCommit(Math.min(max, Math.max(min, n)));
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      setText(null);
      onStep(e.key === "ArrowUp" ? 1 : -1);
    } else if (e.key === "Escape") setText(null);
  };
  return (
    <input
      inputMode="decimal"
      aria-label={ariaLabel}
      value={text ?? count(value, locale)}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={onKey}
      className={cn("h-8 w-24 rounded-[9px] border bg-background px-2.5 text-right text-[14px] font-normal tabular-nums outline-none", RULE, focusRing)}
    />
  );
}

/** A labelled slider with a number box, step buttons and ticks that name the plan starting to fit. */
export function CalcControl({ label, ariaLabel, unit, value, min, max, step, scale, valueText, onChange, ticks, locale, notice, reserve = true, className }: CalcControlProps) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const ticksRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const drag = useRef(false);

  useEffect(() => {
    const el = ticksRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const frac = toFraction(value, min, max, scale);
  const at = (e: PointerEvent) => {
    const r = track.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    onChange(fromFraction((e.clientX - r.left) / r.width, min, max, step, scale));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    let next: number | null = null;
    if (k === "ArrowRight" || k === "ArrowUp") next = stepValue(value, 1, false, min, max, step, scale);
    else if (k === "ArrowLeft" || k === "ArrowDown") next = stepValue(value, -1, false, min, max, step, scale);
    else if (k === "PageUp") next = stepValue(value, 1, true, min, max, step, scale);
    else if (k === "PageDown") next = stepValue(value, -1, true, min, max, step, scale);
    else if (k === "Home") next = min;
    else if (k === "End") next = max;
    if (next === null) return;
    e.preventDefault();
    onChange(next);
  };

  // A plan is named once per slider, and a label that would overlap the one before it stays hidden.
  let lastRight = -Infinity;
  const named = new Set<string>();
  const marks: { t: (typeof ticks)[number]; x: number; show: boolean; nearEnd: boolean }[] = [];
  for (const t of ticks) {
    const x = toFraction(t.value, min, max, scale) * width;
    const w = typeof t.name === "string" ? t.name.length * 6.6 + 4 : 40;
    const nearEnd = x + w / 2 > width;
    const left = t.first ? 0 : nearEnd ? width - w : x - w / 2;
    const show = width > 0 && !named.has(t.planId) && left >= lastRight + 8;
    if (show) {
      named.add(t.planId);
      lastRight = left + w;
    }
    marks.push({ t, x, show, nearEnd });
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <label htmlFor={`${id}-slider`} className="text-[14px] font-medium">
          {label}
        </label>
        <span className="inline-flex items-center gap-2">
          <StepButton dir="-" label={ariaLabel} disabled={value <= min} onClick={() => onChange(stepValue(value, -1, false, min, max, step, scale))} />
          <NumberBox value={value} min={min} max={max} ariaLabel={ariaLabel} locale={locale} onCommit={onChange} onStep={(d) => onChange(stepValue(value, d, false, min, max, step, scale))} />
          <StepButton dir="+" label={ariaLabel} disabled={value >= max} onClick={() => onChange(stepValue(value, 1, false, min, max, step, scale))} />
          <span className="text-[14px] text-muted-foreground">{unit}</span>
        </span>
      </div>
      <div className="select-none">
        <div
          ref={track}
          className="relative h-8 touch-none cursor-pointer"
          onPointerDown={(e) => {
            drag.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            at(e);
            e.currentTarget.querySelector<HTMLElement>("[role=slider]")?.focus();
          }}
          onPointerMove={(e) => drag.current && at(e)}
          onPointerUp={() => (drag.current = false)}
          onPointerCancel={() => (drag.current = false)}
        >
          <div className="group absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)]">
            <div className="h-full rounded-full bg-[color-mix(in_srgb,var(--foreground)_42%,transparent)]" style={{ width: `${frac * 100}%` }} />
            <div
              id={`${id}-slider`}
              role="slider"
              tabIndex={0}
              aria-label={label}
              aria-orientation="horizontal"
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={value}
              aria-valuetext={valueText}
              onKeyDown={onKeyDown}
              className={cn("absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground bg-background outline-none", focusRing)}
              style={{ left: `${frac * 100}%` }}
            />
          </div>
        </div>
        <div ref={ticksRef} aria-hidden="true" className="relative h-6">
          {marks.map(({ t, x, show, nearEnd }, i) => (
            <span key={i}>
              {!t.first && <span className="absolute top-0.5 size-1 -translate-x-1/2 rounded-full bg-[color-mix(in_srgb,var(--foreground)_30%,transparent)]" style={{ left: `${(x / Math.max(width, 1)) * 100}%` }} />}
              {show && (
                <span
                  className="absolute top-2 text-[12px] leading-4 whitespace-nowrap text-muted-foreground"
                  style={{ left: `${(x / Math.max(width, 1)) * 100}%`, transform: t.first ? "none" : nearEnd ? "translateX(-100%)" : "translateX(-50%)" }}
                >
                  {t.name}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
      <div className={cn(reserve ? "mt-1 min-h-4 @xl:min-h-6" : notice ? "mt-1" : "")} aria-live="polite">
        {notice}
      </div>
    </div>
  );
}

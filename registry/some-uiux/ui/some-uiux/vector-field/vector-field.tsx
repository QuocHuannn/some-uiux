"use client";
/** @registry name="vector-field" type="ui" title="Vector Field" description="Two to four numbers as one settings row (an offset, a size, a scale, a colour channel set): one scrubbable field per axis, and a link that keeps their proportions so scaling one axis scales the rest." */
/* Adapted from ouestlabs/audio-ui (MIT, © 2025 Ouest Labs) apps/www/src/registry/bases/audio-ui/elements/vector-field.tsx @35c14c8.
   Rewritten for some-uiux without the UI SDK kernel: the axes are the kit's ScrubInput, the link is a pressed toggle, and the
   proportional move keeps linked axes on the step grid and inside the range. */

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ScrubInput, type ScrubInputChangeDetails } from "@/components/ui/some-uiux/scrub-input/scrub-input";

export interface VectorFieldProps {
  /** One number per axis, two to four (controlled). */
  value?: readonly number[];
  /** Starting numbers. Default [0, 0]. */
  defaultValue?: readonly number[];
  /** Every change of any axis, as the whole vector. */
  onValueChange?: (value: number[]) => void;
  /** Once a change settles: a scrub ends, a typed value is applied, a key step lands. */
  onValueCommit?: (value: number[]) => void;
  min?: number;
  max?: number;
  /** Default 1. Shift scrubs and steps ten times coarser, Alt ten times finer. */
  step?: number;
  /** Letters of the axes, the scrub handles. Default X, Y, Z, W. */
  axes?: readonly string[];
  /** The unit after each number, e.g. "px". */
  unit?: string;
  /** Show the link toggle that keeps the axes' proportions. */
  linkable?: boolean;
  /** Linked (controlled). */
  linked?: boolean;
  defaultLinked?: boolean;
  onLinkedChange?: (linked: boolean) => void;
  /** Visible name; each axis is read as the name and its letter ("Offset X"). */
  label?: ReactNode;
  "aria-label"?: string;
  /** "inline": the label on the left, the axes on the right (stacks below 420px of width). "stack": the label above. Default "stack". */
  layout?: "inline" | "stack";
  /** 28 or 32px fields. Default "md". */
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

const AXES = ["X", "Y", "Z", "W"];

const decimals = (step: number) => {
  const dot = String(step).indexOf(".");
  return dot < 0 ? 0 : String(step).length - dot - 1;
};

/**
 * The vector with axis `index` at `next`. Unlinked, or linked while that axis was 0, it moves alone; linked, every other
 * axis is scaled by the same ratio from the proportions it was linked at, then put on the step grid and in the range.
 */
export function moveAxis(
  vector: readonly number[],
  index: number,
  next: number,
  proportions: readonly number[] | null,
  { min = -Infinity, max = Infinity, step = 1 }: { min?: number; max?: number; step?: number } = {},
): number[] {
  const from = proportions?.[index] ?? 0;
  if (!proportions || from === 0) return vector.map((v, i) => (i === index ? next : v));
  const ratio = next / from;
  const base = Number.isFinite(min) ? min : 0;
  return vector.map((v, i) => {
    if (i === index) return next;
    const scaled = (proportions[i] ?? v) * ratio;
    const snapped = base + Math.round((scaled - base) / step) * step;
    return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals(step)));
  });
}

const LinkIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true">
    {on ? (
      <>
        <path d="M6.5 9.5l3-3" />
        <path d="M7 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 014.5 9l1-1" />
      </>
    ) : (
      <>
        <path d="M7 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 014.5 9l1-1" />
        <path d="M3 3l1.5 1.5M13 13l-1.5-1.5" />
      </>
    )}
  </svg>
);

/**
 * Two to four numbers as one row. Each axis is a ScrubInput: drag its letter to scrub (Shift coarse, Alt fine), type a
 * value or a sum, step it with the arrows. With `linkable`, a toggle keeps the axes' proportions from the moment it was
 * pressed, as a width and height do.
 */
export function VectorField({
  value,
  defaultValue = [0, 0],
  onValueChange,
  onValueCommit,
  min,
  max,
  step = 1,
  axes = AXES,
  unit,
  linkable = false,
  linked: linkedProp,
  defaultLinked = false,
  onLinkedChange,
  label,
  "aria-label": ariaLabel,
  layout = "stack",
  size = "md",
  disabled = false,
  className,
}: VectorFieldProps) {
  const [own, setOwn] = useState<readonly number[]>(defaultValue);
  const vector = value ?? own;
  const latest = useRef(vector);
  useLayoutEffect(() => {
    latest.current = vector;
  });
  // The vector as it was when linked: the proportions the axes keep.
  const [proportions, setProportions] = useState<readonly number[] | null>(defaultLinked ? (value ?? defaultValue) : null);
  const linked = linkedProp ?? proportions !== null;
  // A controlled link that changed from outside: unlinked drops the kept proportions (a later link must not reuse stale
  // ones), linked without a press here keeps the vector as it is now (so repeated moves do not drift by rounding).
  if (linkedProp !== undefined && linkedProp !== (proportions !== null)) setProportions(linkedProp ? vector : null);
  const kept = linked ? (proportions ?? vector) : null;

  const base = useId();
  const labelId = `${base}-label`;
  const name = typeof label === "string" ? label : ariaLabel;

  const toggleLink = () => {
    const next = !linked;
    setProportions(next ? latest.current : null);
    onLinkedChange?.(next);
  };

  const change = (index: number, next: number, details: ScrubInputChangeDetails) => {
    const updated = moveAxis(latest.current, index, next, kept, { min, max, step });
    latest.current = updated;
    setOwn(updated);
    onValueChange?.(updated);
    // A reset by double click settles at once, as a key step does.
    if (details.source === "reset") onValueCommit?.(updated);
  };

  const axesRow = (
    <div className="flex min-w-0 flex-1 items-center gap-1.5">
      {linkable ? (
        <button
          type="button"
          aria-pressed={linked}
          aria-label={name ? `Keep ${name} proportions` : "Keep proportions"}
          disabled={disabled}
          onClick={toggleLink}
          className={cn(
            "grid flex-none place-items-center rounded-[8px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none disabled:cursor-not-allowed [&_svg]:size-3.5",
            size === "sm" ? "size-7 pointer-coarse:size-9" : "size-8 pointer-coarse:size-10",
            linked
              ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_14%,transparent)] text-[color:var(--su-accent,var(--primary))]"
              : "text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] hover:text-foreground",
            focusRing,
          )}
        >
          <LinkIcon on={linked} />
        </button>
      ) : null}
      <div className="grid min-w-0 flex-1 gap-1.5" style={{ gridTemplateColumns: `repeat(${vector.length}, minmax(0, 1fr))` }}>
        {vector.map((n, i) => {
          const letter = axes[i] ?? AXES[i] ?? String(i + 1);
          return (
            <ScrubInput
              key={letter}
              label={letter}
              aria-label={name ? `${name} ${letter}` : letter}
              value={n}
              onValueChange={(next, details) => change(i, next, details)}
              onValueCommit={(_, details) => {
                if (details.source !== "reset") onValueCommit?.([...latest.current]);
              }}
              min={min}
              max={max}
              step={step}
              unit={unit}
              resetValue={defaultValue[i]}
              track={false}
              size={size}
              disabled={disabled}
            />
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      role="group"
      aria-labelledby={label ? labelId : undefined}
      aria-label={label ? undefined : ariaLabel}
      data-disabled={disabled ? "" : undefined}
      className={cn("@container min-w-0", className)}
    >
      <div className={cn("flex min-w-0 flex-col gap-1.5", layout === "inline" && "@[420px]:flex-row @[420px]:items-center @[420px]:gap-3")}>
        {label ? (
          <span
            id={labelId}
            className={cn(
              "min-w-0 truncate font-medium",
              size === "sm" ? "text-[12px]" : "text-[12.5px]",
              layout === "inline" && "@[420px]:w-[34%] @[420px]:flex-none",
              disabled ? "text-muted-foreground" : "text-foreground",
            )}
          >
            {label}
          </span>
        ) : null}
        {axesRow}
      </div>
    </div>
  );
}

export default VectorField;

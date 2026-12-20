"use client";
/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/ui/quantity-slider.tsx @2898c0d. */

/**
 * QuantitySlider: how much to order, set three ways at once. A − value + field for exact amounts, a slider with
 * labelled stops for quick ones, and an optional unit switch (grams or kilos, single tins or cases) that keeps the
 * same amount and snaps it to the new unit's step. The live total rolls beside it and is announced once the value
 * settles. Values come in and go out in base units, so switching units never changes what the app stores.
 *
 * Built from the kit NumberField, Slider and SegmentedControl. Changes from the source: kit parts instead of native
 * inputs, the kit Odometer for the total, a settled-value announcement instead of a live region on every drag step,
 * marks that stay inside the track and a hidden input that submits base units.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Odometer } from "@/lib/some-uiux/motion";
import { NumberField } from "../number-field/number-field";
import { Slider } from "../slider";
import { SegmentedControl } from "../segmented-control";

export interface QuantityUnit {
  id: string;
  label: string;
  /** How many base units one of this unit holds (kg → 1000 when the base is grams). */
  factor: number;
  /** Step in this unit. Default: the base step divided by `factor`. */
  step?: number;
}

export interface QuantitySliderProps {
  /** Amount in base units (controlled). */
  value?: number;
  defaultValue?: number;
  /** Called with the amount in base units. */
  onValueChange?: (value: number) => void;
  /** Limits and step, in base units. */
  min?: number;
  max?: number;
  step?: number;
  /** Price of one base unit. No total without it. */
  unitPrice?: number;
  /** Total text. Default: US dollars. */
  formatTotal?: (total: number) => string;
  /** Numbers in the marks and spoken values. */
  formatValue?: (value: number) => string;
  /** Units to switch between; the first is the default. */
  units?: QuantityUnit[];
  unit?: string;
  defaultUnit?: string;
  onUnitChange?: (unitId: string) => void;
  /** Labelled stops under the slider; 0 hides them. */
  ticks?: number;
  disabled?: boolean;
  /** Submitted with forms, in base units. */
  name?: string;
  label?: ReactNode;
  totalLabel?: ReactNode;
  className?: string;
}

const clean = (n: number) => Math.round(n * 1e6) / 1e6;
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const plain = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });

/**
 * About `count` stops from `lo` to `hi` on round numbers (1, 2, 2.5 or 5 × 10ⁿ, and a multiple of the step), always
 * with both ends; an inner stop too close to an end is dropped so labels never collide.
 */
function niceTicks(lo: number, hi: number, count: number, step: number) {
  const raw = (hi - lo) / Math.max(1, count - 1);
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const nice = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((n) => n >= raw - 1e-9) ?? 10 * mag;
  const every = Math.max(step, clean(Math.round(nice / step) * step));
  const out = [lo];
  for (let v = clean(Math.ceil((lo + 1e-9) / every) * every); v < hi - 1e-9; v = clean(v + every)) if (v - lo >= every * 0.4 && hi - v >= every * 0.4) out.push(v);
  out.push(hi);
  return [...new Set(out)];
}

export function QuantitySlider({
  value,
  defaultValue,
  onValueChange,
  min = 1,
  max = 100,
  step: baseStep = 1,
  unitPrice,
  formatTotal = (n) => usd.format(n),
  formatValue = (n) => plain.format(n),
  units,
  unit: unitProp,
  defaultUnit,
  onUnitChange,
  ticks = 5,
  disabled = false,
  name,
  label = "Quantity",
  totalLabel = "Total",
  className,
}: QuantitySliderProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue ?? min);
  const amount = value ?? own;
  const [ownUnit, setOwnUnit] = useState(defaultUnit ?? units?.[0]?.id);
  const unit = units?.find((u) => u.id === (unitProp ?? ownUnit)) ?? units?.[0];

  // Everything shown is in the selected unit: its step, and the limits rounded inward to that step.
  const scaleOf = (u?: QuantityUnit) => {
    const f = u?.factor ?? 1;
    const s = u?.step && u.step > 0 ? u.step : baseStep / f;
    const lo = clean(Math.ceil(min / f / s - 1e-9) * s);
    const hi = Math.max(lo, clean(Math.floor(max / f / s + 1e-9) * s));
    const snap = (v: number) => Math.max(lo, Math.min(hi, clean(Math.round(v / s) * s)));
    return { f, s, lo, hi, snap };
  };
  const { f, s, lo, hi, snap } = scaleOf(unit);
  const shown = snap(amount / f);
  // What the field shows, in base units: the total and the form use this, so a value off the step never disagrees.
  const shownBase = clean(shown * f);

  const commit = (base: number) => {
    const next = clean(Math.max(min, Math.min(max, base)));
    if (value === undefined) setOwn(next);
    if (next !== amount) onValueChange?.(next);
  };
  const setShown = (v: number) => commit(snap(v) * f);

  const marks = ticks > 1 ? niceTicks(lo, hi, ticks, s).map((v) => ({ value: v, label: formatValue(v) })) : undefined;
  const total = unitPrice !== undefined ? unitPrice * shownBase : null;

  // Say the total once the amount stops changing, not on every drag step.
  const [said, setSaid] = useState("");
  const text = `${formatValue(shown)}${unit ? ` ${unit.label}` : ""}${total !== null ? `, ${formatTotal(total)}` : ""}`;
  const initial = useRef(text);
  const changed = useRef(false);
  useEffect(() => {
    if (!changed.current && text === initial.current) return;
    changed.current = true;
    const t = window.setTimeout(() => setSaid(text), 600);
    return () => window.clearTimeout(t);
  }, [text]);

  return (
    <div data-slot="quantity-slider" className={cn("grid w-full gap-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
          {label}
        </label>
        {units && units.length > 1 && (
          <SegmentedControl
            aria-label="Unit"
            size="sm"
            disabled={disabled}
            value={unit?.id ?? ""}
            onValueChange={(next) => {
              const u = units.find((x) => x.id === next);
              if (!u) return;
              if (unitProp === undefined) setOwnUnit(u.id);
              onUnitChange?.(u.id);
              // Same amount, snapped to the new unit's step.
              const sc = scaleOf(u);
              commit(sc.snap(amount / sc.f) * sc.f);
            }}
            options={units.map((u) => ({ value: u.id, label: u.label }))}
          />
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <NumberField
          id={id}
          size="lg"
          stepper="split"
          className="w-44"
          value={shown}
          min={lo}
          max={hi}
          step={s}
          disabled={disabled}
          suffix={unit?.label}
          formatOptions={{ maximumFractionDigits: 3 }}
          locale="en-US"
          onValueChange={(v) => v !== null && setShown(v)}
          incrementLabel={`Add ${formatValue(s)}${unit ? ` ${unit.label}` : ""}`}
          decrementLabel={`Remove ${formatValue(s)}${unit ? ` ${unit.label}` : ""}`}
        />
        {total !== null && (
          <div className="text-end">
            <p className="text-[12px] text-muted-foreground">{totalLabel}</p>
            <p className="text-2xl font-semibold tracking-tight">
              <Odometer value={Math.round(total * 100)} format={(n) => formatTotal(n / 100)} />
            </p>
          </div>
        )}
      </div>
      <Slider
        aria-label={typeof label === "string" ? label : "Quantity"}
        value={shown}
        min={lo}
        max={hi}
        step={s}
        disabled={disabled}
        marks={marks}
        formatValue={(v) => `${formatValue(v)}${unit ? ` ${unit.label}` : ""}`}
        onValueChange={(v) => setShown(v)}
      />
      {name && <input type="hidden" name={name} value={shownBase} />}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

export default QuantitySlider;

"use client";
/** @registry name="parameter-slider" type="ui" title="Parameter Slider" description="Numbers an agent proposes in its reply, on sliders the person can tune before applying: each shows the proposed value on its track and what it was once changed, Reset returns to the proposal, and Apply sends the values and leaves a receipt." */
// Adapted from assistant-ui/tool-ui (MIT, © 2025 AgentbaseAI Inc.) apps/www/components/tool-ui/parameter-slider/parameter-slider.tsx @49a8702.

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Slider } from "@/components/ui/some-uiux/slider";
import { cn } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, AnswerCardHeader, FooterNote, LiveNote, ReceiptNote, ResetGlyph, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

export interface ParameterSpec {
  id: string;
  label: string;
  min: number;
  max: number;
  /** Default 1. */
  step?: number;
  /** The value the agent proposes. Shown as a tick on the track and restored by Reset. */
  value: number;
  /** Appended to the number as is: "%", " ms", " tokens". */
  unit?: string;
  /** Decimals shown. Default: as many as `step` has. */
  precision?: number;
  description?: string;
  disabled?: boolean;
}

export type ParameterValues = Record<string, number>;

const decimals = (n: number) => (Number.isInteger(n) ? 0 : Math.min(6, String(n).split(".")[1]?.length ?? 0));

/** The number as the card shows it: the parameter's precision and unit. */
export function formatParameter(p: ParameterSpec, v: number): string {
  const digits = p.precision ?? decimals(p.step ?? 1);
  // A fixed locale: the server's default can differ from the browser's and break hydration.
  return `${v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}${p.unit ?? ""}`;
}

/** The proposed values, clamped into range: the starting point and what Reset returns to. */
export function proposedValues(params: ParameterSpec[]): ParameterValues {
  return Object.fromEntries(params.map((p) => [p.id, Math.min(p.max, Math.max(p.min, p.value))]));
}

export interface ParameterSliderProps {
  params: ParameterSpec[];
  title?: ReactNode;
  description?: ReactNode;
  /** Values by parameter id. Controlled. A missing id uses the proposal. */
  value?: ParameterValues;
  defaultValue?: ParameterValues;
  onValueChange?: (value: ParameterValues) => void;
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Sends every value. A promise shows a pending state; a rejection keeps the card open with the reason. */
  onSubmit?: (value: ParameterValues) => void | Promise<unknown>;
  /** Default "Apply". */
  submitLabel?: string;
  /** Default "Applied". */
  submittedLabel?: string;
  disabled?: boolean;
  /** Default "No longer taking changes". */
  disabledNote?: ReactNode;
  className?: string;
}

/**
 * Proposed numbers on sliders. Each row names the parameter, shows the value and, once moved, the proposal it came
 * from; the proposal is a tick on the track. Reset puts every slider back. Apply sends the values; the receipt lists
 * them with what changed. Sliders take arrows, PageUp and PageDown, Home and End.
 */
export function ParameterSlider({
  params,
  title,
  description,
  value,
  defaultValue,
  onValueChange,
  submitted,
  defaultSubmitted,
  onSubmit,
  submitLabel = "Apply",
  submittedLabel = "Applied",
  disabled = false,
  disabledNote = "No longer taking changes",
  className,
}: ParameterSliderProps) {
  const uid = useId();
  const proposed = proposedValues(params);
  const [own, setOwn] = useState<ParameterValues>(() => ({ ...proposed, ...(defaultValue ?? {}) }));
  const values: ParameterValues = { ...proposed, ...(value ?? own) };
  const { done, pending, error, submit, clearError } = useAnswerSubmit<[ParameterValues]>({ submitted, defaultSubmitted, onSubmit, disabled });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const locked = done || pending || disabled;
  const changed = params.filter((p) => values[p.id] !== proposed[p.id]);

  const set = (next: ParameterValues) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const out = () => Object.fromEntries(params.map((p) => [p.id, values[p.id]!]));
  const summary = params.map((p) => `${p.label} ${formatParameter(p, values[p.id]!)}`).join(", ");

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="parameter-slider"
      data-state={done ? "submitted" : pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={title ? `${uid}-t` : undefined}
      aria-label={title ? undefined : "Parameters"}
      aria-busy={pending || undefined}
      className={cn(answerCardClass, "max-w-md", className)}
    >
      <AnswerCardHeader id={`${uid}-t`} title={title} description={description} />
      {done ? (
        <dl className="grid gap-1.5" aria-label="Applied values">
          {params.map((p) => {
            const moved = values[p.id] !== proposed[p.id];
            return (
              <div key={p.id} className="flex items-baseline justify-between gap-3 rounded-xl bg-muted/50 px-3 py-2">
                <dt className="min-w-0 text-muted-foreground">{p.label}</dt>
                <dd className="flex shrink-0 items-baseline gap-2 tabular-nums">
                  {moved ? <span className="text-[12px] text-muted-foreground line-through decoration-foreground/30">{formatParameter(p, proposed[p.id]!)}</span> : null}
                  <span className="font-medium text-foreground">{formatParameter(p, values[p.id]!)}</span>
                  {moved ? <span className="sr-only">, changed from the proposal</span> : null}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <div className="grid gap-5">
          {params.map((p) => {
            const v = values[p.id]!;
            const moved = v !== proposed[p.id];
            const off = locked || !!p.disabled;
            return (
              <div key={p.id} data-param={p.id} className="grid gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span id={`${uid}-${p.id}`} className={cn("min-w-0 text-[13.5px] font-medium", p.disabled && "text-muted-foreground")}>
                    {p.label}
                  </span>
                  <span className="flex shrink-0 items-baseline gap-2 tabular-nums" aria-hidden="true">
                    {moved ? <span className="text-[12px] text-muted-foreground">was {formatParameter(p, proposed[p.id]!)}</span> : null}
                    <span className={cn("text-[13.5px]", moved ? "font-semibold text-foreground" : "text-muted-foreground")}>{formatParameter(p, v)}</span>
                  </span>
                </div>
                <Slider
                  aria-label={p.label}
                  value={v}
                  min={p.min}
                  max={p.max}
                  step={p.step ?? 1}
                  marks={[{ value: proposed[p.id]! }]}
                  formatValue={(n) => formatParameter(p, n)}
                  disabled={off}
                  size="sm"
                  onValueChange={(n) => {
                    clearError();
                    set({ ...values, [p.id]: n });
                  }}
                />
                <div className="flex items-start justify-between gap-3 text-[12px] leading-snug text-muted-foreground tabular-nums">
                  <span aria-hidden="true">{formatParameter(p, p.min)}</span>
                  {p.description ? <span className="min-w-0 text-center text-pretty">{p.description}</span> : null}
                  <span aria-hidden="true">{formatParameter(p, p.max)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <SubmitError message={done || disabled ? null : error} />
      <AnswerCardFooter>
        {done ? (
          <ReceiptNote>
            {submittedLabel}
            {changed.length ? `, ${changed.length} changed from the proposal` : ", as proposed"}
          </ReceiptNote>
        ) : disabled ? (
          <FooterNote>{disabledNote}</FooterNote>
        ) : (
          <>
            <FooterNote>{changed.length ? `${changed.length} changed` : "As proposed"}</FooterNote>
            <Button
              variant="ghost"
              size="md"
              icon={<ResetGlyph />}
              disabled={!changed.length || pending}
              onClick={() => {
                // The button turns off once nothing differs: keep the keyboard on the first slider that moved back.
                const first = changed[0];
                set({ ...proposed });
                if (first) ref.current?.querySelector<HTMLElement>(`[data-param="${CSS.escape(first.id)}"] [role="slider"]`)?.focus();
              }}
            >
              Reset
            </Button>
            <Button size="md" onClick={() => void submit(out())} loading={pending}>
              {submitLabel}
            </Button>
          </>
        )}
      </AnswerCardFooter>
      <LiveNote>{done ? `${submittedLabel}: ${summary}` : pending ? "Sending" : ""}</LiveNote>
    </section>
  );
}

export default ParameterSlider;

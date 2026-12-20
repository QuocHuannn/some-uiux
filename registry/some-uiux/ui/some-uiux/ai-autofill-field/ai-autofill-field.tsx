"use client";
/** @registry name="ai-autofill-field" type="ui" title="AI Autofill Field" description="Text field for values an AI filled in: each one stays visibly provisional (dashed outline, a soft tint and a source line) until a person accepts it, dismisses it or types over it. AiAutofillGroup runs a staggered batch fill over several fields, with Accept all, per-field retry and a progress hairline." */
// Adapted from knowns-dev/knowns-ui (MIT, © 2026 Knowns Lab) registry/knowns/ui/knowns/ai-autofill-field/ai-autofill-field.tsx (v0.15.0).

import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from "react";
import { MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import {
  acceptAllSuggestions,
  acceptFieldSuggestion,
  autofillDelay,
  autofillSummary,
  beginFieldFill,
  completeFieldFill,
  createAutofillField,
  dismissFieldSuggestion,
  editFieldValue,
  formatConfidence,
  provenanceText,
  type AutofillFieldInput,
  type AutofillFieldState,
  type AutofillStatus,
} from "./ai-autofill-utils";

export type { AutofillFieldInput, AutofillFieldState, AutofillStatus } from "./ai-autofill-utils";
export { autofillSummary, createAutofillField } from "./ai-autofill-utils";

// Keyframes su-af-sweep, su-af-meta and su-af-check ship in the registry item's css.

/* ── Icons (16px grid, 1.6 stroke) ── */

const SparkleIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={cn("size-3", className)}>
    <path d="M8 2c.26 2.55 1.45 3.74 4 4-2.55.26-3.74 1.45-4 4-.26-2.55-1.45-3.74-4-4 2.55-.26 3.74-1.45 4-4Z" />
  </svg>
);

const CheckIcon = ({ className, draw = false }: { className?: string; draw?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-3.5", className)}>
    <path
      d="M3.5 8.5 6.5 11.5 12.5 4.75"
      pathLength={draw ? 1 : undefined}
      strokeDasharray={draw ? 1 : undefined}
      className={draw ? "motion-safe:animate-[su-af-check_var(--su-dur)_var(--su-ease-out)_both]" : undefined}
    />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M4.75 4.75 11.25 11.25M11.25 4.75 4.75 11.25" />
  </svg>
);

const RetryIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <path d="M13 8a5 5 0 1 1-1.35-3.42M13 3.25v2.25h-2.25" />
  </svg>
);

const inlineAction = cn(
  "grid size-6 cursor-pointer place-items-center rounded-[6px] transition-[background-color,color,transform] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] disabled:pointer-events-none pointer-coarse:size-8",
  focusRing,
);

/* ── Single field ── */

export interface AiAutofillFieldProps {
  label: string;
  /** Controlled value. */
  value?: string;
  /** Uncontrolled starting value. */
  defaultValue?: string;
  /** The value the AI proposes; shown in the field while the status is "suggested". */
  suggestedValue?: string;
  /** Controlled lifecycle status. */
  status?: AutofillStatus;
  /** Uncontrolled starting status. Default "empty", or "suggested" when only `suggestedValue` is given. */
  defaultStatus?: AutofillStatus;
  /** Where the suggestion came from, e.g. "Order form, line 3". */
  source?: string;
  /** Model confidence, 0..1 or 0..100, shown beside the source while suggested. */
  confidence?: number;
  /** Message while the status is "error". */
  error?: string;
  placeholder?: string;
  /** Every change (typing, accept, dismiss) with the status it leads to. */
  onValueChange?: (value: string, status: AutofillStatus) => void;
  onAccept?: (value: string) => void;
  onDismiss?: () => void;
  /** Shows Retry in the error state. */
  onRetry?: () => void;
  /** Delay of the provenance line's entrance in a batch, 0..240ms. */
  staggerMs?: number;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
}

/**
 * A text field whose AI-filled value reads as a draft (dashed outline, a soft tint, the source and confidence above)
 * until someone accepts it (the check or Ctrl/Cmd+Enter), dismisses it (the cross or Esc) or types over it.
 */
export function AiAutofillField({
  label,
  value,
  defaultValue,
  suggestedValue = "",
  status,
  defaultStatus,
  source,
  confidence,
  error,
  placeholder,
  onValueChange,
  onAccept,
  onDismiss,
  onRetry,
  staggerMs = 0,
  disabled = false,
  id: idProp,
  name,
  className,
}: AiAutofillFieldProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const metaId = `${id}-meta`;
  const errorId = `${id}-error`;
  const input = useRef<HTMLInputElement>(null);

  const startStatus: AutofillStatus = defaultStatus ?? (defaultValue === undefined && suggestedValue ? "suggested" : defaultValue ? "accepted" : "empty");
  const [ownValue, setOwnValue] = useState(defaultValue ?? (startStatus === "suggested" ? suggestedValue : ""));
  const [ownStatus, setOwnStatus] = useState<AutofillStatus>(startStatus);
  const [previous, setPrevious] = useState(startStatus === "suggested" ? "" : (defaultValue ?? ""));
  const [said, setSaid] = useState("");

  const current = value ?? ownValue;
  const st: AutofillStatus = status ?? ownStatus;
  const suggested = st === "suggested";
  const filling = st === "filling";
  const failed = st === "error";

  const commit = (next: string, nextStatus: AutofillStatus) => {
    if (value === undefined) setOwnValue(next);
    if (status === undefined) setOwnStatus(nextStatus);
    onValueChange?.(next, nextStatus);
  };

  const accept = () => {
    if (!suggested || disabled) return;
    const v = current || suggestedValue;
    commit(v, "accepted");
    onAccept?.(v);
    setSaid(`${label} confirmed.`);
    // The check button goes away with the suggestion: keep focus in the field.
    input.current?.focus();
  };

  const dismiss = () => {
    if ((!suggested && !failed) || disabled) return;
    commit(previous, previous ? "edited" : "dismissed");
    onDismiss?.();
    setSaid(`Suggestion for ${label} dismissed.`);
    input.current?.focus();
  };

  const retry = () => {
    input.current?.focus();
    onRetry?.();
  };

  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setPrevious("");
    commit(next, next.length === 0 ? "empty" : "edited");
  };

  const keyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled || e.nativeEvent.isComposing) return;
    if (suggested && e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      accept();
    } else if ((suggested || failed) && e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    }
  };

  const meta = provenanceText(st, source);
  const pct = suggested ? formatConfidence(confidence) : null;
  const delay = Math.max(0, Math.min(240, Math.round(staggerMs)));
  const describedBy = [meta && metaId, failed && error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)} data-slot="ai-autofill-field" data-status={st}>
      <div className="flex h-4 min-w-0 items-baseline justify-between gap-2">
        <label htmlFor={id} className="shrink-0 text-[13px] leading-4 font-medium text-foreground">
          {label}
        </label>
        {meta && (
          <span
            id={metaId}
            style={suggested && delay ? { animationDelay: `${delay}ms` } : undefined}
            className={cn(
              "inline-flex min-w-0 items-center gap-1 text-[11.5px] leading-4 transition-colors duration-(--su-dur) ease-(--su-ease-out)",
              suggested ? "text-sky-700 motion-safe:animate-[su-af-meta_var(--su-dur)_var(--su-ease-out)_both] dark:text-sky-300" : failed ? "text-red-600 dark:text-red-400" : "text-muted-foreground",
            )}
          >
            {suggested && <SparkleIcon className="shrink-0 text-sky-600 dark:text-sky-400" />}
            {st === "accepted" && <CheckIcon draw className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" />}
            <span className="truncate">{meta}</span>
            {pct && <span className="shrink-0 text-muted-foreground tabular-nums">{pct}</span>}
          </span>
        )}
      </div>

      <div
        className={cn(
          "relative flex h-9 w-full min-w-0 items-center gap-1.5 overflow-hidden rounded-[9px] border px-3 text-[13.5px] pointer-coarse:h-11",
          "transition-[background-color,border-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
          suggested
            ? "border-dashed border-sky-500/55 bg-sky-500/[0.055] dark:border-sky-400/50 dark:bg-sky-400/[0.08]"
            : failed
              ? "border-red-500/60 bg-red-500/[0.04]"
              : filling
                ? "border-transparent bg-muted/60 shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]"
                : "border-transparent bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.04)] dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]",
          "has-[input:focus-visible]:border-solid has-[input:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        {filling && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-2/5 bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--foreground)_7%,transparent),transparent)] motion-safe:animate-[su-af-sweep_1.2s_linear_infinite]"
          />
        )}
        <input
          ref={input}
          id={id}
          name={name}
          type="text"
          value={filling ? "" : current}
          onChange={change}
          onKeyDown={keyDown}
          disabled={disabled}
          readOnly={filling}
          placeholder={filling ? "Reading…" : placeholder}
          autoComplete="off"
          aria-describedby={describedBy}
          aria-invalid={failed || undefined}
          aria-busy={filling || undefined}
          className={cn(
            "relative z-[1] h-full w-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
            suggested ? "text-foreground/85" : "text-foreground",
          )}
        />
        <div className="relative z-[1] -mr-1.5 flex shrink-0 items-center gap-0.5">
          {suggested && (
            <>
              <button type="button" onClick={accept} disabled={disabled} aria-label={`Accept the suggestion for ${label}`} title="Accept (Ctrl/Cmd+Enter)" className={cn(inlineAction, "text-sky-700 hover:bg-sky-500/15 dark:text-sky-300")}>
                <CheckIcon />
              </button>
              <button type="button" onClick={dismiss} disabled={disabled} aria-label={`Dismiss the suggestion for ${label}`} title="Dismiss (Esc)" className={cn(inlineAction, "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                <CloseIcon />
              </button>
            </>
          )}
          {failed && onRetry && (
            <button
              type="button"
              onClick={retry}
              disabled={disabled}
              aria-label={`Retry filling ${label}`}
              className={cn(inlineAction, "inline-flex w-auto gap-1 px-2 text-[11.5px] font-medium text-foreground hover:bg-muted pointer-coarse:w-auto")}
            >
              <RetryIcon />
              Retry
            </button>
          )}
        </div>
      </div>

      {failed && error && (
        <p id={errorId} className="text-[12px] leading-4 text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <span className="sr-only" aria-live="polite">
        {said}
      </span>
    </div>
  );
}

/* ── Batch group ── */

export interface AiAutofillGroupProps {
  /** Card heading, e.g. the document being read. */
  title: string;
  /** A quieter line under the heading. */
  subtitle?: string;
  /** Uncontrolled fields. */
  defaultFields?: AutofillFieldInput[];
  /** Controlled fields. */
  fields?: AutofillFieldState[];
  onFieldsChange?: (fields: AutofillFieldState[]) => void;
  /**
   * Reads one field and resolves with the value to suggest (reject to show the error message). Called for every field
   * on Run and for one field on Retry. Without it, Run lands each field's `suggestedValue`.
   */
  extract?: (field: AutofillFieldState) => Promise<string>;
  /** Text of the run button. Default "Fill with AI". */
  runLabel?: string;
  /** Called when every suggestion is confirmed through Accept all. */
  onAcceptAll?: (fields: AutofillFieldState[]) => void;
  /** Replaces the right side of the footer. */
  footer?: ReactNode;
  /** Two columns from the `sm` breakpoint; with four fields the first and last span both. Default true. */
  columns?: boolean;
  className?: string;
}

/**
 * A card that fills several AI Autofill Fields in one go: Run reads every field (staggered so the suggestions land one
 * after another), Accept all confirms the pending ones, a hairline under the header shows how many are confirmed, and a
 * failed field offers Retry on its own.
 */
export function AiAutofillGroup({ title, subtitle, defaultFields = [], fields: controlled, onFieldsChange, extract, runLabel = "Fill with AI", onAcceptAll, footer, columns = true, className }: AiAutofillGroupProps) {
  const [own, setOwn] = useState<AutofillFieldState[]>(() => defaultFields.map(createAutofillField));
  const [announcement, setAnnouncement] = useState("");
  const items = controlled ?? own;
  // The latest fields for async results, and the run they belong to (a new run or unmount voids older results).
  const latest = useRef(items);
  const run = useRef(0);
  const timers = useRef(new Set<number>());
  const runButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    latest.current = items;
  });

  useEffect(() => {
    const pending = timers.current;
    const runs = run;
    return () => {
      runs.current++;
      for (const t of pending) window.clearTimeout(t);
      pending.clear();
    };
  }, []);

  const update = (fn: (prev: AutofillFieldState[]) => AutofillFieldState[]) => {
    const next = fn(latest.current);
    latest.current = next;
    if (controlled === undefined) setOwn(next);
    onFieldsChange?.(next);
  };
  const wait = (ms: number) => {
    const { promise, resolve } = Promise.withResolvers<void>();
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      resolve();
    }, ms);
    timers.current.add(t);
    return promise;
  };
  const read = (field: AutofillFieldState) => (extract ? extract(field) : Promise.resolve(field.suggestedValue));
  const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : "This value could not be read. Type it in or retry.");

  /** Reads `ids` and lands each result no sooner than its stagger slot. Resolves once all have landed. */
  const fill = async (ids: string[]) => {
    const token = run.current;
    const reduced = prefersReducedMotion();
    update((prev) => prev.map((f) => (ids.includes(f.id) ? beginFieldFill(f) : f)));
    const targets = latest.current.filter((f) => ids.includes(f.id));
    await Promise.all(
      targets.map(async (field, i) => {
        let value: string | undefined;
        let error: string | undefined;
        try {
          [value] = await Promise.all([read(field), reduced ? undefined : wait(MOTION.slow + autofillDelay(i, targets.length))]);
        } catch (e) {
          error = errorText(e);
        }
        if (token !== run.current) return;
        update((prev) => prev.map((f) => (f.id === field.id && f.status === "filling" ? completeFieldFill(f, value, error) : f)));
      }),
    );
    return token === run.current;
  };

  const summary = autofillSummary(items);
  const running = summary.filling > 0;
  const progress = summary.total ? summary.confirmed / summary.total : 0;

  const runAll = async () => {
    run.current++;
    setAnnouncement("Filling the fields.");
    if (await fill(latest.current.map((f) => f.id))) {
      const s = autofillSummary(latest.current);
      setAnnouncement(`${s.suggested} suggested${s.errors ? `, ${s.errors} could not be read` : ""}. Review them or accept all.`);
    }
  };

  const acceptAll = () => {
    if (summary.suggested === 0) return;
    const n = summary.suggested;
    update(acceptAllSuggestions);
    setAnnouncement(`Confirmed ${n} ${n === 1 ? "field" : "fields"}.`);
    onAcceptAll?.(latest.current);
    // Accept all turns disabled once nothing is pending: hand focus to the run button.
    runButton.current?.focus();
  };

  const retryField = async (id: string) => {
    if (await fill([id])) {
      const f = latest.current.find((x) => x.id === id);
      setAnnouncement(f?.status === "suggested" ? `${f.label} suggested.` : `${f?.label ?? "The field"} could not be read.`);
    }
  };

  return (
    <section data-slot="ai-autofill-group" aria-label={title} className={cn("w-full min-w-0 overflow-hidden rounded-[14px] border bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="min-w-0 flex-1 basis-44">
          <p className="truncate text-[15px] leading-5 font-semibold tracking-tight">{title}</p>
          {subtitle && <p className="mt-1 truncate text-[12.5px] leading-4 text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button ref={runButton} variant="secondary" size="sm" loading={running} onClick={runAll} icon={<SparkleIcon className="size-3.5 text-sky-600 dark:text-sky-400" />}>
            {runLabel}
          </Button>
          <Button variant="primary" size="sm" disabled={summary.suggested === 0 || running} onClick={acceptAll} className="tabular-nums">
            {summary.suggested > 0 ? `Accept all (${summary.suggested})` : "Accept all"}
          </Button>
        </div>
      </div>

      <div className="relative h-px w-full bg-border" role="progressbar" aria-label="Fields confirmed" aria-valuemin={0} aria-valuemax={summary.total} aria-valuenow={summary.confirmed}>
        <span
          aria-hidden="true"
          style={{ transform: `scaleX(${progress})` }}
          className={cn("absolute inset-0 block origin-left transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", progress === 1 ? "bg-emerald-500" : "bg-sky-500")}
        />
      </div>

      <div className={cn("grid grid-cols-1 gap-4 px-5 py-4", columns && "sm:grid-cols-2")}>
        {items.map((field, i) => (
          <AiAutofillField
            key={field.id}
            label={field.label}
            value={field.value}
            suggestedValue={field.suggestedValue}
            status={field.status}
            source={field.source}
            confidence={field.confidence}
            error={field.error}
            placeholder={field.placeholder}
            staggerMs={autofillDelay(i, items.length)}
            className={columns && items.length === 4 && (i === 0 || i === 3) ? "sm:col-span-2" : undefined}
            onValueChange={(v, next) =>
              update((prev) =>
                prev.map((f) => {
                  if (f.id !== field.id) return f;
                  if (next === "accepted") return acceptFieldSuggestion(f);
                  if (f.status === "suggested" || f.status === "error") {
                    if (next === "dismissed" || (next === "edited" && v === f.previousValue)) return dismissFieldSuggestion(f);
                  }
                  return editFieldValue(f, v);
                }),
              )
            }
            onRetry={() => void retryField(field.id)}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t px-5 py-3 text-[12px] leading-4 text-muted-foreground">
        <span className="tabular-nums">
          {running
            ? "Reading…"
            : summary.suggested > 0
              ? `${summary.suggested} to review · ${summary.confirmed} of ${summary.total} confirmed`
              : summary.errors > 0
                ? `${summary.errors} ${summary.errors === 1 ? "field needs" : "fields need"} a look`
                : `${summary.confirmed} of ${summary.total} confirmed`}
        </span>
        {footer ?? <span>Type in any field to take it over</span>}
      </div>

      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </section>
  );
}

export default AiAutofillField;

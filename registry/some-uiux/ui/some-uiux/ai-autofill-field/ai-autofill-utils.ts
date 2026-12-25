/** @registry part-of="ai-autofill-field" */
/**
 * Pure state machine for AI Autofill Field: empty → filling → suggested → accepted / edited / dismissed / error,
 * the batch stagger and the summary counts. No React or DOM.
 */

export type AutofillStatus = "empty" | "filling" | "suggested" | "accepted" | "edited" | "dismissed" | "error";

export interface AutofillFieldState {
  id: string;
  label: string;
  value: string;
  suggestedValue: string;
  /** What the field held before the suggestion landed; Dismiss brings it back. */
  previousValue: string;
  source?: string;
  confidence?: number;
  status: AutofillStatus;
  error?: string;
  placeholder?: string;
}

export interface AutofillFieldInput {
  id: string;
  label: string;
  value?: string;
  suggestedValue?: string;
  source?: string;
  confidence?: number;
  status?: AutofillStatus;
  error?: string;
  placeholder?: string;
}

// Adapted from knowns-dev/knowns-ui (MIT, © 2026 Knowns Lab) registry/knowns/ui/knowns/ai-autofill-field/ai-autofill-utils.ts (v0.15.0).

/** Per-field step of a batch fill, in ms, and the cap on the whole spread. */
export const AUTOFILL_STAGGER_STEP = 45;
export const AUTOFILL_STAGGER_CAP = 240;

/** Delay of field `index` out of `total` in a batch: 45ms apart, the spread capped at 240ms however many fields. */
export function autofillDelay(index: number, total: number, step = AUTOFILL_STAGGER_STEP, cap = AUTOFILL_STAGGER_CAP): number {
  if (index <= 0 || total <= 1) return 0;
  return Math.round(index * Math.min(step, cap / (total - 1)));
}

/** Confidence (0..1 or 0..100) as a whole percent, or null when missing. */
export function formatConfidence(confidence: number | undefined): string | null {
  if (confidence === undefined || !Number.isFinite(confidence)) return null;
  const pct = confidence >= 0 && confidence <= 1 ? Math.round(confidence * 100) : Math.round(confidence);
  return `${Math.min(100, Math.max(0, pct))}%`;
}

/** The provenance line above a field for a status. */
export function provenanceText(status: AutofillStatus, source?: string): string {
  if (status === "filling") return source ? `Reading ${source}` : "Drafting a value";
  if (status === "suggested") return source ? `Suggested · ${source}` : "Suggested by AI";
  if (status === "accepted") return "Confirmed";
  if (status === "edited") return "Edited";
  if (status === "error") return "Could not fill";
  return "";
}

export function createAutofillField(input: AutofillFieldInput): AutofillFieldState {
  const value = input.value ?? "";
  const status: AutofillStatus = input.status ?? (value ? "accepted" : "empty");
  const suggestedValue = input.suggestedValue ?? "";
  return {
    id: input.id,
    label: input.label,
    value: status === "suggested" && !value ? suggestedValue : value,
    suggestedValue,
    previousValue: status === "suggested" ? "" : value,
    source: input.source,
    confidence: input.confidence,
    status,
    error: input.error,
    placeholder: input.placeholder,
  };
}

/** Start reading a field. What it holds now (unless that is itself an unconfirmed suggestion) is kept for Dismiss. */
export function beginFieldFill(field: AutofillFieldState): AutofillFieldState {
  return {
    ...field,
    previousValue: field.status === "suggested" || field.status === "filling" || field.status === "error" ? field.previousValue : field.value,
    status: "filling",
    error: undefined,
  };
}

/** Land a suggestion, or an error when the read failed. */
export function completeFieldFill(field: AutofillFieldState, suggestion: string | undefined, error?: string): AutofillFieldState {
  if (error !== undefined) return { ...field, status: "error", error };
  const suggested = suggestion ?? field.suggestedValue;
  return { ...field, suggestedValue: suggested, value: suggested, status: "suggested", error: undefined };
}

export function acceptFieldSuggestion(field: AutofillFieldState): AutofillFieldState {
  if (field.status !== "suggested") return field;
  return { ...field, value: field.value || field.suggestedValue, status: "accepted", error: undefined };
}

/** Drop the suggestion (or the error) and bring back what the field held before. */
export function dismissFieldSuggestion(field: AutofillFieldState): AutofillFieldState {
  if (field.status !== "suggested" && field.status !== "error") return field;
  const restored = field.previousValue;
  return { ...field, value: restored, status: restored ? "edited" : "dismissed", error: undefined };
}

/** Typing claims the field at once, whatever state it was in. */
export function editFieldValue(field: AutofillFieldState, value: string): AutofillFieldState {
  return { ...field, value, previousValue: "", status: value.length === 0 ? "empty" : "edited", error: undefined };
}

export function acceptAllSuggestions(fields: readonly AutofillFieldState[]): AutofillFieldState[] {
  return fields.map(acceptFieldSuggestion);
}

/** Counts per lifecycle bucket for the toolbar and footer. */
export function autofillSummary(fields: readonly AutofillFieldState[]) {
  let suggested = 0;
  let confirmed = 0;
  let filling = 0;
  let errors = 0;
  for (const f of fields) {
    if (f.status === "suggested") suggested++;
    else if (f.status === "accepted" || f.status === "edited") confirmed++;
    else if (f.status === "filling") filling++;
    else if (f.status === "error") errors++;
  }
  return { total: fields.length, suggested, confirmed, filling, errors };
}

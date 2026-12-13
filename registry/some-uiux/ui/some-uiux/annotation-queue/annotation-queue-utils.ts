/**
 * Adapted from lmnr-ai/lmnr (Apache-2.0, © 2024 LMNR AI, Inc.) frontend/components/queue/queue-store/{schema.ts,helpers.ts}
 * @95cc998f7ea7. Modified by some-uiux.
 *
 * Pure helpers for AnnotationQueue: the rubric model, item status, progress counts and the push scopes.
 */

interface CriterionBase {
  /** The key the value is saved under. */
  key: string;
  label: string;
  /** One line under the label: what a high score means, what to look for. */
  description?: string;
  /** Complete stays off until this one is set. */
  required?: boolean;
}

/** A rubric line: a 1 to 5 style score, one of a few choices, yes or no, or a free note. */
export type Criterion =
  | (CriterionBase & { type: "scale"; min?: number; max?: number; lowLabel?: string; highLabel?: string })
  | (CriterionBase & { type: "choice"; options: string[] })
  | (CriterionBase & { type: "boolean" })
  | (CriterionBase & { type: "note"; placeholder?: string });

export type AnnotationValue = number | string | boolean;
export type AnnotationValues = Record<string, AnnotationValue>;

/** new: untouched; draft: has values, not finished; done: completed; skipped: passed over. */
export type ItemStatus = "new" | "draft" | "done" | "skipped";

export interface Annotation {
  values?: AnnotationValues;
  status?: ItemStatus;
}
export type Annotations = Record<string, Annotation>;

/** What is being labelled: usually one trace or one model answer. */
export interface QueueItem {
  id: string;
  title?: string;
  input: string;
  output: string;
  /** A reference answer, when there is one. */
  expected?: string;
  /** Short facts shown under the title: model, latency, cost, where it came from. */
  details?: { label: string; value: string }[];
}

export interface QueueDataset {
  id: string;
  name: string;
  rows?: number;
}

export interface PushEntry {
  item: QueueItem;
  values: AnnotationValues;
  status: ItemStatus;
}

export type PushScope = "done" | "annotated" | "current";

export interface RubricOption {
  value: AnnotationValue;
  label: string;
  /** The digit that picks it: the first nine options of a choice line have one, the rest none. */
  key?: number;
}

/** The options of a scale, choice or yes / no line, with the digit that picks each of the first nine. Notes have none. */
export function criterionOptions(c: Criterion): RubricOption[] {
  if (c.type === "scale") {
    const min = c.min ?? 1;
    const max = Math.max(min, c.max ?? 5);
    return Array.from({ length: max - min + 1 }, (_, i) => ({ value: min + i, label: String(min + i), key: min + i }));
  }
  if (c.type === "choice") return c.options.map((o, i) => ({ value: o, label: o, key: i < 9 ? i + 1 : undefined }));
  if (c.type === "boolean")
    return [
      { value: false, label: "No", key: 1 },
      { value: true, label: "Yes", key: 2 },
    ];
  return [];
}

/** Set means the key is present, so `false` and `0` count as answers. */
export const isSet = (values: AnnotationValues | undefined, key: string) => !!values && Object.prototype.hasOwnProperty.call(values, key) && values[key] !== "";

export const statusOf = (a: Annotation | undefined): ItemStatus => a?.status ?? (a?.values && Object.keys(a.values).length ? "draft" : "new");

/** Required lines that have no value yet. */
export function missingRequired(criteria: Criterion[], values: AnnotationValues | undefined): Criterion[] {
  return criteria.filter((c) => c.required && !isSet(values, c.key));
}

export interface QueueProgress {
  total: number;
  new: number;
  draft: number;
  done: number;
  skipped: number;
}

export function queueProgress(ids: string[], annotations: Annotations): QueueProgress {
  const p: QueueProgress = { total: ids.length, new: 0, draft: 0, done: 0, skipped: 0 };
  for (const id of ids) p[statusOf(annotations[id])]++;
  return p;
}

/** The items a push sends: completed ones, everything with a value (done or draft), or the open item. */
export function pushEntries(items: QueueItem[], annotations: Annotations, scope: PushScope, currentId?: string): PushEntry[] {
  const pick = (it: QueueItem) => {
    const s = statusOf(annotations[it.id]);
    if (scope === "current") return it.id === currentId;
    if (scope === "done") return s === "done";
    return s === "done" || s === "draft";
  };
  return items.filter(pick).map((item) => ({ item, values: annotations[item.id]?.values ?? {}, status: statusOf(annotations[item.id]) }));
}

/** The next item after `from` (wrapping) that is neither done nor skipped, or undefined when there is none. */
export function nextOpen(ids: string[], annotations: Annotations, from: number): number | undefined {
  for (let k = 1; k < ids.length; k++) {
    const i = (from + k) % ids.length;
    const s = statusOf(annotations[ids[i]!]);
    if (s === "new" || s === "draft") return i;
  }
  return undefined;
}

/** How a value reads in a summary: "4 / 5", "Yes", "Partly". */
export function valueText(c: Criterion, v: AnnotationValue | undefined): string {
  if (v === undefined || v === "") return "not set";
  if (c.type === "scale") return `${v} of ${c.max ?? 5}`;
  if (c.type === "boolean") return v ? "Yes" : "No";
  return String(v);
}

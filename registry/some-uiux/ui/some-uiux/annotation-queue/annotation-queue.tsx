"use client";
/**
 * Adapted from lmnr-ai/lmnr (Apache-2.0, © 2024 LMNR AI, Inc.) frontend/components/queue/{queue-content.tsx,
 * target-panel/annotation-interface.tsx,hotkeys.tsx,navigator-bar.tsx,bottom-controls.tsx,push-to-dataset-dialog.tsx}
 * @95cc998f7ea7. Modified by some-uiux.
 *
 * AnnotationQueue: a labelling workbench. Items come from a queue; the output to judge is on the left, a rubric on the
 * right (scores, choices, yes / no and a note). Keys move between items and pick scores, a navigator bar shows every
 * item's state, and "Push to dataset" sends the labelled items on.
 *
 * Keys: J / K move, 1–9 score the active line, ⌘↵ completes and opens the next open item, X skips.
 * Controlled with `annotations` + `onAnnotationChange`, or let the block keep them (`defaultAnnotations`).
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Select } from "@/components/ui/some-uiux/select";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { cn } from "@/lib/some-uiux/utils";
import {
  criterionOptions,
  isSet,
  missingRequired,
  nextOpen,
  pushEntries,
  queueProgress,
  statusOf,
  type Annotation,
  type AnnotationValue,
  type Annotations,
  type Criterion,
  type ItemStatus,
  type PushEntry,
  type PushScope,
  type QueueDataset,
  type QueueItem,
  type QueueProgress,
} from "./annotation-queue-utils";

export * from "./annotation-queue-utils";

export interface AnnotationQueueProps {
  /** The items in queue order. */
  items: QueueItem[];
  /** The rubric: up to nine lines get digit keys. */
  criteria: Criterion[];
  /** Annotations by item id. Pass them to control them. */
  annotations?: Annotations;
  /** Or let the block keep them, starting from these. */
  defaultAnnotations?: Annotations;
  /** Every change: a value, a completed or skipped item. Save it on your side. */
  onAnnotationChange?: (itemId: string, annotation: Annotation) => void;
  /** Datasets the labelled items can go to. With onPush, adds Push to dataset. */
  datasets?: QueueDataset[];
  /** Sends the items. A rejection shows its message in the dialog. */
  onPush?: (datasetId: string, entries: PushEntry[]) => Promise<unknown> | void;
  /** The item open at first. Default: the first open one. */
  defaultItemId?: string;
  /** The heading. Default "Annotation queue". */
  title?: string;
  /** Replaces the empty-queue state. */
  empty?: ReactNode;
  /** Sets the height too: the default is h-[40rem]. */
  className?: string;
}

const S = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Chevron = ({ left }: { left?: boolean }) => (
  <svg {...S}>
    <path d={left ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);
const Check = ({ className }: { className?: string }) => (
  <svg {...S} className={className}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const PushGlyph = () => (
  <svg {...S}>
    <ellipse cx="8" cy="4" rx="5" ry="1.75" />
    <path d="M3 4v8c0 .97 2.24 1.75 5 1.75M13 4v3.5M12 9.5v4.5M9.75 11.75 12 9.5l2.25 2.25" />
  </svg>
);

/** One glyph and one colour per state, mirrored in the bar and the legend. */
const STATE: Record<ItemStatus, { label: string; bar: string; dot: ReactNode }> = {
  new: {
    label: "New",
    bar: "bg-[color-mix(in_srgb,var(--foreground)_14%,transparent)]",
    dot: <span aria-hidden="true" className="size-2 rounded-full border-[1.5px] border-[color-mix(in_srgb,var(--foreground)_40%,transparent)]" />,
  },
  draft: { label: "In progress", bar: "bg-amber-500 dark:bg-amber-400", dot: <span aria-hidden="true" className="size-2 rounded-full bg-amber-500 dark:bg-amber-400" /> },
  done: { label: "Done", bar: "bg-emerald-500 dark:bg-emerald-400", dot: <Check className="size-3 text-emerald-600 dark:text-emerald-400" /> },
  skipped: {
    label: "Skipped",
    bar: "bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--foreground)_38%,transparent)_0_2px,transparent_2px_4px)]",
    dot: <span aria-hidden="true" className="h-0.5 w-2.5 rounded-full bg-[color-mix(in_srgb,var(--foreground)_45%,transparent)]" />,
  },
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const inField = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest("input, textarea, select, [contenteditable='true']");

export function AnnotationQueue({ items, criteria, annotations: controlled, defaultAnnotations, onAnnotationChange, datasets, onPush, defaultItemId, title = "Annotation queue", empty, className }: AnnotationQueueProps) {
  const uid = useId();
  const [own, setOwn] = useState<Annotations>(defaultAnnotations ?? {});
  const annotations = controlled ?? own;
  const ids = useMemo(() => items.map((i) => i.id), [items]);
  const startAt = () => {
    const at = defaultItemId ? ids.indexOf(defaultItemId) : -1;
    if (at >= 0) return at;
    const open = ids.findIndex((id) => ["new", "draft"].includes(statusOf((defaultAnnotations ?? {})[id])));
    return Math.max(0, open);
  };
  const [index, setIndex] = useState(startAt);
  // New items keep the open one if it is still there; the first items, which can come after mount, open where they would have.
  const [seen, setSeen] = useState(ids);
  if (seen !== ids) {
    setSeen(ids);
    const at = ids.indexOf(seen[Math.min(index, seen.length - 1)] ?? "");
    setIndex(at >= 0 ? at : seen.length ? index : startAt());
  }
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pushOpen, setPushOpen] = useState(false);
  const rubricRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const i = Math.min(index, Math.max(0, items.length - 1));
  const item = items[i];
  const annotation = (item && annotations[item.id]) || {};
  const values = annotation.values ?? {};
  const status = statusOf(item ? annotations[item.id] : undefined);
  const progress = useMemo(() => queueProgress(ids, annotations), [ids, annotations]);
  const missing = missingRequired(criteria, values);
  const scorable = criteria.filter((c) => c.type !== "note");
  // The line the digit keys go to: the one with focus, else the first without a value.
  const active = (activeKey && scorable.find((c) => c.key === activeKey)) || scorable.find((c) => !isSet(values, c.key)) || scorable[0];

  // Another item starts at its top, with the marker on its first line without a value.
  const [markedFor, setMarkedFor] = useState(item?.id);
  if (markedFor !== item?.id) {
    setMarkedFor(item?.id);
    setActiveKey(null);
  }
  useEffect(() => {
    contentRef.current?.scrollTo?.({ top: 0 });
  }, [item?.id]);

  const patch = (change: Annotation) => {
    if (!item) return;
    const next: Annotation = { ...annotations[item.id], ...change };
    if (controlled === undefined) setOwn((s) => ({ ...s, [item.id]: next }));
    onAnnotationChange?.(item.id, next);
    setNote(null);
  };

  const setValue = (c: Criterion, v: AnnotationValue | undefined) => {
    const nextValues = { ...values };
    if (v === undefined || v === "") delete nextValues[c.key];
    else nextValues[c.key] = v;
    // Editing a finished item keeps it finished; anything else is now in progress.
    patch({ values: nextValues, status: status === "done" ? "done" : Object.keys(nextValues).length ? "draft" : "new" });
  };

  const go = (to: number) => {
    if (!items.length) return;
    const n = Math.min(items.length - 1, Math.max(0, to));
    if (n === i) return;
    setIndex(n);
    const it = items[n]!;
    setAnnounce(`Item ${n + 1} of ${items.length}${it.title ? `: ${it.title}` : ""}. ${STATE[statusOf(annotations[it.id])].label}.`);
  };

  const complete = () => {
    if (!item) return;
    if (status === "done") {
      patch({ status: "draft" });
      setAnnounce("Reopened.");
      return;
    }
    if (missing.length) {
      setAnnounce(`Set ${missing.map((c) => c.label).join(" and ")} first.`);
      rubricRef.current?.querySelector<HTMLElement>(`[data-criterion="${CSS.escape(missing[0]!.key)}"] [tabindex="0"], [data-criterion="${CSS.escape(missing[0]!.key)}"] textarea`)?.focus();
      return;
    }
    patch({ status: "done" });
    const after = { ...annotations, [item.id]: { ...annotation, status: "done" as const } };
    const next = nextOpen(ids, after, i);
    const p = queueProgress(ids, after);
    if (next === undefined) setAnnounce(`Done. ${p.done} of ${p.total} done. Nothing left to label.`);
    else {
      setIndex(next);
      setAnnounce(`Done. ${p.done} of ${p.total} done. Next: item ${next + 1}${items[next]?.title ? `, ${items[next]!.title}` : ""}.`);
    }
  };

  const skip = () => {
    if (!item || status === "done") return;
    patch({ status: "skipped" });
    const after = { ...annotations, [item.id]: { ...annotation, status: "skipped" as const } };
    const next = nextOpen(ids, after, i);
    if (next !== undefined) setIndex(next);
    setAnnounce(`Skipped.${next !== undefined ? ` Next: item ${next + 1}.` : ""}`);
  };

  const pickByDigit = (c: Criterion, digit: number) => {
    const opt = criterionOptions(c).find((o) => o.key === digit);
    if (!opt) return false;
    setValue(c, opt.value);
    // Keyboard flow: after a score the marker moves on to the first line without a value.
    setActiveKey(null);
    return true;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    // Keys typed in the Push dialog belong to it, not to the item behind it.
    if (e.defaultPrevented || e.altKey || pushOpen) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key === "Enter") {
      e.preventDefault();
      complete();
      return;
    }
    if (mod || inField(e.target)) return;
    const k = e.key;
    if (k === "j" || k === "J") {
      e.preventDefault();
      go(i + 1);
    } else if (k === "k" || k === "K") {
      e.preventDefault();
      go(i - 1);
    } else if (k === "x" || k === "X") {
      e.preventDefault();
      skip();
    } else if (/^[0-9]$/.test(k) && active && !(e.target as HTMLElement).closest("[role='radiogroup']")) {
      if (pickByDigit(active, Number(k))) e.preventDefault();
    }
  };

  const canPush = !!onPush && !!datasets?.length;

  return (
    <div className={cn("@container/aq relative flex h-[40rem] min-w-0 flex-col overflow-hidden rounded-[14px] border bg-card text-foreground", className)} onKeyDown={onKeyDown}>
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3.5 py-2.5">
        <h2 className="m-0 text-[14px] font-semibold tracking-tight">{title}</h2>
        <span className="text-[12.5px] text-muted-foreground tabular-nums">
          {progress.done} of {progress.total} done
        </span>
        <span className="flex-1" />
        {canPush ? (
          <Button
            variant="secondary"
            size="sm"
            icon={<PushGlyph />}
            disabled={!progress.done && !progress.draft}
            onClick={() => {
              setNote(null);
              setPushOpen(true);
            }}
          >
            Push to dataset
          </Button>
        ) : null}
      </div>
      {note ? (
        <p role={note.kind === "error" ? "alert" : undefined} className={cn("m-0 border-b px-3.5 py-1.5 text-[12.5px]", note.kind === "error" ? "text-red-700 dark:text-red-300" : "text-muted-foreground")}>
          {note.text}
        </p>
      ) : null}

      {!item ? (
        <div className="grid flex-1 place-items-center p-6 text-[13px] text-muted-foreground">{empty ?? "The queue is empty."}</div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-3.5 py-2.5">
            <Navigator ids={ids} annotations={annotations} index={i} onChange={go} titles={items.map((it) => it.title)} />
            <ul className="m-0 flex list-none items-center gap-3 p-0 text-[12px] text-muted-foreground tabular-nums" aria-label="Items by state">
              {(["new", "draft", "done", "skipped"] as const).map((s) => (
                <li key={s} className="flex items-center gap-1.5" title={STATE[s].label}>
                  <span className="grid size-3 place-items-center">{STATE[s].dot}</span>
                  <span className="sr-only">{STATE[s].label}: </span>
                  {progress[s]}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto overscroll-contain @3xl/aq:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)] @3xl/aq:overflow-hidden">
            <section ref={contentRef} tabIndex={0} aria-label={item.title ?? `Item ${i + 1}`} className="min-w-0 px-4 py-4 outline-none focus-visible:[box-shadow:inset_0_0_0_2px_var(--ring)] @3xl/aq:min-h-0 @3xl/aq:overflow-y-auto @3xl/aq:overscroll-contain">
              <header className="mb-4 flex flex-col gap-1">
                <h3 className="m-0 text-[16px] leading-snug font-semibold tracking-tight">{item.title ?? `Item ${i + 1}`}</h3>
                <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="grid size-3 place-items-center">{STATE[status].dot}</span>
                    {STATE[status].label}
                  </span>
                  {(item.details ?? []).map((d) => (
                    <span key={d.label} className="contents">
                      <span aria-hidden="true">·</span>
                      <span>
                        <span className="sr-only">{d.label}: </span>
                        <span className="tabular-nums">{d.value}</span>
                      </span>
                    </span>
                  ))}
                </p>
              </header>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-medium text-muted-foreground">Input</span>
                  <p className="m-0 rounded-xl bg-muted/60 px-3 py-2 text-[13.5px] leading-relaxed whitespace-pre-wrap">{item.input}</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-medium text-muted-foreground">Output</span>
                  <p className="m-0 text-[13.5px] leading-relaxed whitespace-pre-wrap">{item.output}</p>
                </div>
                {item.expected ? (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-muted-foreground">Expected</span>
                    <p className="m-0 rounded-xl border border-dashed px-3 py-2 text-[13.5px] leading-relaxed whitespace-pre-wrap text-muted-foreground">{item.expected}</p>
                  </div>
                ) : null}
              </div>
            </section>

            <section aria-label="Rubric" className="flex min-w-0 flex-col border-t bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))] @3xl/aq:min-h-0 @3xl/aq:border-t-0 @3xl/aq:border-l">
              <div ref={rubricRef} className="flex flex-col gap-2.5 px-3 py-3 @3xl/aq:min-h-0 @3xl/aq:flex-1 @3xl/aq:overflow-y-auto @3xl/aq:overscroll-contain">
                {criteria.map((c) => (
                  <CriterionField
                    key={`${item.id}-${c.key}`}
                    criterion={c}
                    value={values[c.key]}
                    active={c.key === active?.key}
                    onFocus={() => setActiveKey(c.key)}
                    onChange={(v) => setValue(c, v)}
                    uid={uid}
                  />
                ))}
                <p className="m-0 px-1 pt-1 text-[12px] leading-relaxed text-muted-foreground pointer-coarse:hidden">
                  <Kbd size="sm">1</Kbd>–<Kbd size="sm">9</Kbd> score the marked line · <Kbd size="sm">J</Kbd> <Kbd size="sm">K</Kbd> move · <Kbd size="sm">X</Kbd> skip
                </p>
              </div>
            </section>
          </div>

          <div className="flex flex-none flex-wrap items-center gap-2 border-t px-3.5 py-2.5">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" icon={<Chevron left />} aria-label="Previous item" aria-keyshortcuts="k" disabled={i === 0} onClick={() => go(i - 1)} />
              <span className="px-1 text-center text-[12.5px] whitespace-nowrap text-muted-foreground tabular-nums">
                <span className="hidden @md/aq:inline">Item </span>
                <span className="text-foreground">{i + 1}</span>
                <span className="@md/aq:hidden"> / </span>
                <span className="hidden @md/aq:inline"> of </span>
                {items.length}
              </span>
              <Button variant="ghost" size="sm" icon={<Chevron />} aria-label="Next item" aria-keyshortcuts="j" disabled={i === items.length - 1} onClick={() => go(i + 1)} />
            </div>
            <span className="flex-1" />
            {missing.length && status !== "done" ? <span className="hidden text-[12.5px] text-muted-foreground @xl/aq:inline">Set {missing.map((c) => c.label).join(", ")} to finish</span> : null}
            <Button variant="ghost" size="sm" aria-keyshortcuts="x" disabled={status === "done" || status === "skipped"} onClick={skip} iconRight={<Kbd size="sm" className="pointer-coarse:hidden">X</Kbd>}>
              Skip
            </Button>
            {status === "done" ? (
              <Button variant="secondary" size="sm" onClick={complete} aria-keyshortcuts="Meta+Enter" icon={<Check className="text-emerald-600 dark:text-emerald-400" />}>
                Reopen
              </Button>
            ) : (
              <Button size="sm" onClick={complete} aria-keyshortcuts="Meta+Enter" aria-disabled={missing.length > 0 || undefined} className={cn(missing.length > 0 && "opacity-60")} iconRight={<Kbd size="sm" tone="inverse" className="pointer-coarse:hidden">⌘↵</Kbd>}>
                Complete
              </Button>
            )}
          </div>
        </>
      )}

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announce}
      </div>
      <span className="sr-only">{item ? "Keys: J and K move between items, 1 to 9 score the marked rubric line, Command or Control Enter completes, X skips." : ""}</span>

      {canPush ? (
        <PushDialog
          open={pushOpen}
          onClose={() => setPushOpen(false)}
          datasets={datasets!}
          progress={progress}
          current={item}
          onPush={async (datasetId, scope) => {
            const entries = pushEntries(items, annotations, scope, item?.id);
            if (!entries.length) throw new Error("Nothing to push in this scope.");
            await onPush!(datasetId, entries);
            const name = datasets!.find((d) => d.id === datasetId)?.name ?? "the dataset";
            const text = `Pushed ${plural(entries.length, "item")} to ${name}.`;
            setPushOpen(false);
            setNote({ kind: "ok", text });
            setAnnounce(text);
          }}
        />
      ) : null}
    </div>
  );
}

/* ── Navigator: one segment per item, coloured by state ── */

function Navigator({ ids, annotations, index, onChange, titles }: { ids: string[]; annotations: Annotations; index: number; onChange: (i: number) => void; titles: (string | undefined)[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const drag = useRef(false);
  const total = ids.length;
  const at = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !r.width) return null;
    return Math.min(total - 1, Math.max(0, Math.floor(((clientX - r.left) / r.width) * total)));
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const n = at(e.clientX);
    if (n === null) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = true;
    onChange(n);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const n = at(e.clientX);
    setHover(n);
    if (drag.current && n !== null && n !== index) onChange(n);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 };
    if (e.key in step) onChange(index + step[e.key]!);
    else if (e.key === "Home") onChange(0);
    else if (e.key === "End") onChange(total - 1);
    else return;
    e.preventDefault();
  };
  const state = statusOf(annotations[ids[index] ?? ""]);
  const pct = (n: number) => `${((n + 0.5) / total) * 100}%`;
  return (
    <div className="relative min-w-[10rem] flex-1 py-1.5">
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label="Queue position"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
        aria-valuetext={`Item ${index + 1} of ${total}, ${STATE[state].label.toLowerCase()}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (drag.current = false)}
        onPointerCancel={() => (drag.current = false)}
        onPointerLeave={() => setHover(null)}
        onKeyDown={key}
        className="relative h-2.5 cursor-pointer touch-none rounded-[4px] outline-none select-none focus-visible:[box-shadow:0_0_0_2px_var(--card),0_0_0_4px_var(--ring)]"
      >
        <div className="flex h-full gap-px overflow-hidden rounded-[4px]">
          {ids.map((id) => (
            <span key={id} className={cn("h-full min-w-0 flex-1 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", STATE[statusOf(annotations[id])].bar)} />
          ))}
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-1 rounded-[4px] border-[1.5px] border-foreground transition-[left] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"
          style={{ left: `calc(${(index / total) * 100}% - 2px)`, width: `calc(${100 / total}% + 3px)` }}
        />
      </div>
      {hover !== null ? (
        <span aria-hidden="true" className="pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 rounded-[6px] bg-foreground px-1.5 py-0.5 text-[11.5px] whitespace-nowrap text-background tabular-nums" style={{ left: pct(hover) }}>
          {hover + 1}
          {titles[hover] ? ` · ${titles[hover]}` : ""}
        </span>
      ) : null}
    </div>
  );
}

/* ── One rubric line ── */

function CriterionField({ criterion: c, value, active, onFocus, onChange, uid }: { criterion: Criterion; value: AnnotationValue | undefined; active: boolean; onFocus: () => void; onChange: (v: AnnotationValue | undefined) => void; uid: string }) {
  const labelId = `${uid}-${c.key}-label`;
  const descId = `${uid}-${c.key}-desc`;
  const options = criterionOptions(c);
  const set = value !== undefined && value !== "";
  const groupRef = useRef<HTMLDivElement>(null);
  const checked = options.findIndex((o) => o.value === value);

  const focusOption = (n: number) => groupRef.current?.querySelectorAll<HTMLElement>("[role='radio']")[n]?.focus();
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    const from = checked < 0 ? 0 : checked;
    let to: number | null = null;
    if (k === "ArrowRight" || k === "ArrowDown") to = (from + (checked < 0 ? 0 : 1)) % options.length;
    else if (k === "ArrowLeft" || k === "ArrowUp") to = (from - 1 + options.length) % options.length;
    else if (k === "Home") to = 0;
    else if (k === "End") to = options.length - 1;
    else if (/^[0-9]$/.test(k)) {
      const n = options.findIndex((o) => o.key === Number(k));
      if (n >= 0) to = n;
    } else if (k === "Backspace" || k === "Delete") {
      e.preventDefault();
      onChange(undefined);
      return;
    }
    if (to === null) return;
    e.preventDefault();
    onChange(options[to]!.value);
    focusOption(to);
  };

  return (
    <div
      data-criterion={c.key}
      onFocusCapture={onFocus}
      className={cn(
        "flex flex-col gap-2 rounded-[12px] border bg-card px-3 py-2.5 transition-[box-shadow,border-color] duration-(--su-dur-fast) ease-(--su-ease-out)",
        active ? "border-[color-mix(in_srgb,var(--su-accent,var(--primary))_55%,transparent)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--su-accent,var(--primary))_12%,transparent)]" : "border-border",
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span id={labelId} className="text-[13px] font-medium">
          {c.label}
          {c.required ? <span className="text-muted-foreground"> *</span> : null}
          {c.required ? <span className="sr-only"> (required)</span> : null}
        </span>
        {c.type !== "note" ? <span className={cn("flex-none text-[12px] tabular-nums", set ? "text-foreground" : "text-muted-foreground")}>{set ? (c.type === "scale" ? `${value} / ${c.max ?? 5}` : c.type === "boolean" ? (value ? "Yes" : "No") : String(value)) : "Not set"}</span> : null}
      </div>
      {c.description ? (
        <p id={descId} className="-mt-1 m-0 text-[12.5px] leading-snug text-muted-foreground">
          {c.description}
        </p>
      ) : null}
      {c.type === "note" ? (
        <Textarea aria-labelledby={labelId} aria-describedby={c.description ? descId : undefined} minRows={2} maxRows={6} value={typeof value === "string" ? value : ""} placeholder={c.placeholder ?? "Anything worth saying about this output"} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <>
          <div ref={groupRef} role="radiogroup" aria-labelledby={labelId} aria-describedby={c.description ? descId : undefined} onKeyDown={onKey} className={cn("flex gap-1", c.type === "choice" ? "flex-wrap" : "")}>
            {options.map((o, n) => {
              const on = n === checked;
              return (
                <button
                  key={String(o.value)}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on || (checked < 0 && n === 0) ? 0 : -1}
                  onClick={() => onChange(on ? undefined : o.value)}
                  className={cn(
                    "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] px-2.5 text-[13px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none focus-visible:[box-shadow:0_0_0_2px_var(--card),0_0_0_4px_var(--ring)] pointer-coarse:h-10",
                    c.type === "scale" && "flex-1 px-0 tabular-nums",
                    on ? "bg-foreground text-background" : "bg-muted/70 text-foreground hover:bg-muted",
                  )}
                >
                  {o.label}
                  {c.type !== "scale" && o.key !== undefined ? (
                    // Always laid out, shown only on the marked line: a hint appearing on focus would move the
                    // option under the pointer between press and release and swallow the click.
                    <span aria-hidden="true" className={cn("text-[11px] tabular-nums pointer-coarse:hidden", on ? "text-background/70" : "text-muted-foreground", !active && "invisible")}>
                      {o.key}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {c.type === "scale" && (c.lowLabel || c.highLabel) ? (
            <div aria-hidden="true" className="-mt-1 flex justify-between text-[11.5px] text-muted-foreground">
              <span>{c.lowLabel}</span>
              <span>{c.highLabel}</span>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

/* ── Push to dataset ── */

function PushDialog({ open, onClose, datasets, progress, current, onPush }: { open: boolean; onClose: () => void; datasets: QueueDataset[]; progress: QueueProgress; current: QueueItem | undefined; onPush: (datasetId: string, scope: PushScope) => Promise<void> }) {
  const uid = useId();
  const annotated = progress.done + progress.draft;
  const [scope, setScope] = useState<PushScope>("done");
  const [picked, setDataset] = useState("");
  // The first one, once it is there; it stays when others come before it.
  if (!picked && datasets[0]) setDataset(datasets[0].id);
  const dataset = (datasets.find((d) => d.id === picked) ?? datasets[0])?.id ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Null, so a dialog that starts open sets its scope too.
  const [wasOpen, setWasOpen] = useState<boolean | null>(null);
  if (open !== wasOpen) {
    setWasOpen(open);
    // Only when the dialog opens: the counts are read once, then the person decides.
    if (open) {
      setScope(progress.done ? "done" : annotated ? "annotated" : "current");
      setError(null);
      setBusy(false);
    }
  }
  const count = scope === "done" ? progress.done : scope === "annotated" ? annotated : current ? 1 : 0;
  const go = async () => {
    if (!count || !dataset || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onPush(dataset, scope);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "The push failed. Your labels are kept; try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !busy && onClose()}
      size="sm"
      sheet
      title="Push to a dataset"
      description="Each item becomes a row: its input, its output and your labels as metadata."
      footer={
        <>
          <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" loading={busy} disabled={!count || !dataset} onClick={go}>
            {count ? `Push ${plural(count, "item")}` : "Push"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 pb-2">
        <RadioGroup
          legend="Which items"
          value={scope}
          onValueChange={(v) => setScope(v as PushScope)}
          options={[
            { value: "done", label: `Done (${progress.done})`, description: "Items you completed", disabled: !progress.done },
            { value: "annotated", label: `Done and in progress (${annotated})`, description: "Anything with a label", disabled: !annotated },
            { value: "current", label: "This item", description: current?.title ?? "The open item", disabled: !current },
          ]}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-ds`} className="text-[12.5px] font-medium">
            Dataset
          </label>
          <Select id={`${uid}-ds`} value={dataset} onChange={(e) => setDataset(e.target.value)} options={datasets.map((d) => ({ value: d.id, label: d.rows !== undefined ? `${d.name} · ${plural(d.rows, "row")}` : d.name }))} />
        </div>
        {error ? (
          <p role="alert" className="m-0 text-[12.5px] text-red-700 dark:text-red-300">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}

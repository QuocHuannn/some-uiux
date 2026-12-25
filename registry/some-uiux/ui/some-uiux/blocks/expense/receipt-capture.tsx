"use client";
/** @registry name="receipt-capture" type="block" title="Receipt capture" description="Snap or drop a receipt and an agent reads it: its steps live, then the amount large, each field with its confidence, and the ones it is unsure of flagged with a reason. Tap a field for a sheet to confirm or fix it; Save stays off until every flag is settled. Camera first on a phone, a drop zone on a desktop. Your read function streams steps and fields and takes an AbortSignal." */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { FileDrop } from "@/components/ui/some-uiux/file-drop";
import { Input } from "@/components/ui/some-uiux/input";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { CategoryChip, CategoryTile, categoryOf, DEFAULT_CATEGORIES, type ExpenseCategory } from "@/components/ui/some-uiux/blocks/expense/expense-parts";
import { AgentMark, Glyph, useSheetSide } from "./expense-insight-parts";
import { isFlagged, pct, seconds, type ReceiptEvent, type ReceiptField, type ReceiptStep } from "./expense-insight-utils";

export type { ReceiptEvent, ReceiptField, ReceiptStep } from "./expense-insight-utils";

/** A ready-made receipt to try: a name and, optionally, the picture to show while it is read. */
export interface ReceiptSample {
  id: string;
  label: string;
  preview?: ReactNode;
}

export type ReceiptSource = { kind: "sample"; sample: ReceiptSample } | { kind: "file"; file: File };

export interface ReceiptCaptureProps {
  /** Yields steps ({ type: "step", id, title, detail, status }) and fields ({ type: "field", field }). Stop when the signal aborts: Retake aborts it. */
  read: (source: ReceiptSource, signal: AbortSignal) => AsyncIterable<ReceiptEvent>;
  /** Gets the settled fields. The button spins until it resolves. */
  onSave?: (fields: ReceiptField[], source: ReceiptSource) => void | Promise<void>;
  /** The keys you expect, in order. Placeholders hold their place while reading. Default merchant, date, total, category, account. */
  fields?: string[];
  /** Fields under this confidence are flagged, as are fields with a reason. Default 0.85. */
  threshold?: number;
  /** Ready-made receipts to try. */
  samples?: ReceiptSample[];
  /** The sample to start on: it is read when the block opens. */
  defaultSample?: string;
  categories?: ExpenseCategory[];
  /** The heading. Default "New expense". */
  title?: ReactNode;
  className?: string;
}

const DEFAULT_FIELDS = ["merchant", "date", "total", "category", "account"];
const KEYFRAMES = "@keyframes su-receipt-scan{from{transform:translateY(-30%)}to{transform:translateY(230%)}}@keyframes su-receipt-in{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}";

type Phase = "idle" | "reading" | "done" | "error" | "saved";

/** A receipt read by an agent: steps live, the amount, and every field with its confidence for a person to settle. */
export function ReceiptCapture({ read, onSave, fields: keys = DEFAULT_FIELDS, threshold = 0.85, samples = [], defaultSample, categories = DEFAULT_CATEGORIES, title = "New expense", className }: ReceiptCaptureProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [source, setSource] = useState<ReceiptSource | null>(null);
  const [steps, setSteps] = useState<ReceiptStep[]>([]);
  const [got, setGot] = useState<Record<string, ReceiptField>>({});
  const [settled, setSettled] = useState<string[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [showSteps, setShowSteps] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const side = useSheetSide();

  const first = samples.find((s) => s.id === defaultSample);
  const opened = useRef(false);
  useEffect(() => {
    if (!first || opened.current) return;
    void start({ kind: "sample", sample: first });
    // The sample is read once, when the block opens or, if the samples come later, when it is there and nothing was read yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first]);
  useEffect(
    () => () => {
      opened.current = false;
      abort.current?.abort();
    },
    [],
  );

  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  async function start(next: ReceiptSource) {
    opened.current = true;
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setSource(next);
    setPreview(next.kind === "file" && next.file.type.startsWith("image/") ? URL.createObjectURL(next.file) : null);
    setSteps([]);
    setGot({});
    setSettled([]);
    setShowSteps(false);
    setEditing(null);
    setPhase("reading");
    const t0 = performance.now();
    try {
      for await (const ev of read(next, ctl.signal)) {
        if (ctl.signal.aborted) return;
        if (ev.type === "step") setSteps((s) => (s.some((x) => x.id === ev.id) ? s.map((x) => (x.id === ev.id ? { ...x, ...ev } : x)) : [...s, ev]));
        else setGot((g) => ({ ...g, [ev.field.key]: ev.field }));
      }
      if (ctl.signal.aborted) return;
      setElapsed(performance.now() - t0);
      setSteps((s) => s.map((x) => (x.status === "active" ? { ...x, status: "done" } : x)));
      setPhase("done");
    } catch {
      if (!ctl.signal.aborted) setPhase("error");
    }
  }

  const retake = () => {
    abort.current?.abort();
    setPhase("idle");
    setSource(null);
    setPreview(null);
  };

  const fieldList = [...keys.filter((k) => k !== "total" && got[k]).map((k) => got[k]!), ...Object.values(got).filter((f) => f.key !== "total" && !keys.includes(f.key))];
  const total = got.total;
  const flagged = Object.values(got).filter((f) => isFlagged(f, threshold));
  const open = flagged.filter((f) => !settled.includes(f.key));
  const reading = phase === "reading";
  const reasoning = open.find((f) => f.reason);
  const editField = editing ? got[editing] : undefined;
  const stepDone = steps.filter((s) => s.status === "done").length;

  const plan: PlanStep[] = steps.map((s) => ({ id: s.id, title: s.title, detail: s.detail, status: s.status === "done" ? "done" : s.status === "failed" ? "failed" : s.status === "active" ? "active" : "pending" }));

  const edit = (f: ReceiptField) => {
    setEditing(f.key);
    setText(f.kind === "category" ? String(f.value) : String(f.display ?? f.value));
  };
  const apply = (f: ReceiptField, value: string, display?: string) => {
    setGot((g) => ({ ...g, [f.key]: { ...f, value, display: display ?? value } }));
    setSettled((s) => (s.includes(f.key) ? s : [...s, f.key]));
    setEditing(null);
  };

  const save = async () => {
    if (!source) return;
    setSaving(true);
    try {
      await onSave?.(Object.values(got), source);
      setPhase("saved");
    } finally {
      setSaving(false);
    }
  };

  const pickFile = (files: File[]) => files[0] && void start({ kind: "file", file: files[0] });

  const image = (
    <div className={cn("relative overflow-hidden rounded-xl border bg-muted/60", !reading && "@max-2xl:hidden")}>
      <div className={cn("flex w-full items-center justify-center p-3", reading ? "@max-2xl:h-64 @2xl:aspect-[3/4] @2xl:max-h-[420px]" : "aspect-[3/4] max-h-[420px]")}>
        {source?.kind === "sample" && source.sample.preview ? (
          source.sample.preview
        ) : preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local object URL of the chosen photo, nothing to optimize
          <img src={preview} alt="The receipt" className="max-h-full max-w-full rounded-sm object-contain" />
        ) : (
          <span className="text-muted-foreground [&_svg]:size-8">
            <Glyph name="receipt" />
          </span>
        )}
      </div>
      {reading && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-transparent via-foreground/10 to-transparent animate-[su-receipt-scan_1.4s_ease-in-out_infinite] motion-reduce:hidden" />}
    </div>
  );

  return (
    <section aria-label={typeof title === "string" ? title : "New expense"} className={cn("@container flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-4 text-[13px] sm:p-5", className)}>
      <style>{KEYFRAMES}</style>
      <header className="flex items-center gap-3">
        <h2 className="flex-1 text-[17px] font-semibold tracking-tight sm:text-[15px]">{title}</h2>
        {phase !== "idle" && phase !== "saved" && (
          <Button variant="ghost" size="sm" icon={<Glyph name="camera" />} onClick={retake} className="max-sm:hidden">
            Retake
          </Button>
        )}
      </header>

      {phase === "idle" && (
        <div className="flex flex-col gap-4">
          <FileDrop accept="image/*,application/pdf" maxSize={15 * 1024 * 1024} multiple={false} onFiles={pickFile} label="Drop a receipt or browse" hint="Photo or PDF up to 15 MB. The agent reads the merchant, date, total and tax." className="py-8" />
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (pickFile(Array.from(e.target.files ?? [])), (e.target.value = ""))} />
          <Button variant="secondary" size="lg" icon={<Glyph name="camera" />} onClick={() => camera.current?.click()} className="sm:hidden">
            Take a photo
          </Button>
          {samples.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
              <span className="text-muted-foreground">Or try</span>
              {samples.map((s) => (
                <Button key={s.id} variant="secondary" size="sm" onClick={() => void start({ kind: "sample", sample: s })}>
                  {s.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {phase === "error" && (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl bg-red-500/8 p-4 dark:bg-red-500/12">
          <span className="font-medium text-red-700 dark:text-red-300">The receipt could not be read.</span>
          <Button variant="secondary" size="sm" onClick={retake}>
            Try another
          </Button>
        </div>
      )}

      {phase === "saved" && (
        <div role="status" className="flex flex-col items-start gap-3 rounded-xl bg-emerald-500/8 p-4 dark:bg-emerald-500/10">
          <span className="font-medium">Saved. The expense is in your list.</span>
          <Button variant="secondary" size="sm" onClick={retake}>
            Add another
          </Button>
        </div>
      )}

      {(reading || phase === "done") && (
        <div className="grid gap-4 @2xl:grid-cols-[minmax(0,260px)_minmax(0,1fr)] @4xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
          <div className="flex flex-col gap-3">
            {image}
            {reading ? (
              <AgentPlan title="Reading the receipt" steps={plan} collapsible={false} announce={false} />
            ) : (
              <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="flex h-16 w-12 flex-none items-center justify-center rounded-md border border-border bg-muted text-muted-foreground @2xl:hidden [&_svg]:size-5">
                    <Glyph name="receipt" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-medium">
                      <AgentMark />
                      Read in {seconds(elapsed)}
                    </span>
                    <span className="block text-[12.5px] text-muted-foreground">
                      {stepDone} step{stepDone === 1 ? "" : "s"} done · {flagged.length ? `${flagged.length} field${flagged.length === 1 ? "" : "s"} to check` : "every field looks right"}
                    </span>
                    <button type="button" aria-expanded={showSteps} onClick={() => setShowSteps((v) => !v)} className="mt-0.5 cursor-pointer rounded text-[12.5px] font-medium text-sky-700 hover:underline dark:text-sky-400 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                      {showSteps ? "Hide the steps" : "See what it did"}
                    </button>
                  </span>
                </div>
                {showSteps && <AgentPlan steps={plan} collapsible={false} announce={false} />}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-col items-center gap-0.5 py-2 @2xl:items-start">
              {total ? (
                <>
                  <output className="text-[34px] font-semibold tracking-tight tabular-nums">{total.display ?? String(total.value)}</output>
                  {total.note && <span className="text-[12.5px] text-muted-foreground">{total.note}</span>}
                </>
              ) : (
                <>
                  <Skeleton className="h-9 w-44 rounded-lg" />
                  <Skeleton className="mt-1.5 h-3 w-28 rounded-full" />
                </>
              )}
            </div>

            <ul className="flex flex-col overflow-hidden rounded-2xl border sm:rounded-xl" aria-label="Fields read from the receipt">
              {fieldList.map((f) => {
                const flag = isFlagged(f, threshold);
                const unsettled = flag && !settled.includes(f.key);
                return (
                  <li key={f.key} className="border-b last:border-b-0">
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      disabled={reading}
                      onClick={() => edit(f)}
                      className={cn(
                        "flex min-h-13 w-full cursor-pointer items-center gap-3 px-3.5 text-left transition-colors duration-(--su-dur-fast) disabled:cursor-default disabled:hover:bg-transparent animate-[su-receipt-in_var(--su-dur)_var(--su-ease-out)] motion-reduce:animate-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
                        unsettled ? "bg-amber-500/8 hover:bg-amber-500/12 dark:bg-amber-500/10" : "hover:bg-muted/50",
                      )}
                    >
                      <span className="w-24 flex-none text-[13.5px] text-muted-foreground">{f.label}</span>
                      <span className="flex min-w-0 flex-1 items-center justify-end gap-2">
                        {f.kind === "category" ? <CategoryChip category={categoryOf(categories, String(f.value))} /> : <span className="truncate text-[14.5px] font-medium sm:text-[13.5px]">{f.display ?? String(f.value)}</span>}
                        {unsettled ? (
                          <Badge tone="warning" size="sm" icon={<Glyph name="alert" />}>
                            Check
                          </Badge>
                        ) : flag ? (
                          <span className="w-9 text-right text-emerald-600 dark:text-emerald-400 max-sm:hidden [&_svg]:ml-auto [&_svg]:size-3.5">
                            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Confirmed">
                              <path d="M3.5 8.5l3 3 6-7" />
                            </svg>
                          </span>
                        ) : (
                          <span className="w-9 text-right text-[11.5px] text-muted-foreground tabular-nums max-sm:hidden">{pct(f.confidence)}</span>
                        )}
                      </span>
                      <span className="text-muted-foreground/60 [&_svg]:size-4">
                        <Glyph name="chevron" />
                      </span>
                    </button>
                  </li>
                );
              })}
              {reading &&
                keys
                  .filter((k) => k !== "total" && !got[k])
                  .map((k) => (
                    <li key={k} aria-hidden="true" className="flex min-h-13 items-center justify-between gap-3 border-b px-3.5 last:border-b-0">
                      <Skeleton className="h-3 w-16 rounded-full" />
                      <Skeleton className="h-3 w-24 rounded-full" />
                    </li>
                  ))}
            </ul>

            {phase === "done" && reasoning && (
              <p className="flex gap-2 rounded-xl bg-amber-500/8 px-3 py-2.5 leading-5 dark:bg-amber-500/10 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:flex-none [&>svg]:text-amber-600">
                <Glyph name="alert" />
                <span>{reasoning.reason} Tap it to confirm or fix.</span>
              </p>
            )}

            {phase === "done" && (
              <div className="sticky bottom-0 z-10 -mx-4 mt-auto flex items-center gap-2.5 border-t bg-card/95 px-4 pt-3 pb-3 backdrop-blur supports-[backdrop-filter]:bg-card/85 sm:static sm:mx-0 sm:border-t-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
                <Button variant="secondary" icon={<Glyph name="camera" />} onClick={retake} className="sm:hidden">
                  Retake
                </Button>
                <Button disabled={open.length > 0} loading={saving} onClick={save}>
                  Save expense
                </Button>
                {open.length > 0 && <span className="text-[12.5px] text-muted-foreground max-sm:hidden">{open.length} field{open.length === 1 ? "" : "s"} to check first</span>}
              </div>
            )}
          </div>
        </div>
      )}

      <Sheet
        key={editing ?? "closed"}
        open={Boolean(editField)}
        onOpenChange={(o) => !o && setEditing(null)}
        side={side} size="sm"
        title={editField?.label ?? "Field"}
        description={editField ? `Read with ${pct(editField.confidence)} confidence` : undefined}
        footer={
          editField && (
            <Button
              variant={text !== String(editField.kind === "category" ? editField.value : (editField.display ?? editField.value)) ? "primary" : "secondary"}
              className={side === "bottom" ? "w-full" : "w-full"}
              onClick={() => apply(editField, text)}
            >
              {text !== String(editField.kind === "category" ? editField.value : (editField.display ?? editField.value)) ? "Save" : isFlagged(editField, threshold) ? "It is right" : "Keep"}
            </Button>
          )
        }
      >
        {editField && (
          <div className="flex flex-col gap-4 pb-2 text-[13.5px]">
            {editField.reason && (
              <p className="flex gap-2.5 rounded-xl bg-amber-500/8 p-3 leading-5 dark:bg-amber-500/10">
                <AgentMark className="mt-px size-6 [&_svg]:size-3.5" />
                <span>{editField.reason}</span>
              </p>
            )}
            {editField.kind === "category" ? (
              <div role="menu" aria-label="Categories" className="-mx-2 flex flex-col">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={text === c.id}
                    onClick={() => setText(c.id)}
                    className={cn("flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-2 text-left text-[14px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", text === c.id && "bg-muted")}
                  >
                    <CategoryTile category={c} size="sm" />
                    <span className="min-w-0 flex-1 truncate font-medium">{c.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <Input aria-label={editField.label} value={text} onChange={(e) => setText(e.target.value)} data-autofocus className="max-sm:h-11" />
            )}
          </div>
        )}
      </Sheet>
    </section>
  );
}

"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { Dropdown, DropdownIconButton, type DropdownSection } from "@/components/ui/some-uiux/dropdown";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { ResponsiveDialog } from "@/components/ui/some-uiux/responsive-dialog/responsive-dialog";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Sortable, SortableHandle } from "@/components/ui/some-uiux/sortable/sortable";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { FormView } from "./form-view";
import { EMPTY_FORM, KINDS, OPS, changeKind, choicesOf, describeRule, duplicateQuestion, formFromJson, formToJson, freeId, hasLimits, hasOptions, newQuestion, opsFor, questionProblems, type FormAnswers, type FormOption, type FormQuestion, type FormRule, type FormSchema, type QuestionKind, type RuleOp } from "./form-builder-utils";

export * from "./form-builder-utils";
export { FormView, type FormViewProps } from "./form-view";

export interface FormBuilderProps {
  /** Names the builder for screen readers. */
  label: string;
  /** The form. Pass it with onChange, or leave it out and the component keeps it. */
  value?: FormSchema;
  /** The form at first. One that arrives after the page is taken up as long as nothing was changed. */
  defaultValue?: FormSchema;
  onChange?: (form: FormSchema) => void;
  /** Kinds of question offered. Default all ten. */
  kinds?: readonly QuestionKind[];
  /** Gets the answers somebody sends from the preview. */
  onTry?: (answers: FormAnswers) => void | Promise<unknown>;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const GROUPS: { id: string; label: string; kinds: QuestionKind[] }[] = [
  { id: "words", label: "Words", kinds: ["text", "long", "email"] },
  { id: "numbers", label: "Numbers and dates", kinds: ["number", "date"] },
  { id: "choices", label: "Choices", kinds: ["one", "many", "list", "yesno", "rating"] },
];
const ALL = GROUPS.flatMap((g) => g.kinds);
const ICON: Record<QuestionKind, string> = {
  text: "M3.5 5V3.5h9V5M8 3.5v9M6.5 12.5h3",
  long: "M2.5 4h11M2.5 7h11M2.5 10h11M2.5 13h6",
  email: "M2.5 4h11v8h-11zM2.5 4.5 8 9l5.5-4.5",
  number: "M6 2.5 4.5 13.5M11.5 2.5 10 13.5M2.5 6h11M2.5 10h11",
  date: "M2.5 4.5h11v9h-11zM2.5 7.5h11M5.5 2.5v3M10.5 2.5v3",
  one: "M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3",
  many: "M3 3h10v10H3zM5.5 8.25l1.75 1.75 3.25-3.75",
  list: "M2.5 4.5h11v7h-11zM8.5 7.25l1.5 1.5 1.5-1.5",
  yesno: "M2 8.5 4.5 11 9 5.5M10.5 6.5l3.5 3.5M14 6.5 10.5 10",
  rating: "m8 2.25 1.75 3.6 3.95.55-2.87 2.77.7 3.93L8 11.23 4.47 13.1l.7-3.93L2.3 6.4l3.95-.55z",
};
const Kind = ({ kind }: { kind: QuestionKind }) => (
  <svg {...S} className="size-4 flex-none">
    <path d={ICON[kind]} />
  </svg>
);
const Plus = () => (
  <svg {...S}>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Cross = () => (
  <svg {...S}>
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);
const LABEL = "text-[12.5px] font-medium";

export function FormBuilder({ label, value, defaultValue = EMPTY_FORM, onChange, kinds = ALL, onTry, className }: FormBuilderProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const [own, setOwn] = useState<{ form: FormSchema; from: FormSchema; touched: boolean }>({ form: defaultValue, from: defaultValue, touched: false });
  if (value === undefined && !own.touched && own.from !== defaultValue) setOwn({ form: defaultValue, from: defaultValue, touched: false });
  const form = value ?? own.form;
  const qs = form.questions;

  const [open, setOpen] = useState<string | null>(null);
  const [tab, setTab] = useState("build");
  const [json, setJson] = useState(false);
  const [gone, setGone] = useState<{ q: FormQuestion; at: number } | null>(null);
  const [said, setSaid] = useState("");
  /** Id of the field that takes the focus once it is drawn. */
  const next = useRef<string | null>(null);
  useEffect(() => {
    const el = next.current ? document.getElementById(next.current) : null;
    if (!el) return;
    next.current = null;
    el.focus();
  });

  const change = (patch: Partial<FormSchema>) => {
    const to = { ...form, ...patch };
    if (value === undefined) setOwn((o) => ({ ...o, form: to, touched: true }));
    onChange?.(to);
  };
  const put = (q: FormQuestion) => change({ questions: qs.map((x) => (x.id === q.id ? q : x)) });
  const add = (kind: QuestionKind) => {
    const q = newQuestion(kind, gone ? [...qs, gone.q] : qs);
    // Under the one that is open, else at the end.
    const at = qs.findIndex((x) => x.id === open);
    change({ questions: at < 0 ? [...qs, q] : [...qs.slice(0, at + 1), q, ...qs.slice(at + 1)] });
    setOpen(q.id);
    setGone(null);
    setSaid(`${KINDS[kind]} added as question ${(at < 0 ? qs.length : at + 1) + 1}.`);
    next.current = `${uid}-${q.id}-title`;
  };
  const remove = (q: FormQuestion) => {
    const at = qs.indexOf(q);
    change({ questions: qs.filter((x) => x !== q) });
    if (open === q.id) setOpen(null);
    setGone({ q, at });
    setSaid(`${q.title || "Question"} taken out.`);
    next.current = `${uid}-undo`;
  };
  const move = (q: FormQuestion, by: 1 | -1) => {
    const from = qs.indexOf(q);
    const to = from + by;
    const list = [...qs];
    list.splice(to, 0, ...list.splice(from, 1));
    change({ questions: list });
    setSaid(`${q.title || "Question"} is number ${to + 1} of ${qs.length} now.`);
  };

  const offered: DropdownSection[] = GROUPS.map((g) => ({ id: g.id, label: g.label, items: g.kinds.filter((k) => kinds.includes(k)).map((k) => ({ id: k, label: KINDS[k], icon: <Kind kind={k} /> })) })).filter((g) => g.items.length);
  const adder = (
    <Dropdown
      aria-label="Kinds of question"
      items={offered}
      onSelect={(i) => add(i.id as QuestionKind)}
      trigger={
        <Button variant="secondary" icon={<Plus />}>
          Add a question
        </Button>
      }
    />
  );
  const unfinished = qs.filter((q) => questionProblems(qs, q).length).length;

  return (
    <section ref={root} data-slot="form-builder" aria-label={label} className={cn("@container w-full min-w-0", className)}>
      <MotionStyle />
      <span role="status" className="sr-only">
        {said}
      </span>
      <div className="overflow-clip rounded-2xl border border-border bg-card text-card-foreground shadow-xs">
        <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border py-2.5 ps-4 pe-2.5">
          <p className="text-[13px] text-muted-foreground">
            {qs.length === 1 ? "1 question" : `${qs.length} questions`}
            {unfinished > 0 && <span className="text-amber-700 dark:text-amber-300">, {unfinished} not finished</span>}
          </p>
          <div className="flex items-center gap-2">
            <SegmentedControl
              size="sm"
              aria-label="View"
              className="@4xl:hidden"
              value={tab}
              onValueChange={setTab}
              options={[
                { value: "build", label: "Build" },
                { value: "try", label: "Try it" },
              ]}
            />
            <Button variant="ghost" size="sm" onClick={() => setJson(true)}>
              JSON
            </Button>
          </div>
        </div>

        <div className="@4xl:grid @4xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className={cn("min-w-0 p-4 @xl:p-5", tab === "try" && "@max-4xl:hidden")}>
            <div className="grid gap-1.5">
              <Bare aria-label="Title of the form" placeholder="Name your form" className="text-[17px] font-semibold tracking-[-0.01em]" value={form.title} onChange={(title) => change({ title })} />
              <Textarea
                aria-label="What it is about"
                placeholder="What it is about, or leave it empty"
                autosize
                minRows={1}
                className="-mx-2 w-[calc(100%+16px)] bg-transparent px-2 py-1.5 text-[13.5px] text-muted-foreground shadow-none hover:bg-[color-mix(in_srgb,var(--muted)_50%,transparent)] dark:bg-transparent"
                value={form.description ?? ""}
                onChange={(e) => change({ description: e.target.value || undefined })}
              />
            </div>

            <Fold open={!!gone}>
              <div className="mt-3 flex items-center justify-between gap-3 rounded-[min(10px,calc(var(--radius,1rem)*99))] bg-muted py-1.5 ps-3 pe-1.5 text-[13px]">
                <span className="min-w-0 truncate">“{gone?.q.title || "Untitled question"}” is taken out.</span>
                <Button
                  id={`${uid}-undo`}
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (!gone) return;
                    change({ questions: [...qs.slice(0, gone.at), gone.q, ...qs.slice(gone.at)] });
                    setGone(null);
                    setSaid(`${gone.q.title || "Question"} is back.`);
                    next.current = `${uid}-${gone.q.id}-row`;
                  }}
                >
                  Undo
                </Button>
              </div>
            </Fold>

            {qs.length ? (
              <Sortable
                className="mt-4"
                handle
                value={qs as FormQuestion[]}
                getItemValue={(q) => q.id}
                getItemLabel={(q) => q.title || "Untitled question"}
                onValueChange={(questions) => change({ questions })}
              >
                {(q, i) => <Question uid={uid} q={q} n={i + 1} all={qs} kinds={kinds} open={open === q.id} onOpen={(on) => setOpen(on ? q.id : null)} onChange={put} onRemove={() => remove(q)} onMove={(by) => move(q, by)} onCopy={() => { const r = duplicateQuestion(qs, q.id, gone ? [gone.q.id] : []); change({ questions: r.questions }); setOpen(r.id); setSaid(`${q.title || "Question"} copied.`); next.current = `${uid}-${r.id}-title`; }} />}
              </Sortable>
            ) : (
              <Empty className="mt-4" size="sm" bordered title="No questions yet" description="Add the first one. The preview fills in as you go." />
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              {adder}
              <div className="flex items-center gap-2">
                <label htmlFor={`${uid}-send`} className="text-[12.5px] text-muted-foreground">
                  Button says
                </label>
                <Input id={`${uid}-send`} autoComplete="off" placeholder="Send" className="w-40" value={form.submitLabel ?? ""} onChange={(e) => change({ submitLabel: e.target.value || undefined })} />
              </div>
            </div>
          </div>

          <div className={cn("min-w-0 border-border bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))] p-4 @xl:p-6 @4xl:border-s", tab === "build" && "@max-4xl:hidden")}>
            <div className="@4xl:sticky @4xl:top-[calc(var(--su-sticky-top,0px)+1.5rem)]">
              <div role="group" aria-label="Preview" className="su-scroll rounded-[min(16px,calc(var(--radius,1rem)*99))] border border-border bg-card p-5 @4xl:max-h-[calc(100dvh-var(--su-sticky-top,0px)-3rem)] @4xl:overflow-y-auto">
                {qs.length ? <FormView form={form} active={open} onSubmit={onTry} /> : <p className="py-8 text-center text-[13.5px] text-muted-foreground">Your form shows here, ready to be tried.</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
      <JsonDialog open={json} onOpenChange={setJson} form={form} onUse={(f) => { change({ description: undefined, submitLabel: undefined, ...f }); setOpen(null); setGone(null); setSaid(`Form with ${f.questions.length} questions read.`); }} />
    </section>
  );
}

/** A field without a frame, for words that are edited where they stand. */
function Bare({ value, onChange, className, ...rest }: { value: string; onChange: (v: string) => void; className?: string; placeholder: string; "aria-label": string }) {
  return <input {...rest} value={value} autoComplete="off" onChange={(e) => onChange(e.target.value)} className={cn("-mx-2 h-9 min-w-0 rounded-lg bg-transparent px-2 outline-none placeholder:text-muted-foreground hover:bg-[color-mix(in_srgb,var(--muted)_50%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--muted)_50%,transparent)] focus-visible:shadow-[0_0_0_2px_var(--ring)]", className)} />;
}

function Question({ uid, q, n, all, kinds, open, onOpen, onChange, onRemove, onMove, onCopy }: { uid: string; q: FormQuestion; n: number; all: readonly FormQuestion[]; kinds: readonly QuestionKind[]; open: boolean; onOpen: (on: boolean) => void; onChange: (q: FormQuestion) => void; onRemove: () => void; onMove: (by: 1 | -1) => void; onCopy: () => void }) {
  const id = `${uid}-${q.id}`;
  const problems = questionProblems(all, q);
  const rule = q.showIf && describeRule(all, q);
  const limits = hasLimits(q.kind);
  // Options outlive a kind without them, so passing by "Short text" on the way through the list does not cost them.
  const options = useRef(q.options);
  useEffect(() => {
    if (q.options) options.current = q.options;
  });
  const limit = (which: "min" | "max", name: string) => (
    <div className="grid gap-1.5">
      <label htmlFor={`${id}-${which}`} className={LABEL}>
        {name}
      </label>
      <Limit id={`${id}-${which}`} value={q[which]} whole={q.kind === "many"} onChange={(v) => onChange({ ...q, [which]: v })} />
    </div>
  );
  return (
    <div className={cn("rounded-[min(12px,calc(var(--radius,1rem)*99))] border bg-card transition-[border-color] duration-(--su-dur-fast)", open ? "border-[color-mix(in_srgb,var(--foreground)_35%,transparent)]" : "border-border")}>
      <div className="flex items-center gap-1 p-1.5">
        <SortableHandle aria-label={`Move question ${n}, ${q.title || "untitled"}`} className="grid size-7 flex-none place-items-center pointer-coarse:size-10" />
        <button type="button" id={`${id}-row`} aria-expanded={open} aria-controls={`${id}-edit`} onClick={() => onOpen(!open)} className={cn("flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1 text-start", focusRing, "focus-visible:-outline-offset-2")}>
          <span title={KINDS[q.kind]} className="flex-none text-muted-foreground">
            <Kind kind={q.kind} />
            <span className="sr-only">{KINDS[q.kind]}: </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className={cn("block text-[13.5px] leading-snug font-medium [overflow-wrap:anywhere]", !q.title && "text-muted-foreground")}>{q.title || "Untitled question"}</span>
            {rule && !problems.some((p) => p.includes("always shown")) && <span className="mt-0.5 block text-[12px] leading-snug text-muted-foreground">{rule}</span>}
            {!open && problems.length > 0 && <span className="mt-0.5 block text-[12px] leading-snug text-amber-700 dark:text-amber-300">{problems.join(" ")}</span>}
          </span>
          {q.required && (
            <Badge size="sm" className="flex-none">
              Required
            </Badge>
          )}
        </button>
        <Dropdown
          aria-label={`Question ${n}`}
          align="end"
          trigger={
            <DropdownIconButton
              size="sm"
              tooltip={null}
              aria-label={`More for question ${n}`}
              icon={
                <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <circle cx="3.5" cy="8" r="1.25" />
                  <circle cx="8" cy="8" r="1.25" />
                  <circle cx="12.5" cy="8" r="1.25" />
                </svg>
              }
            />
          }
          items={[
            { id: "up", label: "Move up", disabled: n === 1 },
            { id: "down", label: "Move down", disabled: n === all.length },
            { id: "copy", label: "Copy" },
            { id: "remove", label: "Take out", danger: true },
          ]}
          onSelect={(i) => (i.id === "up" ? onMove(-1) : i.id === "down" ? onMove(1) : i.id === "copy" ? onCopy() : onRemove())}
        />
      </div>
      <div id={`${id}-edit`}>
        <Fold open={open}>
          <div className="grid gap-4 border-t border-border p-3.5">
            <div className="grid gap-3 @lg:grid-cols-[minmax(0,1fr)_11.5rem]">
              <div className="grid min-w-0 gap-1.5">
                <label htmlFor={`${id}-title`} className={LABEL}>
                  Question
                </label>
                <Input id={`${id}-title`} autoComplete="off" value={q.title} onChange={(e) => onChange({ ...q, title: e.target.value })} />
              </div>
              <div className="grid min-w-0 gap-1.5">
                <label htmlFor={`${id}-kind`} className={LABEL}>
                  Kind
                </label>
                <Select id={`${id}-kind`} value={q.kind} options={ALL.filter((k) => kinds.includes(k) || k === q.kind).map((k) => ({ value: k, label: KINDS[k] }))} onChange={(e) => onChange(changeKind({ ...q, options: q.options ?? options.current }, e.target.value as QuestionKind))} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <label htmlFor={`${id}-hint`} className={LABEL}>
                Help under it <span className="font-normal text-muted-foreground">Optional</span>
              </label>
              <Input id={`${id}-hint`} autoComplete="off" value={q.hint ?? ""} onChange={(e) => onChange({ ...q, hint: e.target.value || undefined })} />
            </div>
            {hasOptions(q.kind) && <Options id={id} options={q.options ?? []} used={all.flatMap((x) => (x.showIf?.question === q.id && x.showIf.value ? [x.showIf.value] : []))} onChange={(options) => onChange({ ...q, options })} />}
            {limits && (
              <div className="flex flex-wrap gap-3">
                {limit("min", q.kind === "many" ? "Tick at least" : "Smallest")}
                {limit("max", q.kind === "many" ? "Tick at most" : "Largest")}
              </div>
            )}
            <div className="grid gap-3 border-t border-border pt-3.5">
              <Switch label="Needs an answer" checked={!!q.required} onCheckedChange={(on) => onChange({ ...q, required: on || undefined })} />
              <Condition id={id} q={q} all={all} onChange={(showIf) => onChange({ ...q, showIf })} />
            </div>
            {problems.length > 0 && (
              <ul aria-label="Not finished" className="grid gap-1 text-[12.5px] leading-snug text-amber-700 dark:text-amber-300">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </div>
        </Fold>
      </div>
    </div>
  );
}

/** Options of a choice. Enter adds the next one, Backspace takes out an empty one, and a pasted list becomes one option a line. */
function Options({ id, options, used, onChange }: { id: string; options: readonly FormOption[]; /** Ids a condition points to, also those that are gone. */ used: readonly string[]; onChange: (options: FormOption[]) => void }) {
  const next = useRef<string | null>(null);
  useEffect(() => {
    const el = next.current ? document.getElementById(next.current) : null;
    if (!el) return;
    next.current = null;
    el.focus();
  });
  const field = (o: FormOption) => `${id}-${o.id}`;
  const fresh = (list: readonly FormOption[], label: string): FormOption => ({ id: freeId("o", [...list.map((o) => o.id), ...used]), label });
  const insert = (at: number, labels: string[]) => {
    const list = [...options];
    let last = list[at - 1];
    labels.forEach((label, i) => {
      last = fresh(list, label);
      list.splice(at + i, 0, last);
    });
    if (last) next.current = field(last);
    onChange(list);
  };
  const remove = (i: number) => {
    const to = options[i - 1] ?? options[i + 1];
    if (to) next.current = field(to);
    onChange(options.filter((_, k) => k !== i));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") {
      e.preventDefault();
      insert(i + 1, [""]);
    } else if (e.key === "Backspace" && !options[i]!.label && options.length > 1) {
      e.preventDefault();
      // Held down it empties a field and stops there.
      if (!e.repeat) remove(i);
    }
  };
  return (
    <div role="group" aria-label="Options" className="grid gap-1.5">
      <p aria-hidden="true" className={LABEL}>
        Options
      </p>
      {options.map((o, i) => (
        <div key={o.id} className="flex items-center gap-1.5">
          <Input
            id={field(o)}
            autoComplete="off"
            aria-label={`Option ${i + 1}`}
            placeholder={`Option ${i + 1}`}
            className="min-w-0 flex-1"
            value={o.label}
            onChange={(e) => onChange(options.map((x) => (x === o ? { ...x, label: e.target.value } : x)))}
            onKeyDown={(e) => onKeyDown(e, i)}
            onPaste={(e) => {
              const lines = e.clipboardData
                .getData("text")
                .split(/\r?\n/)
                .map((l) => l.trim())
                .filter(Boolean);
              if (lines.length < 2) return;
              e.preventDefault();
              const { selectionStart, selectionEnd } = e.currentTarget;
              const label = o.label.slice(0, selectionStart ?? undefined) + lines[0] + o.label.slice(selectionEnd ?? o.label.length);
              const list = options.map((x) => (x === o ? { ...x, label } : x));
              for (const [k, line] of lines.slice(1).entries()) list.splice(i + 1 + k, 0, fresh(list, line));
              next.current = field(list[i + lines.length - 1]!);
              onChange(list);
            }}
          />
          <Button variant="ghost" aria-label={`Take out option ${i + 1}`} disabled={options.length < 2} onClick={() => remove(i)} icon={<Cross />} />
        </div>
      ))}
      <Button variant="ghost" size="sm" className="justify-self-start" icon={<Plus />} onClick={() => insert(options.length, [""])}>
        Add an option
      </Button>
    </div>
  );
}

/** A number that may be left empty. What is typed stays as it is until the field is left. */
function Limit({ id, value, whole, onChange }: { id: string; value: number | undefined; whole: boolean; onChange: (v: number | undefined) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Input
      id={id}
      inputMode={whole ? "numeric" : "decimal"}
      autoComplete="off"
      placeholder="None"
      className="w-28"
      value={draft ?? (value === undefined ? "" : String(value))}
      onChange={(e) => {
        const text = whole ? e.target.value.replace(/\D/g, "") : e.target.value.replace(",", ".").replace(/[^\d.-]/g, "");
        setDraft(text);
        const n = Number(text);
        if (text === "") onChange(undefined);
        else if (Number.isFinite(n)) onChange(n);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

/** "Show it only if": an earlier question, a comparison and what to compare with. */
function Condition({ id, q, all, onChange }: { id: string; q: FormQuestion; all: readonly FormQuestion[]; onChange: (rule: FormRule | undefined) => void }) {
  const before = all.slice(0, all.indexOf(q));
  const r = q.showIf;
  const source = r && all.find((x) => x.id === r.question);
  const start = (s: FormQuestion): FormRule => {
    const op = opsFor(s.kind)[0]!;
    return { question: s.id, op, ...(op === "is" && { value: choicesOf(s)[0]?.id }), ...(op === "min" && { value: "1" }) };
  };
  const named = (x: FormQuestion) => x.title || `Question ${all.indexOf(x) + 1}`;
  return (
    <div className="grid gap-2.5">
      <Switch label="Show it only after a certain answer" checked={!!r} disabled={!r && !before.length} aria-describedby={!before.length ? `${id}-first` : undefined} onCheckedChange={(on) => onChange(on ? start(before.at(-1)!) : undefined)} />
      {!before.length && !r && (
        <p id={`${id}-first`} className="text-[12.5px] text-muted-foreground">
          The first question is always shown.
        </p>
      )}
      <Fold open={!!r}>
        {r && (
          <div role="group" aria-label="Condition" className="flex flex-wrap items-center gap-2 px-px py-px">
            <Select
              aria-label="Question it depends on"
              className="w-56 max-w-full"
              value={before.includes(source!) ? r.question : ""}
              placeholder="Pick a question"
              options={before.map((x) => ({ value: x.id, label: named(x) }))}
              onChange={(e) => {
                const s = before.find((x) => x.id === e.target.value);
                if (s) onChange(start(s));
              }}
            />
            {source && before.includes(source) && (
              <>
                <Select aria-label="Comparison" className="w-36" value={r.op} options={opsFor(source.kind).map((op) => ({ value: op, label: OPS[op] }))} onChange={(e) => {
                    const op = e.target.value as RuleOp;
                    const choice = op === "is" || op === "not";
                    const number = op === "min" || op === "max";
                    onChange({ question: r.question, op, ...(choice && { value: r.op === "is" || r.op === "not" ? r.value : choicesOf(source)[0]?.id }), ...(number && { value: r.op === "min" || r.op === "max" ? r.value : "1" }) });
                  }}
                />
                {(r.op === "is" || r.op === "not") && <Select aria-label="Answer" className="w-44 max-w-full" placeholder="Pick an answer" value={choicesOf(source).some((o) => o.id === r.value) ? r.value : ""} options={choicesOf(source).map((o, i) => ({ value: o.id, label: o.label || `Option ${i + 1}` }))} onChange={(e) => onChange({ ...r, value: e.target.value })} />}
                {(r.op === "min" || r.op === "max") && <Input aria-label="Number" inputMode="decimal" autoComplete="off" className="w-20" value={r.value ?? ""} onChange={(e) => onChange({ ...r, value: e.target.value.replace(",", ".").replace(/[^\d.-]/g, "") })} />}
              </>
            )}
          </div>
        )}
      </Fold>
    </div>
  );
}

/** The form as text: read it out, change it by hand, or paste another. */
function JsonDialog({ open, onOpenChange, form, onUse }: { open: boolean; onOpenChange: (open: boolean) => void; form: FormSchema; onUse: (form: FormSchema) => void }) {
  const id = useId();
  const now = useMemo(() => formToJson(form), [form]);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const text = draft ?? now;
  const close = (o: boolean) => {
    onOpenChange(o);
    setDraft(null);
    setError(null);
  };
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={close}
      size="lg"
      title="The form as JSON"
      description="Copy it to keep the form, or paste another one here."
      footer={(shut) => (
        <>
          <CopyButton label="Copy" value={text} />
          <Button
            disabled={draft === null || draft === now}
            onClick={() => {
              const r = formFromJson(text);
              if (!r.form) {
                setError(r.error);
                document.getElementById(id)?.focus();
                return;
              }
              onUse(r.form);
              shut();
            }}
          >
            Use this
          </Button>
        </>
      )}
    >
      <div className="grid gap-2 pb-1">
        <Textarea
          id={id}
          dir="ltr"
          aria-label="JSON"
          aria-describedby={error ? `${id}-e` : undefined}
          minRows={14}
          spellCheck={false}
          invalid={!!error}
          className="max-h-[50dvh] min-h-72 font-mono text-[12.5px] leading-relaxed"
          value={text}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
        />
        {error && (
          <p id={`${id}-e`} role="alert" className="text-[13px] [overflow-wrap:anywhere] text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </div>
    </ResponsiveDialog>
  );
}

export default FormBuilder;

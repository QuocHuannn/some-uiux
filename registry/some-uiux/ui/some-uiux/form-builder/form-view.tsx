"use client";
/** @registry part-of="form-builder" */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { FormField, type FormFieldControlProps } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Rating } from "@/components/ui/some-uiux/rating/rating";
import { Select } from "@/components/ui/some-uiux/select";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { YES_NO, answerOf, answerProblem, answerText, askedQuestions, formAnswers, formProblems, type FormAnswers, type FormDraft, type FormQuestion, type FormSchema } from "./form-builder-utils";

export interface FormViewProps {
  form: FormSchema;
  /** Sends the answers. Return a promise: the button waits, and a rejection keeps everything filled in. */
  onSubmit?: (answers: FormAnswers) => void | Promise<unknown>;
  /** Shown after sending. Default a list of the answers and a button to start again. */
  thanks?: ReactNode;
  /** Id of a question to point at, while somebody edits it. */
  active?: string | null;
  className?: string;
}

const NOTHING: FormDraft = {};
const FIELD = 'input, textarea, select, [role="radio"][tabindex="0"]';

/** A form drawn from its data: it asks, checks and sends. Use it on its own wherever the finished form lives. */
export function FormView({ form, onSubmit, thanks, active, className }: FormViewProps) {
  const uid = useId();
  const root = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<FormDraft>(NOTHING);
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<"open" | "sending" | "failed">("open");
  const [sent, setSent] = useState<{ q: FormQuestion; text: string }[] | null>(null);
  const done = useRef<HTMLDivElement>(null);

  const asked = askedQuestions(form.questions, draft);
  const problems = formProblems(form, draft);
  const set = (q: FormQuestion, v: string | readonly string[]) => setDraft((d) => ({ ...d, [q.id]: v }));

  useEffect(() => {
    if (sent) done.current?.focus({ preventScroll: true });
  }, [sent]);
  // The question being edited comes into sight in the preview's own scroller, not in the page.
  useEffect(() => {
    const el = active ? root.current?.querySelector<HTMLElement>(`[data-question="${CSS.escape(active)}"]`) : null;
    let box = el?.parentElement ?? null;
    while (box && box !== document.body && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    if (!el || !box || box === document.body) return;
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (r.top < b.top || r.bottom > b.bottom) box.scrollBy({ top: r.top - b.top - 24, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [active]);

  const submit = async () => {
    if (state === "sending") return;
    const first = asked.find((q) => problems[q.id]);
    if (first) {
      setTried(true);
      root.current?.querySelector<HTMLElement>(`[data-question="${CSS.escape(first.id)}"]`)?.querySelector<HTMLElement>(FIELD)?.focus();
      return;
    }
    const answers = formAnswers(form, draft);
    setState("sending");
    try {
      await onSubmit?.(answers);
      setState("open");
      setSent(asked.map((q) => ({ q, text: answerText(q, answers[q.id]) })));
    } catch {
      setState("failed");
    }
  };

  if (sent)
    return (
      <div ref={done} tabIndex={-1} role="status" className={cn("grid gap-4 outline-none", className)}>
        {thanks ?? (
          <>
            <div>
              <p className="text-[17px] font-semibold tracking-[-0.01em]">Thank you</p>
              <p className="mt-1 text-[13.5px] text-muted-foreground">This is what you sent.</p>
            </div>
            <dl className="divide-y divide-border border-y border-border text-[13.5px]">
              {sent.map(({ q, text }) => (
                <div key={q.id} className="grid gap-0.5 py-2.5">
                  <dt className="text-muted-foreground">{q.title || "Untitled question"}</dt>
                  <dd className="font-medium whitespace-pre-line [overflow-wrap:anywhere]">{text}</dd>
                </div>
              ))}
            </dl>
            <Button
              variant="secondary"
              className="justify-self-start"
              onClick={() => {
                setSent(null);
                setDraft(NOTHING);
                setTried(false);
                setLeft(new Set());
                requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(FIELD)?.focus());
              }}
            >
              Fill it in again
            </Button>
          </>
        )}
      </div>
    );

  const control = (q: FormQuestion, c: FormFieldControlProps) => {
    const v = answerOf(q, draft);
    const text = typeof v === "string" ? v : "";
    // A group of controls is named by its label, which cannot point at a single field.
    const group = (children: ReactNode) => (
      <div id={c.id} role="group" aria-labelledby={`${c.id}-label`} aria-describedby={c["aria-describedby"]} className="py-0.5">
        {children}
      </div>
    );
    const options = (q.options ?? []).map((o, i) => ({ value: o.id, label: o.label || `Option ${i + 1}` }));
    switch (q.kind) {
      case "long":
        return <Textarea {...c} autosize value={text} onChange={(e) => set(q, e.target.value)} />;
      case "one":
        return group(<RadioGroup aria-label={q.title} options={options} value={text} onValueChange={(id) => set(q, id)} />);
      case "yesno":
        return group(<RadioGroup aria-label={q.title} orientation="horizontal" options={YES_NO.map((o) => ({ value: o.id, label: o.label }))} value={text} onValueChange={(id) => set(q, id)} />);
      case "many":
        return group(
          <div className="grid gap-2.5">
            {options.map((o) => (
              <Checkbox key={o.value} label={o.label} checked={v.includes(o.value)} onChange={(e) => set(q, options.map((x) => x.value).filter((id) => (id === o.value ? e.target.checked : v.includes(id))))} />
            ))}
          </div>,
        );
      case "list":
        return <Select {...c} placeholder="Pick one" options={options} value={text} onChange={(e) => set(q, e.target.value)} />;
      case "rating":
        return group(<Rating aria-label={q.title || "Stars"} value={Number(text)} onValueChange={(n) => set(q, n ? String(n) : "")} />);
      case "number":
        return <Input {...c} inputMode="decimal" autoComplete="off" className="max-w-40" value={text} onChange={(e) => set(q, e.target.value)} />;
      default:
        return <Input {...c} type={q.kind} autoComplete={q.kind === "email" ? "email" : undefined} className={q.kind === "date" ? "max-w-44" : undefined} value={text} onChange={(e) => set(q, e.target.value)} />;
    }
  };

  return (
    <form
      ref={root}
      noValidate
      aria-label={form.title || "Form"}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      // An Enter that settles a word in an input method must not send the form.
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault();
      }}
      className={cn("grid gap-5", className)}
    >
      {(form.title || form.description) && (
        <div>
          {form.title && <p className="text-[17px] leading-snug font-semibold tracking-[-0.01em] text-balance [overflow-wrap:anywhere]">{form.title}</p>}
          {form.description && <p className="mt-1 text-[13.5px] leading-relaxed text-pretty whitespace-pre-line text-muted-foreground">{form.description}</p>}
        </div>
      )}
      {asked.map((q) => {
        // By place, as an id from outside may hold spaces, which would break the links between a field, its label and its help.
        const at = form.questions.indexOf(q);
        const answer = answerOf(q, draft);
        const problem = problems[q.id];
        // Before the first try only a wrong answer is said, once its field is left; a missing one waits for the button.
        const show = tried || (left.has(q.id) && answer.length > 0) ? problem : undefined;
        return (
          <div
            key={q.id}
            data-question={q.id}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setLeft((l) => (l.has(q.id) ? l : new Set(l).add(q.id)))}
            className={cn("relative transition-[box-shadow] duration-(--su-dur) motion-reduce:transition-none", active === q.id && "before:absolute before:inset-y-0 before:-start-3 before:w-0.5 before:rounded-full before:bg-(--su-accent,var(--primary))")}
          >
            <FormField id={`${uid}-${at}`} label={q.title || <span className="text-muted-foreground">Untitled question</span>} hint={q.hint} required={q.required} reserve={false} error={show && (answerProblem(q, answer) ?? show)}>
              {(c) => control(q, c)}
            </FormField>
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={state === "sending"}>
          {form.submitLabel || "Send"}
        </Button>
        {state === "failed" && (
          <p role="alert" className="text-[13px] text-red-700 dark:text-red-300">
            That did not go through. Your answers are still here, please try again.
          </p>
        )}
      </div>
    </form>
  );
}

export default FormView;

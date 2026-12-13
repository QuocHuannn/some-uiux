"use client";
/** @registry name="question-flow" type="ui" title="Question Flow" description="Several questions an agent asks in one card, one step at a time: an answer can branch to a different next question, Back keeps what was picked, a progress bar shows how far along it is, and the end sends every answer at once and leaves a summary." */
// Adapted from assistant-ui/tool-ui (MIT, © 2025 AgentbaseAI Inc.) apps/www/components/tool-ui/question-flow/question-flow.tsx @49a8702,
// and assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/question-flow.tsx @37792a4.

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { OptionRows, optionForKey, selectionBounds, togglePick, type AnswerOption } from "@/components/ui/some-uiux/option-list/option-list";
import { cn } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, BackGlyph, FooterNote, LiveNote, ReceiptNote, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

export interface FlowOption extends AnswerOption {
  /** Step to go to when this option is the answer (single choice only). null ends the flow. */
  next?: string | null;
}

export interface FlowStep {
  id: string;
  title: string;
  description?: string;
  options: FlowOption[];
  /** Default "single". */
  selectionMode?: "single" | "multiple";
  minSelections?: number;
  maxSelections?: number;
  /** Step after this one when the answer does not say: a step id, or null to end. Default: the next step in the list. */
  next?: string | null;
}

export type FlowAnswers = Record<string, string[]>;

/** The step after `id` for these answers: the picked option's `next`, then the step's `next`, then the next in the list. */
export function nextStep(steps: FlowStep[], id: string, answers: FlowAnswers): string | null {
  const i = steps.findIndex((s) => s.id === id);
  const step = steps[i];
  if (!step) return null;
  const picked = answers[id] ?? [];
  if ((step.selectionMode ?? "single") === "single" && picked.length) {
    const o = step.options.find((x) => x.id === picked[0]);
    if (o && o.next !== undefined) return o.next !== null && steps.some((s) => s.id === o.next) ? o.next : null;
  }
  if (step.next !== undefined) return step.next !== null && steps.some((s) => s.id === step.next) ? step.next : null;
  return steps[i + 1]?.id ?? null;
}

/** The steps from `from` to the end for these answers, `from` included. Stops at a loop. */
export function walkFlow(steps: FlowStep[], answers: FlowAnswers, from = steps[0]?.id, stopAtUnanswered = false): string[] {
  const out: string[] = [];
  let id: string | null | undefined = from;
  while (id && !out.includes(id) && out.length < steps.length) {
    out.push(id);
    if (stopAtUnanswered && !(answers[id]?.length)) break;
    id = nextStep(steps, id, answers);
  }
  return out;
}

export interface QuestionFlowProps {
  steps: FlowStep[];
  /** Heading of the whole flow, above the step. */
  title?: ReactNode;
  /** Answers by step id. Controlled. Answers on steps off the final path are dropped when sent. */
  value?: FlowAnswers;
  defaultValue?: FlowAnswers;
  onValueChange?: (value: FlowAnswers) => void;
  /** Called when the step changes, with the step id. */
  onStepChange?: (stepId: string) => void;
  /** The answers were sent: the card shows a summary and takes no input. Controlled. */
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Sends every answer on the path taken. A promise shows a pending state; a rejection keeps the last step open with the reason. */
  onSubmit?: (answers: FlowAnswers) => void | Promise<unknown>;
  /** The last step's button. Default "Submit". Earlier steps say "Next". */
  submitLabel?: string;
  /** Receipt line. Default "Answers sent". */
  submittedLabel?: string;
  disabled?: boolean;
  /** Default "No longer taking answers". */
  disabledNote?: ReactNode;
  showKeys?: boolean;
  className?: string;
}

/**
 * Questions one step at a time. Each step is an option list; an option can name the step that follows it, so the
 * flow branches. Next keeps the answer, Back returns with it still picked, and the bar and the "2 of 4" count follow
 * the path the answers lead down. The last step sends every answer on that path. Keys 1 to 9 pick, Enter goes on.
 * Moving between steps puts focus on the new step's first choice, so a keyboard user never lands on the page.
 */
export function QuestionFlow({
  steps,
  title,
  value,
  defaultValue,
  onValueChange,
  onStepChange,
  submitted,
  defaultSubmitted,
  onSubmit,
  submitLabel = "Submit",
  submittedLabel = "Answers sent",
  disabled = false,
  disabledNote = "No longer taking answers",
  showKeys = true,
  className,
}: QuestionFlowProps) {
  const uid = useId();
  const [own, setOwn] = useState<FlowAnswers>(() => ({ ...(defaultValue ?? {}) }));
  const answers = value ?? own;
  const [path, setPath] = useState<string[]>(() => (steps[0] ? [steps[0].id] : []));
  const { done, pending, error, submit, clearError } = useAnswerSubmit<[FlowAnswers]>({ submitted, defaultSubmitted, onSubmit, disabled });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const locked = done || pending || disabled;

  // The current step: the end of the path, if it still exists.
  const validPath = path.filter((id) => steps.some((s) => s.id === id));
  const currentId = validPath[validPath.length - 1] ?? steps[0]?.id;
  const step = steps.find((s) => s.id === currentId);
  const index = Math.max(0, validPath.length - 1);
  const ahead = currentId ? walkFlow(steps, answers, currentId) : [];
  const total = index + Math.max(1, ahead.length);
  const isLast = currentId ? nextStep(steps, currentId, answers) === null : true;

  const mode = step?.selectionMode ?? "single";
  const { min, max } = selectionBounds(mode, step?.options.length ?? 0, step?.minSelections, step?.maxSelections);
  const picked = (step && answers[step.id]?.filter((id) => step.options.some((o) => o.id === id))) || [];
  const ready = !locked && picked.length >= Math.max(1, min) && picked.length <= max;

  const set = (next: FlowAnswers) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const toggle = (id: string) => {
    if (!step || locked) return;
    clearError();
    set({ ...answers, [step.id]: togglePick(picked, id, mode, max) });
  };

  // Focus the new step's first choice when the step changes while focus was in the card.
  const focusIn = useRef(false);
  const prevStep = useRef(currentId);
  useEffect(() => {
    if (prevStep.current === currentId) return;
    prevStep.current = currentId;
    if (currentId) onStepChange?.(currentId);
    if (!focusIn.current) return;
    const root = ref.current;
    const target = root?.querySelector<HTMLInputElement>("input:checked:not(:disabled)") ?? root?.querySelector<HTMLInputElement>("input:not(:disabled)");
    target?.focus({ preventScroll: true });
  }, [currentId, onStepChange, ref]);

  const goNext = () => {
    if (!ready || !step) return;
    if (isLast) {
      const route = walkFlow(steps, answers);
      void submit(Object.fromEntries(route.filter((id) => answers[id]?.length).map((id) => [id, [...answers[id]!]])));
      return;
    }
    const next = nextStep(steps, step.id, answers);
    if (next) setPath([...validPath, next]);
  };
  const goBack = () => {
    if (locked || validPath.length < 2) return;
    clearError();
    setPath(validPath.slice(0, -1));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (locked || !step) return;
    if (e.key === "Enter" && e.target instanceof HTMLInputElement && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      goNext();
      return;
    }
    const id = optionForKey(e, step.options);
    if (!id || (mode === "multiple" && !picked.includes(id) && picked.length >= max)) return;
    e.preventDefault();
    toggle(id);
    ref.current?.querySelector<HTMLInputElement>(`input[data-option="${CSS.escape(id)}"]`)?.focus();
  };

  const route = walkFlow(steps, answers, steps[0]?.id, true).filter((id) => answers[id]?.length);
  const summary = route.map((id) => {
    const s = steps.find((x) => x.id === id)!;
    return { id, title: s.title, labels: s.options.filter((o) => answers[id]!.includes(o.id)).map((o) => o.label) };
  });

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      onFocus={() => (focusIn.current = true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focusIn.current = false;
      }}
      data-slot="question-flow"
      data-state={done ? "submitted" : pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={title ? `${uid}-t` : undefined}
      aria-label={title ? undefined : "Questions"}
      aria-busy={pending || undefined}
      onKeyDown={onKeyDown}
      className={cn(answerCardClass, "max-w-md", className)}
    >
      <div className="mb-3 flex items-baseline justify-between gap-3">
        {title ? (
          <h3 id={`${uid}-t`} className="min-w-0 text-[14.5px] leading-snug font-semibold tracking-tight text-pretty">
            {title}
          </h3>
        ) : (
          <span />
        )}
        {!done && steps.length > 1 ? (
          <span className="shrink-0 font-mono text-[11.5px] text-muted-foreground tabular-nums">
            {index + 1} of {total}
          </span>
        ) : null}
      </div>

      {done ? (
        <dl className="grid gap-2.5" aria-label="Your answers">
          {summary.map((s) => (
            <div key={s.id} className="grid gap-0.5 rounded-xl bg-muted/50 px-3 py-2.5">
              <dt className="text-[12.5px] leading-snug text-muted-foreground">{s.title}</dt>
              <dd className="leading-snug break-words text-foreground">{s.labels.join(", ")}</dd>
            </div>
          ))}
        </dl>
      ) : step ? (
        <>
          {steps.length > 1 && !disabled ? (
            <div
              role="progressbar"
              aria-label="Progress"
              aria-valuemin={1}
              aria-valuemax={total}
              aria-valuenow={index + 1}
              aria-valuetext={`Question ${index + 1} of ${total}`}
              className="mb-4 h-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]"
            >
              <div className="h-full rounded-full bg-primary transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ width: `${((index + 1) / total) * 100}%` }} />
            </div>
          ) : null}
          <div key={step.id} className="motion-safe:animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both]">
            <p id={`${uid}-q`} className="text-[14px] leading-snug font-medium text-pretty">
              {step.title}
            </p>
            {step.description ? <p className="mt-1 text-[13px] leading-relaxed text-pretty text-muted-foreground">{step.description}</p> : null}
            <OptionRows
              className="mt-3"
              options={step.options}
              mode={mode}
              value={picked}
              onToggle={toggle}
              locked={locked}
              max={max}
              name={`${uid}-${step.id}`}
              legend={step.title}
              showKeys={showKeys}
            />
          </div>
        </>
      ) : null}

      <SubmitError message={done || disabled ? null : error} />
      <AnswerCardFooter>
        {done ? (
          <ReceiptNote>{submittedLabel}</ReceiptNote>
        ) : disabled ? (
          <FooterNote>{disabledNote}</FooterNote>
        ) : (
          <>
            {validPath.length > 1 ? (
              <Button variant="ghost" size="md" icon={<BackGlyph />} onClick={goBack} disabled={pending} className="-ml-2">
                Back
              </Button>
            ) : null}
            <FooterNote>
              {mode === "multiple" ? (
                picked.length < min ? `Pick at least ${min}` : max < (step?.options.length ?? 0) ? `${picked.length} of ${max} picked` : `${picked.length} picked`
              ) : showKeys && step && step.options.length > 1 && validPath.length < 2 ? (
                <span className="hidden @sm/answer:inline">Press 1 to {Math.min(step.options.length, 9)}, then Enter</span>
              ) : null}
            </FooterNote>
            <Button size="md" onClick={goNext} disabled={!ready && !pending} loading={pending}>
              {isLast ? submitLabel : "Next"}
            </Button>
          </>
        )}
      </AnswerCardFooter>
      <LiveNote>{done ? `${submittedLabel}. ${summary.map((s) => `${s.title}: ${s.labels.join(", ")}`).join(". ")}` : pending ? "Sending" : step ? `Question ${index + 1} of ${total}` : ""}</LiveNote>
    </section>
  );
}

export default QuestionFlow;

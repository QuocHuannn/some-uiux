"use client";
/** @registry name="live-results" type="block" title="Live Results" description="The teacher's view of a live question: answers against the class size, a bar per choice, who has not answered, and Reveal and Next." */

import { CheckGlyph } from "@/lib/some-uiux/quiz-glyphs";
import { choicesOf, type QuizQuestion, type QuizResponse } from "@/lib/some-uiux/quiz";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import type { ClassStudent } from "@/components/ui/some-uiux/blocks/education/class-core";

export interface LiveResultsProps {
  /** The question being asked. */
  question: QuizQuestion;
  /** Every response so far. The newest of each student counts. */
  responses: readonly QuizResponse[];
  /** The class: its length is the class size and it names who is missing. */
  students: readonly ClassStudent[];
  /** The right choices are marked and the rest dimmed. */
  revealed?: boolean;
  onReveal?: () => void;
  onNext?: () => void;
  /** Shows "Question 2 of 5" and turns Next into Finish on the last. */
  position?: { index: number; total: number };
  /** The clock text, "14s left". */
  secondsLeft?: number;
  /** How many missing names to list. Default 8. */
  showNames?: number;
  className?: string;
}

const LETTERS = "ABCDEFGHIJ";
const pct = (n: number, of: number) => (of > 0 ? Math.round((n / of) * 100) : 0);

const Bar = ({ ratio, className }: { ratio: number; className?: string }) => (
  <span aria-hidden="true" className="block h-2.5 w-full overflow-hidden rounded-full bg-muted">
    <span className={cn("block h-full w-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none", className ?? "bg-foreground/80")} style={{ transform: `scaleX(${Math.max(0, Math.min(1, ratio))})` }} />
  </span>
);

/** The teacher's screen while a question is open. */
export function LiveResults({ question: q, responses, students, revealed = false, onReveal, onNext, position, secondsLeft, showNames = 8, className }: LiveResultsProps) {
  // The newest answer of each student to this question.
  const latest = new Map<string, QuizResponse>();
  for (const r of responses) {
    const prev = latest.get(r.studentId);
    if (r.questionId === q.id && (!prev || r.atMs >= prev.atMs)) latest.set(r.studentId, r);
  }
  const size = students.length;
  const answered = students.filter((s) => latest.has(s.id)).length;
  const choices = choicesOf(q);
  const counts = new Map<string, number>();
  for (const s of students) for (const v of latest.get(s.id)?.value ?? []) counts.set(v, (counts.get(v) ?? 0) + 1);
  const top = Math.max(1, ...choices.map((c) => counts.get(c.id) ?? 0));
  const missing = students.filter((s) => !latest.has(s.id));
  const names = missing.slice(0, showNames);
  const last = position ? position.index >= position.total - 1 : false;

  return (
    <section aria-label="Live results" className={cn("flex max-w-[720px] flex-col gap-5 rounded-2xl border border-border bg-card p-5 text-card-foreground w-full", className)}>
      <header className="flex flex-col gap-1.5">
        {(position || secondsLeft !== undefined) && (
          <p className="flex items-center justify-between gap-3 text-[12.5px] text-muted-foreground">
            <span>{position ? `Question ${position.index + 1} of ${position.total}` : ""}</span>
            {secondsLeft !== undefined && <span className="tabular-nums">{secondsLeft}s left</span>}
          </p>
        )}
        <h2 className="text-[19px] leading-snug font-semibold tracking-[-0.01em] text-balance">{q.prompt}</h2>
      </header>

      <div className="flex flex-col gap-2" role="group" aria-label="Responses">
        <p className="flex items-baseline justify-between text-[13.5px]">
          <span>
            <span className="tabular-nums text-[22px] font-semibold tracking-[-0.02em]">{answered}</span>
            <span className="text-muted-foreground"> of {size} answered</span>
          </span>
          <span className="text-muted-foreground tabular-nums">{pct(answered, size)}%</span>
        </p>
        <Bar ratio={size > 0 ? answered / size : 0} />
      </div>

      {choices.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label="Answers per choice">
          {choices.map((c, i) => {
            const n = counts.get(c.id) ?? 0;
            const right = revealed && q.answer.includes(c.id);
            return (
              <li key={c.id} className={cn("grid grid-cols-[1.75rem_1fr_4.5rem] items-center gap-x-3 gap-y-1.5 transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", revealed && !right && "opacity-55")}>
                <span className={cn("grid size-7 place-items-center rounded-lg font-mono text-[12.5px]", right ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground")}>{LETTERS[i]}</span>
                <span className="flex items-center gap-2 text-[14px]">
                  <span className="truncate">{c.label}</span>
                  {right && (
                    <span className="size-4 flex-none text-emerald-600 dark:text-emerald-400">
                      <CheckGlyph size={16} />
                      <span className="sr-only">Right answer</span>
                    </span>
                  )}
                </span>
                <span className="text-right text-[13px] text-muted-foreground tabular-nums">
                  <span className="tabular-nums font-medium text-foreground">{n}</span> · {pct(n, answered)}%
                </span>
                <span className="col-span-2 col-start-2">
                  <Bar ratio={n / top} className={right ? "bg-emerald-500" : undefined} />
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="min-h-9 text-[13px]" aria-live="polite">
        {missing.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground">Waiting for</span>
            {names.map((s) => (
              <span key={s.id} className="rounded-full bg-muted px-2 py-0.5 text-[12.5px]">
                {s.name.split(" ")[0]}
              </span>
            ))}
            {missing.length > names.length && <span className="text-muted-foreground">+{missing.length - names.length}</span>}
          </p>
        )}
      </div>

      {(onReveal || onNext) && (
        <footer className="flex items-center justify-end gap-2 border-t pt-4">
          {onReveal && (
            <Button variant="secondary" onClick={onReveal} disabled={revealed}>
              Reveal answer
            </Button>
          )}
          {onNext && <Button onClick={onNext}>{last ? "Finish" : "Next question"}</Button>}
        </footer>
      )}
    </section>
  );
}

export default LiveResults;

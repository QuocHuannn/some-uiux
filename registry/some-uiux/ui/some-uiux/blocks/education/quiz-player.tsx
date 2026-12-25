"use client";
/** @registry name="quiz-player" type="block" title="Quiz Player" description="Runs a whole quiz: a progress bar, an optional timer per question, feedback after each answer or at the end, a score summary, a review and resume. Keys 1 to 9 pick, Enter checks and continues." */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CheckGlyph, CrossGlyph, NextGlyph, RestartGlyph } from "@/lib/some-uiux/quiz-glyphs";
import { scoreQuiz, type Quiz, type QuizResponse, type QuizScore } from "@/lib/some-uiux/quiz";
import { TickNumber } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import { QuestionCard } from "@/components/ui/some-uiux/question-card/question-card";

/** Everything needed to resume: plain data, safe to store as JSON. */
export type QuizProgress = {
  /** The open question, 0-based. */
  index: number;
  /** Choice ids or typed text per question id. */
  answers: Record<string, string[]>;
  /** Ids of the questions whose answer is handed in. */
  locked: string[];
  /** When this was saved, in ms since the epoch. */
  at: number;
  /** The quiz ended: the summary shows. */
  finished: boolean;
};

export interface QuizPlayerProps {
  quiz: Quiz;
  /** "instant" shows right and wrong after each question; "end" locks each answer and reveals everything on the summary. Default "instant". */
  feedback?: "instant" | "end";
  /** Whose answers these are in the responses. Default "student". */
  studentId?: string;
  /** Once, when the quiz ends: the score and the responses. */
  onComplete?: (result: { score: QuizScore; responses: QuizResponse[] }) => void;
  /** Shows Passed or Not passed on the summary. */
  passPercent?: number;
  /** Multiple choice earns points for the right picks, less the wrong ones. Default true. */
  partialCredit?: boolean;
  /** Progress to resume from. Questions that no longer exist are dropped. */
  defaultProgress?: QuizProgress;
  /** Called with the progress after every change. */
  onProgress?: (progress: QuizProgress) => void;
  /** Save and resume in localStorage under this key; cleared when finished. Never throws when storage is off. */
  storageKey?: string;
  /** Extra buttons on the summary, next to Review answers and Try again. */
  summaryActions?: ReactNode;
  className?: string;
}

type Phase = "question" | "summary" | "review";

const BTN_PRIMARY = "inline-flex h-9 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-medium text-primary-foreground transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[.97]";
const BTN_OUTLINE = "inline-flex h-9 items-center gap-2 rounded-[10px] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] px-4 text-sm font-medium transition-[background-color,transform] duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[.97]";

const empty = (): QuizProgress => ({ index: 0, answers: {}, locked: [], at: 0, finished: false });

/** Drops what the quiz no longer has and keeps the index inside it. */
function clean(p: QuizProgress | undefined, quiz: Quiz): QuizProgress {
  if (!p) return empty();
  const ids = new Set(quiz.questions.map((q) => q.id));
  return {
    index: Math.max(0, Math.min(quiz.questions.length - 1, Math.floor(p.index) || 0)),
    answers: Object.fromEntries(Object.entries(p.answers ?? {}).filter(([id]) => ids.has(id))),
    locked: (p.locked ?? []).filter((id) => ids.has(id)),
    at: p.at ?? 0,
    finished: !!p.finished && quiz.questions.length > 0,
  };
}

function readStore(key: string | undefined): QuizProgress | undefined {
  if (!key) return undefined;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as QuizProgress) : undefined;
  } catch {
    return undefined;
  }
}

function writeStore(key: string, value: QuizProgress | null) {
  try {
    if (value) window.localStorage.setItem(key, JSON.stringify(value));
    else window.localStorage.removeItem(key);
  } catch {
    /* storage is off: nothing to save */
  }
}

/** A whole quiz, from the first question to a score and a review. */
export function QuizPlayer({ quiz, feedback = "instant", studentId = "student", onComplete, passPercent, partialCredit = true, defaultProgress, onProgress, storageKey, summaryActions, className }: QuizPlayerProps) {
  const qs = quiz.questions;
  const [state, setState] = useState<QuizProgress>(() => clean(defaultProgress, quiz));
  const [phase, setPhase] = useState<Phase>(() => (clean(defaultProgress, quiz).finished ? "summary" : "question"));
  /** What the clock last showed, and for which question: a question with no reading yet has its whole time. */
  const [clock, setClock] = useState<{ id: string; left: number } | null>(null);
  const [touched, setTouched] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const reviewRef = useRef<HTMLButtonElement>(null);
  // Set while a finished run has already been reported (or was resumed finished): onComplete fires once per run.
  const doneOnce = useRef(state.finished);
  const mounted = useRef(false);

  // Resume from storage once the page is on screen (no mismatch with the server render), in a render of its own.
  useEffect(() => {
    if (!storageKey || defaultProgress) return;
    const saved = readStore(storageKey);
    if (!saved) return;
    const c = clean(saved, quiz);
    doneOnce.current = c.finished;
    queueMicrotask(() => {
      setState(c);
      setPhase(c.finished ? "summary" : "question");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = qs[state.index];
  const locked = !!q && state.locked.includes(q.id);
  const reveal = feedback === "instant";
  const score = useMemo(() => scoreQuiz(qs, state.answers, { partial: partialCredit }), [qs, state.answers, partialCredit]);

  const update = useCallback(
    (fn: (p: QuizProgress) => QuizProgress) => {
      setState((p) => ({ ...fn(p), at: Date.now() }));
    },
    [],
  );

  // Report and save progress after changes (not on the first render).
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    onProgress?.(state);
    if (storageKey) writeStore(storageKey, state.finished ? null : state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Once per run, after the last answer is handed in and the finished state is committed (so onProgress has
  // already seen finished: true). A run resumed as finished is not reported again. Every locked question is a
  // response: a question the clock locked unanswered counts as an empty one.
  useEffect(() => {
    if (!state.finished || doneOnce.current) return;
    doneOnce.current = true;
    const responses: QuizResponse[] = qs.flatMap((x, i) => (state.locked.includes(x.id) ? [{ questionId: x.id, studentId, value: state.answers[x.id] ?? [], atMs: state.at + i }] : []));
    onComplete?.({ score, responses });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.finished]);

  // The clock of the open question. It starts when the question opens (also after a resume).
  const limit = phase === "question" ? q?.timeLimitSec : undefined;
  const secondsLeft = limit && !locked && q ? (clock?.id === q.id ? clock.left : limit) : null;
  useEffect(() => {
    if (!limit || locked || !q) return;
    const started = Date.now();
    const id = window.setInterval(() => {
      const left = Math.max(0, limit - Math.round((Date.now() - started) / 1000));
      setClock({ id: q.id, left });
      if (left === 0) {
        window.clearInterval(id);
        update((p) => (p.locked.includes(q.id) ? p : { ...p, locked: [...p.locked, q.id] }));
      }
    }, 1000);
    return () => {
      window.clearInterval(id);
      setClock(null);
    };
  }, [q?.id, limit, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  // Focus lands on Next once an answer is in, and on Review answers on the summary.
  useEffect(() => {
    if (touched && locked && phase === "question") nextRef.current?.focus();
  }, [locked, phase, touched, state.index]);
  useEffect(() => {
    if (phase === "summary" && touched) reviewRef.current?.focus();
  }, [phase, touched]);

  if (!q) return null;

  const last = state.index >= qs.length - 1;

  const next = () => {
    setTouched(true);
    if (!last) {
      update((p) => ({ ...p, index: p.index + 1 }));
      return;
    }
    update((p) => ({ ...p, finished: true }));
    setPhase("summary");
  };

  const restart = () => {
    doneOnce.current = false;
    setTouched(true);
    setState({ ...empty(), at: Date.now() });
    setPhase("question");
  };

  const segment = (i: number): "right" | "wrong" | "answered" | "current" | "todo" => {
    const x = qs[i]!;
    if (state.locked.includes(x.id)) return reveal ? (score.perQuestion[x.id]?.correct ? "right" : "wrong") : "answered";
    return i === state.index ? "current" : "todo";
  };
  const SEG_STYLE = { right: "bg-emerald-500", wrong: "bg-red-500", answered: "bg-foreground/45", current: "bg-foreground", todo: "bg-border" } as const;
  const SEG_TEXT = { right: "right", wrong: "wrong", answered: "answered", current: "current", todo: "to do" } as const;

  if (phase === "summary") {
    const passed = passPercent !== undefined ? score.percent >= passPercent : null;
    return (
      <div data-slot="quiz-player" data-phase="summary" className={cn("w-full", className)}>
        <section data-slot="quiz-player" data-phase="summary" aria-labelledby="quiz-summary-title" className="w-full rounded-xl border border-border bg-card p-6 text-card-foreground sm:p-8">
          <p className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase">{quiz.title}</p>
          <h2 id="quiz-summary-title" className="font-heading mt-2 text-[16px] font-semibold">
            {passed === null ? "Quiz complete" : passed ? "Passed" : "Not passed"}
          </h2>
          <p className="mt-3 flex items-baseline gap-1 font-semibold tabular-nums" aria-label={`Score ${score.percent} percent`}>
            <TickNumber value={score.percent} className="tabular-nums text-5xl" />
            <span className="text-2xl text-muted-foreground">%</span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground" role="status">
            {score.correct} of {score.total} right · {score.points} of {score.max} points{passPercent !== undefined ? ` · pass mark ${passPercent}%` : ""}
          </p>
          <ul className="mt-5 grid gap-1.5" aria-label="Results by question">
            {qs.map((x, i) => {
              const g = score.perQuestion[x.id]!;
              const tone = g.correct ? "right" : g.fraction > 0 ? "partly" : "wrong";
              return (
                <li key={x.id} className="flex items-center gap-2.5 text-sm">
                  <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", tone === "right" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : tone === "partly" ? "bg-amber-500/15 text-amber-700 dark:text-amber-400" : "bg-red-500/15 text-red-700 dark:text-red-400")}>
                    {tone === "right" ? <CheckGlyph size={12} /> : <CrossGlyph size={12} />}
                    <span className="sr-only">{tone === "right" ? "Right: " : tone === "partly" ? "Partly right: " : "Wrong: "}</span>
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {i + 1}. {x.prompt}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {g.points}/{g.max}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <button ref={reviewRef} type="button" onClick={() => (setTouched(true), setPhase("review"))} className={BTN_PRIMARY}>
              Review answers
            </button>
            <button type="button" onClick={restart} className={BTN_OUTLINE}>
              <RestartGlyph size={14} /> Try again
            </button>
            {summaryActions}
          </div>
        </section>
      </div>
    );
  }

  if (phase === "review") {
    return (
      <div data-slot="quiz-player" data-phase="review" className={cn("grid w-full gap-4", className)}>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate font-medium">{quiz.title}: review</span>
          <button type="button" onClick={() => setPhase("summary")} className={BTN_OUTLINE}>
            Back to score
          </button>
        </div>
        {qs.map((x, i) => (
          <QuestionCard key={x.id} question={x} number={i + 1} value={state.answers[x.id] ?? []} submitted reveal showKeys={false} />
        ))}
      </div>
    );
  }

  return (
    <div data-slot="quiz-player" data-phase="question" className={cn("grid w-full gap-4", className)}>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate font-medium">{quiz.title}</span>
          <span className="flex items-center gap-3 font-mono text-xs text-muted-foreground tabular-nums">
            {secondsLeft !== null && (
              <span role="timer" aria-label={`${secondsLeft} seconds left`} className={cn(secondsLeft <= 10 && "text-red-600 dark:text-red-400")}>
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
              </span>
            )}
            <span>
              {state.index + 1} / {qs.length}
            </span>
          </span>
        </div>
        <div role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={state.locked.length} aria-valuetext={`${state.locked.length} of ${qs.length} answered`} className="flex gap-1">
          {qs.map((x, i) => {
            const s = segment(i);
            return (
              <span key={x.id} data-segment={s} className={cn("h-1.5 min-w-0 flex-1 rounded-full transition-colors duration-(--su-dur) ease-(--su-ease-out)", SEG_STYLE[s])}>
                <span className="sr-only">
                  Question {i + 1}: {SEG_TEXT[s]}
                </span>
              </span>
            );
          })}
        </div>
      </div>
      <QuestionCard
        key={q.id}
        question={q}
        number={state.index + 1}
        value={state.answers[q.id] ?? []}
        onValueChange={(v) => update((p) => ({ ...p, answers: { ...p.answers, [q.id]: v } }))}
        submitted={locked}
        onSubmit={() => {
          setTouched(true);
          update((p) => (p.locked.includes(q.id) ? p : { ...p, locked: [...p.locked, q.id] }));
        }}
        reveal={reveal}
        submitLabel={reveal ? "Check answer" : "Lock in answer"}
        autoFocus={touched}
        actions={
          locked ? (
            <button ref={nextRef} type="button" onClick={next} className={BTN_PRIMARY}>
              {last ? "See results" : "Next question"} <NextGlyph size={14} />
            </button>
          ) : null
        }
      />
    </div>
  );
}

export default QuizPlayer;

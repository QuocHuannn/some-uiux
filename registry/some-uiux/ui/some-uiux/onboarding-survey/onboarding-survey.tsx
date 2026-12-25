"use client";
/**
 * OnboardingSurvey: a short questionnaire right after sign-up. One question per step on wide option tiles that the
 * number keys pick and Enter confirms, a segmented progress line, then a checklist that ticks off while your setup
 * work runs, and a summary where every answer can be changed. With the sample questions it plays a demo run on its
 * own until someone points, types or tabs into it.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, Check, CircleAlert, CornerDownLeft, Pencil } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE } from "@/lib/some-uiux/motion-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SURVEY_SAMPLE_QUESTIONS, defaultChecklist, sampleRunPick, summaryRows, type SurveyAnswers, type SurveyOption, type SurveyQuestion } from "./onboarding-survey-data";

export * from "./onboarding-survey-data";

export interface OnboardingSurveyProps {
  questions?: SurveyQuestion[];
  /** Answers to begin with, keyed by question id. Redo the survey returns to these. */
  initialAnswers?: SurveyAnswers;
  /** Lines of the setup checklist. Default: one line per sample answer, or three general lines for your own questions. */
  checklist?: string[] | ((answers: SurveyAnswers) => string[]);
  /** Your setup work, started after the last question. The checklist's last line waits for it; a rejection shows Try again. Going back or unmounting aborts `signal`. */
  onPrepare?: (answers: SurveyAnswers, signal: AbortSignal) => Promise<void>;
  /** Every pick and skip (value undefined), with all answers so far. */
  onPick?: (questionId: string, value: string | undefined, answers: SurveyAnswers) => void;
  /** The summary's main button. A returned promise shows a spinner; a rejection shows its message. Left out, the finish is simulated. */
  onDone?: (answers: SurveyAnswers) => void | Promise<void>;
  /** Plays a demo run (a number key, then Enter) and starts over at the end. Stops for good on the first press, key or focus inside; pauses off screen; never with reduced motion. Default: on for the sample questions. */
  demo?: boolean;
  /** Heading of the summary. Default "Here is your setup". */
  summaryTitle?: string;
  /** Line under it. Default "Tap a row to answer it differently." */
  summaryText?: string;
  /** The summary's main button. Default "Continue". */
  doneLabel?: string;
  /** Accessible name of the card. Default "Getting to know you". */
  "aria-label"?: string;
  className?: string;
}

type Phase = "ask" | "setup" | "summary";
type Row = "waiting" | "working" | "done" | "failed";

/** Time per checklist line, and with reduced motion (still visible, just quicker). */
const ROW_MS = 520;
const ROW_MS_REDUCED = 200;

export function OnboardingSurvey(props: OnboardingSurveyProps) {
  // Data that comes after the sample starts afresh.
  return <OnboardingSurveyView key={props.questions ? "data" : "sample"} {...props} />;
}

function OnboardingSurveyView({
  questions = SURVEY_SAMPLE_QUESTIONS,
  initialAnswers,
  checklist,
  onPrepare,
  onPick,
  onDone,
  demo,
  summaryTitle = "Here is your setup",
  summaryText = "Tap a row to answer it differently.",
  doneLabel = "Continue",
  "aria-label": ariaLabel = "Getting to know you",
  className,
}: OnboardingSurveyProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const retryButton = useRef<HTMLButtonElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root);
  const visible = usePageVisible();

  const [answers, setAnswers] = useState<SurveyAnswers>(() => ({ ...initialAnswers }));
  const [phase, setPhase] = useState<Phase>("ask");
  const [qi, setQi] = useState(0);
  const [editing, setEditing] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [finish, setFinish] = useState<{ state: "idle" | "busy" | "done" | "error"; message?: string }>({ state: "idle" });
  const [announce, setAnnounce] = useState("");
  const [pressed, setPressed] = useState<string | null>(null);
  const [playing, setPlaying] = useState(() => (demo ?? questions === SURVEY_SAMPLE_QUESTIONS) && questions.length > 0);
  const live = playing && inView && visible && !reduced;
  // Focus follows the step only when the person is working the card, never during the demo.
  const focusFollows = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const index = Math.min(qi, Math.max(0, questions.length - 1));
  const q = questions[index];
  const lines = typeof checklist === "function" ? checklist(answers) : (checklist ?? defaultChecklist(questions, answers));
  const total = questions.length;
  const say = (text: string) => {
    if (!playing) setAnnounce(text);
  };

  // Stop the demo for good on any real input inside the card.
  const takeOver = () => {
    if (!playing) return;
    setPlaying(false);
    setPressed(null);
  };

  /* ── Moving between steps ── */

  const stepKey = `${phase}-${index}`;
  const shownKey = useRef(stepKey);
  useLayoutEffect(() => {
    if (shownKey.current === stepKey) return;
    shownKey.current = stepKey;
    const el = stage.current;
    if (el && typeof el.animate === "function") {
      const a = el.animate(reduced ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "translateY(2px)" }, { opacity: 1, transform: "none" }], { duration: 160, easing: EASE.out });
      void a.finished.catch(() => {});
    }
    if (!focusFollows.current) return;
    // Hand focus to the new step: the picked or first option, the checklist or summary heading.
    if (phase === "ask") {
      const target = stage.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]');
      target?.focus();
    } else heading.current?.focus();
  }, [stepKey, phase, reduced]);

  const flashTimers = useRef<number[]>([]);
  useEffect(() => {
    const pending = flashTimers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);
  const flash = (key: string) => {
    setPressed(key);
    flashTimers.current.push(window.setTimeout(() => alive.current && setPressed((p) => (p === key ? null : p)), 150));
  };

  const pick = (value: string | undefined, from: "user" | "demo" = "user") => {
    if (!q) return;
    const next = { ...answers, [q.id]: value };
    setAnswers(next);
    // The demo's picks are not the person's answers, so they never reach onPick.
    if (from === "user") onPick?.(q.id, value, next);
    if (from === "user" && value) say(`${q.options.find((o) => o.value === value)?.label ?? value} selected.`);
  };

  const advance = (from: "user" | "demo" = "user") => {
    if (!q) return;
    if (editing) {
      setEditing(false);
      setPhase("summary");
      if (from === "user") say("Answer changed. Back on the summary.");
      return;
    }
    if (index < total - 1) {
      setQi(index + 1);
      if (from === "user") say(`Question ${index + 2} of ${total}: ${questions[index + 1].title}`);
      return;
    }
    startSetup();
  };

  const skip = () => {
    if (!q) return;
    const next = { ...answers, [q.id]: undefined };
    setAnswers(next);
    onPick?.(q.id, undefined, next);
    advance();
  };

  const back = () => {
    if (phase === "setup") {
      setPhase("ask");
      setQi(total - 1);
      say(`Question ${total} of ${total}: ${questions[total - 1].title}`);
      return;
    }
    if (editing) {
      setEditing(false);
      setPhase("summary");
      return;
    }
    if (index > 0) {
      setQi(index - 1);
      say(`Question ${index} of ${total}: ${questions[index - 1].title}`);
    }
  };

  /* ── Setup checklist ── */

  const startSetup = () => {
    // Try again unmounts with the error; keep focus in the card on the step heading.
    if (retryButton.current && document.activeElement === retryButton.current) heading.current?.focus();
    setPhase("setup");
    setSetupError(null);
    setRows(lines.map((_, i): Row => (i === 0 ? "working" : "waiting")));
    setAttempt((n) => n + 1);
    say("Setting things up.");
  };

  useEffect(() => {
    if (phase !== "setup" || attempt === 0) return;
    const n = Math.max(1, lines.length);
    const ctrl = new AbortController();
    const timers: number[] = [];
    let ticked = 0;
    let work: "running" | "ok" | "failed" = onPrepare ? "running" : "ok";
    let failure = "";
    const rowMs = reduced ? ROW_MS_REDUCED : ROW_MS;
    const paint = () =>
      setRows(
        Array.from({ length: n }, (_, i): Row => {
          if (i < ticked) return "done";
          if (i === ticked) return work === "failed" && i === n - 1 ? "failed" : "working";
          return "waiting";
        }),
      );
    const settle = () => {
      if (ticked < n - 1) return;
      if (work === "running") return;
      if (work === "failed") {
        ticked = n - 1;
        paint();
        setSetupError(failure);
        say(`Setup failed: ${failure}`);
        return;
      }
      ticked = n;
      paint();
      timers.push(window.setTimeout(() => {
        setPhase("summary");
        say(onPrepare ? `${summaryTitle}. ${summaryText}` : `${summaryTitle}. Demo only: nothing was saved.`);
      }, reduced ? 0 : 420));
    };
    const step = () => {
      if (ticked < n - 1) {
        ticked += 1;
        paint();
        if (ticked < n - 1) timers.push(window.setTimeout(step, rowMs));
        else settle();
      }
    };
    timers.push(window.setTimeout(n > 1 ? step : settle, rowMs));
    if (onPrepare) {
      onPrepare(answers, ctrl.signal).then(
        () => {
          if (ctrl.signal.aborted) return;
          work = "ok";
          settle();
        },
        (e: unknown) => {
          if (ctrl.signal.aborted) return;
          work = "failed";
          failure = e instanceof Error && e.message ? e.message : "Something went wrong while setting up.";
          settle();
        },
      );
    }
    return () => {
      ctrl.abort();
      timers.forEach((t) => window.clearTimeout(t));
    };
    // One run per attempt; answers and labels are read when it starts.
  }, [phase, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  // A failure hands focus to Try again (only if focus was in the card already).
  useEffect(() => {
    if (setupError && focusFollows.current) retryButton.current?.focus();
  }, [setupError]);

  /* ── Summary ── */

  const edit = (questionIndex: number) => {
    takeOver();
    setEditing(true);
    setPhase("ask");
    setQi(questionIndex);
    setFinish({ state: "idle" });
    say(`Question ${questionIndex + 1} of ${total}: ${questions[questionIndex].title}`);
  };

  const startOver = () => {
    setAnswers({ ...initialAnswers });
    setEditing(false);
    setFinish({ state: "idle" });
    setPhase("ask");
    setQi(0);
    if (questions[0]) say(`Starting again. Question 1 of ${total}: ${questions[0].title}`);
  };

  const done = async () => {
    if (finish.state === "busy") return;
    if (!onDone) {
      setFinish({ state: "done", message: "Demo only: nothing was saved." });
      return say("Demo only: nothing was saved.");
    }
    try {
      const r = onDone(answers);
      if (r && typeof (r as Promise<void>).then === "function") {
        setFinish({ state: "busy" });
        await r;
      }
      if (alive.current) {
        setFinish({ state: "done" });
        say("Saved.");
      }
    } catch (e) {
      const message = e instanceof Error && e.message ? e.message : "That did not go through. Try again.";
      if (alive.current) {
        setFinish({ state: "error", message });
        say(message);
      }
    }
  };

  /* ── Demo run: one timer at a time, only while live ── */

  useEffect(() => {
    if (!live) return;
    let t = 0;
    if (phase === "ask" && q) {
      const answered = answers[q.id] !== undefined;
      t = window.setTimeout(
        () => {
          if (!answered) {
            const opt = q.options[sampleRunPick(index, q.options.length)];
            flash(`key-${opt.value}`);
            pick(opt.value, "demo");
          } else {
            flash("continue");
            advance("demo");
          }
        },
        answered ? 760 : 1000,
      );
    } else if (phase === "summary") {
      t = window.setTimeout(() => {
        setAnswers({ ...initialAnswers });
        setPhase("ask");
        setQi(0);
      }, 2800);
    }
    return () => window.clearTimeout(t);
  }, [live, phase, index, q ? answers[q.id] : undefined]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Keys ── */

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    takeOver();
    focusFollows.current = true;
    if (phase !== "ask" || !q || e.altKey || e.metaKey || e.ctrlKey) return;
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1 && n <= Math.min(9, q.options.length)) {
      e.preventDefault();
      const opt = q.options[n - 1];
      flash(`key-${opt.value}`);
      pick(opt.value);
      stage.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(opt.value)}"]`)?.focus();
      return;
    }
    if (e.key === "Enter" && !(e.target as HTMLElement).closest("button:not([role=radio]), a")) {
      e.preventDefault();
      if (answers[q.id] !== undefined) {
        flash("continue");
        advance();
      }
    }
  };

  const onRadioKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (!q) return;
    const n = q.options.length;
    // The columns actually shown: two from 440px for an even count, otherwise one.
    const grid = e.currentTarget.parentElement;
    const cols = grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length || 1 : 1;
    const delta: Record<string, number> = { ArrowDown: cols, ArrowRight: 1, ArrowUp: -cols, ArrowLeft: -1 };
    let next: number | null = null;
    if (e.key in delta) next = (i + delta[e.key] + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === " ") {
      e.preventDefault();
      pick(q.options[i].value);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    pick(q.options[next].value);
    (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
  };

  /* ── Render ── */

  if (!q) return null;
  const picked = answers[q.id];
  const progress = phase === "ask" ? index : total;
  const percent = Math.round(((phase === "summary" ? total + 1 : progress) / (total + 1)) * 100);
  const rowsShown = rows.length ? rows : lines.map((): Row => "waiting");
  const cols = q.options.length % 2 === 0 ? 2 : 1;
  const selectedIndex = q.options.findIndex((o) => o.value === picked);
  const backHidden = phase === "ask" && index === 0 && !editing;

  return (
    <section
      ref={root}
      aria-label={ariaLabel}
      onPointerDownCapture={() => (takeOver(), (focusFollows.current = true))}
      onFocusCapture={takeOver}
      onKeyDown={onKeyDown}
      className={cn("@container w-full max-w-[560px] rounded-2xl border border-border bg-card text-card-foreground shadow-sm", className)}
    >
      <div className="p-4 @[440px]:p-6">
        {/* Progress: one segment per question, one for setup. */}
        <div className="flex items-center gap-3">
          <div role="progressbar" aria-label="Survey progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="flex flex-1 gap-1">
            {Array.from({ length: total + 1 }, (_, i) => {
              const filled = phase === "summary" || i < progress || (phase === "setup" && i === total);
              const current = phase === "ask" && i === index;
              return (
                <span key={i} className="relative h-1 flex-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn(
                      "absolute inset-0 origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-out)",
                      current ? "bg-foreground/35" : "bg-foreground",
                    )}
                    style={{ transform: `scaleX(${filled || current ? 1 : 0})` }}
                  />
                </span>
              );
            })}
          </div>
          <span className="flex-none text-[12px] text-muted-foreground tabular-nums">
            {phase === "ask" ? `${index + 1} of ${total}` : phase === "setup" ? "Setting up" : "Done"}
          </span>
        </div>

        <div ref={stage} className="mt-5 min-h-[296px]">
          {phase === "ask" && (
            <>
              <h2 id={`${uid}-q`} className="text-[18px] font-semibold tracking-[-0.01em] text-balance">
                {q.title}
              </h2>
              {q.note && <p className="mt-1 text-[13.5px] text-muted-foreground">{q.note}</p>}
              <div
                role="radiogroup"
                aria-labelledby={`${uid}-q`}
                className={cn("mt-4 grid gap-2", cols === 2 && "@[440px]:grid-cols-2")}
              >
                {q.options.map((o, i) => (
                  <OptionTile
                    key={o.value}
                    option={o}
                    shortcut={i < 9 ? String(i + 1) : undefined}
                    checked={picked === o.value}
                    tabbable={selectedIndex === -1 ? i === 0 : selectedIndex === i}
                    pressed={pressed === `key-${o.value}`}
                    onPick={() => pick(o.value)}
                    onKeyDown={(e) => onRadioKey(e, i)}
                  />
                ))}
              </div>
            </>
          )}

          {phase === "setup" && (
            <>
              <h2 ref={heading} tabIndex={-1} className="text-[18px] font-semibold tracking-[-0.01em] outline-none">
                Getting things ready
              </h2>
              <p className="mt-1 text-[13.5px] text-muted-foreground">This takes a few seconds.</p>
              <ul className="mt-5 grid gap-3">
                {lines.map((label, i) => (
                  <ChecklistRow key={`${i}-${label}`} label={label} state={rowsShown[i] ?? "waiting"} />
                ))}
              </ul>
              {setupError && (
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-red-600/25 bg-red-600/5 px-3 py-2.5 dark:border-red-400/25 dark:bg-red-400/10">
                  <p className="min-w-0 flex-1 text-[13px] text-red-700 dark:text-red-300">{setupError}</p>
                  <Button ref={retryButton} size="sm" variant="secondary" onClick={startSetup}>
                    Try again
                  </Button>
                </div>
              )}
            </>
          )}

          {phase === "summary" && (
            <>
              <h2 ref={heading} tabIndex={-1} className="text-[18px] font-semibold tracking-[-0.01em] outline-none">
                {summaryTitle}
              </h2>
              <p className="mt-1 text-[13.5px] text-muted-foreground">{summaryText}</p>
              <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
                {summaryRows(questions, answers).map((row, i) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => edit(i)}
                      aria-label={`${row.label}: ${row.answer?.label ?? "Skipped"}. Change`}
                      className={cn(
                        "group flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) first:rounded-t-[11px] last:rounded-b-[11px] hover:bg-muted/60",
                        focusRing,
                        "focus-visible:-outline-offset-2",
                      )}
                    >
                      <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-lg bg-muted text-muted-foreground">
                        {row.answer?.icon ?? <span className="size-1.5 rounded-full bg-current" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] text-muted-foreground">{row.label}</span>
                        <span className={cn("block truncate text-[13.5px] font-medium", !row.answer && "text-muted-foreground")}>{row.answer?.label ?? "Skipped"}</span>
                      </span>
                      <Pencil aria-hidden="true" className="size-3.5 flex-none text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Footer: Back keeps its space when hidden; the main action changes label in place so focus stays on it. */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            {phase !== "summary" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={back}
                icon={<ArrowLeft className="size-4" />}
                aria-hidden={backHidden || undefined}
                tabIndex={backHidden ? -1 : undefined}
                className={cn("-ml-2", backHidden && "invisible")}
              >
                Back
              </Button>
            )}
            {phase === "summary" && (
              <Button variant="ghost" size="sm" onClick={startOver} className="-ml-2 text-muted-foreground">
                Redo the survey
              </Button>
            )}
          </div>
          {phase === "ask" && (
            <div className="flex items-center gap-2">
              {!editing && (
                <Button variant="ghost" size="sm" onClick={skip} className="text-muted-foreground">
                  Skip
                </Button>
              )}
              <Button
                ref={continueButton}
                size="sm"
                onClick={() => (picked !== undefined ? advance() : say("Pick an option first, or skip this question."))}
                aria-disabled={picked === undefined || undefined}
                aria-keyshortcuts="Enter"
                data-pressed={pressed === "continue" || undefined}
                className="transition-transform duration-75 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 data-pressed:scale-[0.97]"
                iconRight={<Kbd size="sm" tone="inverse" aria-hidden="true"><CornerDownLeft className="size-3" /></Kbd>}
              >
                {editing ? "Save answer" : index === total - 1 ? "Finish" : "Continue"}
              </Button>
            </div>
          )}
          {phase === "summary" && (
            <Button size="sm" loading={finish.state === "busy"} onClick={() => void done()}>
              {doneLabel}
            </Button>
          )}
        </div>
        {phase === "summary" && finish.state !== "idle" && finish.state !== "busy" && (
          <p aria-hidden="true" className={cn("mt-3 text-right text-[12.5px]", finish.state === "error" ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
            {finish.state === "error" ? finish.message : (finish.message ?? "Saved.")}
          </p>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

function OptionTile({
  option,
  shortcut,
  checked,
  tabbable,
  pressed,
  onPick,
  onKeyDown,
}: {
  option: SurveyOption;
  shortcut?: string;
  checked: boolean;
  tabbable: boolean;
  pressed: boolean;
  onPick: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      aria-keyshortcuts={shortcut}
      data-value={option.value}
      tabIndex={tabbable ? 0 : -1}
      onClick={onPick}
      onKeyDown={onKeyDown}
      className={cn(
        "group flex min-h-15 w-full min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-[border-color,background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
        checked ? "border-foreground/70 bg-muted/60 shadow-[inset_0_0_0_1px_var(--foreground)]" : "border-border hover:border-foreground/30 hover:bg-muted/40",
        focusRing,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-8 flex-none place-items-center rounded-lg transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
          checked ? "bg-foreground text-background" : "bg-muted text-muted-foreground",
        )}
      >
        {option.icon ?? <span className="size-1.5 rounded-full bg-current" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-medium">{option.label}</span>
        {option.detail && <span className="block truncate text-[12.5px] text-muted-foreground">{option.detail}</span>}
      </span>
      {shortcut && (
        <span aria-hidden="true" className="grid size-5 flex-none place-items-center">
          {checked ? (
            <Check className="size-4 animate-[su-onboarding-survey-pop_180ms_ease-out] motion-reduce:animate-none" strokeWidth={2.25} />
          ) : (
            <Kbd size="sm" className={cn("transition-transform duration-75", pressed && "translate-y-px bg-muted")}>
              {shortcut}
            </Kbd>
          )}
        </span>
      )}
    </button>
  );
}

function ChecklistRow({ label, state }: { label: string; state: Row }) {
  return (
    <li className="flex items-center gap-3 text-[13.5px]">
      <span aria-hidden="true" className="grid size-5 flex-none place-items-center">
        {state === "done" ? (
          <span className="grid size-5 animate-[su-onboarding-survey-pop_180ms_ease-out] place-items-center rounded-full bg-emerald-600 text-white motion-reduce:animate-none dark:bg-emerald-500 dark:text-emerald-950">
            <Check className="size-3" strokeWidth={3} />
          </span>
        ) : state === "working" ? (
          <Spinner className="size-4 text-muted-foreground" label="" />
        ) : state === "failed" ? (
          <CircleAlert className="size-5 text-red-600 dark:text-red-400" />
        ) : (
          <span className="size-4 rounded-full border-[1.5px] border-dashed border-muted-foreground/50" />
        )}
      </span>
      <span className={cn("min-w-0 flex-1 truncate", state === "waiting" ? "text-muted-foreground" : "text-foreground")}>{label}</span>
      <span className={cn("flex-none text-[12px]", state === "failed" ? "text-red-600 dark:text-red-400" : "sr-only")}>
        {state === "done" ? "Done" : state === "working" ? "In progress" : state === "failed" ? "Failed" : "Waiting"}
      </span>
    </li>
  );
}


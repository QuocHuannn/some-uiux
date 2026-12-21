"use client";
/** @registry name="setup-wizard" type="block" title="Setup wizard" description="A multi-step setup on the Stepper, or inline as an accordion where finished steps fold to their summary: per-step validation, Back, Next and Skip, a review step, a final success state, focus to the step heading and optional URL sync. Works in a page or a dialog." */
// The inline layout (every step stacked, the open one expanded, finished ones folded to a summary with Edit) is
// adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/form-wizard-inline/page.tsx @ a934e92.
/**
 * Setup wizard: a stepper over one step at a time. Next runs the step's `validate` (sync or async) and stays put
 * with an alert when it returns a message; Back and finished steps in the stepper go back; optional steps can be
 * skipped. An optional review screen comes after the last step, then `onFinish` and a success state. The step is a
 * form, so Enter in a field moves on, and focus goes to the step heading on every change. Controlled with
 * `current` / `onCurrentChange`, or uncontrolled; `syncUrl="step"` keeps `?step=<id>` in the address bar.
 *
 * `layout="inline"` drops the stepper for one column of steps: the open step expands in place, finished steps fold
 * to one line with their `summary` and an Edit way back in, later steps wait greyed out.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../../button";
import { Stepper, type Step } from "../../stepper";
import { clampStep, lastIndex, paramForStepId, stepCaption, stepFromParam, wizardPhase } from "./setup-utils";

export interface WizardStep {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  /** Shows "Optional" in the stepper and a Skip button. */
  optional?: boolean;
  /** Return a message to stay on this step, or null / undefined to go on. May be async. */
  validate?: () => string | null | undefined | Promise<string | null | undefined>;
  /** layout "inline": what the step settled, shown on its folded row once it is done ("Weekly · Mondays 09:00"). */
  summary?: ReactNode;
  /** The fields or content of this step. */
  children: ReactNode;
}

export interface WizardReview {
  title?: ReactNode;
  description?: ReactNode;
  /** A summary of what was chosen. */
  children: ReactNode;
}

export interface WizardSuccess {
  title: ReactNode;
  description?: ReactNode;
  /** E.g. a link or button to open the product. */
  action?: ReactNode;
}

export interface SetupWizardProps {
  steps: WizardStep[];
  /** A review screen after the last step. Its Next button reads `finishLabel`. */
  review?: WizardReview;
  /** The screen after finishing. Without it, a short default is shown. */
  success?: WizardSuccess;
  /** Controlled step index (the review screen is index `steps.length`). */
  current?: number;
  defaultCurrent?: number;
  onCurrentChange?: (index: number) => void;
  /** Runs when the last screen is submitted. May be async: the button shows a spinner meanwhile. */
  onFinish?: () => void | Promise<void>;
  finishLabel?: string;
  /** Keeps the current step id in this query parameter (`?step=model`) and reads it on load. */
  syncUrl?: string;
  /** "plain" drops the card border and padding, for a wizard inside a Dialog or your own panel. */
  variant?: "card" | "plain";
  /**
   * "stepper": a stepper over one step at a time. "inline": every step in one column, the open one expanded and the
   * finished ones folded to their `summary`. Best when later steps depend on earlier answers. Default "stepper".
   */
  layout?: "stepper" | "inline";
  className?: string;
  "aria-label"?: string;
}

type RowStatus = "done" | "current" | "upcoming" | "error";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const Bang = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <path d="M8 4.5v4.25M8 11.25v.01" />
  </svg>
);

/** The same dots as the Stepper, so both layouts read alike. */
const DOT: Record<RowStatus, string> = {
  done: "bg-primary text-primary-foreground",
  current: "bg-card text-foreground shadow-[0_0_0_1.5px_var(--foreground),0_0_0_5px_color-mix(in_srgb,var(--foreground)_8%,transparent)]",
  upcoming: "bg-card text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent)]",
  error: "bg-red-500/10 text-red-600 shadow-[0_0_0_1.5px_rgb(239_68_68/0.7)] dark:text-red-400",
};

const ROW_STATUS: Record<RowStatus, string> = { done: "completed", current: "current step", upcoming: "not started", error: "has an error" };

/** The kit's slow duration and ease-out curve (MOTION.slow, MOTION.fast, EASE.out), kept here so the wizard installs without the motion item. */
const OPEN_MOTION = { ms: 280, fadeMs: 120, ease: "cubic-bezier(0.22, 1, 0.36, 1)" } as const;

const reduceMotion = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A stepper-led setup flow with validation, review and success. */
export function SetupWizard({
  steps,
  review,
  success,
  current,
  defaultCurrent = 0,
  onCurrentChange,
  onFinish,
  finishLabel = "Finish",
  syncUrl,
  variant = "card",
  layout = "stepper",
  className,
  "aria-label": ariaLabel = "Setup",
}: SetupWizardProps) {
  const count = steps.length;
  const hasReview = Boolean(review);
  const last = lastIndex(count, hasReview);
  const ids = steps.map((s) => s.id);
  const [own, setOwn] = useState(() => clampStep(defaultCurrent, last + 1));
  const index = clampStep(current ?? own, last + 1);
  const [error, setError] = useState<{ id: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const openBody = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const go = (to: number) => {
    const next = clampStep(to, last + 1);
    setError(null);
    moved.current = true;
    if (current === undefined) setOwn(next);
    onCurrentChange?.(next);
    if (syncUrl && typeof window !== "undefined") {
      const url = new URL(window.location.href);
      const id = paramForStepId(ids, next);
      if (id) url.searchParams.set(syncUrl, id);
      else url.searchParams.delete(syncUrl);
      window.history.replaceState(null, "", url);
    }
  };

  // Read ?step= once, after mount, so server and client markup match.
  useEffect(() => {
    if (!syncUrl) return;
    const i = stepFromParam(new URLSearchParams(window.location.search).get(syncUrl), ids);
    // Moves to the step the URL names, the same way a step change does.
    const goTo = (step: number) => {
      if (current === undefined) setOwn(step);
      onCurrentChange?.(step);
    };
    if (i !== null && i !== index) goTo(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus the heading when the screen changes (not on first render).
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [index, finished]);

  // Inline: the step that opens fades in and settles from just above (a fade alone with reduced motion).
  useLayoutEffect(() => {
    const el = openBody.current;
    if (layout !== "inline" || !moved.current || !el || typeof el.animate !== "function") return;
    const frames = reduceMotion() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }];
    const a = el.animate(frames, { duration: reduceMotion() ? OPEN_MOTION.fadeMs : OPEN_MOTION.ms, easing: OPEN_MOTION.ease });
    return () => a.cancel();
  }, [index, layout]);

  const phase = wizardPhase(index, count, hasReview, finished);
  const step = steps[index];
  const isLast = index === last;

  const next = async () => {
    if (busy) return;
    if (phase === "step" && step?.validate) {
      setBusy(true);
      let message: string | null | undefined;
      try {
        message = await step.validate();
      } finally {
        setBusy(false);
      }
      if (message) {
        setError({ id: step.id, message });
        return;
      }
    }
    if (!isLast) return go(index + 1);
    setBusy(true);
    try {
      await onFinish?.();
      moved.current = true;
      setFinished(true);
    } finally {
      setBusy(false);
    }
  };

  const stepperSteps: Step[] = [
    // Descriptions live in the step panel, once: the stepper carries titles (and "Optional") only, so its labels stay even.
    ...steps.map((s): Step => ({ id: s.id, title: s.title, optional: s.optional, status: error?.id === s.id ? "error" : undefined })),
    ...(review ? [{ id: "review", title: review.title ?? "Review" } as Step] : []),
  ];
  const stepperCurrent = finished ? stepperSteps.length : index;

  const actions = (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <Button type="button" variant="secondary" disabled={index === 0 || busy} onClick={() => go(index - 1)}>
        Back
      </Button>
      <Button type="submit" loading={busy}>
        {isLast ? finishLabel : "Next"}
      </Button>
      {phase === "step" && step?.optional && !isLast && (
        <Button type="button" variant="quiet" disabled={busy} onClick={() => go(index + 1)}>
          Skip
        </Button>
      )}
    </div>
  );
  const errorLine = error && error.id === step?.id && (
    <p role="alert" className="mt-3 text-[13.5px] leading-5 text-red-600 dark:text-red-400">
      {error.message}
    </p>
  );
  const successBody = (
    <div role="status" className="flex flex-col items-start gap-1">
      <h3 ref={headingRef} tabIndex={-1} className={cn("rounded-sm text-[16px] leading-7 font-semibold text-foreground outline-none", focusRing)}>
        {success?.title ?? "Setup complete"}
      </h3>
      <p className="text-[14px] leading-5 text-muted-foreground">{success?.description ?? "Everything is saved. You can change any of it later in Settings."}</p>
      {success?.action && <div className="mt-3">{success.action}</div>}
    </div>
  );

  if (layout === "inline") {
    const rows = [
      ...steps.map((s) => ({ id: s.id, title: s.title, description: s.description, summary: s.summary, optional: s.optional })),
      ...(review ? [{ id: "review", title: review.title ?? "Review", description: review.description, summary: undefined, optional: false }] : []),
    ];
    return (
      <section aria-label={ariaLabel} className={cn("w-full", variant === "card" && "rounded-xl border bg-card p-4 text-card-foreground sm:p-6", className)}>
        <ol className="grid">
          {rows.map((row, i) => {
            const status: RowStatus = finished || i < index ? "done" : i > index ? "upcoming" : error?.id === row.id ? "error" : "current";
            const open = !finished && i === index;
            const canEdit = status === "done" && !finished;
            const dot = (
              <span className={cn("relative z-[1] grid size-7 flex-none place-items-center rounded-full text-[12.5px] font-semibold tabular-nums transition-[background-color,box-shadow] duration-(--su-dur-slow) ease-(--su-ease-out)", DOT[status])} aria-hidden="true">
                {status === "done" ? <Check /> : status === "error" ? <Bang /> : i + 1}
              </span>
            );
            return (
              <li key={row.id} className="relative">
                {/* The rail between dots, so the column reads as one flow. */}
                {i < rows.length - 1 && <span aria-hidden="true" className={cn("absolute start-[13.5px] top-10 -bottom-1 w-px", status === "done" ? "bg-primary/60" : "bg-border")} />}
                {canEdit ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => go(i)}
                    className={cn("group flex w-full items-center gap-3 rounded-lg py-2 text-start transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) enabled:hover:bg-muted/60 disabled:opacity-60 sm:-mx-2 sm:w-[calc(100%+1rem)] sm:px-2", focusRing)}
                  >
                    {dot}
                    <span className="min-w-0 flex-none text-[14px] font-medium text-foreground">{row.title}</span>
                    <span className="sr-only">, {ROW_STATUS.done}, </span>
                    <span className="min-w-0 flex-1 truncate text-end text-[13px] text-muted-foreground">
                      {row.summary ?? (row.optional ? "Skipped or left as is" : null)}
                    </span>
                    <span className="sr-only">, </span>
                    <span className="flex-none text-[13px] font-medium text-foreground underline-offset-[3px] group-enabled:group-hover:underline">Edit</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-3 py-2">
                    {dot}
                    {open ? (
                      <h3 ref={headingRef} tabIndex={-1} className={cn("min-w-0 rounded-sm text-[15px] leading-6 font-semibold text-foreground outline-none", focusRing)}>
                        {row.title}
                        <span className="sr-only">, {ROW_STATUS[status]}</span>
                      </h3>
                    ) : (
                      <span className={cn("min-w-0 text-[14px]", status === "done" ? "font-medium text-foreground" : "text-muted-foreground")}>
                        {row.title}
                        <span className="sr-only">, {ROW_STATUS[status]}</span>
                      </span>
                    )}
                    {status === "done" && row.summary && <span className="min-w-0 flex-1 truncate text-end text-[13px] text-muted-foreground">{row.summary}</span>}
                    {status === "upcoming" && row.optional && <span className="ms-auto flex-none text-[12px] text-muted-foreground">Optional</span>}
                  </div>
                )}
                {open && (
                  <div ref={openBody} className="ps-10 pb-4">
                    <form
                      noValidate
                      onSubmit={(e) => {
                        e.preventDefault();
                        void next();
                      }}
                    >
                      {row.description && <p className="text-[14px] leading-5 text-muted-foreground">{row.description}</p>}
                      <div className={cn(row.description && "mt-4")}>{phase === "review" ? review?.children : step?.children}</div>
                      {errorLine}
                      {actions}
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {phase === "success" && <div className="mt-4 border-t pt-6">{successBody}</div>}
      </section>
    );
  }

  return (
    <section aria-label={ariaLabel} className={cn("@container w-full", variant === "card" && "rounded-xl border bg-card p-4 text-card-foreground sm:p-6", className)}>
      <div className="hidden @[34rem]:block">
        <Stepper steps={stepperSteps} current={stepperCurrent} onStepClick={finished ? undefined : go} aria-label={`${ariaLabel} progress`} />
      </div>
      <div className="@[34rem]:hidden">
        <Stepper steps={stepperSteps} current={stepperCurrent} onStepClick={finished ? undefined : go} orientation="vertical" size="sm" aria-label={`${ariaLabel} progress`} />
      </div>

      <div className="mt-6 border-t pt-6">
        {phase === "success" ? (
          successBody
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void next();
            }}
          >
            <p className="text-[12.5px] text-muted-foreground">{stepCaption(index, count, hasReview)}</p>
            <h3 ref={headingRef} tabIndex={-1} className={cn("mt-0.5 rounded-sm text-[16px] leading-7 font-semibold text-foreground outline-none", focusRing)}>
              {phase === "review" ? (review?.title ?? "Review") : step?.title}
            </h3>
            {(phase === "review" ? review?.description : step?.description) && (
              <p className="mt-1 text-[14px] leading-5 text-muted-foreground">{phase === "review" ? review?.description : step?.description}</p>
            )}
            <div className="mt-4">{phase === "review" ? review?.children : step?.children}</div>
            {errorLine}
            {actions}
          </form>
        )}
      </div>
    </section>
  );
}

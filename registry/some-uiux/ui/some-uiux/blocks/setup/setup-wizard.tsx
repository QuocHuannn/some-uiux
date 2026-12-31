"use client";
/** @registry name="setup-wizard" type="block" title="Setup wizard" description="A multi-step setup on the Stepper, or inline, where a finished step folds into one line that keeps its answer: per-step validation, Back, Next and Skip, a review step, a final success state, focus to the step heading and optional URL sync. Works in a page or a dialog." */
// The inline layout (every step stacked, the open one expanded, finished ones folded to a summary with Edit) is
// adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/form-wizard-inline/page.tsx @ a934e92.
// The fold of its steps and the answer that travels to its line are adapted from knowns-dev/knowns-ui (MIT, Copyright (c)
// 2026 Knowns Lab) registry/knowns/ui/knowns/blocks/setup/setup-wizard.tsx at d30e80d.
/**
 * Setup wizard: a stepper over one step at a time. Next runs the step's `validate` (sync or async) and stays put
 * with an alert when it returns a message; Back and finished steps in the stepper go back; optional steps can be
 * skipped. An optional review screen comes after the last step, then `onFinish` and a success state. The step is a
 * form, so Enter in a field moves on, and focus goes to the step heading on every change. Controlled with
 * `current` / `onCurrentChange`, or uncontrolled; `syncUrl="step"` keeps `?step=<id>` in the address bar.
 *
 * `layout="inline"` drops the stepper for one column of steps: the open step expands in place, finished steps fold
 * to one line with their `summary` and an Edit way back in, later steps wait greyed out. The step closes and the next
 * one opens in one movement, while the answer moves from its field to the line.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { EASE, MOTION, MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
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
  /**
   * layout "inline": a step that was opened stays in the page after it folds, hidden and out of reach, so fields that
   * keep their own value still have it. Ids must then be unique across steps, and effects in a step keep running.
   * Default false: a folded step is gone.
   */
  keepMounted?: boolean;
  className?: string;
  "aria-label"?: string;
}

type RowStatus = "done" | "current" | "upcoming" | "error";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path className="su-m-stroke" pathLength={1} d="M3.5 8.5l3 3 6-7" />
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

/** The field an answer was typed in: where its text sets off when the step folds. */
const FIELD = 'input:not([type="hidden"], [type="radio"], [type="checkbox"]), textarea, select';

const play = (el: Element | null | undefined, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
  if (!el || typeof el.animate !== "function") return;
  el.animate(frames, opts).finished?.catch(() => {});
};

/**
 * The body of an inline step. It folds on grid rows, and a step that closes shares its clock with the one that opens, so
 * the page under them glides once. It can turn round halfway. At rest nothing is clipped, so a menu in a step can hang out.
 */
function StepRegion({ open, keep, live, children }: { open: boolean; keep: boolean; live: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(open);
  const [still, setStill] = useState(true);
  const el = useRef<HTMLDivElement>(null);
  if (open && !mounted) setMounted(true);
  if (!open && shown) {
    setShown(false);
    setStill(false);
  }
  useLayoutEffect(() => {
    if (!open || !mounted || shown) return;
    // The closed style is flushed once, so the step opens on the frame the one before it closes.
    if (live) el.current?.getBoundingClientRect();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- must follow the layout read above
    setStill(false);
    setShown(true);
  }, [open, mounted, shown, live]);
  useEffect(() => {
    if (still) return;
    const t = setTimeout(
      () => {
        setStill(true);
        if (!shown && !keep) setMounted(false);
      },
      live && !prefersReducedMotion() ? MOTION.travel : 0,
    );
    return () => clearTimeout(t);
  }, [still, shown, keep, live]);
  if (!mounted) return null;
  return (
    <div
      ref={el}
      inert={!open}
      className={cn(
        "grid grid-cols-[minmax(0,1fr)]",
        shown ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        // Never hidden once open, or a heading in here could not take focus on its first frame.
        !open && "invisible",
        live && "duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
        live && (shown ? "transition-[grid-template-rows]" : "transition-[grid-template-rows,visibility]"),
        !(shown && still) && "overflow-clip [clip-path:inset(0_-8px)] [overflow-clip-margin:8px]",
      )}
    >
      <div className={cn("min-h-0 min-w-0", shown ? "opacity-100" : "opacity-0", live && "transition-opacity ease-(--su-ease-out) motion-reduce:transition-none", live && (shown ? "duration-(--su-dur-slow)" : "duration-(--su-dur-fast)"))}>{children}</div>
    </div>
  );
}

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
  keepMounted = false,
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
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  // Off until the person moves, so a step read from the URL is simply there.
  const [live, setLive] = useState(false);
  /** What the next frame starts from: the step that was open, how high the panel was, and whether its answer travels. */
  const from = useRef<{ index: number; height: number; lift: boolean } | null>(null);
  const leave = (lift: boolean) => {
    moved.current = true;
    setLive(true);
    from.current = { index, height: panel.current?.offsetHeight ?? 0, lift };
  };

  const go = (to: number, lift = false) => {
    const next = clampStep(to, last + 1);
    setError(null);
    leave(lift);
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

  // Focus the heading when the screen changes (not on first render). An inline step is still on its way up then, so it is
  // brought into view once the fold has settled, not where it was.
  useEffect(() => {
    if (!moved.current) return;
    const heading = headingRef.current;
    heading?.focus({ preventScroll: layout === "inline" });
    if (layout !== "inline") return;
    const reduced = prefersReducedMotion();
    const t = setTimeout(
      () => {
        const row = heading?.closest<HTMLElement>("[data-wizard-row]");
        (row && row.offsetHeight < window.innerHeight ? row : heading)?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
      },
      reduced ? 0 : MOTION.travel,
    );
    return () => clearTimeout(t);
  }, [index, finished, layout]);

  // The motion of a change. It runs on what is already there: the new step takes focus and input from the first frame.
  useLayoutEffect(() => {
    const was = from.current;
    from.current = null;
    const el = root.current;
    if (!was || !el || prefersReducedMotion()) return;
    const glide = { duration: MOTION.glide, easing: EASE.glide };
    if (layout === "stepper") {
      const box = panel.current;
      if (!box) return;
      // The new screen comes in from the side it lies on, and the panel settles to its height.
      const way = (finished || index > was.index ? 1 : -1) * (getComputedStyle(box).direction === "rtl" ? -1 : 1);
      play(box.firstElementChild, [{ opacity: 0, transform: `translateX(${way * 16}px)` }, { opacity: 1, transform: "none" }], { duration: MOTION.slow, easing: EASE.out });
      const height = box.offsetHeight;
      const clipPath = "inset(-8px -8px 0)";
      if (was.height && Math.abs(was.height - height) > 1) play(box, [{ height: `${was.height}px`, clipPath }, { height: `${height}px`, clipPath }], glide);
      return;
    }
    const rows = [...el.querySelectorAll<HTMLElement>("[data-wizard-row]")];
    // Titles grow and shrink with their step (15px open, 14px folded).
    play(rows[was.index]?.querySelector("[data-wizard-title]"), [{ transform: `scale(${15 / 14})` }, { transform: "none" }], glide);
    if (!finished) play(rows[index]?.querySelector("[data-wizard-title]"), [{ transform: `scale(${14 / 15})` }, { transform: "none" }], glide);
    const row = rows[was.index];
    const answer = row?.querySelector<HTMLElement>("[data-wizard-answer]");
    const words = answer?.textContent?.trim();
    const form = row?.querySelector("form");
    if (!was.lift || !answer || !words || !form) return;
    // The answer sets off from the words it was picked by, or the field it was typed in.
    const source = [...form.querySelectorAll<HTMLElement>("*")].find((n) => !n.children.length && n.textContent?.trim() === words) ?? form.querySelector<HTMLElement>(FIELD);
    if (!source) return;
    const a = source.getBoundingClientRect();
    const b = answer.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(source).paddingInlineStart) || 0;
    const x = getComputedStyle(answer).direction === "rtl" ? a.right - pad - b.right : a.left + pad - b.left;
    play(answer, [{ transform: `translate(${x}px, ${a.top + a.height / 2 - b.top - b.height / 2}px)`, color: "var(--foreground)" }, { transform: "none" }], glide);
  }, [index, finished, layout]);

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
    if (!isLast) return go(index + 1, true);
    setBusy(true);
    try {
      await onFinish?.();
      leave(true);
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

  const actionsAt = (at: number) => (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <Button type="button" variant="secondary" disabled={at === 0 || busy} onClick={() => go(index - 1)}>
        Back
      </Button>
      <Button type="submit" loading={busy && at === index}>
        {at === last ? finishLabel : "Next"}
      </Button>
      {steps[at]?.optional && at !== last && (
        <Button type="button" variant="quiet" disabled={busy} onClick={() => go(index + 1)}>
          Skip
        </Button>
      )}
    </div>
  );
  const errorAt = (at: number) => error && error.id === steps[at]?.id && (
    <p role="alert" data-su-m="arrive" className="mt-3 text-[13.5px] leading-5 text-red-600 dark:text-red-400">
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
      ...steps.map((s) => ({ id: s.id, title: s.title, description: s.description, summary: s.summary, optional: s.optional, children: s.children })),
      ...(review ? [{ id: "review", title: review.title ?? "Review", description: review.description, summary: undefined, optional: false, children: review.children }] : []),
    ];
    return (
      <section ref={root} aria-label={ariaLabel} className={cn("w-full", variant === "card" && "rounded-xl border bg-card p-4 text-card-foreground sm:p-6", className)}>
        <MotionStyle />
        <ol className="grid">
          {rows.map((row, i) => {
            const status: RowStatus = finished || i < index ? "done" : i > index ? "upcoming" : error?.id === row.id ? "error" : "current";
            const open = !finished && i === index;
            const canEdit = status === "done" && !finished;
            // The step just finished: its number becomes a check.
            const fresh = live && status === "done" && (i === index - 1 || (finished && i === last));
            const dot = (
              <span data-su-m={fresh ? "draw" : undefined} className={cn("relative z-[1] grid size-7 flex-none place-items-center rounded-full text-[12.5px] font-semibold tabular-nums transition-[background-color,box-shadow] duration-(--su-dur-slow) ease-(--su-ease-out)", DOT[status])} aria-hidden="true">
                {status === "done" ? <Check /> : status === "error" ? <Bang /> : i + 1}
              </span>
            );
            return (
              <li key={row.id} data-wizard-row="" className="relative scroll-my-4">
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
                    <span data-wizard-title="" className="min-w-0 flex-none origin-left text-[14px] font-medium text-foreground rtl:origin-right">
                      {row.title}
                    </span>
                    <span className="sr-only">, {ROW_STATUS.done}, </span>
                    <span className="flex min-w-0 flex-1 justify-end text-[13px] text-muted-foreground">
                      <span data-wizard-answer="" className="relative z-10 truncate">
                        {row.summary ?? (row.optional ? "Skipped or left as is" : null)}
                      </span>
                    </span>
                    <span className="sr-only">, </span>
                    <span className="flex-none text-[13px] font-medium text-foreground underline-offset-[3px] group-enabled:group-hover:underline">Edit</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-3 py-2">
                    {dot}
                    {open ? (
                      <h3 ref={headingRef} tabIndex={-1} data-wizard-title="" className={cn("min-w-0 origin-left rounded-sm rtl:origin-right text-[15px] leading-6 font-semibold text-foreground outline-none", focusRing)}>
                        {row.title}
                        <span className="sr-only">, {ROW_STATUS[status]}</span>
                      </h3>
                    ) : (
                      <span className={cn("min-w-0 text-[14px]", status === "done" ? "font-medium text-foreground" : "text-muted-foreground")}>
                        {row.title}
                        <span className="sr-only">, {ROW_STATUS[status]}</span>
                      </span>
                    )}
                    {status === "done" && row.summary && (
                      <span className="flex min-w-0 flex-1 justify-end text-[13px] text-muted-foreground">
                        <span data-wizard-answer="" className="relative z-10 truncate">
                          {row.summary}
                        </span>
                      </span>
                    )}
                    {status === "upcoming" && row.optional && <span className="ms-auto flex-none text-[12px] text-muted-foreground">Optional</span>}
                  </div>
                )}
                <StepRegion open={open} keep={keepMounted} live={live}>
                  <div className="ps-10 pb-4">
                    <form
                      noValidate
                      onSubmit={(e) => {
                        e.preventDefault();
                        void next();
                      }}
                    >
                      {row.description && <p className="text-[14px] leading-5 text-muted-foreground">{row.description}</p>}
                      <div className={cn(row.description && "mt-4")}>{row.children}</div>
                      {errorAt(i)}
                      {actionsAt(i)}
                    </form>
                  </div>
                </StepRegion>
              </li>
            );
          })}
        </ol>
        <StepRegion open={phase === "success"} keep={false} live={live}>
          <div className="mt-4 border-t pt-6">{successBody}</div>
        </StepRegion>
      </section>
    );
  }

  return (
    <section ref={root} aria-label={ariaLabel} className={cn("@container w-full", variant === "card" && "rounded-xl border bg-card p-4 text-card-foreground sm:p-6", className)}>
      <MotionStyle />
      <div className="hidden @[34rem]:block">
        <Stepper steps={stepperSteps} current={stepperCurrent} onStepClick={finished ? undefined : go} aria-label={`${ariaLabel} progress`} />
      </div>
      <div className="@[34rem]:hidden">
        <Stepper steps={stepperSteps} current={stepperCurrent} onStepClick={finished ? undefined : go} orientation="vertical" size="sm" aria-label={`${ariaLabel} progress`} />
      </div>

      <div className="mt-6 border-t pt-6">
        <div ref={panel}>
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
              {errorAt(index)}
              {actionsAt(index)}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

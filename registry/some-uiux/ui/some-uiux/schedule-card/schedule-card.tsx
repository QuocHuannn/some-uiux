"use client";
/** @registry name="schedule-card" type="ui" title="Schedule Card" description="A recurring task an agent proposes in its reply: pick how often, see the next runs, create it, then pause or resume it, run it now and read the recent runs, all in the same card." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/schedule-card.tsx @37792a4.

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, CheckGlyph, ClockGlyph, CrossGlyph, FooterNote, LiveNote, ReceiptNote, RedoGlyph, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

export interface ScheduleCadence {
  id: string;
  /** Short, for the switcher: "Daily", "Weekdays". */
  label: string;
  /** In words: "Every weekday at 9:00". */
  summary: string;
  /** The next runs, already formatted: "Mon 8 Dec, 9:00". The first three are shown. */
  next: string[];
}

export interface ScheduleRun {
  id: string;
  /** When, already formatted. */
  at: string;
  ok: boolean;
  /** A word on the result: "12 rows", "Timed out". */
  note?: string;
}

export interface ScheduleCardProps {
  /** What runs: "Post the weekly report to #updates". */
  name: string;
  description?: ReactNode;
  cadences: ScheduleCadence[];
  /** The chosen cadence id. Controlled. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Shown after the times: "Lisbon time". */
  timezone?: string;
  /** The schedule exists. Controlled. */
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Creates it with the chosen cadence. A promise shows a pending state; a rejection keeps the card open with the reason. */
  onSubmit?: (cadenceId: string) => void | Promise<unknown>;
  /** Default "Create schedule". */
  submitLabel?: string;
  /** Running or paused, once it exists. Controlled. */
  enabled?: boolean;
  defaultEnabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
  /** Recent runs, newest first. */
  history?: ScheduleRun[];
  /** Shows Run now once it exists. A promise keeps the button busy. */
  onRunNow?: () => void | Promise<unknown>;
  disabled?: boolean;
  /** Default "No longer taking answers". */
  disabledNote?: ReactNode;
  className?: string;
}

/**
 * A recurring task in two phases. Proposed: the cadence switcher (when there is more than one), the next three runs
 * and Create schedule. Created: a switch to pause and resume, the next run (or Paused), the recent runs with a check
 * or a cross and a word, and Run now. Times arrive formatted, so the card never guesses a time zone.
 */
export function ScheduleCard({
  name,
  description,
  cadences,
  value,
  defaultValue,
  onValueChange,
  timezone,
  submitted,
  defaultSubmitted,
  onSubmit,
  submitLabel = "Create schedule",
  enabled,
  defaultEnabled = true,
  onEnabledChange,
  history = [],
  onRunNow,
  disabled = false,
  disabledNote = "No longer taking answers",
  className,
}: ScheduleCardProps) {
  const uid = useId();
  const [ownCadence, setOwnCadence] = useState(defaultValue ?? cadences[0]?.id);
  const [ownOn, setOwnOn] = useState(defaultEnabled);
  const cadenceId = value ?? ownCadence;
  const cadence = cadences.find((c) => c.id === cadenceId) ?? cadences[0];
  const on = enabled ?? ownOn;
  const create = useAnswerSubmit<[string]>({ submitted, defaultSubmitted, onSubmit, disabled });
  const run = useAnswerSubmit<[]>({ submitted: false, onSubmit: onRunNow, disabled });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const done = create.done;
  const [announce, setAnnounce] = useState("");

  const pickCadence = (id: string) => {
    create.clearError();
    if (value === undefined) setOwnCadence(id);
    onValueChange?.(id);
  };
  const setOn = (v: boolean) => {
    if (enabled === undefined) setOwnOn(v);
    onEnabledChange?.(v);
    setAnnounce(v ? "Schedule resumed" : "Schedule paused");
  };
  const runNow = async () => {
    const ok = await run.submit();
    if (ok) setAnnounce("Run started");
  };

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="schedule-card"
      data-state={done ? (on ? "active" : "paused") : create.pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={`${uid}-t`}
      aria-busy={create.pending || run.pending || undefined}
      className={cn(answerCardClass, "max-w-md", className)}
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          <ClockGlyph className="size-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 id={`${uid}-t`} className="text-[14.5px] leading-snug font-semibold tracking-tight text-pretty">
            {name}
          </h3>
          <p className="text-[13px] leading-snug text-muted-foreground">
            {cadence?.summary}
            {timezone ? `, ${timezone}` : ""}
          </p>
        </div>
        {done ? (
          <label className={cn("flex shrink-0 items-center gap-2 text-[12.5px] text-muted-foreground", disabled ? "cursor-default" : "cursor-pointer")}>
            <span aria-hidden="true">{on ? "Active" : "Paused"}</span>
            <Switch aria-label={`Run ${name} on schedule`} checked={on} onCheckedChange={setOn} disabled={disabled} />
          </label>
        ) : null}
      </div>
      {description ? <p className="mt-2 text-[13px] leading-relaxed text-pretty text-foreground/85">{description}</p> : null}

      {!done && cadences.length > 1 ? (
        <SegmentedControl aria-label="How often" size="sm" value={cadence?.id} onValueChange={pickCadence} options={cadences.map((c) => ({ value: c.id, label: c.label }))} disabled={disabled || create.pending} className="mt-3 max-w-full" />
      ) : null}

      <div className="mt-3 rounded-xl bg-muted/50 px-3 py-2.5">
        <p className="text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">{done ? "Next run" : "Next runs"}</p>
        {done ? (
          <p className="mt-1 text-[13.5px] tabular-nums">{on ? (cadence?.next[0] ?? "Not scheduled") : "Paused, nothing will run"}</p>
        ) : (
          <ul className="mt-1 grid gap-0.5 text-[13.5px] tabular-nums">
            {(cadence?.next ?? []).slice(0, 3).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
      </div>

      {done && history.length ? (
        <div className="mt-3">
          <p className="mb-1 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">Recent runs</p>
          <ul className="grid gap-1">
            {history.map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-[13px]">
                {r.ok ? <CheckGlyph className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" /> : <CrossGlyph className="size-3.5 shrink-0 text-red-600 dark:text-red-400" />}
                <span className="min-w-0 flex-1 truncate tabular-nums">
                  <span className="sr-only">{r.ok ? "Succeeded" : "Failed"}, </span>
                  {r.at}
                </span>
                <span className={cn("shrink-0 text-[12.5px]", r.ok ? "text-muted-foreground" : "text-red-700 dark:text-red-400")}>{r.note ?? (r.ok ? "OK" : "Failed")}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <SubmitError message={disabled ? null : (create.error ?? run.error)} />
      <AnswerCardFooter>
        {done ? (
          <>
            <ReceiptNote>Schedule created</ReceiptNote>
            {onRunNow && !disabled ? (
              <Button variant="secondary" size="md" icon={<RedoGlyph />} loading={run.pending} onClick={() => void runNow()}>
                Run now
              </Button>
            ) : null}
          </>
        ) : disabled ? (
          <FooterNote>{disabledNote}</FooterNote>
        ) : (
          <Button size="md" loading={create.pending} onClick={() => cadence && void create.submit(cadence.id)}>
            {submitLabel}
          </Button>
        )}
      </AnswerCardFooter>
      <LiveNote>{announce || (done ? "Schedule created" : create.pending ? "Sending" : "")}</LiveNote>
    </section>
  );
}

export default ScheduleCard;

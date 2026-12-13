"use client";
/**
 * Adapted from better-auth-ui/better-auth-ui (MIT, © 2025 daveycodez)
 * packages/heroui/src/components/auth/delete-user/{danger-zone,delete-account}.tsx @2f12d64.
 *
 * DeleteAccount: leaving, in one card. "review" lists what goes and what stays, anything that must be settled first
 * (an owned workspace, an open invoice), and offers a data export. "reason" asks why, optionally. "confirm" asks the
 * user to type their email and tick that they understand. "scheduled" is the grace period: the date the data goes,
 * the days left and Restore. "restored" welcomes them back.
 *
 * Callbacks only: onDelete schedules the deletion on the server and resolves to the date it happens.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { Field, Input, Textarea } from "../input";
import { RadioGroup } from "../radio-group";

export type DeleteAccountStep = "review" | "reason" | "confirm" | "scheduled" | "restored";

export type DeleteResult = { ok: true } | { ok: false; error: string };

export interface DeleteAccountItem {
  label: ReactNode;
  /** "4 agents, 1,284 runs". */
  detail?: ReactNode;
}

export interface DeleteAccountBlocker {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  /** A link or button that settles it, e.g. "Transfer ownership". */
  action?: ReactNode;
}

export interface DeleteAccountProps {
  account: { email: string; name?: string };
  /** What deleting removes. */
  deletes: DeleteAccountItem[];
  /** What is kept and why, e.g. invoices for tax law. */
  keeps?: ReactNode[];
  /** Things to settle first. While any are listed, the flow stops at review. */
  blockers?: DeleteAccountBlocker[];
  /** Prepares an export. Resolve a download href, or { ok: true } when it is emailed. */
  onExport?: () => Promise<DeleteResult | { ok: true; href: string }>;
  /** Reasons offered on the survey step. [] skips the step. */
  reasons?: { value: string; label: string }[];
  /** Schedules the deletion. Resolve the ISO date it happens. */
  onDelete: (answer: { reason?: string; feedback?: string }) => Promise<{ ok: true; scheduledFor: string } | { ok: false; error: string }>;
  /** Cancels a scheduled deletion. */
  onRestore?: () => Promise<DeleteResult>;
  /** Signs out from the scheduled screen. */
  onSignOut?: () => void;
  /** After restore. */
  onContinue?: () => void;
  /** Days between the request and the deletion, for the copy. Default 30. */
  graceDays?: number;
  /** When opening on "scheduled": the ISO date the deletion happens. */
  scheduledFor?: string;
  step?: DeleteAccountStep;
  defaultStep?: DeleteAccountStep;
  onStepChange?: (step: DeleteAccountStep) => void;
  /** "Now" as ISO, for the days left. Default the clock after mount. */
  now?: string;
  /** What the export holds, under "Take a copy with you". Default "Agents, prompts, run history and files as JSON and CSV." */
  exportDescription?: ReactNode;
  /** What happens during the grace period, under the days-left bar. Default "Until then your agents are paused, schedules don't run and nobody can see your profile." */
  graceNote?: ReactNode;
  className?: string;
}

export const DEFAULT_LEAVE_REASONS = [
  { value: "not-using", label: "I don't use it enough" },
  { value: "too-expensive", label: "It costs too much" },
  { value: "missing", label: "It's missing something I need" },
  { value: "switching", label: "I'm moving to another product" },
  { value: "privacy", label: "Privacy concerns" },
  { value: "other", label: "Something else" },
];

const DAY = 86_400_000;

/** The clock to the minute, read after hydration (null on the server and the first client paint). */
const subscribeMinute = (cb: () => void) => {
  const t = setInterval(cb, 15_000);
  return () => clearInterval(t);
};
function useNow(nowProp?: string): number | null {
  const clock = useSyncExternalStore(subscribeMinute, () => Math.floor(Date.now() / 60_000) * 60_000, () => null);
  return nowProp ? Date.parse(nowProp) : clock;
}
const longDate = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

const svg = { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const TrashIcon = () => (
  <svg {...svg}>
    <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.5h6.4a1.5 1.5 0 0 0 1.5-1.5l.8-12M10 11v5.5M14 11v5.5" />
  </svg>
);
const ClockIcon = () => (
  <svg {...svg}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);
const DoneIcon = () => (
  <svg {...svg}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m8.5 12.2 2.4 2.4 4.6-5" />
  </svg>
);
const small = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const MinusDot = () => (
  <svg {...small} className="mt-[3px] size-3.5 shrink-0 text-red-600 dark:text-red-400">
    <circle cx="8" cy="8" r="6" />
    <path d="M5.5 8h5" />
  </svg>
);
const KeepDot = () => (
  <svg {...small} className="mt-[3px] size-3.5 shrink-0 text-muted-foreground">
    <circle cx="8" cy="8" r="6" />
    <path d="m5.5 8.2 1.7 1.7 3.3-3.6" />
  </svg>
);
const WarnDot = () => (
  <svg {...small} className="mt-[3px] size-3.5 shrink-0 text-amber-600 dark:text-amber-400">
    <path d="M8 2.5 14 13H2L8 2.5Z" />
    <path d="M8 6.5v3M8 11.2v.1" />
  </svg>
);
const DownloadIcon = () => (
  <svg {...small}>
    <path d="M8 2.5v7.5M4.8 7 8 10.2 11.2 7M3 13h10" />
  </svg>
);

async function settleAny<T extends { ok: boolean }>(p: Promise<T>): Promise<T | { ok: false; error: string }> {
  try {
    return await p;
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.message ? e.message : "Could not reach the server. Try again." };
  }
}

export function DeleteAccount({
  account,
  deletes,
  keeps = [],
  blockers = [],
  onExport,
  reasons = DEFAULT_LEAVE_REASONS,
  onDelete,
  onRestore,
  onSignOut,
  onContinue,
  graceDays = 30,
  exportDescription = "Agents, prompts, run history and files as JSON and CSV.",
  graceNote = "Until then your agents are paused, schedules don't run and nobody can see your profile.",
  scheduledFor: scheduledProp,
  step: stepProp,
  defaultStep = "review",
  onStepChange,
  now: nowProp,
  className,
}: DeleteAccountProps) {
  const ids = { heading: useId(), confirm: useId(), feedback: useId(), reason: useId() };
  const [ownStep, setOwnStep] = useState<DeleteAccountStep>(defaultStep);
  const step = stepProp ?? ownStep;
  const [reason, setReason] = useState<string | undefined>();
  const [feedback, setFeedback] = useState("");
  const [typed, setTyped] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scheduled, setScheduled] = useState<string | undefined>(scheduledProp);
  const [exportState, setExportState] = useState<{ phase: "idle" | "working" | "ready" | "sent" | "error"; href?: string; error?: string }>({ phase: "idle" });
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const survey = reasons.length > 0;
  const flow: DeleteAccountStep[] = survey ? ["review", "reason", "confirm"] : ["review", "confirm"];
  const blocked = blockers.length > 0;

  const now = useNow(nowProp);
  const [seenScheduled, setSeenScheduled] = useState(scheduledProp);
  if (seenScheduled !== scheduledProp) {
    setSeenScheduled(scheduledProp);
    setScheduled(scheduledProp);
  }

  const [shown, setShown] = useState(step);
  if (shown !== step) {
    setShown(step);
    setError(null);
  }

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (next: DeleteAccountStep) => {
    moved.current = true;
    if (stepProp === undefined) setOwnStep(next);
    onStepChange?.(next);
  };

  const runExport = async () => {
    if (!onExport) return;
    setExportState({ phase: "working" });
    const r = await settleAny(onExport());
    if (!r.ok) return setExportState({ phase: "error", error: r.error });
    setExportState("href" in r ? { phase: "ready", href: r.href } : { phase: "sent" });
  };

  const matches = typed.trim().toLowerCase() === account.email.toLowerCase();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!matches) return setError(`Type ${account.email} exactly to confirm.`);
    if (!understood) return setError("Tick the box to confirm you understand.");
    setBusy(true);
    setError(null);
    const r = await settleAny(onDelete({ reason, feedback: feedback.trim() || undefined }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setScheduled(r.scheduledFor);
    setTyped("");
    setUnderstood(false);
    go("scheduled");
  };

  const restore = async () => {
    if (!onRestore) return;
    setBusy(true);
    setError(null);
    const r = await settleAny(onRestore());
    setBusy(false);
    if (!r.ok) return setError(r.error);
    go("restored");
  };

  const index = flow.indexOf(step);
  const daysLeft = scheduled && now !== null ? Math.max(0, Math.ceil((Date.parse(scheduled) - now) / DAY)) : null;
  // "on January 11, 2027" once the date is known; "in 30 days" before the request.
  const when = scheduled ? (
    <>
      on <span className="font-medium text-foreground">{longDate.format(Date.parse(scheduled))}</span>
    </>
  ) : (
    `in ${graceDays} days`
  );

  const head = (title: ReactNode, description?: ReactNode, icon?: ReactNode, tone: "danger" | "warning" | "success" = "danger") => (
    <div className="flex items-start gap-3.5">
      {icon && (
        <span
          aria-hidden="true"
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full",
            tone === "danger" && "bg-red-500/10 text-red-700 dark:text-red-300",
            tone === "warning" && "bg-amber-500/14 text-amber-800 dark:text-amber-300",
            tone === "success" && "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
          )}
        >
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <h2 id={ids.heading} ref={heading} tabIndex={-1} className="text-[17px] font-semibold tracking-[-0.01em] outline-none">
          {title}
        </h2>
        {description && <p className="mt-1 text-pretty text-[13.5px] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
    </div>
  );

  const errorLine = error && (
    <p role="alert" className="rounded-lg border border-red-600/25 bg-red-600/[0.06] px-3 py-2 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
      {error}
    </p>
  );

  return (
    <section aria-labelledby={ids.heading} className={cn("w-full max-w-[560px] rounded-xl border bg-card text-card-foreground", index >= 0 && "border-red-500/35 dark:border-red-400/30", className)}>
      {index >= 0 && (
        <div className="flex items-center justify-between gap-3 border-b px-4 py-2.5 text-[12px] text-muted-foreground sm:px-5">
          <span className="font-medium">Delete account</span>
          <span className="flex items-center gap-2 tabular-nums">
            Step {index + 1} of {flow.length}
            <span aria-hidden="true" className="flex gap-1">
              {flow.map((s, i) => (
                <span key={s} className={cn("h-1 w-4 rounded-full", i <= index ? "bg-red-500/70 dark:bg-red-400/70" : "bg-muted")} />
              ))}
            </span>
          </span>
        </div>
      )}

      <div className="grid gap-5 p-4 sm:p-5">
        {step === "review" && (
          <>
            {head("Delete your account?", <>Everything below goes {graceDays} days after you confirm. Until then you can restore your account by signing in.</>, <TrashIcon />)}

            {blocked && (
              <div className="grid gap-2 rounded-lg border border-amber-500/40 bg-amber-500/[0.06] p-3">
                <p className="text-[13px] font-medium">Settle these first</p>
                <ul className="grid gap-2.5">
                  {blockers.map((b) => (
                    <li key={b.id} className="flex flex-wrap items-start gap-x-2.5 gap-y-1.5 text-[13px]">
                      <WarnDot />
                      <div className="min-w-0 flex-1 basis-48">
                        <div className="font-medium">{b.label}</div>
                        {b.description && <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{b.description}</p>}
                      </div>
                      {b.action && <div className="shrink-0 pl-6 sm:pl-0">{b.action}</div>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-[12.5px] font-medium text-muted-foreground">Deleted</h3>
                <ul className="mt-2 grid gap-2">
                  {deletes.map((d, i) => (
                    <li key={i} className="flex gap-2 text-[13px] leading-snug">
                      <MinusDot />
                      <span className="min-w-0">
                        {d.label}
                        {d.detail && <span className="block text-[12.5px] text-muted-foreground">{d.detail}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              {keeps.length > 0 && (
                <div>
                  <h3 className="text-[12.5px] font-medium text-muted-foreground">Kept</h3>
                  <ul className="mt-2 grid gap-2">
                    {keeps.map((k, i) => (
                      <li key={i} className="flex gap-2 text-[13px] leading-snug">
                        <KeepDot />
                        <span className="min-w-0">{k}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {onExport && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-3 py-2.5">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="text-[13px] font-medium">Take a copy with you</p>
                  <p role="status" aria-live="polite" className={cn("mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground", exportState.phase === "error" && "text-red-600 dark:text-red-400")}>
                    {exportState.phase === "working"
                      ? "Preparing your export. This can take a minute."
                      : exportState.phase === "ready"
                        ? "Your export is ready."
                        : exportState.phase === "sent"
                          ? `We'll email a download link to ${account.email}.`
                          : exportState.phase === "error"
                            ? exportState.error
                            : exportDescription}
                  </p>
                </div>
                {exportState.phase === "ready" && exportState.href ? (
                  <a href={exportState.href} download className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[8px] border bg-background px-3 text-[12.5px] font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid [&_svg]:size-3.5">
                    <DownloadIcon />
                    Download
                  </a>
                ) : (
                  exportState.phase !== "sent" && (
                    <Button size="sm" variant="secondary" icon={<DownloadIcon />} loading={exportState.phase === "working"} onClick={() => void runExport()}>
                      {exportState.phase === "error" ? "Try again" : "Export data"}
                    </Button>
                  )
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="destructive" disabled={blocked} onClick={() => go(survey ? "reason" : "confirm")}>
                Continue
              </Button>
            </div>
          </>
        )}

        {step === "reason" && (
          <>
            {head("Why are you leaving?", "Optional. One answer helps us more than you'd think.")}
            <RadioGroup aria-label="Reason for leaving" options={reasons} value={reason} onValueChange={setReason} size="sm" />
            <Field label="Anything else?" id={ids.feedback} optional>
              <Textarea id={ids.feedback} value={feedback} onChange={(e) => setFeedback(e.target.value.slice(0, 1000))} rows={3} placeholder="What would have made you stay?" />
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="ghost" onClick={() => go("review")}>
                Back
              </Button>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => (setReason(undefined), setFeedback(""), go("confirm"))}>
                  Skip
                </Button>
                <Button variant="destructive" onClick={() => go("confirm")}>
                  Continue
                </Button>
              </div>
            </div>
          </>
        )}

        {step === "confirm" && (
          <form onSubmit={submit} noValidate className="grid gap-5">
            {head("Confirm deletion", <>Your account and everything in it will be deleted {when}. Sign in before then to restore it.</>)}
            {errorLine}
            <Field label={<>Type <span className="font-mono text-[12.5px] select-all">{account.email}</span> to confirm</>} id={ids.confirm}>
              <Input id={ids.confirm} value={typed} onChange={(e) => (setTyped(e.target.value), setError(null))} autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={busy} invalid={Boolean(error) && !matches} />
            </Field>
            <Checkbox checked={understood} onChange={(e) => (setUnderstood(e.target.checked), setError(null))} disabled={busy} label="I understand that after the grace period this can't be undone." />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button type="button" variant="ghost" onClick={() => go(survey ? "reason" : "review")} disabled={busy}>
                Back
              </Button>
              <Button type="submit" variant="destructive" loading={busy} disabled={!matches || !understood}>
                {busy ? "Deleting" : "Delete my account"}
              </Button>
            </div>
          </form>
        )}

        {step === "scheduled" && (
          <>
            {head(
              "Your account is scheduled for deletion",
              <>
                It will be deleted {when}
                {daysLeft !== null && <> ({daysLeft === 0 ? "today" : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`})</>}. We sent the details to {account.email}.
              </>,
              <ClockIcon />,
              "warning",
            )}
            {daysLeft !== null && (
              <div className="grid gap-1.5">
                <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${daysLeft} of ${graceDays} days left to restore`}>
                  <div className="h-full rounded-full bg-amber-500" style={{ width: `${Math.min(100, (daysLeft / graceDays) * 100)}%` }} />
                </div>
                {graceNote && <p className="text-[12.5px] text-muted-foreground">{graceNote}</p>}
              </div>
            )}
            {errorLine}
            <div className="flex flex-wrap items-center justify-end gap-2">
              {onSignOut && (
                <Button variant="ghost" onClick={onSignOut} disabled={busy}>
                  Sign out
                </Button>
              )}
              {onRestore && (
                <Button loading={busy} onClick={() => void restore()}>
                  {busy ? "Restoring" : "Restore my account"}
                </Button>
              )}
            </div>
          </>
        )}

        {step === "restored" && (
          <>
            {head("Welcome back", "Your account is restored and nothing was deleted. Agents and schedules are back on.", <DoneIcon />, "success")}
            {onContinue && (
              <div className="flex justify-end">
                <Button onClick={onContinue}>Go to dashboard</Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

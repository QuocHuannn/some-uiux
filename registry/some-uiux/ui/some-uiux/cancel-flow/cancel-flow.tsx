"use client";
/**
 * CancelFlow: a cancellation that tries to keep the customer without trapping them. A short reason survey, an offer
 * that fits the reason (pause for a few months, a discount, a smaller plan), a plain summary of what stops and when,
 * and a confirmation with an undo window. Every step has a way out in one press.
 *
 * Adapted from polarsource/polar (Apache-2.0, © 2023 Polar Software Inc)
 * clients/apps/web/src/components/CustomerPortal/{CustomerCancellationModal.tsx,CustomerPauseSubscriptionModal.tsx,
 * CustomerChangePlanModal.tsx} @1149fe2. Modified by some-uiux: one stepped dialog on the kit Dialog instead of three
 * modals, without the form library or API hooks; the offer step, the loss summary and the undo window are new.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { cn } from "@/lib/some-uiux/utils";
import { CANCEL_REASONS, addMonths, cancelDate, offerCopy, type CancelOffer, type CancelPlan, type CancelReason, type CancelResult } from "./cancel-flow-utils";

export * from "./cancel-flow-utils";

export interface CancelLoss {
  label: string;
  detail?: string;
}

export interface CancelFlowProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: CancelPlan;
  /** When the paid period ends (ISO): access lasts until then. */
  periodEnd: string;
  /** What stops when the plan ends, in the customer's terms: seats, agents, history, limits. */
  losses: CancelLoss[];
  reasons?: CancelReason[];
  /** The offer each reason leads to. A reason without one goes straight to the summary. */
  offers?: Partial<Record<string, CancelOffer>>;
  /** The last payment failed: canceling ends the plan today and stops retrying the card. */
  pastDue?: boolean;
  /** The offer was taken. Return { ok: false, error } or reject to stay on the offer with the error. */
  onAcceptOffer?: (offer: CancelOffer, details: { reason: string; comment: string; months?: number }) => Promise<CancelResult> | CancelResult;
  /** Cancel confirmed, with the reason and the comment. */
  onCancel: (details: { reason: string; comment: string; immediately: boolean }) => Promise<CancelResult> | CancelResult;
  /** Undo pressed inside the undo window. */
  onUndo?: () => Promise<CancelResult> | CancelResult;
  /** How long Undo stays after canceling, in seconds. 0 hides it. Default 10. */
  undoSeconds?: number;
  currency?: string;
  locale?: string;
}

type Step = "reason" | "offer" | "confirm" | "canceled" | "kept" | "undone";

const icon = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("flex-none", className)} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const X = "M5 5l6 6M11 5l-6 6";
const CHECK = "M3.5 8.5 6.5 11.5 12.5 4.5";
const PAUSE = "M6 4.5v7M10 4.5v7";

export function CancelFlow({
  open,
  onOpenChange,
  plan,
  periodEnd,
  losses,
  reasons = CANCEL_REASONS,
  offers = {},
  pastDue = false,
  onAcceptOffer,
  onCancel,
  onUndo,
  undoSeconds = 10,
  currency = "USD",
  locale = "en-US",
}: CancelFlowProps) {
  const uid = useId();
  const [step, setStep] = useState<Step>("reason");
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [months, setMonths] = useState(0);
  const [busy, setBusy] = useState<"offer" | "cancel" | "undo" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reasonMissing, setReasonMissing] = useState(false);
  const [left, setLeft] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const offer = reason ? offers[reason] : undefined;
  const steps: Step[] = offer ? ["reason", "offer", "confirm"] : ["reason", "confirm"];
  const end = cancelDate(periodEnd, locale);
  const pause = offer?.kind === "pause" ? (months || offer.months[0] || 1) : 0;

  // Each step puts focus on its first control so keyboard and screen reader users land in the new content.
  useEffect(() => {
    if (!open) return;
    const el = body.current;
    const target =
      step === "reason"
        ? el?.querySelector<HTMLElement>("[role=radio][tabindex='0']")
        : el?.querySelector<HTMLElement>("[data-step-focus]") ?? el?.closest("dialog")?.querySelector<HTMLElement>("[data-step-focus]");
    target?.focus();
  }, [step, open]);

  // Undo window countdown; it pauses while the tab is hidden.
  useEffect(() => {
    if (step !== "canceled") return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") setLeft((n) => Math.max(0, n - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [step]);
  // When the window closes under a focused Undo, focus moves to Done instead of the page.
  useEffect(() => {
    if (step !== "canceled" || left > 0) return;
    const dialog = body.current?.closest("dialog");
    if (dialog && (!dialog.contains(document.activeElement) || document.activeElement === dialog)) dialog.querySelector<HTMLElement>("[data-step-focus]")?.focus();
  }, [step, left]);

  const reset = () => {
    setStep("reason");
    setReason("");
    setComment("");
    setMonths(0);
    setBusy(null);
    setError(null);
    setReasonMissing(false);
  };
  const close = () => {
    if (busy) return;
    onOpenChange(false);
    // Start over next time, once the closing fade is done.
    setTimeout(() => alive.current && reset(), 200);
  };

  const run = async (kind: "offer" | "cancel" | "undo", fn: () => Promise<CancelResult> | CancelResult, next: Step) => {
    if (busy) return;
    setBusy(kind);
    setError(null);
    let r: CancelResult;
    try {
      r = await fn();
    } catch {
      r = { ok: false, error: "Something went wrong on our side. Nothing changed; try again." };
    }
    if (!alive.current) return;
    setBusy(null);
    if (!r.ok) return setError(r.error);
    if (next === "canceled") setLeft(undoSeconds);
    setStep(next);
  };

  const toConfirm = () => {
    setError(null);
    setStep("confirm");
  };
  const next = () => {
    if (!reason) {
      setReasonMissing(true);
      body.current?.querySelector<HTMLElement>("[role=radio][tabindex='0']")?.focus();
      return;
    }
    setError(null);
    setStep(offer ? "offer" : "confirm");
  };

  const at = steps.indexOf(step);
  const progress = at >= 0 && (
    <p className="mb-3 flex items-center gap-2 text-[12px] text-muted-foreground">
      <span className="flex gap-1" aria-hidden="true">
        {steps.map((s, i) => (
          <span key={s} className={cn("h-1 w-6 rounded-full transition-colors duration-(--su-dur)", i <= at ? "bg-foreground/70" : "bg-muted")} />
        ))}
      </span>
      {`Step ${at + 1} of ${steps.length}`}
    </p>
  );

  let title = `Cancel ${plan.name}?`;
  let description: string | undefined = "Tell us why, and we'll see if something else fits better. You can cancel either way.";
  let content: ReactNode = null;
  let footer: ReactNode = null;

  if (step === "reason") {
    content = (
      <div className="flex flex-col gap-4">
        <RadioGroup
          legend="Why are you canceling?"
          value={reason}
          onValueChange={(v) => {
            setReason(v);
            setReasonMissing(false);
          }}
          options={reasons.map((r) => ({ value: r.id, label: r.label }))}
        />
        {reasonMissing && (
          <p role="alert" className="-mt-2 text-xs text-red-600 dark:text-red-400">
            Pick the reason closest to yours.
          </p>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-comment`} className="text-[13px] font-medium">
            Anything else? <span className="font-normal text-muted-foreground">Optional</span>
          </label>
          <Textarea id={`${uid}-comment`} rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What would have made you stay" />
        </div>
      </div>
    );
    footer = (
      <>
        <Button variant="ghost" onClick={close}>
          Keep {plan.name}
        </Button>
        <Button onClick={next}>Continue</Button>
      </>
    );
  } else if (step === "offer" && offer) {
    const copy = offerCopy(offer, plan, periodEnd, currency, locale);
    title = copy.title;
    description = copy.description;
    content = (
      <div className="flex flex-col gap-4">
        {offer.kind === "pause" && (
          <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span aria-hidden="true" className="text-[13px] font-medium">
                Pause for
              </span>
              <SegmentedControl
                aria-label="Pause for"
                size="sm"
                disabled={!!busy}
                value={String(pause)}
                onValueChange={(v) => setMonths(Number(v))}
                options={offer.months.map((n) => ({ value: String(n), label: n === 1 ? "1 month" : `${n} months` }))}
              />
            </div>
            <p className="text-[13px] text-muted-foreground">
              {`No charges from ${end}. ${plan.name} comes back on `}
              <span className="font-medium text-foreground">{cancelDate(addMonths(periodEnd, pause), locale)}</span>
              {", and you can resume earlier."}
            </p>
          </div>
        )}
        {offer.kind === "discount" && (
          <div className="flex items-center gap-4 rounded-xl border bg-muted/30 p-4">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">{`${offer.percentOff}%`}</span>
            <span className="text-[13px] text-muted-foreground">{`off ${offer.charges === 1 ? "your next charge" : `your next ${offer.charges} charges`}, applied automatically. No new card, no new contract.`}</span>
          </div>
        )}
        {offer.kind === "downgrade" && (
          <div className="rounded-xl border bg-muted/30 p-4">
            <p className="text-[13px] font-medium">{`${offer.plan} keeps`}</p>
            <ul className="mt-2 flex flex-col gap-1.5 text-[13px]">
              {offer.keeps.map((k) => (
                <li key={k} className="flex items-start gap-2">
                  <span className="mt-0.5 text-emerald-600 dark:text-emerald-400">{icon(CHECK, "size-3.5")}</span>
                  {k}
                </li>
              ))}
            </ul>
          </div>
        )}
        {error && (
          <Alert tone="danger" title="That didn't work">
            {error}
          </Alert>
        )}
      </div>
    );
    const accept = offer.kind === "pause" ? `Pause for ${pause === 1 ? "1 month" : `${pause} months`}` : offer.kind === "discount" ? `Take ${offer.percentOff}% off` : `Switch to ${offer.plan}`;
    footer = (
      <div className="flex w-full flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" disabled={!!busy} onClick={() => setStep("reason")} className="mr-auto">
          Back
        </Button>
        <Button variant="secondary" disabled={!!busy} onClick={toConfirm}>
          No thanks, cancel
        </Button>
        <Button data-step-focus loading={busy === "offer"} onClick={() => void run("offer", () => onAcceptOffer?.(offer, { reason, comment: comment.trim(), months: offer.kind === "pause" ? pause : undefined }) ?? { ok: true }, "kept")}>
          {accept}
        </Button>
      </div>
    );
  } else if (step === "confirm") {
    title = pastDue ? `End ${plan.name} today?` : `Cancel ${plan.name} on ${end}?`;
    description = pastDue ? undefined : `Everything keeps working until ${end}. Nothing is deleted; you can come back to the same workspace.`;
    content = (
      <div className="flex flex-col gap-4">
        {pastDue && (
          <Alert tone="warning" title="Your last payment didn't go through">
            {"Canceling now ends the plan today and stops retrying the card. You won't be charged again."}
          </Alert>
        )}
        <div>
          <h3 className="text-[13px] font-medium">{pastDue ? "What stops today" : `What stops on ${end}`}</h3>
          <ul className="mt-2 flex flex-col divide-y rounded-xl border">
            {losses.map((l) => (
              <li key={l.label} className="flex items-start gap-2.5 px-3.5 py-2.5">
                <span className="mt-0.5 text-red-600 dark:text-red-400">{icon(X, "size-3.5")}</span>
                <span className="min-w-0">
                  <span className="block text-[13px]">{l.label}</span>
                  {l.detail && <span className="block text-[12.5px] text-muted-foreground">{l.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
        {error && (
          <Alert tone="danger" title="Couldn't cancel">
            {error}
          </Alert>
        )}
      </div>
    );
    footer = (
      <div className="flex w-full flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" disabled={!!busy} onClick={() => setStep(offer ? "offer" : "reason")} className="mr-auto">
          Back
        </Button>
        <Button data-step-focus variant="secondary" disabled={!!busy} onClick={close}>
          Keep {plan.name}
        </Button>
        <Button variant="destructive" loading={busy === "cancel"} onClick={() => void run("cancel", () => onCancel({ reason, comment: comment.trim(), immediately: pastDue }), "canceled")}>
          {pastDue ? "Cancel now" : `Cancel ${plan.name}`}
        </Button>
      </div>
    );
  } else if (step === "canceled") {
    title = `${plan.name} is canceled`;
    description = undefined;
    content = (
      <div className="flex flex-col gap-3">
        <p className="leading-relaxed">
          {pastDue ? `${plan.name} ended today and the card won't be charged again.` : `You keep everything until ${end}. After that the workspace moves to the free plan; your data stays.`}
        </p>
        <p className="text-[13px] text-muted-foreground">{pastDue ? "Start a new plan from Billing any time." : `Changed your mind later? Resume from Billing any time before ${end}.`}</p>
        {error && (
          <Alert tone="danger" title="Couldn't undo">
            {error}
          </Alert>
        )}
      </div>
    );
    footer = (
      <>
        {onUndo && left > 0 && (
          <Button variant="secondary" loading={busy === "undo"} onClick={() => void run("undo", onUndo, "undone")} aria-label="Undo the cancellation">
            Undo
            <span aria-hidden="true" className="ml-1 text-muted-foreground tabular-nums">{`${left}s`}</span>
          </Button>
        )}
        <Button data-step-focus disabled={!!busy} onClick={close}>
          Done
        </Button>
      </>
    );
  } else {
    title = step === "undone" ? `${plan.name} stays on` : offer?.kind === "pause" ? `${plan.name} pauses on ${end}` : offer?.kind === "discount" ? "Your discount is on" : `You're moving to ${offer?.kind === "downgrade" ? offer.plan : "a smaller plan"}`;
    description = undefined;
    const text =
      step === "undone"
        ? `Nothing changes. ${plan.name} renews on ${end} as before.`
        : offer?.kind === "pause"
          ? `No charges from ${end} until ${cancelDate(addMonths(periodEnd, pause), locale)}, when ${plan.name} resumes. Resume earlier from Billing.`
          : offer?.kind === "discount"
            ? `${offer.percentOff}% off ${offer.charges === 1 ? "the next charge" : `the next ${offer.charges} charges`}, starting ${end}. Thanks for staying.`
            : `The switch happens on ${end}. Until then everything in ${plan.name} keeps working.`;
    content = (
      <div className="flex items-start gap-3">
        <span className="grid size-9 flex-none place-items-center rounded-full bg-emerald-500/12 text-emerald-700 motion-safe:animate-[su-pop_var(--su-dur-slow)_var(--su-ease-out)_both] dark:text-emerald-300">
          {icon(step !== "undone" && offer?.kind === "pause" ? PAUSE : CHECK)}
        </span>
        <p className="pt-1.5 leading-relaxed">{text}</p>
      </div>
    );
    footer = (
      <Button data-step-focus onClick={close}>
        Done
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())} size="md" sheet title={title} description={description} footer={footer}>
      <div ref={body} className="pb-2">
        {progress}
        <p aria-live="polite" className="sr-only">
          {at >= 0 ? `Step ${at + 1} of ${steps.length}: ${title}` : title}
        </p>
        {content}
      </div>
    </Dialog>
  );
}

export default CancelFlow;

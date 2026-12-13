"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { CancelFlow, addMonths, cancelDate, type CancelOffer } from "@/components/ui/some-uiux/cancel-flow/cancel-flow";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Cancel flow";

const PERIOD_END = "2027-01-01T00:00:00Z";
const PLAN = { name: "Team", amount: 32000, interval: "month" as const };

const OFFERS: Record<string, CancelOffer> = {
  too_expensive: { kind: "discount", percentOff: 50, charges: 3 },
  unused: { kind: "pause", months: [1, 2, 3] },
  too_complex: { kind: "pause", months: [1, 2, 3], description: "Take a breather and come back when you have time to set it up. Nothing is charged while paused, and we'll book a free setup call for when you return." },
  missing_features: { kind: "downgrade", plan: "Starter", amount: 4900, keeps: ["1 seat with 500K tokens a month", "Your agents, prompts and run history", "Every model up to 200K context"] },
};

type Status = { kind: "active" } | { kind: "canceling" } | { kind: "paused"; until: string } | { kind: "discount"; percent: number } | { kind: "downgrading"; plan: string } | { kind: "ended" };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function CancelFlowExample() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "active" });
  const [result, setResult] = useState<"ok" | "error">("ok");
  const [payment, setPayment] = useState<"current" | "past_due">("current");
  const end = cancelDate(PERIOD_END);
  const pastDue = payment === "past_due";

  const line =
    status.kind === "canceling"
      ? `Ends on ${end}. Everything works until then.`
      : status.kind === "paused"
        ? `Pauses on ${end}, back on ${cancelDate(status.until)}.`
        : status.kind === "discount"
          ? `${status.percent}% off the next 3 charges, from ${end}.`
          : status.kind === "downgrading"
            ? `Moves to ${status.plan} on ${end}.`
            : status.kind === "ended"
              ? "Ended today. The workspace is on the free plan."
              : pastDue
                ? "The last payment failed. We'll retry the card on Dec 15."
                : `Renews on ${end}.`;

  return (
    <>
      <div className="mx-auto w-full max-w-xl px-1 py-6 sm:px-0">
        <section aria-labelledby="cf-plan" className="rounded-2xl border bg-card p-4 text-card-foreground sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="cf-plan" className="text-[15px] font-semibold">
                  Team plan
                </h2>
                {status.kind === "active" && pastDue ? (
                  <Badge tone="danger" size="sm">Past due</Badge>
                ) : status.kind === "active" ? (
                  <Badge tone="success" size="sm">Active</Badge>
                ) : status.kind === "ended" ? (
                  <Badge tone="neutral" size="sm">Ended</Badge>
                ) : status.kind === "discount" ? (
                  <Badge tone="success" size="sm">Discount on</Badge>
                ) : (
                  <Badge tone="warning" size="sm">{status.kind === "paused" ? "Pausing" : status.kind === "downgrading" ? "Downgrading" : "Canceling"}</Badge>
                )}
              </div>
              <p className="mt-1 text-[13px] text-muted-foreground tabular-nums">8 seats · $320 a month</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">{line}</p>
            </div>
            {status.kind === "active" ? (
              <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
                Cancel plan
              </Button>
            ) : status.kind !== "ended" ? (
              <Button variant="secondary" size="sm" onClick={() => setStatus({ kind: "active" })}>
                {status.kind === "canceling" ? "Resume" : "Undo change"}
              </Button>
            ) : null}
          </div>
        </section>
      </div>

      <CancelFlow
        open={open}
        onOpenChange={setOpen}
        plan={PLAN}
        periodEnd={PERIOD_END}
        pastDue={pastDue}
        offers={OFFERS}
        losses={[
          { label: "8 seats drop to 1", detail: "Seven people lose access; their agents stop and their drafts stay." },
          { label: "5 scheduled agents stop running", detail: "Ticket triage, Daily digest and 3 more. You can run them by hand." },
          { label: "Pooled tokens drop from 40M to 500K a month" },
          { label: "Run history shortens from 90 days to 7", detail: "Older runs are hidden, not deleted; they come back if you return." },
        ]}
        onAcceptOffer={async (offer, d) => {
          await wait(800);
          if (result === "error") return { ok: false, error: "Couldn't apply the offer. Nothing changed; try again." };
          if (offer.kind === "pause") setStatus({ kind: "paused", until: addMonths(PERIOD_END, d.months ?? 1) });
          if (offer.kind === "discount") setStatus({ kind: "discount", percent: offer.percentOff });
          if (offer.kind === "downgrade") setStatus({ kind: "downgrading", plan: offer.plan });
          return { ok: true };
        }}
        onCancel={async (d) => {
          await wait(900);
          if (result === "error") return { ok: false, error: "The billing service didn't answer. Your plan is unchanged; try again." };
          setStatus(d.immediately ? { kind: "ended" } : { kind: "canceling" });
          return { ok: true };
        }}
        onUndo={async () => {
          await wait(500);
          setStatus({ kind: "active" });
          return { ok: true };
        }}
      />

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Result">
            <SegmentedControl
              size="sm"
              aria-label="Result of every step"
              value={result}
              onValueChange={(v) => setResult(v as "ok" | "error")}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "error", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Payment">
            <SegmentedControl
              size="sm"
              aria-label="Payment state"
              value={payment}
              onValueChange={(v) => setPayment(v as "current" | "past_due")}
              options={[
                { value: "current", label: "Current" },
                { value: "past_due", label: "Past due" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Plan">
            <Button size="sm" variant="secondary" disabled={status.kind === "active"} onClick={() => setStatus({ kind: "active" })}>
              Reset
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

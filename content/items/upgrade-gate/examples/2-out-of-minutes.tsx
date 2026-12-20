"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { UpgradeGate, type GatePlan, type GateRow } from "@/components/ui/some-uiux/upgrade-gate/upgrade-gate";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Out of minutes";

const LIMIT = { starter: 120, studio: 1200 };
const STUDIO: GatePlan = { name: "Studio", price: { month: 1900, year: 18000 } };
const ROWS: GateRow[] = [
  { label: "Minutes each month", current: "120 min", next: "1,200 min", highlight: true },
  { label: "Longest file", current: "1 hour", next: "6 hours" },
  { label: "Subtitle export", current: false, next: true },
];
const FILE = { name: "harbour-walk-ep14.wav", minutes: 47 };

/** A transcription tool on its Starter allowance: the next file does not fit, so Transcribe opens the gate on the limit. */
export default function UpgradeGateOutOfMinutes() {
  const [plan, setPlan] = useState<keyof typeof LIMIT>("starter");
  const [result, setResult] = useState<"ok" | "error">("ok");
  const [open, setOpen] = useState(false);
  const [job, setJob] = useState<"idle" | "running" | "done">("idle");
  const used = 120;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const transcribeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const transcribe = () => {
    if (plan === "starter") return setOpen(true);
    setJob("running");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setJob("done"), 1200);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-md px-1 py-8 sm:px-0">
        <section aria-labelledby="ug-tx" className="rounded-2xl border bg-card p-4 text-card-foreground sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="ug-tx" className="text-[15px] font-semibold">
                New transcript
              </h2>
              <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{`${FILE.name} · ${FILE.minutes} min`}</p>
            </div>
            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground">{plan === "starter" ? "Starter" : "Studio"}</span>
          </div>
          <p className="mt-4 text-[12.5px] text-muted-foreground tabular-nums" aria-live="polite">
            {job === "running" ? "Transcribing…" : job === "done" ? "Transcript ready: 47 min, 2 speakers." : `${used.toLocaleString("en-US")} of ${LIMIT[plan].toLocaleString("en-US")} minutes used this month`}
          </p>
          <Button ref={transcribeRef} className="mt-3 w-full" loading={job === "running"} onClick={transcribe}>
            {job === "done" ? "Transcribe again" : "Transcribe"}
          </Button>
        </section>
      </div>

      <UpgradeGate
        open={open}
        onOpenChange={setOpen}
        feature={{ name: "the extra minutes" }}
        current={{ name: "Starter" }}
        next={STUDIO}
        rows={ROWS}
        usage={{ used, limit: LIMIT.starter, unit: "transcription minutes", resetsOn: "on the 1st", nextLimit: LIMIT.studio }}
        paymentNote="Billed today to the card on file. Minutes you already used carry over to the new limit."
        onUpgrade={async () => {
          await new Promise((r) => setTimeout(r, 900));
          if (result === "error") return { ok: false, error: "The card on file has expired. Nothing changed; update it in Billing and try again." };
          setPlan("studio");
          return { ok: true };
        }}
        onContinue={transcribe}
      />

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Result">
            <SegmentedControl
              size="sm"
              aria-label="Upgrade result"
              value={result}
              onValueChange={(v) => setResult(v as "ok" | "error")}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "error", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Plan">
            <Button
              size="sm"
              variant="secondary"
              disabled={plan === "starter"}
              onClick={() => {
                setPlan("starter");
                setJob("idle");
                // This button turns off on Starter: focus goes to Transcribe, which now opens the gate.
                requestAnimationFrame(() => transcribeRef.current?.focus());
              }}
            >
              Back to Starter
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

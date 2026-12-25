"use client";

import { useState } from "react";
import { DeliveryTracker, SAMPLE_TIMELINE } from "@/components/ui/some-uiux/delivery-tracker/delivery-tracker";
import { SAMPLE_COURIER, SAMPLE_ORDER, SAMPLE_QUICK_REPLIES, SAMPLE_ROUTE, SAMPLE_STAGES } from "@/components/ui/some-uiux/delivery-tracker/delivery-tracker-data";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Delivery Tracker";

export default function DeliveryTrackerExample() {
  const [step, setStep] = useState(3);
  const last = SAMPLE_TIMELINE.length - 1;
  return (
    <>
      <DeliveryTracker
        className="mx-auto"
        status={SAMPLE_TIMELINE[step]}
        stages={SAMPLE_STAGES}
        order={SAMPLE_ORDER}
        courier={SAMPLE_COURIER}
        route={SAMPLE_ROUTE}
        quickReplies={SAMPLE_QUICK_REPLIES}
        onMessage={(_, signal) => new Promise((resolve, reject) => {
          const t = setTimeout(() => resolve("Got it, see you in a few minutes."), 1400);
          signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
        })}
        onCall={(signal) => new Promise((resolve, reject) => {
          const t = setTimeout(resolve, 1200);
          signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
        })}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Webhook">
            <Button size="sm" variant="secondary" aria-disabled={step === last || undefined} onClick={() => setStep((s) => Math.min(last, s + 1))}>
              Next update
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setStep(0)}>
              Start over
            </Button>
          </PanelRow>
          <PanelRow label="Snapshot">
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {step + 1} of {last + 1}
            </span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

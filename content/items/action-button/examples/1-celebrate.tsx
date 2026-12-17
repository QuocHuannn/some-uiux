"use client";

import { useState } from "react";
import { Award } from "lucide-react";
import { ActionButton } from "@/components/ui/some-uiux/action-button/action-button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Celebrate";
export const flush = true;

export default function CelebrateExample() {
  const [outcome, setOutcome] = useState<"ok" | "fail">("ok");
  return (
    <>
      <div className="grid place-items-center px-4 py-16 sm:py-24">
        <section aria-labelledby="ab-course" className="w-full max-w-xs rounded-xl border border-border bg-card p-4 text-center shadow-xs sm:p-5">
          <h3 id="ab-course" className="text-sm font-medium">
            Watercolour basics
          </h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">All 9 lessons and the final sketch are done</p>
          <div className="mt-4 flex justify-center">
            <ActionButton
              icon={<Award />}
              workingLabel="Issuing"
              doneLabel="Certificate issued"
              failedLabel="Not issued, try again"
              doneFor={2600}
              celebrate
              onAction={() =>
                new Promise<boolean>((resolve) => {
                  window.setTimeout(() => resolve(outcome === "ok"), 1000);
                })
              }
            >
              Claim certificate
            </ActionButton>
          </div>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Outcome">
            <SegmentedControl
              aria-label="Outcome"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as "ok" | "fail")}
              options={[
                { value: "ok", label: "Issued" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

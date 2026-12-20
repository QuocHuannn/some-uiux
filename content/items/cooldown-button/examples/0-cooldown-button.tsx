"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { CooldownButton, clearCooldown } from "@/components/ui/some-uiux/cooldown-button/cooldown-button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Cooldown Button";
export const flush = true;

const SEND = [
  { value: "ok", label: "Sends" },
  { value: "fail", label: "Fails" },
];

/** A sign-in code step. Short waits so the steps are quick to try; reload the page mid-wait and it keeps counting. */
export default function CooldownButtonExample() {
  const [result, setResult] = useState("ok");
  const [round, setRound] = useState(0);
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-3 px-4 py-10">
      <div className="grid gap-1">
        <p className="font-medium">Check your phone</p>
        <p className="text-[13px] text-muted-foreground">We sent a 6-digit code to the number ending in 47.</p>
      </div>
      <CooldownButton
        key={round}
        cooldownKey="docs-resend-code"
        cooldowns={[5, 10, 20]}
        maxAttempts={4}
        onAction={() => {
          const { promise, resolve, reject } = Promise.withResolvers<void>();
          window.setTimeout(() => (result === "fail" ? reject(new Error("The text service is busy. Try again in a moment.")) : resolve()), 700);
          return promise;
        }}
      >
        Resend code
      </CooldownButton>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Send">
            <SegmentedControl aria-label="Send result" size="sm" options={SEND} value={result} onValueChange={setResult} />
          </PanelRow>
          <PanelRow label="Session">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                clearCooldown("docs-resend-code");
                setRound((r) => r + 1);
              }}
            >
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

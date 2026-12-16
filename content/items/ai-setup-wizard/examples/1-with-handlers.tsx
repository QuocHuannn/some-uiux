"use client";

import { useRef, useState } from "react";
import { AiSetupWizard, type WizardConfig, type WizardSource } from "@/components/ui/some-uiux/ai-setup-wizard/ai-setup-wizard";
import { SAMPLE_SOURCES, sampleAnswer } from "@/components/ui/some-uiux/ai-setup-wizard/ai-setup-wizard-data";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "With handlers";

function pause(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timer = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    reject(signal.reason);
  });
  return promise;
}

/** Shared drive fails on its first attempt, to show the row's error and Retry. */
const failedOnce = new Set<string>();
async function connect(source: WizardSource, { report, signal }: { report: (p: number) => void; signal: AbortSignal }) {
  await pause(500, signal);
  for (let i = 1; i <= 10; i++) {
    report(i / 10);
    if (source.id === "drive" && i === 4 && !failedOnce.has(source.id)) {
      failedOnce.add(source.id);
      throw new Error("Access was revoked halfway. Reconnect to continue.");
    }
    await pause(120, signal);
  }
}

export default function WithHandlersExample() {
  const [failLive, setFailLive] = useState(false);
  const [step, setStep] = useState(0);
  const [config, setConfig] = useState<WizardConfig | null>(null);
  const failRef = useRef(false);
  const setFail = (on: boolean) => {
    failRef.current = on;
    setFailLive(on);
  };
  return (
    <div className="mx-auto w-full max-w-[600px] space-y-3">
      <AiSetupWizard
        onConnect={connect}
        onAsk={async (question, { config: cfg, signal }) => {
          await pause(700, signal);
          return sampleAnswer(question, cfg.sources, SAMPLE_SOURCES);
        }}
        onGoLive={async (_, { signal }) => {
          await pause(900, signal);
          if (failRef.current) throw new Error("Billing needs a seat for every agent first.");
        }}
        onStepChange={setStep}
        onConfigChange={setConfig}
      />
      <p className="text-center text-[12.5px] text-muted-foreground" aria-live="polite">
        Step {step + 1}. {config ? `${config.sources.length} sources, ${config.modelId}, ${config.tone}` : "No changes yet"}.
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Turning on">
            <Switch checked={failLive} onCheckedChange={setFail} label="Fail the request" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

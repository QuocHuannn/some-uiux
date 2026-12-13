"use client";

import { useState } from "react";
import { SetupWizard, type WizardStep } from "@/components/ui/some-uiux/blocks/setup/setup-wizard";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Setup Wizard";

export interface WizardData {
  key: string;
  model: string;
  email: string;
}

export function useSteps(): { steps: WizardStep[]; data: WizardData } {
  const [data, setData] = useState<WizardData>({ key: "", model: "balanced", email: "" });
  const set = (p: Partial<WizardData>) => setData((d) => ({ ...d, ...p }));
  const steps: WizardStep[] = [
    {
      id: "key",
      title: "Add your API key",
      description: "Paste the key from Settings, API keys. It stays in this browser until you finish.",
      validate: () => (data.key.trim().startsWith("su_") ? null : "Keys start with su_."),
      children: (
        <Field label="API key" id="wz-key" hint="Example: su_demo12345678">
          <Input id="wz-key" value={data.key} onChange={(e) => set({ key: e.target.value })} placeholder="su_..." />
        </Field>
      ),
    },
    {
      id: "model",
      title: "Pick a model",
      description: "You can change this per agent later.",
      children: (
        <RadioGroup
          aria-label="Model"
          value={data.model}
          onValueChange={(v) => set({ model: v })}
          options={[
            { value: "fast", label: "Fast", description: "Lowest cost, short tasks" },
            { value: "balanced", label: "Balanced", description: "The default for most agents" },
            { value: "deep", label: "Deep", description: "Long, careful runs" },
          ]}
        />
      ),
    },
    {
      id: "alerts",
      title: "Failure alerts",
      optional: true,
      description: "Get an email when a run fails. Skip it and check the dashboard instead.",
      children: (
        <Field label="Email" id="wz-email">
          <Input id="wz-email" type="email" value={data.email} onChange={(e) => set({ email: e.target.value })} placeholder="you@company.com" />
        </Field>
      ),
    },
    {
      id: "test",
      title: "Run a test",
      description: "Send one sample task to make sure the key works.",
      children: <p className="text-[13.5px] text-muted-foreground">A sample task, &ldquo;Summarise this page&rdquo;, runs on the {data.model} model.</p>,
    },
  ];
  return { steps, data };
}

export default function SetupWizardExample() {
  const { steps, data } = useSteps();
  const [current, setCurrent] = useState(0);
  const [done, setDone] = useState(false);
  const [withReview, setWithReview] = useState(true);
  return (
    <>
      <SetupWizard
        key={String(done)}
        steps={steps}
        current={current}
        onCurrentChange={setCurrent}
        review={withReview ? {
          title: "Review",
          description: "Check the details, then finish.",
          children: (
            <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1.5 text-[13.5px]">
              <dt className="text-muted-foreground">API key</dt>
              <dd>{data.key || "Not set"}</dd>
              <dt className="text-muted-foreground">Model</dt>
              <dd className="capitalize">{data.model}</dd>
              <dt className="text-muted-foreground">Alerts</dt>
              <dd>{data.email || "Off"}</dd>
            </dl>
          ),
        } : undefined}
        success={{ title: "You're set up", description: "Your first agent can run now." }}
        onFinish={() => setDone(true)}
      />
      <ExamplePanel>
        <div className="flex items-center justify-between">
          <Button size="sm" variant="secondary" className={withReview ? PRESSED : UNPRESSED} aria-pressed={withReview} icon={withReview ? <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" /></svg> : undefined} onClick={() => (setWithReview((r) => !r), setCurrent((c) => Math.min(c, steps.length - 1)))}>
            Review step
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setCurrent(0);
              setDone(false);
            }}
          >
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

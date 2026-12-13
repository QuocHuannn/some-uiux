"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { Stepper, type Step } from "@/components/ui/some-uiux/stepper";

export const title = "Stepper";
export const flush = true;

const SETUP: Step[] = [
  { id: "connect", title: "Connect", description: "Forge and Huddle" },
  { id: "configure", title: "Configure", description: "Model and budget" },
  { id: "review", title: "Review", optional: true },
  { id: "launch", title: "Launch" },
];

const PIPELINE: Step[] = [
  { id: "build", title: "Build", description: "2m 14s" },
  { id: "tests", title: "Tests", description: "3 of 41 failed", status: "error" },
  { id: "deploy", title: "Deploy preview" },
  { id: "promote", title: "Promote" },
];

const WIZARD: Step[] = [
  { id: "agent", title: "Agent", description: "Name and model" },
  { id: "limits", title: "Limits", description: "Budget and approvals" },
  { id: "review", title: "Review" },
];

export default function StepperExample() {
  const [setup, setSetup] = useState(1);
  const [step, setStep] = useState(0);
  const last = step >= WIZARD.length - 1;

  return (
    <div className="flex flex-col gap-10 px-4 py-8">
      <Stepper steps={SETUP} current={setup} onStepClick={setSetup} aria-label="Workspace setup" />
      <div className="grid gap-8 sm:grid-cols-[220px_minmax(0,1fr)]">
        <Stepper steps={PIPELINE} current={2} orientation="vertical" size="sm" aria-label="Deploy pipeline" />
        <div className="flex min-h-[320px] flex-col">
          <Stepper steps={WIZARD} current={step} onStepClick={setStep} aria-label="New agent" />
          <div className="mt-6 flex-1">
            {step === 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" id="stepper-name" required>
                  <Input id="stepper-name" placeholder="Pricing researcher" />
                </Field>
                <Field label="Model" id="stepper-model">
                  <Select id="stepper-model" defaultValue="Atlas 5" options={["Atlas 5", "Atlas Max 5", "Atlas Mini 5", "Nova 5"]} />
                </Field>
              </div>
            )}
            {step === 1 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Budget per run" id="stepper-budget" hint="Stops the run when spent.">
                  <Input id="stepper-budget" prefix="$" defaultValue="5.00" />
                </Field>
                <Field label="Approvals" id="stepper-approvals">
                  <Select id="stepper-approvals" defaultValue="Ask before writes" options={["Ask before writes", "Ask for every tool", "Never ask"]} />
                </Field>
              </div>
            )}
            {step === 2 && <p className="text-[13.5px] text-muted-foreground">Pricing researcher on Atlas 5, $5.00 per run, asks before writes.</p>}
          </div>
          <div className="flex items-center justify-between border-t pt-4">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
            <Button onClick={() => setStep((s) => (last ? 0 : s + 1))}>{last ? "Create agent" : "Continue"}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

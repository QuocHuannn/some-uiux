"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { WaveReveal } from "@/components/ui/some-uiux/wave-reveal/wave-reveal";

export const title = "Steps";
export const flush = true;

const STEPS = [
  { title: "Pick a reading time", body: "Most people choose the evening. You can change it any day.", action: "Evenings suit me" },
  { title: "How long per sitting?", body: "Twenty minutes is enough to finish a short chapter.", action: "Twenty minutes" },
  { title: "You are set", body: "Your first reminder arrives tonight at eight.", action: "Start again" },
];

export default function WaveRevealStepsExample() {
  const [step, setStep] = useState(0);
  const s = STEPS[step]!;
  const lastStep = step === STEPS.length - 1;

  return (
    <div className="flex min-h-[20rem] items-center justify-center px-4 py-10">
      <WaveReveal view={String(step)} front="sweep" duration={1200} holdSize className="w-full max-w-[340px] rounded-2xl border bg-card">
        <div className="flex flex-col gap-4 p-6">
          <p className="text-[12px] font-medium text-muted-foreground tabular-nums">
            Step {step + 1} of {STEPS.length}
          </p>
          <div className="flex flex-col gap-1.5">
            <p className="text-[18px] font-semibold tracking-tight">{s.title}</p>
            <p className="text-[14px] text-muted-foreground">{s.body}</p>
          </div>
          <Button data-autofocus variant={lastStep ? "secondary" : "primary"} onClick={() => setStep(lastStep ? 0 : step + 1)}>
            {s.action}
          </Button>
        </div>
      </WaveReveal>
    </div>
  );
}

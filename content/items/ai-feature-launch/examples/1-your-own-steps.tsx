"use client";

import { useState } from "react";
import { BellRing, Clock3, FileAudio, ListTree, Mic, Users } from "lucide-react";
import { AiFeatureLaunch, type LaunchStep } from "@/components/ui/some-uiux/ai-feature-launch/ai-feature-launch";

export const title = "Your own steps";

/** A recording that fills over the loop: the preview is a pure function of time. */
function RecordingDemo(time: number, duration: number) {
  const p = Math.min(1, time / (duration * 0.8));
  const minutes = Math.floor(p * 42);
  return (
    <div className="mx-auto flex h-full max-w-[360px] flex-col justify-center gap-3 rounded-[10px] bg-card p-4 shadow-[0_0_0_1px_var(--border)]">
      <div className="flex items-center gap-2 text-[12.5px]">
        <Mic className="size-3.5 text-primary" aria-hidden="true" />
        <span className="font-medium">Weekly planning</span>
        <span className="ml-auto tabular-nums text-muted-foreground">{minutes}:00 / 42:00</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full origin-left rounded-full bg-primary" style={{ transform: `scaleX(${p})` }} />
      </div>
      <p className="text-[12px] text-muted-foreground">{p < 1 ? "Listening and taking notes" : "Recap ready: 4 decisions, 6 follow-ups"}</p>
    </div>
  );
}

function RecapDemo() {
  return (
    <div className="mx-auto h-full max-w-[360px] space-y-1.5 rounded-[10px] bg-card p-4 text-[12.5px] shadow-[0_0_0_1px_var(--border)]">
      <p className="font-medium">Recap, weekly planning</p>
      <p className="truncate text-muted-foreground">Ship the export fix before Thursday.</p>
      <p className="truncate text-muted-foreground">Joan owns the onboarding survey.</p>
      <p className="truncate text-muted-foreground">Revisit pricing tiers next sprint.</p>
    </div>
  );
}

const STEPS: LaunchStep[] = [
  {
    id: "record",
    title: "Meetings take their own notes",
    description: "Start a call and a recap is waiting in the channel when it ends.",
    benefits: [
      { icon: <FileAudio />, label: "Works with recorded and live calls" },
      { icon: <Users />, label: "Knows who said what" },
      { icon: <Clock3 />, label: "Recaps a long call in seconds" },
    ],
    demo: RecordingDemo,
    posterTime: 6000,
  },
  {
    id: "recap",
    title: "Decisions, owners and follow-ups",
    description: "Each recap leads with what was decided and who owns the next step.",
    benefits: [
      { icon: <ListTree />, label: "Groups notes by topic" },
      { icon: <BellRing />, label: "Reminds owners before a due date" },
    ],
    demo: <RecapDemo />,
  },
];

export default function YourOwnStepsExample() {
  const [step, setStep] = useState(0);
  return (
    <div className="mx-auto w-full max-w-[520px] space-y-3">
      <AiFeatureLaunch steps={STEPS} step={step} onStepChange={setStep} autoPlay={false} stepDuration={7000} workspaceName="Juniper" memberCount={1} badge="Beta" model={null} labels={{ try: "Record a meeting" }} />
      <p className="text-center text-[12.5px] text-muted-foreground" aria-live="polite">
        Showing step {step + 1} of {STEPS.length}
      </p>
    </div>
  );
}

"use client";

import { useState } from "react";
import { OnboardingChecklist } from "@/components/ui/some-uiux/blocks/onboarding/onboarding-checklist";

export const title = "Completed";
export const flush = true;

const STEPS = ["Create your workspace", "Connect your first agent", "Invite a teammate", "Set a monthly budget", "Review your first run"].map((t, i) => ({ id: `s${i}`, title: t, done: true }));

export default function CompletedExample() {
  const [dismissed, setDismissed] = useState(false);
  return (
    <div className="flex justify-center px-4 py-4">
      <OnboardingChecklist className="w-[384px] max-w-full" steps={STEPS} dismissed={dismissed} onDismiss={() => setDismissed(true)} />
    </div>
  );
}

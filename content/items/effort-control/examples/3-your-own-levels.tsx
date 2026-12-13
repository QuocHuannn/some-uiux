"use client";

import { EffortControl } from "@/components/ui/some-uiux/effort-control/effort-control";
import type { EffortLevel } from "@/components/ui/some-uiux/effort-control/effort-control-utils";

export const title = "Your own levels";

const LEVELS: EffortLevel[] = [
  { id: "skim", label: "Skim", description: "Answers from the question alone.", time: "about 3s", multiplier: 1 },
  { id: "read", label: "Read", description: "Looks through the workspace notes first.", time: "about 10s", multiplier: 1.5 },
  { id: "study", label: "Study", description: "Reads every linked doc and cites them.", time: "about 30s", multiplier: 3 },
];

export default function EffortControlLevelsExample() {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <EffortControl label="Research depth" levels={LEVELS} defaultValue="read" baseCredits={60} hint="Most workspace questions need Read." />
    </div>
  );
}

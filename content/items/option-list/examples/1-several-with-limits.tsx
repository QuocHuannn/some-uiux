"use client";

import { useState } from "react";
import { OptionList, type AnswerOption } from "@/components/ui/some-uiux/option-list/option-list";

export const title = "Several, with limits";

const CHECKS: AnswerOption[] = [
  { id: "unit", label: "Unit tests", description: "About 2 minutes" },
  { id: "types", label: "Type check", description: "About 40 seconds" },
  { id: "e2e", label: "End-to-end tests", description: "About 9 minutes on four machines" },
  { id: "a11y", label: "Accessibility scan", description: "Every page in the sitemap" },
  { id: "bundle", label: "Bundle size report", description: "Compared with main" },
];

export default function SeveralWithLimitsExample() {
  const [value, setValue] = useState<string[]>(["unit", "types"]);
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
      <p className="text-[13.5px] leading-relaxed text-foreground/90">The queue is busy, so I can run three checks before the merge. Which ones matter most?</p>
      <OptionList
        title="Checks to run"
        description="Pick two or three."
        selectionMode="multiple"
        minSelections={2}
        maxSelections={3}
        options={CHECKS}
        value={value}
        onValueChange={setValue}
        submitLabel="Run checks"
        submittedLabel="Running"
      />
    </div>
  );
}

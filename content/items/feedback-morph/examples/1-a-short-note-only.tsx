"use client";

import { FeedbackMorph } from "@/components/ui/some-uiux/feedback-morph/feedback-morph";

export const title = "A short note only";

export default function ShortNoteExample() {
  return (
    <div className="flex min-h-[300px] w-full flex-col items-start gap-3 px-4 py-6 sm:px-8">
      <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Guides / Budgets per agent</p>
      <p className="max-w-prose text-[13.5px] leading-relaxed text-foreground/85">A budget caps what one agent may spend in a period. When it reaches 80% you get a notice, and at 100% its next run waits for approval.</p>
      <FeedbackMorph
        label="Suggest an edit"
        sentLabel="Sent"
        placeholder="What is wrong or missing on this page?"
        moods={false}
        onSubmit={() => new Promise<void>((resolve) => setTimeout(resolve, 900))}
      />
    </div>
  );
}

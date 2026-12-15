"use client";

import { useEffect, useState } from "react";
import { ExpandableCard } from "@/components/ui/some-uiux/expandable-card/expandable-card";

export const title = "Live summary and edge cases";

const STEPS = ["Queued, waiting for a runner", "Running, step 1 of 4: fetch sources", "Running, step 2 of 4: summarise", "Running, step 3 of 4: check citations", "Running, step 4 of 4: write report", "Done in 2m 14s, 3 files changed"];

export default function RunLogExample() {
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (step >= STEPS.length - 1) return;
    const t = window.setTimeout(() => setStep((s) => s + 1), 1800);
    return () => window.clearTimeout(t);
  }, [step]);
  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3 px-4 py-8 sm:px-6">
      <ExpandableCard title="Weekly research digest" description={STEPS[step]} expanded={open} onExpandedChange={setOpen}>
        <ol className="grid gap-1.5 font-mono text-[12.5px]">
          {STEPS.slice(0, step + 1).map((s, i) => (
            <li key={s} className={i === step ? "text-foreground" : undefined}>
              {s}
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => setStep(0)}
          className="mt-3 rounded-[5px] px-0.5 text-[12.5px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          Run again
        </button>
      </ExpandableCard>
      <ExpandableCard title="Invoice INV-20481 for the analytics workspace in the Frankfurt region, paid by card ending 4242" description="Paid on December 2, $1,284.60 including tax">
        <p>Long titles wrap inside the header; the arrow keeps its size and its place at the end.</p>
      </ExpandableCard>
      <ExpandableCard title="Security contact">
        <p>No summary line: the header keeps its 64px height, so a list of cards stays even.</p>
      </ExpandableCard>
    </div>
  );
}

"use client";

import { useState } from "react";
import { OutcomeButton } from "@/components/ui/some-uiux/outcome-button/outcome-button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Paying for the week";
export const flush = true;

const MEALS = { "3": 28.5, "4": 36, "5": 42.5 } as const;

export default function PayingForTheWeekExample() {
  const [meals, setMeals] = useState<keyof typeof MEALS>("3");
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState<keyof typeof MEALS | null>(null);
  // After the first payment a press only moves the difference.
  const due = MEALS[meals] - (paid ? MEALS[paid] : 0);
  const settled = paid === meals;
  const euros = `€${Math.abs(due || MEALS[meals]).toFixed(2)}`;
  return (
    <div className="mx-auto w-full max-w-sm px-3 py-6 sm:py-10">
      <div className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em]">Dinner box, week of 11 January</h3>
        <p className="mt-1 mb-4 text-[13px] text-muted-foreground">For two people. Comes on Monday between 17:00 and 19:00.</p>
        <SegmentedControl
          aria-label="Dinners a week"
          className="w-full"
          value={meals}
          disabled={paying}
          onValueChange={(v) => setMeals(v as keyof typeof MEALS)}
          options={Object.keys(MEALS).map((v) => ({ value: v, label: `${v} dinners` }))}
        />
        <div className="mt-4">
          {/* A step that takes money keeps its outcome in view. */}
          <OutcomeButton
            open
            size="lg"
            className="w-full aria-disabled:cursor-default aria-disabled:opacity-60"
            wrapperClassName="w-full justify-items-stretch"
            loading={paying}
            aria-disabled={settled || undefined}
            outcome={settled ? `${euros} paid` : due < 0 ? `${euros} back to your card` : `${euros} ${paid ? "more " : ""}from your card`}
            onClick={() => {
              if (settled) return;
              setPaying(true);
              setTimeout(() => {
                setPaying(false);
                setPaid(meals);
              }, 900);
            }}
          >
            {settled ? "Ordered" : paid ? "Change order" : "Order"}
          </OutcomeButton>
        </div>
        <p role="status" className="mt-2.5 min-h-5 text-center text-[12.5px] text-muted-foreground">
          {paid ? `${paid} dinners are on their way. You can change this until Friday.` : "You can skip any week until Friday."}
        </p>
      </div>
    </div>
  );
}

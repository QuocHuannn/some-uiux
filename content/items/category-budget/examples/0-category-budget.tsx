"use client";

import { useState } from "react";
import { CategoryBudget, type BudgetLine } from "@/components/ui/some-uiux/blocks/expense/category-budget";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Category Budget";

const LINES: BudgetLine[] = [
  { category: "travel", spent: 2140, limit: 3000 },
  { category: "meals", spent: 820, limit: 1000 },
  { category: "office", spent: 520, limit: 500 },
  { category: "software", spent: 290, limit: 600 },
  { category: "utilities", spent: 210, limit: 350 },
  { category: "transport", spent: 180, limit: 400 },
];

const HISTORY = {
  travel: [2410, 1980, 2655],
  meals: [910, 870, 1022],
  office: [380, 455, 410],
  software: [258, 231, 246],
  utilities: [330, 342, 338],
  transport: [320, 290, 355],
};

export default function Example() {
  const [lines, setLines] = useState(LINES);
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[860px]">
        <CategoryBudget
          key={run}
          lines={lines}
          day={18}
          days={31}
          periodLabel="December"
          history={HISTORY}
          onLimitChange={(category, { limit, alertAt, rollover }) => setLines((ls) => ls.map((l) => (l.category === category ? { ...l, limit, alertAt, rollover } : l)))}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setLines(LINES);
                setRun((r) => r + 1);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

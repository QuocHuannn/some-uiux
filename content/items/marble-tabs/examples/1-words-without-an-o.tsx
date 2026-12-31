"use client";

import { useState } from "react";
import { MarbleTabs } from "@/components/ui/some-uiux/marble-tabs/marble-tabs";

export const title = "Words without an o";
export const flush = true;

const SPANS = [
  { value: "day", label: "Day", pages: "38", books: "1 book open", bars: [0, 0, 6, 0, 12, 20] },
  { value: "week", label: "Week", pages: "214", books: "2 books open", bars: [22, 41, 18, 0, 55, 40, 38] },
  { value: "month", label: "Month", pages: "902", books: "3 finished", bars: [240, 188, 260, 214] },
  { value: "year", label: "Year", pages: "9,460", books: "31 finished", bars: [640, 710, 820, 560, 905, 1010, 1180, 990, 760, 880, 103, 902] },
];

export default function WordsWithoutAnO() {
  const [span, setSpan] = useState("week");
  return (
    <div className="mx-auto w-full max-w-md px-4 py-8">
      <MarbleTabs
        label="Pages read, by"
        value={span}
        onValueChange={setSpan}
        textSize={[24, 40]}
        marble="var(--chart-1)"
        tabs={SPANS.map((s) => {
          const top = Math.max(...s.bars);
          return {
            value: s.value,
            label: s.label,
            content: (
              <div className="rounded-2xl border bg-card p-5">
                <p className="flex items-baseline gap-2">
                  <span className="text-[34px] leading-none font-semibold tracking-[-0.03em] tabular-nums">{s.pages}</span>
                  <span className="text-[14px] text-muted-foreground">pages, {s.books}</span>
                </p>
                <div aria-hidden="true" className="mt-5 flex h-20 items-end gap-1.5">
                  {s.bars.map((b, i) => (
                    <span key={i} className="flex-1 rounded-[4px] bg-chart-1/85" style={{ height: `${Math.max(4, (b / top) * 100)}%`, opacity: b ? 1 : 0.25 }} />
                  ))}
                </div>
              </div>
            ),
          };
        })}
      />
    </div>
  );
}

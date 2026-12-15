"use client";

import { useState } from "react";
import { WaffleChart } from "@/components/ui/some-uiux/waffle-chart/waffle-chart";

export const title = "Pinned category";

const DATA = [
  { key: "passed", label: "Passed", value: 1843 },
  { key: "flaky", label: "Passed on retry", value: 212 },
  { key: "failed", label: "Failed", value: 97, color: "var(--chart-5)" },
  { key: "skipped", label: "Skipped", value: 64 },
];
const total = DATA.reduce((s, d) => s + d.value, 0);

/** activeKey is controlled: the legend pins a category and the caption follows it. A 20 × 5 grid with one decimal. */
export default function PinnedCategoryExample() {
  const [pinned, setPinned] = useState<string | null>("failed");
  const item = DATA.find((d) => d.key === pinned);
  return (
    <div className="mx-auto grid w-full max-w-[880px] gap-3">
      <p className="m-0 text-[13px] text-muted-foreground" aria-live="polite">
        {item ? `${item.label}: ${item.value.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} test runs` : `${total.toLocaleString("en-US")} test runs this week`}
      </p>
      <WaffleChart data={DATA} label="Test runs by result" unit="runs" rows={5} columns={20} decimals={1} activeKey={pinned} onActiveChange={setPinned} />
    </div>
  );
}

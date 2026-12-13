"use client";

import { DescriptionList } from "@/components/ui/some-uiux/description-list/description-list";

export const title = "Compact summary";

export default function CompactSummaryExample() {
  return (
    <div className="mx-auto grid w-full max-w-[620px] gap-4 sm:grid-cols-2">
      <DescriptionList
        title="Plan"
        layout="inline"
        variant="card"
        size="sm"
        items={[
          { label: "Plan", value: "Team, 8 seats" },
          { label: "Renews", value: "1 Jan 2027" },
          { label: "Monthly spend", value: "$1,240.00" },
          { label: "Credits left", value: "$312.50" },
        ]}
      />
      <DescriptionList
        title="Usage this month"
        layout="inline"
        variant="plain"
        size="sm"
        items={[
          { label: "Runs", value: "18,204" },
          { label: "Tokens", value: "41.2M" },
          { label: "Median latency", value: "1.8 s" },
          { label: "Failed runs", value: "0.7%" },
          { label: "Budget alert", value: undefined },
        ]}
      />
    </div>
  );
}

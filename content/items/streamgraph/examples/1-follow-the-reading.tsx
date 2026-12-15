"use client";

import { useMemo, useState } from "react";
import { Streamgraph } from "@/components/ui/some-uiux/streamgraph/streamgraph";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { TOPICS, weeksOf } from "./data";

export const title = "Follow the reading";

/** onActiveChange drives a headline: the isolated topic's tickets that week, or the latest total. */
export default function FollowTheReadingExample() {
  const data = useMemo(() => weeksOf(20), []);
  const [hidden, setHidden] = useState<string[]>(["other"]);
  const [at, setAt] = useState<{ index: number | null; key: string | null }>({ index: null, key: null });
  const row = data[at.index ?? data.length - 1]!;
  const topic = TOPICS.find((t) => t.key === at.key);
  const value = topic ? (row.values[topic.key] ?? 0) : TOPICS.filter((t) => !hidden.includes(t.key)).reduce((sum, t) => sum + (row.values[t.key] ?? 0), 0);
  return (
    <div className="grid gap-4">
      <div className="min-w-0">
        <p className="m-0 truncate text-[13px] text-muted-foreground">
          {topic ? topic.label : "All shown topics"}, {row.label.replace("Week", "week")}
        </p>
        <p className="m-0 mt-1 text-[26px] leading-none font-semibold tracking-tight tabular-nums">
          <AnimatedNumber value={value} /> <span className="text-[13px] font-normal tracking-normal text-muted-foreground">tickets</span>
        </p>
      </div>
      <Streamgraph
        data={data}
        series={TOPICS}
        label="Support tickets by topic"
        unit="tickets"
        categoryLabel="Week"
        height={220}
        hiddenSeries={hidden}
        onHiddenSeriesChange={setHidden}
        onActiveChange={(index, key) => setAt({ index, key })}
      />
    </div>
  );
}

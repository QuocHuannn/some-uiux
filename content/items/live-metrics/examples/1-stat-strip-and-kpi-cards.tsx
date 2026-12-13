"use client";

import { useEffect, useState } from "react";
import { KpiCard, StatStrip } from "@/components/ui/some-uiux/live-metrics/stat-strip";

export const title = "Stat strip and KPI cards";

const Bolt = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden="true">
    <path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />
  </svg>
);
const Coin = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <ellipse cx="8" cy="5" rx="5" ry="2.5" />
    <path d="M3 5v6c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V5" />
  </svg>
);

const RUNS = [410, 432, 418, 455, 470, 462, 498, 512, 506, 540];
const SPEND = [118, 124, 121, 130, 127, 138, 134, 141, 139, 146];

export default function Example() {
  // A live feed: every 2.4 seconds the runs tick on and the quota fills a little.
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setN((v) => (v + 1) % 20), 2400);
    return () => window.clearInterval(t);
  }, []);
  const runs = [...RUNS.slice(1), 520 + ((n * 37) % 60)];
  const used = 0.42 + n * 0.02;
  return (
    <div className="flex flex-col gap-4">
      <StatStrip
        stats={[
          { label: "Runs today", value: (12_480 + n * 23).toLocaleString("en-US"), note: "+8.2% vs yesterday", tone: "positive", spark: runs, sparkLabel: "Runs, last 10 hours", href: "#runs" },
          { label: "Eval pass rate", value: "91.5%", note: "+0.8 pts this week", tone: "positive", href: "#evals" },
          { label: "Monthly token quota", value: `${Math.round(used * 100)}%`, note: `${(used * 40).toFixed(1)}M of 40M tokens`, progress: used },
          { label: "Failed runs", value: String(14 + (n % 3)), note: "+3 since 9:00", tone: "negative", href: "#failed" },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <KpiCard title="Runs per minute" icon={Bolt} value={String(runs[runs.length - 1])} note="+4.1% vs last hour" tone="positive" spark={runs} />
        <KpiCard title="Token spend" icon={Coin} value={`$${SPEND[SPEND.length - 1]}`} note="+3.8% vs last week" tone="negative" spark={SPEND} />
      </div>
    </div>
  );
}

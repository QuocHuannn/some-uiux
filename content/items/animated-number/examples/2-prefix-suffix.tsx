"use client";

import { useEffect, useState } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Select } from "@/components/ui/some-uiux/select";
import { areaPath, linePath, seriesColor, sparkPoints } from "@/components/ui/some-uiux/chart/chart-utils";

export const title = "Live KPI card";
export const flush = true;

const RANGES: Record<string, { runs: number; delta: number; values: number[]; from: string; to: string }> = {
  "7d": { runs: 13926, delta: -0.005, values: [30, 34, 35, 34, 41, 36, 12, 10, 11, 15, 2, 10, 32, 47, 52, 50], from: "5 Nov", to: "12 Nov" },
  "30d": { runs: 61240, delta: 0.042, values: [20, 24, 22, 30, 28, 35, 33, 41, 38, 46, 50, 48, 55, 60, 58, 66], from: "13 Oct", to: "12 Nov" },
};

const SPARK_W = 300;
const SPARK_LINE_H = 52;
const SPARK_H = 74;

/** A sparkline whose area fades out and reaches the axis below the line. */
function FadedSparkline({ values, label }: { values: number[]; label: string }) {
  const pts = sparkPoints(values, SPARK_W, SPARK_LINE_H, 3);
  const last = pts[pts.length - 1];
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} width={SPARK_W} height={SPARK_H} className="block max-w-full flex-none overflow-visible" style={{ color: seriesColor({ key: "", label: "" }, 0) }}>
      <defs>
        <linearGradient id="an-kpi-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity={0.16} />
          <stop offset="1" stopColor="currentColor" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaPath(pts, SPARK_H, true)} fill="url(#an-kpi-fade)" />
      <path d={linePath(pts, true)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      {last && last.y !== null && <circle cx={last.x} cy={last.y} r={2.25} fill="currentColor" />}
    </svg>
  );
}

export default function AnimatedNumberPrefixExample() {
  const [range, setRange] = useState("7d");
  const [bump, setBump] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setBump((b) => b + 1 + Math.round(Math.random() * 6)), 2400);
    return () => clearInterval(id);
  }, []);
  const r = RANGES[range]!;
  const down = r.delta < 0;
  return (
    <div className="mx-auto w-full max-w-[452px] px-4 py-10">
      <div className="rounded-2xl border bg-card p-5 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="grid size-8 flex-none place-items-center rounded-lg bg-muted">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1.75 8h2.5l1.75-4.5 3 9L10.75 8h3.5" />
            </svg>
          </span>
          <div className="min-w-0 flex-1 truncate text-[14px] font-medium">Daily active agent runs</div>
          <svg aria-hidden viewBox="0 0 16 16" className="mr-1.5 size-4 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <circle cx="8" cy="8" r="6" />
            <path d="M8 7.25V11M8 5v.05" />
          </svg>
          <Select size="sm" className="w-[72px] flex-none" aria-label="Range" value={range} onChange={(e) => setRange(e.target.value)} options={["7d", "30d"]} />
          <svg aria-hidden viewBox="0 0 16 16" className="mr-[7px] ml-1.5 size-4 flex-none text-muted-foreground" fill="currentColor">
            <circle cx="3.5" cy="8" r="1.1" />
            <circle cx="8" cy="8" r="1.1" />
            <circle cx="12.5" cy="8" r="1.1" />
          </svg>
        </div>
        <div className="mt-5 flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-[35px] leading-none font-semibold tabular-nums">
              <AnimatedNumber value={r.runs + bump} locale="en-US" />
            </span>
            <span className="text-[13px] text-muted-foreground">runs</span>
          </div>
          <Badge className="-translate-y-0.5 px-3" tone={down ? "danger" : "success"} shape="pill">
            {down ? "↓" : "↑"} {new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 1, signDisplay: "exceptZero" }).format(r.delta)}
          </Badge>
        </div>
        <div className="mt-[45px]">
          <div className="-ml-2">
            <FadedSparkline values={r.values} label="Daily active agent runs" />
          </div>
          <div className="border-t border-foreground/10" />
          <div className="mt-1.5 flex justify-between text-[12.5px] text-muted-foreground">
            <span>{r.from}</span>
            <span>{r.to}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

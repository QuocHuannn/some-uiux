"use client";

import { useState } from "react";
import { RequestLogs, type LogFilter, type LogMode, type TimeRange } from "@/components/ui/some-uiux/blocks/logs/request-logs";
import { HOUR, LOGS, RELEASES } from "../logs-data";

export const title = "Controlled";
export const flush = true;

export default function RequestLogsControlledExample() {
  const [filter, setFilter] = useState<LogFilter>({ status: ["5xx"] });
  const [mode, setMode] = useState<LogMode>("all");
  const [range, setRange] = useState<TimeRange | null>(HOUR);
  const [selected, setSelected] = useState<string | null>(null);

  const fields = Object.entries(filter)
    .filter(([, v]) => v && v.length > 0)
    .map(([k, v]) => `${k} ${v!.join(", ")}`)
    .join(" · ");

  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto max-w-[1100px]">
        <p role="status" className="mb-3 text-[13px] text-muted-foreground">
          Held by your page: {fields || "no filter"} · match {mode} · {range ? "zoomed" : "full range"} · open {selected ?? "none"}
        </p>
        <RequestLogs
          title="Request logs, controlled"
          logs={LOGS}
          releases={RELEASES}
          origin="https://api.example.com"
          range={range}
          onRangeChange={setRange}
          filter={filter}
          onFilterChange={setFilter}
          mode={mode}
          onModeChange={setMode}
          selected={selected}
          onSelect={setSelected}
          tableHeight={280}
        />
      </div>
    </div>
  );
}

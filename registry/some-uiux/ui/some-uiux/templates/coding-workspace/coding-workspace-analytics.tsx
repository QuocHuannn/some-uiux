"use client";

/**
 * Analytics: what got merged per week and in which repository, what each agent cost for what it shipped over the month, and
 * when the agents run (weekday by three-hour slot, for a week, a month or a quarter).
 */
import { useMemo } from "react";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { HeatmapCard, type HeatmapPeriod } from "@/components/ui/some-uiux/heatmap-card/heatmap-card";
import { ACTOR_BY_ID, AGENT_MONTH, HOURS, MERGED_BY_WEEK, REPOS, WEEKDAYS, activityGrid, usd } from "./coding-workspace-data";
import { ActorMark, glyph, ICON, Panel, useWorkspace } from "./coding-workspace-parts";

export function AnalyticsScreen() {
  const { tasks, named } = useWorkspace();
  const periods: HeatmapPeriod[] = useMemo(
    () => [
      { id: "7d", label: "Week", values: activityGrid(7, 7), delta: 0.064, caption: "agent runs this past week" },
      { id: "30d", label: "Month", values: activityGrid(30, 30), delta: 0.183, caption: "agent runs this past month" },
      { id: "90d", label: "Quarter", values: activityGrid(90, 90), delta: 0.412, caption: "agent runs this past quarter" },
    ],
    [],
  );
  // This week's bar includes what was merged here since the page opened.
  const extra = tasks.filter((t) => t.status === "merged" && t.updated === 0);
  const weeks = MERGED_BY_WEEK.map((w, i) =>
    i === MERGED_BY_WEEK.length - 1 ? { ...w, ...Object.fromEntries(REPOS.map((r) => [r.id, w[r.id] + extra.filter((t) => t.repo === r.id).length])) } : w,
  );
  const best = [...AGENT_MONTH].sort((a, b) => a.spend / a.merged - b.spend / b.merged)[0];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Analytics</h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">How the agents and the team spent the last weeks.</p>
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Merged per week" description="Tasks merged, by repository, the last eight weeks.">
          <Chart
            type="bar"
            stacked
            label="Tasks merged per week by repository"
            data={weeks}
            x="week"
            series={REPOS.map((r) => ({ key: r.id, label: r.name.replace("marlow-", ""), color: r.color }))}
            height={220}
            format={(v) => String(Math.round(v))}
          />
        </Panel>
        <Panel title="Agents this month" description={`${ACTOR_BY_ID[best.agent].name} ships the cheapest merged task.`} bodyClassName="px-0 pb-1 pt-2">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b text-left text-[12px] text-muted-foreground">
                <th scope="col" className="px-4 py-2 font-medium">Agent</th>
                <th scope="col" className="px-2 py-2 text-right font-medium">Hours</th>
                <th scope="col" className="px-2 py-2 text-right font-medium">Merged</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Per task</th>
              </tr>
            </thead>
            <tbody>
              {AGENT_MONTH.map((a) => {
                const actor = ACTOR_BY_ID[a.agent];
                return (
                  <tr key={a.agent} className="border-b last:border-0">
                    <th scope="row" className="px-4 py-2.5 text-left font-normal">
                      <span className="flex items-center gap-2">
                        <ActorMark actor={actor} />
                        <span>
                          <span className="block font-medium">{actor.name}</span>
                          <span className="block text-[12px] text-muted-foreground">{usd(a.spend)} spent</span>
                        </span>
                      </span>
                    </th>
                    <td className="px-2 py-2.5 text-right tabular-nums">{a.hours}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{a.merged}</td>
                    <td className="px-4 py-2.5 text-right font-medium tabular-nums">{usd(a.spend / a.merged)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      </div>

      <HeatmapCard
        title="When agents run"
        icon={glyph(ICON.clock)}
        rows={WEEKDAYS}
        columns={HOURS}
        periods={periods}
        defaultPeriod="30d"
        unit="runs"
        columnLabelEvery={2}
        gridLabel={named("Agent runs by weekday and time of day")}
        cellLabel={(row, col, end) => `${row} ${col}${end ? ` to ${end}` : ""}`}
      />
    </div>
  );
}

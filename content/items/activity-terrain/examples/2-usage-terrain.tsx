"use client";

import { useState } from "react";
import { ActivityTerrain, type ActivityTerrainView } from "@/components/ui/some-uiux/activity-terrain/activity-terrain";
import { BarList } from "@/components/ui/some-uiux/bar-list/bar-list";

export const title = "Usage terrain";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Tokens per day for one workspace over 13 weeks, seeded: a weekday rhythm, a batch backfill week and a quiet holiday. */
function tokensPerDay(): number[] {
  let seed = 29;
  const rnd = () => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  return Array.from({ length: 91 }, (_, i) => {
    const weekend = i % 7 >= 5;
    const growth = 1 + i / 140;
    const backfill = i >= 50 && i < 55 ? 3.4 : 1;
    const holiday = i >= 80 && i < 84 ? 0.15 : 1;
    const base = weekend ? 260_000 : 1_150_000;
    return Math.round(base * growth * backfill * holiday * (0.7 + rnd() * 0.6));
  });
}

/** Per-model split of the same total, by share. Model names are invented. */
const SPLIT = [
  { name: "Atlas Large", share: 0.46, perMillion: 6 },
  { name: "Atlas Small", share: 0.31, perMillion: 0.6 },
  { name: "Embed v3", share: 0.17, perMillion: 0.1 },
  { name: "Rerank v2", share: 0.06, perMillion: 1 },
];

const data = tokensPerDay();

export default function UsageTerrainExample() {
  const total = data.reduce((s, n) => s + n, 0);
  const cost = SPLIT.reduce((s, m) => s + ((total * m.share) / 1_000_000) * m.perMillion, 0);
  const [view, setView] = useState<ActivityTerrainView>("terrain");

  return (
    <div className="mx-auto grid w-full max-w-[880px] gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <ActivityTerrain
        title="Tokens per day"
        unit={["token", "tokens"]}
        format={(n) => compact.format(n)}
        data={data}
        endDate="2026-12-06"
        color="chart-3"
        view={view}
        onViewChange={setView}
      />
      <aside className="grid content-start gap-4 self-start rounded-2xl border border-border bg-card p-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <div>
            <p className="text-[12.5px] text-muted-foreground">Last 13 weeks</p>
            <p className="mt-0.5 text-[22px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{compact.format(total)}</p>
          </div>
          <div>
            <p className="text-[12.5px] text-muted-foreground">Estimated spend</p>
            <p className="mt-0.5 text-[22px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{usd.format(cost)}</p>
          </div>
        </div>
        <BarList label="Tokens by model, last 13 weeks" data={SPLIT.map((m) => ({ name: m.name, value: Math.round(total * m.share) }))} format={(n) => compact.format(n)} color="var(--chart-3)" />
      </aside>
    </div>
  );
}

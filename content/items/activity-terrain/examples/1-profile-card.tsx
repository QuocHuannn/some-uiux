"use client";

import { ActivityTerrain } from "@/components/ui/some-uiux/activity-terrain/activity-terrain";

export const title = "On a teammate profile";

/** Reviews per day for one reviewer over 26 weeks, seeded: steady weekdays, a two-week break in summer. */
function reviewsPerDay(): number[] {
  let seed = 5;
  const rnd = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  return Array.from({ length: 182 }, (_, i) => {
    if (i % 7 >= 5 || (i >= 60 && i < 74)) return rnd() < 0.85 ? 0 : 1;
    return Math.round(1 + rnd() * 7 * (0.6 + 0.4 * Math.sin(i / 17)));
  });
}

const data = reviewsPerDay();

export default function ActivityTerrainProfile() {
  const total = data.reduce((s, n) => s + n, 0);
  const activeDays = data.filter((n) => n > 0).length;

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-4">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-muted text-[14px] font-semibold">
          MO
        </span>
        <div className="min-w-0">
          <p className="text-[14px] font-medium">Mara Okafor</p>
          <p className="text-[13px] text-muted-foreground">Eval reviewer · Safety team</p>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {[
          ["Reviews", String(total)],
          ["Active days", String(activeDays)],
          ["Busiest day", String(Math.max(...data))],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border bg-card px-3 py-2.5">
            <dt className="text-[12px] text-muted-foreground">{k}</dt>
            <dd className="mt-0.5 text-[17px] font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <ActivityTerrain title="Eval reviews" unit={["review", "reviews"]} data={data} endDate="2026-12-06" defaultView="flat" />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { MapLegend, MapView, type MapPoint } from "@/components/ui/some-uiux/map-view/map-view";
import { MapPanel } from "@/components/ui/some-uiux/map-view/map-panel";

export const title = "Region status";

type Health = "operational" | "degraded" | "outage";
interface Region extends MapPoint {
  health: Health;
  note: string;
  ms: number | null;
}

const COLORS: Record<Health, string> = { operational: "oklch(0.72 0.17 152)", degraded: "oklch(0.78 0.16 75)", outage: "oklch(0.64 0.21 25)" };
const LABEL: Record<Health, string> = { operational: "Operational", degraded: "Degraded", outage: "Outage" };

const r = (id: string, name: string, health: Health, note: string, ms: number | null, lat: number, lng: number): Region => ({
  id,
  label: name,
  description: [LABEL[health], ms == null ? null : `${ms} ms`].filter(Boolean).join(", "),
  status: health,
  health,
  note,
  ms,
  pill: ms == null ? "Down" : `${ms} ms`,
  lat,
  lng,
});

const REGIONS: Region[] = [
  r("mec1", "UAE", "outage", "Runs failing to start; failover to Mumbai in progress", null, 25.2048, 55.2708),
  r("aps1", "Mumbai", "degraded", "Absorbing UAE traffic", 121, 19.076, 72.8777),
  r("sae1", "São Paulo", "degraded", "Elevated tool-call latency since 09:40 UTC", 182, -23.5505, -46.6333),
  r("euc1", "Frankfurt", "operational", "eu-central-1", 36, 50.1109, 8.6821),
  r("euw1", "Ireland", "operational", "eu-west-1", 41, 53.3498, -6.2603),
  r("use1", "N. Virginia", "operational", "us-east-1", 38, 38.9, -77.45),
  r("usw2", "Oregon", "operational", "us-west-2", 44, 45.6, -121.18),
  r("apse1", "Singapore", "operational", "ap-southeast-1", 52, 1.3521, 103.8198),
  r("apse2", "Sydney", "operational", "ap-southeast-2", 58, -33.8688, 151.2093),
  r("apne1", "Tokyo", "operational", "ap-northeast-1", 47, 35.6762, 139.6503),
];

export default function Example() {
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [f, setF] = useState("all");
  const issues = REGIONS.filter((x) => x.health !== "operational").length;
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return REGIONS.filter((x) => (f === "all" || (f === "issues") === (x.health !== "operational")) && (!t || `${x.label} ${x.note}`.toLowerCase().includes(t)));
  }, [q, f]);
  return (
    <div className="w-full p-3 sm:p-4">
      <MapView
        aria-label="Region status map"
        points={shown}
        selected={selected}
        onSelect={setSelected}
        padding={{ left: 372 }}
        statusColors={COLORS}
        popup={(p) => {
          const x = p as Region;
          return (
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold">{x.label}</span>
                <span className="text-sm font-semibold tabular-nums">{x.ms == null ? "Down" : `${x.ms} ms`}</span>
              </div>
              <p className="text-xs text-muted-foreground">{x.note}</p>
              <p className="text-[13px] font-medium" style={{ color: COLORS[x.health] }}>
                {LABEL[x.health]}
              </p>
            </div>
          );
        }}
        legend={<MapLegend items={(Object.keys(COLORS) as Health[]).map((h) => ({ color: COLORS[h], label: LABEL[h] }))} />}
      >
        <MapPanel
          title="Region status"
          subtitle={`${issues} of ${REGIONS.length} regions need attention`}
          items={shown.map((x) => ({ id: x.id, label: x.label, description: x.note, meta: x.ms == null ? "down" : `${x.ms} ms`, color: COLORS[x.health] }))}
          selected={selected}
          onSelect={setSelected}
          query={{ value: q, onChange: setQ, placeholder: "Search regions" }}
          filters={{
            value: f,
            onChange: setF,
            options: [
              { value: "all", label: `All ${REGIONS.length}` },
              { value: "issues", label: `Issues ${issues}` },
              { value: "ok", label: `Operational ${REGIONS.length - issues}` },
            ],
          }}
          footer="p50 latency from the nearest probe, last 5 minutes."
        />
      </MapView>
    </div>
  );
}

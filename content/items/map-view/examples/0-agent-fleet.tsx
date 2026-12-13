"use client";

import { useMemo, useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { MapLegend, MapView, DEFAULT_STATUS_COLORS, type MapPoint } from "@/components/ui/some-uiux/map-view/map-view";
import { MapPanel } from "@/components/ui/some-uiux/map-view/map-panel";

export const title = "Agent fleet";

type Status = "online" | "busy" | "idle" | "offline";
interface Agent extends MapPoint {
  status: Status;
  city: string;
  task: string;
}

const a = (id: string, name: string, status: Status, task: string, city: string, lat: number, lng: number): Agent => ({
  id,
  label: name,
  description: `${status[0].toUpperCase()}${status.slice(1)}, ${city}`,
  status,
  task,
  city,
  lat,
  lng,
});

const AGENTS: Agent[] = [
  a("a1", "Planner 01", "busy", "Planning the Q3 migration", "San Francisco", 37.7749, -122.4194),
  a("a2", "Coder 07", "online", "Idle in a review queue", "Seattle", 47.6062, -122.3321),
  a("a3", "Support 12", "busy", "Triaging 4 tickets", "New York", 40.7128, -74.006),
  a("a4", "Research 03", "idle", "Waiting for approval", "Toronto", 43.6532, -79.3832),
  a("a5", "Coder 02", "online", "Running the test suite", "London", 51.5074, -0.1278),
  a("a6", "Reviewer 05", "busy", "Reviewing PR #482", "Berlin", 52.52, 13.405),
  a("a7", "Support 04", "offline", "Host restarting", "Paris", 48.8566, 2.3522),
  a("a8", "Planner 09", "online", "Drafting a rollout plan", "Mumbai", 19.076, 72.8777),
  a("a9", "Coder 11", "busy", "Fixing a flaky test", "Singapore", 1.3521, 103.8198),
  a("a10", "Research 08", "idle", "Done, waiting for a task", "Tokyo", 35.6762, 139.6503),
  a("a11", "Support 09", "online", "Answering chat", "Sydney", -33.8688, 151.2093),
  a("a12", "Coder 14", "offline", "Out of credits", "São Paulo", -23.5505, -46.6333),
];

const TONE: Record<Status, BadgeTone> = { online: "success", busy: "warning", idle: "neutral", offline: "neutral" };
const FILTERS: Status[] = ["online", "busy", "idle", "offline"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function Example() {
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [f, setF] = useState("all");
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return AGENTS.filter((x) => (f === "all" || x.status === f) && (!t || `${x.label} ${x.city} ${x.task}`.toLowerCase().includes(t)));
  }, [q, f]);
  const count = (s: Status) => AGENTS.filter((x) => x.status === s).length;
  return (
    <div className="w-full p-3 sm:p-4">
      <MapView
        aria-label="Fleet map"
        points={shown}
        selected={selected}
        onSelect={setSelected}
        padding={{ left: 372 }}
        popup={(p) => {
          const x = p as Agent;
          return (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">{x.label}</span>
                <Badge size="sm" dot tone={TONE[x.status]}>
                  {cap(x.status)}
                </Badge>
              </div>
              <p className="text-[13px] leading-snug">{x.task}</p>
              <p className="text-xs text-muted-foreground">{x.city} · seen now</p>
            </div>
          );
        }}
        legend={<MapLegend items={FILTERS.map((s) => ({ color: DEFAULT_STATUS_COLORS[s], label: cap(s) }))} />}
      >
        <MapPanel
          title="Fleet"
          items={shown.map((x) => ({ id: x.id, label: x.label, description: (x as Agent).task, meta: (x as Agent).city, color: DEFAULT_STATUS_COLORS[x.status as string] }))}
          selected={selected}
          onSelect={setSelected}
          query={{ value: q, onChange: setQ, placeholder: "Search agents or places" }}
          filters={{
            value: f,
            onChange: setF,
            options: [{ value: "all", label: `All ${AGENTS.length}` }, ...FILTERS.map((s) => ({ value: s, label: `${cap(s)} ${count(s)}` }))],
          }}
        />
      </MapView>
    </div>
  );
}

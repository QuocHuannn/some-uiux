"use client";

import { useMemo, useState, type ReactNode } from "react";
import { MapView, type MapPoint, type MapRoute } from "@/components/ui/some-uiux/map-view/map-view";
import { MapPanel } from "@/components/ui/some-uiux/map-view/map-panel";

export const title = "Route tracking";

const BLUE = "oklch(0.62 0.18 255)";
const DONE = "oklch(0.6 0.01 260)";
const TODO = "oklch(0.7 0.02 260)";

const Check = ({ cls }: { cls: string }) => (
  <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Truck = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1.5 4.5h8v6h-8zM9.5 7h3l2 2v1.5h-5M4 12.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM12 12.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
  </svg>
);

interface Stop {
  id: string;
  name: string;
  note: string;
  state: "done" | "next" | "todo";
  meta: string;
  lat: number;
  lng: number;
}
const STOPS: Stop[] = [
  { id: "s0", name: "Pickup: Mission kitchen", note: "Picked up 10:21", state: "done", meta: "Done", lat: 37.7601, lng: -122.4133 },
  { id: "s1", name: "Civic Center", note: "Delivered 10:34", state: "done", meta: "Done", lat: 37.7793, lng: -122.4177 },
  { id: "s2", name: "Van Ness & Union", note: "ETA 10:47", state: "next", meta: "Next", lat: 37.7988, lng: -122.4218 },
  { id: "s3", name: "Chestnut St", note: "ETA 10:58", state: "todo", meta: "Stop 3", lat: 37.8034, lng: -122.4402 },
];
const COURIER = { lat: 37.7891, lng: -122.4201 };
const ROUTE: [number, number][] = [
  [-122.4133, 37.7601],
  [-122.4199, 37.765],
  [-122.4199, 37.7728],
  [-122.4175, 37.7746],
  [-122.4177, 37.7793],
  [-122.4182, 37.7833],
  [COURIER.lng, COURIER.lat],
  [-122.4218, 37.7988],
  [-122.4402, 37.8034],
];

export default function Example() {
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const points: (MapPoint & { stop?: Stop })[] = [
    ...STOPS.map((s) => ({
      id: s.id,
      lat: s.lat,
      lng: s.lng,
      label: s.name,
      description: s.note,
      status: s.state === "done" ? "offline" : s.state === "next" ? "busy" : "idle",
      icon: s.state === "done" ? <Check cls="size-3" /> : undefined,
      stop: s,
    })),
    { id: "courier", lat: COURIER.lat, lng: COURIER.lng, label: "Courier 14", description: "heading to Van Ness & Union", pill: "10:47", icon: <Truck /> },
  ];
  const routes: MapRoute[] = [{ id: "order", coords: ROUTE, progress: 0.56, color: BLUE }];
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return STOPS.filter((s) => !t || `${s.name} ${s.note}`.toLowerCase().includes(t));
  }, [q]);
  const marker = (s: Stop): ReactNode =>
    s.state === "done" ? (
      <span className="grid size-3.5 place-items-center rounded-full text-background" style={{ background: DONE }}>
        <Check cls="size-2.5" />
      </span>
    ) : s.state === "next" ? (
      <span className="size-2.5 rounded-full" style={{ background: BLUE, boxShadow: `0 0 0 3px color-mix(in oklch, ${BLUE} 28%, transparent)` }} />
    ) : (
      <span className="size-2 rounded-full" style={{ background: TODO }} />
    );
  return (
    <div className="w-full p-3 sm:p-4">
      <MapView
        aria-label="Order #4821 route map"
        points={points}
        routes={routes}
        selected={selected}
        onSelect={setSelected}
        padding={{ left: 372 }}
        selectZoom={14}
        statusColors={{ offline: DONE, busy: BLUE, idle: TODO, courier: "var(--primary)" }}
        popup={(p) => (
          <div className="space-y-1">
            <span className="text-sm font-semibold">{p.label}</span>
            <p className="text-xs text-muted-foreground">{p.description}</p>
          </div>
        )}
      >
        <MapPanel
          title="Order #4821"
          subtitle="Courier 14 · 2.8 km to go"
          items={shown.map((s) => ({
            id: s.id,
            label: s.name,
            description: s.note,
            marker: marker(s),
            tone: s.state === "done" ? "muted" : s.state === "next" ? "strong" : "muted",
            meta: s.state === "next" ? (
              <span className="font-medium" style={{ color: BLUE }}>
                {s.meta}
              </span>
            ) : (
              s.meta
            ),
          }))}
          selected={selected}
          onSelect={setSelected}
          query={{ value: q, onChange: setQ, placeholder: "Search stops" }}
          footer={
            <div className="flex items-center gap-2">
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full" style={{ background: BLUE, width: "56%" }} />
              </span>
              <span className="tabular-nums">56%</span>
            </div>
          }
        />
      </MapView>
    </div>
  );
}

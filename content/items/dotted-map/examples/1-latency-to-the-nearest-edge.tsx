"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { DottedMap, type DottedMapArc, type DottedMapMarker } from "@/components/ui/some-uiux/dotted-map/dotted-map";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Latency to the nearest edge";

const AMBER = "var(--color-amber-500, #f59e0b)";

const EDGES = [
  { id: "sfo", name: "San Francisco", lat: 37.8, lng: -122.4 },
  { id: "iad", name: "Ashburn", lat: 39, lng: -77.5 },
  { id: "ams", name: "Amsterdam", lat: 52.4, lng: 4.9 },
  { id: "sin", name: "Singapore", lat: 1.35, lng: 103.8 },
  { id: "gru", name: "São Paulo", lat: -23.4, lng: -46.5 },
];
const CITIES = [
  { name: "Denver", lat: 39.7, lng: -105, edge: "sfo", ms: 19 },
  { name: "Mexico City", lat: 19.4, lng: -99.1, edge: "iad", ms: 34 },
  { name: "Chicago", lat: 41.9, lng: -87.6, edge: "iad", ms: 14 },
  { name: "Lisbon", lat: 38.7, lng: -9.1, edge: "ams", ms: 23 },
  { name: "Warsaw", lat: 52.2, lng: 21, edge: "ams", ms: 15 },
  { name: "Lagos", lat: 6.5, lng: 3.4, edge: "ams", ms: 55 },
  { name: "Bangkok", lat: 13.8, lng: 100.5, edge: "sin", ms: 18 },
  { name: "Sydney", lat: -33.9, lng: 151.2, edge: "sin", ms: 67 },
  { name: "Bogotá", lat: 4.7, lng: -74.1, edge: "iad", ms: 42 },
  { name: "Santiago", lat: -33.4, lng: -70.7, edge: "gru", ms: 30 },
];
const SLOW = 60;
const edgeName = (id: string) => EDGES.find((e) => e.id === id)?.name ?? id;

const MARKERS: DottedMapMarker[] = [
  ...EDGES.map((e) => ({ id: e.id, label: `Edge: ${e.name}`, lat: e.lat, lng: e.lng, live: true })),
  ...CITIES.map((c) => ({
    id: c.name,
    label: c.name,
    description: `${c.ms} ms to ${edgeName(c.edge)}`,
    lat: c.lat,
    lng: c.lng,
    color: c.ms > SLOW ? AMBER : "muted-foreground",
  })),
];
const ARCS: DottedMapArc[] = CITIES.map((c) => ({ from: c.name, to: c.edge, color: c.ms > SLOW ? AMBER : undefined }));

export default function LatencyToTheNearestEdge() {
  const [flow, setFlow] = useState(true);
  return (
    <div className="w-full p-4 sm:p-6">
      <p className="mb-3 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{CITIES.length} cities</span>, each routed to its nearest of {EDGES.length} edges. 1 over {SLOW} ms, in amber.
      </p>
      <DottedMap label="Latency from cities to the nearest edge" columns={110} markers={MARKERS} arcs={ARCS} flow={flow} />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={flow} onPressedChange={setFlow}>
              Animate the flow
            </Toggle>
          </div>
        </div>
      </ExamplePanel>
    </div>
  );
}

"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { DottedMap, type DottedMapMarker } from "@/components/ui/some-uiux/dotted-map/dotted-map";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agents online by region";

const REGIONS: DottedMapMarker[] = [
  { id: "us-west", label: "Oregon", lat: 45.6, lng: -121.2, value: 38, live: true, description: "38 agents online" },
  { id: "us-east", label: "Virginia", lat: 38.9, lng: -77.4, value: 64, live: true, description: "64 agents online" },
  { id: "sa-east", label: "São Paulo", lat: -23.5, lng: -46.6, value: 12, description: "12 agents online" },
  { id: "eu-west", label: "Dublin", lat: 53.3, lng: -6.3, value: 27, description: "27 agents online" },
  { id: "eu-central", label: "Frankfurt", lat: 50.1, lng: 8.7, value: 51, live: true, description: "51 agents online" },
  { id: "me", label: "Dubai", lat: 25.2, lng: 55.3, value: 9, description: "9 agents online" },
  { id: "in", label: "Mumbai", lat: 19.1, lng: 72.9, value: 22, description: "22 agents online" },
  { id: "sg", label: "Singapore", lat: 1.35, lng: 103.8, value: 33, live: true, description: "33 agents online" },
  { id: "jp", label: "Tokyo", lat: 35.7, lng: 139.7, value: 41, description: "41 agents online" },
  { id: "au", label: "Sydney", lat: -33.9, lng: 151.2, value: 14, description: "14 agents online" },
];
const TOTAL = REGIONS.reduce((n, r) => n + (r.value ?? 0), 0);

export default function AgentsOnlineByRegion() {
  const [selected, setSelected] = useState("us-east");
  const [shape, setShape] = useState<"circle" | "square">("circle");
  const [graticule, setGraticule] = useState(false);
  const current = REGIONS.find((r) => r.id === selected);

  return (
    <div className="w-full p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="text-sm font-medium">
          {TOTAL} agents online <span className="font-normal text-muted-foreground">across {REGIONS.length} regions</span>
        </p>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {current ? (
            <>
              <span className="font-medium text-foreground">{current.label}</span> · {current.value} online
            </>
          ) : (
            "Select a region"
          )}
        </p>
      </div>
      <DottedMap
        label="Agents online by region"
        markers={REGIONS}
        selected={selected}
        onSelect={(m) => setSelected(m.id)}
        showLabels
        shape={shape}
        graticule={graticule}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Dots">
            <SegmentedControl
              aria-label="Dots"
              size="sm"
              value={shape}
              onValueChange={(v) => setShape(v as "circle" | "square")}
              options={[
                { value: "circle", label: "Round" },
                { value: "square", label: "Square" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={graticule} onPressedChange={setGraticule}>
              Graticule
            </Toggle>
          </div>
        </div>
      </ExamplePanel>
    </div>
  );
}

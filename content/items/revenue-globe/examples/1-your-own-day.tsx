"use client";

import { useMemo, useState } from "react";
import { RevenueGlobe, buildDay, type RevenueCity, type RevenueRegion } from "@/components/ui/some-uiux/revenue-globe/revenue-globe";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own cities and currency";

const REGIONS: RevenueRegion[] = [
  { id: "north", name: "North" },
  { id: "south", name: "South" },
];

const CITIES: RevenueCity[] = [
  { id: "osl", name: "Oslo", country: "NO", region: "north", lat: 59.91, lon: 10.75, offset: 0, weight: 4, basket: 64 },
  { id: "hel", name: "Helsinki", country: "FI", region: "north", lat: 60.17, lon: 24.94, offset: 1, weight: 3, basket: 58 },
  { id: "cph", name: "Copenhagen", country: "DK", region: "north", lat: 55.68, lon: 12.57, offset: 0, weight: 3, basket: 61 },
  { id: "ath", name: "Athens", country: "GR", region: "south", lat: 37.98, lon: 23.73, offset: 1, weight: 2, basket: 38 },
  { id: "val", name: "Valencia", country: "ES", region: "south", lat: 39.47, lon: -0.38, offset: 0, weight: 3, basket: 42 },
  { id: "nap", name: "Naples", country: "IT", region: "south", lat: 40.85, lon: 14.27, offset: 0, weight: 2, basket: 35 },
];

const euros = (n: number) => `€${Math.round(n).toLocaleString("en-IE")}`;

export default function RevenueGlobeOwnDay() {
  const day = useMemo(() => buildDay(CITIES, { perWeight: 90, seed: 3 }), []);
  const [time, setTime] = useState("");
  return (
    <>
      <RevenueGlobe
        title="Bike rentals"
        description="Rentals from six cities settle in Munich. Scrub the timeline to see the morning rush."
        home={{ id: "muc", name: "Munich", lat: 48.14, lon: 11.58, zone: "CET" }}
        regions={REGIONS}
        cities={CITIES}
        day={day}
        now={9 * 3600 + 45 * 60}
        live={false}
        formatMoney={euros}
        regionColors={["rgb(14, 165, 233)", "rgb(217, 150, 30)"]}
        onTimeChange={(s) => setTime(`${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onTimeChange">
            <span className="text-[13px] tabular-nums text-muted-foreground">{time || "Scrub or play to see it fire"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

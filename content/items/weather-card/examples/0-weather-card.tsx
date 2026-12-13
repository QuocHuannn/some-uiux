"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { WeatherCard, type WeatherUnit } from "@/components/ui/some-uiux/weather-card/weather-card";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { CITIES } from "./_cities";

export const title = "Weather Card";
export const flush = true;

export default function WeatherCardExample() {
  const [city, setCity] = useState(CITIES[0].id);
  const [unit, setUnit] = useState<WeatherUnit>("C");
  const [paused, setPaused] = useState(false);
  const current = CITIES.find((c) => c.id === city) ?? CITIES[0];
  return (
    <>
      <div className="flex min-h-[22rem] items-center justify-center px-4 py-10">
        <WeatherCard key={current.id} place={current.place} days={current.days} unit={unit} paused={paused} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Place">
            <SegmentedControl aria-label="Place" size="sm" value={city} onValueChange={setCity} options={CITIES.map((c) => ({ value: c.id, label: c.place }))} />
          </PanelRow>
          <PanelRow label="Unit">
            <SegmentedControl
              aria-label="Unit"
              size="sm"
              value={unit}
              onValueChange={(v) => setUnit(v as WeatherUnit)}
              options={[
                { value: "C", label: "°C" },
                { value: "F", label: "°F" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Motion">
            <Button size="sm" variant="secondary" aria-pressed={paused} icon={paused ? <Check className="-ml-0.5" /> : undefined} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((v) => !v)}>
              Paused
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

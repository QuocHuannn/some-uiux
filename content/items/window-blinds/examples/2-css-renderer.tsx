"use client";

import { useState } from "react";
import { WindowBlinds, type WindowBlindsTime } from "@/components/ui/some-uiux/blocks/backgrounds/window-blinds";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "CSS renderer";
export const flush = true;

const COPY: Record<Exclude<WindowBlindsTime, "auto">, { line: string; dark: boolean }> = {
  day: { line: "Quiet mornings for deep work.", dark: false },
  sunset: { line: "Wrap up before the light goes.", dark: true },
  night: { line: "Late shift, low light, no rush.", dark: true },
};

/** No canvas and no WebGL: blind bands, leaf shadows and the time-of-day sweep are CSS and SVG. */
export default function WindowBlindsCssExample() {
  const [time, setTime] = useState<Exclude<WindowBlindsTime, "auto">>("day");
  const [leaves, setLeaves] = useState("on");
  const copy = COPY[time];
  return (
    <div className="p-3 sm:p-4">
      <WindowBlinds renderer="css" time={time} leaves={leaves === "on"} edge="organic" className="flex aspect-[16/10] min-h-[260px] w-full items-end">
        <div className="px-[9%] pt-6 pb-[9%]">
          <p className={copy.dark ? "text-[12.5px] font-medium tracking-wide text-white/70 uppercase" : "text-[12.5px] font-medium tracking-wide text-stone-600 uppercase"}>Studio hours</p>
          <p className={copy.dark ? "mt-1 max-w-[24ch] text-[22px] leading-tight font-semibold text-balance text-white" : "mt-1 max-w-[24ch] text-[22px] leading-tight font-semibold text-balance text-stone-900"}>{copy.line}</p>
        </div>
      </WindowBlinds>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Time">
            <SegmentedControl
              size="sm"
              aria-label="Time"
              value={time}
              onValueChange={(v) => setTime(v as Exclude<WindowBlindsTime, "auto">)}
              options={[
                { value: "day", label: "Day" },
                { value: "sunset", label: "Sunset" },
                { value: "night", label: "Night" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Leaves">
            <SegmentedControl
              size="sm"
              aria-label="Leaves"
              value={leaves}
              onValueChange={setLeaves}
              options={[
                { value: "on", label: "On" },
                { value: "off", label: "Off" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

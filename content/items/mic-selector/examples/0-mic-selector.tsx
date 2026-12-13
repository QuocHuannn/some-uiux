"use client";

import { useEffect, useState } from "react";
import { MicSelector, type AudioDevice } from "@/components/ui/some-uiux/mic-selector/mic-selector";
import { speechLevel } from "@/components/ui/some-uiux/waveform/waveform";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Mic Selector";
export const flush = true;

const SAMPLE: AudioDevice[] = [
  { id: "built-in", label: "Built-in microphone" },
  { id: "headset", label: "Wireless headset" },
  { id: "usb", label: "USB studio microphone with a very long product name" },
];

/** A made-up input level, about 20 times a second (in an app: from the stream you opened on the chosen device). */
function useFakeLevel() {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setLevel(speechLevel(performance.now() / 1000, 4) * 0.9), 50);
    return () => window.clearInterval(id);
  }, []);
  return level;
}

export default function MicSelectorExample() {
  const [list, setList] = useState<"sample" | "browser">("sample");
  const [device, setDevice] = useState("built-in");
  const [muted, setMuted] = useState(false);
  const level = useFakeLevel();

  return (
    <>
      <div className="grid place-items-center px-4 pb-24 pt-10">
        <div className="flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border bg-card px-3 py-2 shadow-xs">
          <span className="truncate pl-1 text-[13px] font-medium">Weekly sync</span>
          <MicSelector
            key={list}
            devices={list === "sample" ? SAMPLE : undefined}
            value={list === "sample" ? device : undefined}
            onValueChange={setDevice}
            muted={muted}
            onMutedChange={setMuted}
            level={list === "sample" ? level : undefined}
            align="end"
          />
        </div>
        <p className="mt-3 text-center text-[12.5px] text-muted-foreground">
          {list === "sample" ? `${SAMPLE.find((d) => d.id === device)?.label ?? device}${muted ? ", muted" : ""}` : "Your browser's microphones. Names appear after you allow access from the menu."}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Devices">
            <SegmentedControl
              aria-label="Devices"
              size="sm"
              value={list}
              onValueChange={(v) => setList(v as "sample" | "browser")}
              options={[
                { value: "sample", label: "Sample list" },
                { value: "browser", label: "This browser" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

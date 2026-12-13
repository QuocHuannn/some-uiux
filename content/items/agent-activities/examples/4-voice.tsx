"use client";

import { useEffect, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { VoiceActivity, type VoiceMode } from "@/components/ui/some-uiux/agent-activities/agent-activities";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Voice";

const BARS = 16;
const seed = (n: number) => Array.from({ length: BARS }, (_, i) => 0.35 + 0.55 * Math.abs(Math.sin(i * 0.9 + n)));

export default function VoiceExample() {
  const [mode, setMode] = useState<VoiceMode>("speaking");
  const [levels, setLevels] = useState<number[]>(() => seed(0));
  const [tps, setTps] = useState(39);
  // Audio arrives as new levels, newest last: nothing here loops once the call is idle.
  useEffect(() => {
    if (mode === "idle") return;
    const t = setInterval(() => {
      const next = mode === "speaking" ? 0.3 + Math.random() * 0.65 : 0.15 + Math.random() * 0.5;
      setLevels((l) => [...l.slice(1), next]);
    }, 140);
    return () => clearInterval(t);
  }, [mode]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- demo state set once on mount
    if (mode !== "speaking") return setTps(0);
    setTps(39);
    const t = setInterval(() => setTps(36 + Math.round(Math.random() * 5)), 1000);
    return () => clearInterval(t);
  }, [mode]);
  return (
    <>
      <div className="flex min-h-44 items-center justify-center py-8 sm:[zoom:1.3]">
        <div className="w-full max-w-sm">
          <VoiceActivity agent="support-line" mode={mode} levels={levels} tokensPerSecond={tps} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mode">
            <SegmentedControl aria-label="Mode" size="sm" value={mode} onValueChange={(v) => setMode(v as VoiceMode)} options={[{ value: "listening", label: "Listening" }, { value: "speaking", label: "Speaking" }, { value: "idle", label: "Idle" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

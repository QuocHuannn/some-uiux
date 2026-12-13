"use client";

import { useEffect, useState } from "react";
import { BarVisualizer, type AgentState } from "@/components/ui/some-uiux/bar-visualizer/bar-visualizer";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "In a call card";
export const flush = true;

const SCRIPT: [AgentState, number, string][] = [
  ["connecting", 2200, "Connecting…"],
  ["listening", 3200, "Go ahead, I'm listening"],
  ["thinking", 1800, "Checking your order"],
  ["speaking", 3600, "It ships Thursday morning"],
];

export default function CallCardExample() {
  const [step, setStep] = useState(1);
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    if (ended) return;
    const id = window.setTimeout(() => setStep((s) => (s + 1 === SCRIPT.length ? 1 : s + 1)), SCRIPT[step]![1]);
    return () => window.clearTimeout(id);
  }, [step, ended]);
  const [state, , line] = SCRIPT[step]!;

  return (
    <div className="grid place-items-center px-4 py-10">
      <div className="w-full max-w-xs rounded-2xl border bg-card p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <Avatar label="Aria" size="md" shape="circle" />
          <div className="min-w-0">
            <p className="text-[13.5px] font-medium">Aria</p>
            <p className="truncate text-[12px] text-muted-foreground">{ended ? "Call ended" : line}</p>
          </div>
        </div>
        <BarVisualizer state={ended ? "idle" : state} barCount={9} simulate minHeight={14} maxHeight={90} className="mt-4 h-20" />
        <div className="mt-4 flex gap-2">
          <Button variant={ended ? "primary" : "destructive"} size="sm" className="flex-1" onClick={() => {
              if (ended) setStep(0);
              setEnded(!ended);
            }}>
            {ended ? "Call again" : "End call"}
          </Button>
        </div>
      </div>
    </div>
  );
}

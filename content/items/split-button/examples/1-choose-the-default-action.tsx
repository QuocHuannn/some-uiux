"use client";

import { useEffect, useRef, useState } from "react";
import { SplitButton } from "@/components/ui/some-uiux/split-button/split-button";

export const title = "Choose the default action";

const MODES = [
  { id: "full", button: "Run full set", label: "Full set", description: "1,200 cases · about 18 min · $18.40", cases: 1200 },
  { id: "sample", button: "Run sample", label: "Random sample", description: "100 cases · about 2 min · $1.55", cases: 100 },
  { id: "failed", button: "Rerun failures", label: "Last failures", description: "37 cases · under a minute · $0.58", cases: 37 },
] as const;

type Mode = (typeof MODES)[number]["id"];

export default function DefaultActionExample() {
  const [mode, setMode] = useState<Mode>("sample");
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const current = MODES.find((m) => m.id === mode)!;

  const run = () => {
    setRunning(true);
    setStatus(`Started an eval on ${current.cases.toLocaleString("en-US")} cases.`);
    timer.current = setTimeout(() => {
      setRunning(false);
      setStatus(`Eval on ${current.cases.toLocaleString("en-US")} cases finished: ${mode === "failed" ? "29 of 37 now pass" : "pass rate 87.4%"}.`);
    }, 1600);
  };

  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col gap-4 py-6">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="text-[13.5px] font-medium">Billing assistant · prompt v14</h3>
          <p className="text-[12.5px] text-muted-foreground">{current.description}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <span className="text-xs text-muted-foreground">The chevron picks what the button runs.</span>
          <SplitButton
            size="sm"
            loading={running}
            onClick={run}
            menuLabel="Choose what to run"
            items={[
              {
                id: "modes",
                label: "Run on",
                items: MODES.map((m) => ({ id: m.id, kind: "radio" as const, checked: m.id === mode, label: m.label, description: m.description })),
              },
            ]}
            onSelect={(item) => {
              setMode(item.id as Mode);
              setStatus(`The button now runs the ${String(item.label).toLowerCase()}.`);
            }}
          >
            {running ? "Running" : current.button}
          </SplitButton>
        </div>
      </div>
      <p role="status" className="min-h-5 px-1 text-[12.5px] text-muted-foreground">
        {status}
      </p>
    </div>
  );
}

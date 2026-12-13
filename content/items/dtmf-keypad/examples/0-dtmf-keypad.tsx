"use client";

import { useState } from "react";
import { DtmfKeypad } from "@/components/ui/some-uiux/dtmf-keypad/dtmf-keypad";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "DTMF Keypad";

export default function DtmfKeypadExample() {
  const [mode, setMode] = useState<"buffered" | "immediate">("buffered");
  const [letters, setLetters] = useState("on");
  const [tone, setTone] = useState("on");
  const [state, setState] = useState("connected");
  const [log, setLog] = useState<string[]>([]);
  const add = (s: string) => setLog((l) => [s, ...l].slice(0, 3));

  return (
    <>
      <div className="flex flex-col items-center gap-4 px-4 py-10">
        <DtmfKeypad
          key={mode}
          mode={mode}
          letters={letters === "on"}
          tone={tone === "on"}
          disabled={state !== "connected"}
          maxLength={16}
          onSend={add}
          onPress={mode === "immediate" ? add : undefined}
          header={
            <p className="text-center text-[12.5px] text-muted-foreground">
              {state === "connected" ? (mode === "buffered" ? "Enter the extension, then Send." : "Each key reaches the call as you press it.") : "The keypad turns on once the call connects."}
            </p>
          }
        />
        <p className="min-h-5 text-center text-[12.5px] text-muted-foreground">
          {log.length ? (
            <>
              Sent to the call: <span className="font-medium tracking-[0.12em] text-foreground tabular-nums">{log.join(" · ")}</span>
            </>
          ) : (
            "Nothing sent yet."
          )}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mode">
            <SegmentedControl aria-label="Mode" size="sm" value={mode} onValueChange={(v) => setMode(v as "buffered" | "immediate")} options={[{ value: "buffered", label: "Buffered" }, { value: "immediate", label: "Immediate" }]} />
          </PanelRow>
          <PanelRow label="Call">
            <SegmentedControl aria-label="Call" size="sm" value={state} onValueChange={setState} options={[{ value: "connected", label: "Connected" }, { value: "connecting", label: "Connecting" }]} />
          </PanelRow>
          <PanelRow label="Letters">
            <SegmentedControl aria-label="Letters" size="sm" value={letters} onValueChange={setLetters} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
          <PanelRow label="Tone">
            <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={setTone} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { CliFrame, CliMessage, CliPrompt, CliStatus, CliToolCall, DEFAULT_COMMANDS, PRESETS, PRESET_LABELS, type AgentCliPreset } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { Select } from "@/components/ui/some-uiux/select";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own screen";

const MODES = ["ask before edits", "auto edits", "plan only"];

/** The parts composed by hand: your app owns the transcript, the prompt hands it what the person sends. */
export default function PartsExample() {
  const [preset, setPreset] = useState<AgentCliPreset>("plum");
  const [lines, setLines] = useState<string[]>([]);
  const [mode, setMode] = useState(MODES[0]);
  return (
    <>
      <CliFrame preset={preset} agent="Agent" model="Atlas 5" cwd="~/code/kestrel-shop" className="w-full">
        <div className="flex flex-col gap-2.5 px-3 py-3 @[34rem]:px-4">
          <CliToolCall tool="Read" args="src/orders/paginate.ts" summary="Read 8 lines" />
          <CliMessage role="agent" text="Ready when you are. Type a line, try `/clear`, or press Shift+Tab in the input to change the mode." />
          {lines.map((text, i) => (
            <CliMessage key={i} role="user" text={text} />
          ))}
        </div>
        <div className="flex flex-col gap-1.5 px-3 pt-2.5 pb-2 @[34rem]:px-4">
          <CliPrompt
            commands={DEFAULT_COMMANDS}
            onSubmit={(text) => setLines((l) => [...l, text])}
            onCommand={(name) => (name === "clear" ? setLines([]) : setLines((l) => [...l, `/${name}`]))}
            model="Atlas 5"
            mode={mode}
            modes={MODES}
            onModeChange={setMode}
          />
          <CliStatus segments={[{ id: "lines", label: `${lines.length} sent` }]} />
        </div>
      </CliFrame>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Theme">
            <Select aria-label="Theme" size="sm" className="w-40" value={preset} onChange={(e) => setPreset(e.target.value as AgentCliPreset)} options={PRESETS.map((p) => ({ value: p, label: PRESET_LABELS[p] }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

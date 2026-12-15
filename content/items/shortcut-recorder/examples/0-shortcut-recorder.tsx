"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ShortcutRecorder } from "@/components/ui/some-uiux/shortcut-recorder/shortcut-recorder";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Shortcut Recorder";

const ACTIONS = [
  { id: "palette", label: "Open command menu", default: "mod+k" },
  { id: "sidebar", label: "Toggle sidebar", default: "mod+b" },
  { id: "chat", label: "New chat", default: "mod+shift+o" },
  { id: "stop", label: "Stop the agent", default: null },
] as const;

const PLATFORMS = [
  { value: "auto", label: "Auto" },
  { value: "mac", label: "Mac" },
  { value: "pc", label: "PC" },
];
const STATES = [
  { value: "default", label: "Default" },
  { value: "disabled", label: "Disabled" },
];

export default function ShortcutRecorderExample() {
  const [platform, setPlatform] = useState("auto");
  const [state, setState] = useState("default");
  const [keys, setKeys] = useState<Record<string, string | null>>(() => Object.fromEntries(ACTIONS.map((a) => [a.id, a.default])));

  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-5 p-5">
        {ACTIONS.map((a) => (
          <ShortcutRecorder
            key={a.id}
            label={a.label}
            value={keys[a.id] ?? null}
            resetValue={a.default}
            platform={platform === "auto" ? undefined : (platform as "mac" | "pc")}
            disabled={state === "disabled"}
            description={a.id === "stop" ? "Pick something you can reach without looking." : undefined}
            bindings={ACTIONS.filter((o) => o.id !== a.id && keys[o.id]).map((o) => ({ shortcut: keys[o.id] ?? "", label: o.label }))}
            onValueChange={(next, { replaced }) =>
              setKeys((all) => {
                const out = { ...all, [a.id]: next };
                // "Use anyway" moves the shortcut here, so the action it came from lets go of it.
                const from = replaced && ACTIONS.find((o) => o.label === replaced.label);
                if (from) out[from.id] = null;
                return out;
              })
            }
          />
        ))}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Platform">
            <SegmentedControl aria-label="Platform" size="sm" value={platform} onValueChange={setPlatform} options={PLATFORMS} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={STATES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

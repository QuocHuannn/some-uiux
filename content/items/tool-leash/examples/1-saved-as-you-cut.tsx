"use client";

import { useRef, useState, type ReactNode } from "react";
import { ToolLeash, type LeashTool } from "@/components/ui/some-uiux/tool-leash/tool-leash";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Saved as you cut";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
const TOOLS: LeashTool[] = [
  { id: "read", name: "Read code", icon: icon(<path d="m7 6-4 4 4 4M13 6l4 4-4 4" />) },
  { id: "write", name: "Edit files", icon: icon(<path d="m4 16 .7-3.2 8.6-8.6a1.6 1.6 0 0 1 2.3 0l.2.2a1.6 1.6 0 0 1 0 2.3l-8.6 8.6Z" />) },
  { id: "deploy", name: "Deploy", icon: icon(<path d="M10 13.5V3.5M6 7.5l4-4 4 4M4 16.5h12" />) },
];

export default function SavedAsYouCutExample() {
  const [server, setServer] = useState("saves");
  const says = useRef("saves");
  return (
    <>
      <div className="mx-auto w-full max-w-lg">
        <ToolLeash
          agent={{ name: "Release helper" }}
          tools={TOOLS}
          onValueChange={async () => {
            await new Promise((r) => setTimeout(r, 1000));
            if (says.current === "fails") throw new Error("");
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Server">
            <SegmentedControl
              size="sm"
              aria-label="Server"
              value={server}
              onValueChange={(v) => {
                setServer(v);
                says.current = v;
              }}
              options={[
                { value: "saves", label: "Saves" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

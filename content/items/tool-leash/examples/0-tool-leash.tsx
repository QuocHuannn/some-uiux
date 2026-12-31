"use client";

import { useState, type ReactNode } from "react";
import { ToolLeash, type LeashTool } from "@/components/ui/some-uiux/tool-leash/tool-leash";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Tool Leash";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
const TOOLS: LeashTool[] = [
  { id: "mail", name: "Mail", note: "Reads and drafts, never sends", icon: icon(<><rect x="2.75" y="4.5" width="14.5" height="11" rx="2.25" /><path d="m3.5 6 6.5 5 6.5-5" /></>) },
  { id: "calendar", name: "Calendar", note: "Sees when you are free", icon: icon(<><rect x="3" y="4" width="14" height="13" rx="2.25" /><path d="M3 8h14M7 2.5V5M13 2.5V5" /></>) },
  { id: "files", name: "Files", note: "Opens the folders you share", icon: icon(<path d="M2.75 6A1.75 1.75 0 0 1 4.5 4.25h3l1.75 2h6.25A1.75 1.75 0 0 1 17.25 8v6a1.75 1.75 0 0 1-1.75 1.75h-11A1.75 1.75 0 0 1 2.75 14Z" />) },
  { id: "web", name: "Web", note: "Looks things up", icon: icon(<><circle cx="10" cy="10" r="7.25" /><path d="M2.75 10h14.5M10 2.75c2.2 2.2 3 4.6 3 7.25s-.8 5.05-3 7.25c-2.2-2.2-3-4.6-3-7.25s.8-5.05 3-7.25Z" /></>) },
  { id: "pay", name: "Payments", note: "Pays bills under €50", icon: icon(<><rect x="2.75" y="4.75" width="14.5" height="10.5" rx="2.25" /><path d="M2.75 8.5h14.5M6 12.25h2.5" /></>) },
];

export default function ToolLeashExample() {
  const [using, setUsing] = useState("mail");
  return (
    <>
      <div className="mx-auto w-full max-w-xl py-2">
        <ToolLeash agent={{ name: "Scout" }} tools={TOOLS} defaultValue={["mail", "calendar", "files", "web"]} using={using === "none" ? null : using} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="In use now">
            <SegmentedControl
              size="sm"
              aria-label="In use now"
              value={using}
              onValueChange={setUsing}
              options={[
                { value: "none", label: "Nothing" },
                { value: "mail", label: "Mail" },
                { value: "files", label: "Files" },
                { value: "web", label: "Web" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

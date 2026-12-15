"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ToolDock, type ToolDockItem } from "@/components/ui/some-uiux/tool-dock/tool-dock";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { Glyphs } from "../glyphs";

export const title = "Tool Dock";
export const flush = true;

const TOOLS: ToolDockItem[] = [
  { id: "select", label: "Select", icon: Glyphs.pointer, shortcut: "V" },
  { id: "pan", label: "Pan", icon: Glyphs.hand, shortcut: "H" },
  {
    id: "shapes",
    label: "Shapes",
    icon: Glyphs.square,
    items: [
      { id: "rectangle", label: "Rectangle", icon: Glyphs.square, shortcut: "R" },
      { id: "ellipse", label: "Ellipse", icon: Glyphs.circle, shortcut: "O" },
      { id: "triangle", label: "Triangle", icon: Glyphs.triangle },
      { id: "star", label: "Star", icon: Glyphs.star },
    ],
  },
  { id: "text", label: "Text", icon: Glyphs.text, shortcut: "T" },
  { id: "note", label: "Sticky note", icon: Glyphs.note, shortcut: "N" },
  { id: "comment", label: "Comments", icon: Glyphs.comment, shortcut: "C" },
];

const NAMES: Record<string, string> = Object.fromEntries(TOOLS.flatMap((t) => [[t.id, t.label], ...(t.items ?? []).map((m) => [m.id, m.label])]));

export default function ToolDockExample() {
  const [tools, setTools] = useState(TOOLS);
  const [tool, setTool] = useState<string>("select");
  const [reorder, setReorder] = useState<"on" | "off">("on");
  const [unread, setUnread] = useState("2");
  const [moved, setMoved] = useState("");

  const items = tools.map((t) => (t.id === "comment" ? { ...t, badge: Number(unread), badgeLabel: "unread" } : t));

  return (
    <div className="px-3 py-6 sm:px-6 sm:py-8">
      <div className="relative mx-auto h-[400px] w-full max-w-[600px] overflow-hidden rounded-2xl border bg-card [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:16px_16px]">
        <div className="flex items-center justify-between gap-3 border-b bg-card px-4 py-2.5">
          <h3 className="truncate text-[13.5px] font-semibold">Launch week board</h3>
          <p role="status" className="truncate text-[12.5px] text-muted-foreground">
            {moved || `Tool: ${NAMES[tool] ?? "none"}`}
          </p>
        </div>

        <div className="absolute top-[72px] left-[7%] w-[44%] max-w-[220px] -rotate-2 rounded-[12px] border bg-background p-3 shadow-[0_6px_18px_-10px_rgb(0_0_0/0.25)]">
          <p className="text-[12px] font-semibold">Ship checklist</p>
          <ul className="mt-2 grid gap-1.5 text-[12px] text-muted-foreground">
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="flex size-3 items-center justify-center rounded-[4px] bg-primary text-primary-foreground">
                <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-2.5">
                  <path d="m2.75 6.25 2 2 4.5-4.5" />
                </svg>
              </span>
              <span className="line-through decoration-[color-mix(in_srgb,var(--foreground)_35%,transparent)]">Pricing page copy</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-[4px] border" /> Changelog draft
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-[4px] border" /> Demo recording
            </li>
          </ul>
        </div>
        <div className="absolute top-[110px] right-[7%] flex w-[36%] max-w-[180px] rotate-1 flex-col gap-1 rounded-[12px] border bg-muted p-3">
          <span className="text-[12px] font-semibold">Open question</span>
          <span className="text-[11.5px] leading-snug text-muted-foreground">How many beta invites go out on day one: 200 or 500?</span>
          <span className="mt-1 text-[11px] text-muted-foreground">Noor · 3 replies</span>
        </div>

        <div className="absolute inset-x-3 bottom-5 flex justify-center">
          <ToolDock
            items={items}
            value={tool}
            onValueChange={(id) => {
              setTool(id);
              setMoved("");
            }}
            onItemsChange={
              reorder === "on"
                ? (next, change) => {
                    setTools(next.map((n) => TOOLS.find((t) => t.id === n.id) ?? n));
                    setMoved(`Moved ${NAMES[change.id]} to position ${change.index + 1}`);
                  }
                : undefined
            }
            label="Board tools"
          />
        </div>
      </div>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reorder">
            <SegmentedControl
              aria-label="Reorder"
              size="sm"
              value={reorder}
              onValueChange={(v) => setReorder(v as "on" | "off")}
              options={[
                { value: "on", label: "Drag and Alt+arrows" },
                { value: "off", label: "Fixed" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Unread">
            <SegmentedControl
              aria-label="Unread comments"
              size="sm"
              value={unread}
              onValueChange={setUnread}
              options={[
                { value: "0", label: "None" },
                { value: "2", label: "2" },
                { value: "9", label: "9" },
                { value: "128", label: "128" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

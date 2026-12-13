"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { ContextMenu } from "@/components/ui/some-uiux/context-menu/context-menu";
import type { MenuSection } from "@/components/ui/some-uiux/menu";

export const title = "Context Menu";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const sections: MenuSection[] = [
  {
    id: "message",
    items: [
      { id: "copy", label: "Copy text", shortcut: "⌘C", icon: <svg {...svg}><rect x="5.5" y="5.5" width="8" height="8" rx="1.8" /><path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" /></svg> },
      { id: "quote", label: "Quote in reply", icon: <svg {...svg}><path d="M3 5h6M3 8h10M3 11h7" /></svg> },
      { id: "regenerate", label: "Regenerate", icon: <svg {...svg}><path d="M13 6.5A5 5 0 0 0 3.8 4.6M3 2.5v2.6h2.6M3 9.5a5 5 0 0 0 9.2 1.9M13 13.5v-2.6h-2.6" /></svg> },
      {
        id: "model",
        label: "Retry with",
        textValue: "Retry with",
        items: [
          { id: "atlas-max", label: "Atlas Max 5", kind: "radio" },
          { id: "atlas", label: "Atlas 5", kind: "radio", checked: true },
          { id: "atlas-mini", label: "Atlas Mini 5", kind: "radio" },
        ],
      },
    ],
  },
  {
    id: "danger",
    items: [{ id: "delete", label: "Delete message", danger: true, icon: <svg {...svg}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" /></svg> }],
  },
];

export default function ContextMenuExample() {
  const [last, setLast] = useState("none");
  return (
    <div className="mx-auto grid max-w-[400px] gap-3 py-6">
      <ContextMenu aria-label="Message actions" items={sections} onSelect={(item) => setLast(item.textValue ?? (typeof item.label === "string" ? item.label : item.id))}>
        <div className="select-none rounded-xl border bg-card p-4">
          <div className="mb-2 flex items-center gap-2 text-[12.5px] text-muted-foreground">
            Assistant <Badge size="sm">Atlas 5</Badge>
          </div>
          <p className="text-[13.5px] leading-relaxed">The three failing evals all read the same stale price table. Re-run them after the sync and they should pass.</p>
        </div>
      </ContextMenu>
      <p className="text-[12.5px] text-muted-foreground">
        Right-click the message, or long press on a touch screen. Last action: <span className="text-foreground">{last}</span>
      </p>
    </div>
  );
}

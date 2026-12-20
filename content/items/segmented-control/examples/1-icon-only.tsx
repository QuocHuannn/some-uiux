"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Icon only";
export const flush = true;

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const VIEWS = [
  { value: "list", label: null, icon: icon("M5.5 4h7.5M5.5 8h7.5M5.5 12h7.5M2.75 4h.01M2.75 8h.01M2.75 12h.01"), ariaLabel: "List", title: "List" },
  { value: "grid", label: null, icon: icon("M2.75 2.75h4v4h-4zM9.25 2.75h4v4h-4zM2.75 9.25h4v4h-4zM9.25 9.25h4v4h-4z"), ariaLabel: "Grid", title: "Grid" },
  { value: "board", label: null, icon: icon("M2.75 2.75h3v10.5h-3zM6.5 2.75h3v7h-3zM10.25 2.75h3v8.75h-3z"), ariaLabel: "Board", title: "Board" },
];

const ALIGN = [
  { value: "left", label: null, icon: icon("M2.5 3.5h11M2.5 6.5h7M2.5 9.5h11M2.5 12.5h7"), ariaLabel: "Align left", title: "Align left" },
  { value: "center", label: null, icon: icon("M2.5 3.5h11M4.5 6.5h7M2.5 9.5h11M4.5 12.5h7"), ariaLabel: "Align centre", title: "Align centre" },
  { value: "right", label: null, icon: icon("M2.5 3.5h11M6.5 6.5h7M2.5 9.5h11M6.5 12.5h7"), ariaLabel: "Align right", title: "Align right" },
  { value: "justify", label: null, icon: icon("M2.5 3.5h11M2.5 6.5h11M2.5 9.5h11M2.5 12.5h11"), ariaLabel: "Justify", title: "Justify" },
];

export default function IconOnlyExample() {
  const [view, setView] = useState("grid");
  return (
    <div className="flex flex-col items-center gap-7 px-4 py-10">
      <div className="flex flex-col items-center gap-2">
        <SegmentedControl aria-label="View" value={view} onValueChange={setView} options={VIEWS} />
        <span className="text-[12.5px] text-muted-foreground">
          Showing the <span className="font-medium text-foreground">{view}</span> view
        </span>
      </div>
      <SegmentedControl aria-label="Text alignment" size="sm" tone="accent" defaultValue="left" options={ALIGN} />
    </div>
  );
}

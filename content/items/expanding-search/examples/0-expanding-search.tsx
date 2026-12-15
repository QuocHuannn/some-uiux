"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExpandingSearch, type ExpandingSearchItem } from "@/components/ui/some-uiux/expanding-search/expanding-search";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Expanding Search";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Bot = () => (
  <svg {...S}>
    <rect x="3" y="5" width="10" height="8" rx="2" />
    <path d="M8 2.5V5M6 9h.01M10 9h.01" />
  </svg>
);
const Doc = () => (
  <svg {...S}>
    <path d="M4 2.5h5l3 3v8H4z" />
    <path d="M9 2.5v3h3M6 9h4M6 11.5h3" />
  </svg>
);
const Play = () => (
  <svg {...S}>
    <circle cx="8" cy="8" r="5.5" />
    <path d="M7 6v4l3-2z" />
  </svg>
);

const ITEMS: ExpandingSearchItem[] = [
  { id: "a1", title: "Support triage", meta: "Agent · 14 runs today", group: "Agents", icon: <Bot />, keywords: ["tickets", "inbox"] },
  { id: "a2", title: "Release notes drafter", meta: "Agent · paused", group: "Agents", icon: <Bot /> },
  { id: "a3", title: "Invoice reconciler", meta: "Agent · 3 runs today", group: "Agents", icon: <Bot />, keywords: ["billing", "finance"] },
  { id: "a4", title: "Lead research", meta: "Agent · running now", group: "Agents", icon: <Bot />, keywords: ["sales"] },
  { id: "d1", title: "Writing a system prompt", meta: "Guide · 6 min read", group: "Docs", icon: <Doc />, keywords: ["instructions"] },
  { id: "d2", title: "Tool permissions", meta: "Reference", group: "Docs", icon: <Doc />, keywords: ["access", "security"] },
  { id: "d3", title: "Rate limits and retries", meta: "Reference", group: "Docs", icon: <Doc /> },
  { id: "d4", title: "Release checklist for agents", meta: "Guide · 4 min read", group: "Docs", icon: <Doc /> },
  { id: "r1", title: "Support triage · run 2,481", meta: "Run · failed 12 min ago", group: "Runs", icon: <Play /> },
  { id: "r2", title: "Invoice reconciler · run 77", meta: "Run · finished 1 h ago", group: "Runs", icon: <Play /> },
];

const RECENT = [ITEMS[0], ITEMS[5], ITEMS[8]].filter((i): i is ExpandingSearchItem => !!i);

const ANCHORS = [
  { value: "end", label: "End" },
  { value: "center", label: "Center" },
  { value: "start", label: "Start" },
];

export default function ExpandingSearchExample() {
  const [anchor, setAnchor] = useState<"start" | "center" | "end">("end");
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <>
      <div className="mx-auto grid min-h-[360px] w-full max-w-2xl content-start gap-4 p-5">
        <header className="flex items-center gap-3 rounded-[12px] px-3 py-2 shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]">
          <span className="flex-none text-[14px] font-semibold">Workspace</span>
          <ExpandingSearch label="Search agents, docs and runs" placeholder="Search agents, docs and runs" items={ITEMS} suggestions={RECENT} anchor={anchor} onSelect={(i) => setPicked(i.title)} className="min-w-0 flex-1" />
        </header>
        <p role="status" className="text-[12px] text-muted-foreground">
          {picked ? `Opened “${picked}”.` : "Try “re”, “billing” or a word that matches nothing."}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Anchor">
            <SegmentedControl aria-label="Anchor" size="sm" value={anchor} onValueChange={(v) => setAnchor(v as "start" | "center" | "end")} options={ANCHORS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

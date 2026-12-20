"use client";

import { useState } from "react";
import { ToolCallCard } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import { Switch } from "@/components/ui/some-uiux/switch";
import type { Actor, Span } from "@/lib/some-uiux/types";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Find and replace";

const glyph = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ACTORS: Actor[] = [
  {
    id: "sh",
    type: "tool",
    label: "shell",
    icon: (
      <svg {...glyph}>
        <rect x="1.5" y="2.5" width="13" height="11" rx="2" />
        <path d="m4.5 6.5 2 1.5-2 1.5M8.5 10h3" />
      </svg>
    ),
  },
];

/** A coding agent renames a setting across a small app: one search, two in-place edits, and a third that misses its file. */
const T0 = 1_760_200_000_000;
const SPANS: Span[] = [
  {
    id: "s1",
    from: "agent",
    to: "sh",
    startedAt: T0,
    endedAt: T0 + 210,
    outcome: "success",
    summary: "Found the old spelling in 3 files",
    input: { command: "rg -l 'retrys|Retrys' src" },
    output: "src/net/client.ts\nsrc/net/backoff.ts\nsrc/settings/panel.tsx",
  },
  {
    id: "s2",
    from: "agent",
    to: "sh",
    startedAt: T0 + 300,
    endedAt: T0 + 340,
    outcome: "success",
    summary: "Renamed maxRetrys in the client and its backoff",
    input: { command: "sed -i -e 's/maxRetrys/maxRetries/g' -e 's/\\bretrys\\b/retries/' src/net/client.ts src/net/backoff.ts" },
  },
  {
    id: "s3",
    from: "agent",
    to: "sh",
    startedAt: T0 + 420,
    endedAt: T0 + 455,
    outcome: "success",
    summary: "Fixed the label and dropped a debug line",
    input: { command: "sed -i.bak 's/Max retrys/Max retries/I; s/ *console\\.debug(.*);//' src/settings/panel.tsx" },
  },
  {
    id: "s4",
    from: "agent",
    to: "sh",
    startedAt: T0 + 520,
    endedAt: T0 + 548,
    outcome: "failure",
    summary: "Tried the old docs page",
    input: { command: "sed -i 's/retrys/retries/g' docs/settings.md" },
    error: "sed: docs/settings.md: No such file or directory",
  },
];

export default function FindAndReplaceExample() {
  const [edits, setEdits] = useState(true);

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <div className="flex flex-col gap-1">
        {SPANS.map((span) => (
          // The two edits start open; the failed call opens by itself and shows no edits, since nothing changed.
          <ToolCallCard key={span.id} span={span} actors={ACTORS} sedEdits={edits} defaultOpen={span.id === "s2" || span.id === "s3" ? true : undefined} now={T0 + 600} />
        ))}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Find and replace">
            <Switch aria-label="Find and replace" checked={edits} onCheckedChange={setEdits} />
          </PanelRow>
        </PanelControls>
        <p className="text-center text-[12px] text-muted-foreground">The edits sit above the command as it was run</p>
      </ExamplePanel>
    </div>
  );
}

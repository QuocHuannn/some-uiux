"use client";

import { useState } from "react";
import { AgentMemory, type MemoryItem } from "@/components/ui/some-uiux/agent-memory/agent-memory";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agent Memory";

const NOW = Date.UTC(2026, 10, 27, 12, 0, 0);
const MIN = 60_000;
const H = 60 * MIN;
const D = 24 * H;

const SEED: MemoryItem[] = [
  {
    id: "m1", text: "Prefers short answers with the code first, then one line of why.", scope: "user", pinned: true,
    source: { id: "s-chat-1", label: "Chat: getting started", href: "#memory-source", kind: "chat" },
    createdAt: NOW - 21 * D, lastUsedAt: NOW - 24 * MIN, confidence: 0.92, useCount: 38,
    uses: [
      { id: "u1", label: "Answered a question about Tooltip props", href: "#memory-source", at: NOW - 24 * MIN },
      { id: "u2", label: "Drafted release notes", href: "#memory-source", at: NOW - 5 * H },
      { id: "u3", label: "Reviewed a pull request", at: NOW - 26 * H },
    ],
  },
  {
    id: "m2", text: "Working on the account settings page in this session.", scope: "session",
    source: { id: "s-session", label: "This session", href: "#memory-source", kind: "edit" },
    createdAt: NOW - 1 * H, lastUsedAt: NOW - 6 * MIN, confidence: 0.7, useCount: 1,
    uses: [{ id: "u4", label: "Edited the settings form", href: "#memory-source", at: NOW - 6 * MIN }],
  },
  {
    id: "m3", text: "The project uses Tailwind CSS v4 and Bun, never npm.", scope: "project",
    source: { id: "s-run-482", label: "Run #482", href: "#memory-source", kind: "run" },
    createdAt: NOW - 9 * D, lastUsedAt: NOW - 3 * H, confidence: 0.88, useCount: 2,
    uses: [
      { id: "u5", label: "Installed dependencies", href: "#memory-source", at: NOW - 3 * H },
      { id: "u6", label: "Set up the build", href: "#memory-source", at: NOW - 2 * D },
    ],
  },
  {
    id: "m4", text: "No em dashes in user-facing copy.", scope: "project",
    source: { id: "s-run-482", label: "Run #482", href: "#memory-source", kind: "run" },
    createdAt: NOW - 9 * D, lastUsedAt: NOW - 7 * H, confidence: 0.95, useCount: 12,
    uses: [
      { id: "u7", label: "Rewrote the pricing hero", href: "#memory-source", at: NOW - 7 * H },
      { id: "u8", label: "Edited the changelog", href: "#memory-source", at: NOW - 30 * H },
      { id: "u9", label: "Wrote onboarding emails", at: NOW - 3 * D },
    ],
  },
  {
    id: "m5", text: "The Team plan costs $149 at launch.", scope: "project",
    source: { id: "s-chat-2", label: "Chat: pricing page copy", href: "#memory-source", kind: "chat" },
    createdAt: NOW - 2 * D, confidence: 0.55,
  },
  {
    id: "m6", text: "Lifetime early price might be $49; not confirmed yet.", scope: "project",
    source: { id: "s-chat-2", label: "Chat: pricing page copy", href: "#memory-source", kind: "chat" },
    createdAt: NOW - 2 * D, confidence: 0.34,
  },
];

function Demo({ variant }: { variant: "default" | "compact" }) {
  const [items, setItems] = useState(SEED);
  return (
    <AgentMemory
      variant={variant}
      items={items}
      now={NOW}
      onEdit={(id, text) => setItems((l) => l.map((m) => (m.id === id ? { ...m, text } : m)))}
      onPin={(id, pinned) => setItems((l) => l.map((m) => (m.id === id ? { ...m, pinned } : m)))}
      onForget={(ids) => setItems((l) => l.filter((m) => !ids.includes(m.id)))}
    />
  );
}

export default function Example() {
  const [layout, setLayout] = useState("both");
  return (
    <div className="grid gap-6 py-2 lg:grid-cols-[minmax(0,1fr)_320px]">
      {layout === "both" && (
        <div className="flex min-w-0 flex-col gap-3">
          <Demo variant="default" />
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-3">
        <Demo variant="compact" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              size="sm"
              aria-label="Layout"
              value={layout}
              onValueChange={setLayout}
              options={[
                { value: "both", label: "Card and side panel" },
                { value: "panel", label: "Side panel only" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

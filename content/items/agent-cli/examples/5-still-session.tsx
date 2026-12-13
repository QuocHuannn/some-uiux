"use client";

import { useState } from "react";
import { AgentCli, DEFAULT_COMMANDS, PRESETS, PRESET_LABELS, type AgentCliPreset, type CliEntry, type SlashCommand } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { Select } from "@/components/ui/some-uiux/select";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Still session";

/** Lookout is a made-up plugin that searches a team's incident notes: its own tool, command and status segment. */
const HITS = [
  { path: "incidents/2026-11-28-checkout.md", score: 0.94 },
  { path: "postmortems/cart-cache.md", score: 0.77 },
  { path: "runbooks/scale-workers.md", score: 0.58 },
];

function Hits() {
  return (
    <ul aria-label="Matching notes" className="m-0 grid max-w-[58ch] list-none gap-px p-0">
      {HITS.map((h) => (
        <li key={h.path} className="flex min-w-0 items-center gap-[2ch]">
          <span className="min-w-0 flex-1 truncate text-[var(--cli-fg)]">{h.path}</span>
          <span aria-hidden className="h-1 w-12 flex-none overflow-hidden rounded-full bg-[var(--cli-border)]">
            <span className="block h-full rounded-full bg-[var(--cli-accent)]" style={{ width: `${h.score * 100}%` }} />
          </span>
          <span className="flex-none text-[var(--cli-muted)] tabular-nums">{h.score.toFixed(2)}</span>
        </li>
      ))}
    </ul>
  );
}

const ENTRIES: CliEntry[] = [
  { kind: "user", text: "/lookout why did checkout slow down on Friday" },
  { kind: "tool", tool: "Lookout.search", args: 'query: "checkout latency friday", limit: 3', result: <Hits />, summary: "3 notes" },
  {
    kind: "say",
    text: "It matches `incidents/2026-11-28-checkout.md`: the deploy evicted the cart cache, so every request went to the main DB for 14 minutes. The postmortem lists two follow-ups. Want me to open them as tickets?",
  },
];

const COMMANDS: SlashCommand[] = [{ name: "lookout", description: "Search the team's incident notes" }, ...DEFAULT_COMMANDS];

export default function StillSessionExample() {
  const [preset, setPreset] = useState<AgentCliPreset>("neutral");
  return (
    <>
      <AgentCli
        preset={preset}
        entries={ENTRIES}
        session={{ agent: "Agent", model: "Atlas 5", cwd: "~/code/kestrel-shop", tokens: 2870, cost: 0.009 }}
        input="/lo"
        commands={COMMANDS}
        statusSegments={(_, defaults) => [...defaults, { id: "lookout", label: "lookout ● 318 notes", tone: "ok" }]}
        height="auto"
        className="w-full"
      />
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

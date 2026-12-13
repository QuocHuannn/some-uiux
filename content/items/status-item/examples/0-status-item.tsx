"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { StatusItem } from "@/components/ui/some-uiux/status-item/status-item";
import { MenuBar, type MenuBarMenu } from "@/components/ui/some-uiux/menu-bar/menu-bar";
import { Button } from "@/components/ui/some-uiux/button";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StatusDot, type StatusDotState } from "@/components/ui/some-uiux/status-dot";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Status Item";

type RunState = "busy" | "blocked" | "failed" | "finished";
interface AgentRun {
  id: string;
  agent: string;
  state: RunState;
  /** What the agent is doing, or why it stopped. */
  detail: string;
  progress: number;
}

const SCENARIOS: Record<string, AgentRun[]> = {
  working: [
    { id: "r1", agent: "Web researcher", state: "busy", detail: "Reading source 6 of 11", progress: 54 },
    { id: "r2", agent: "Triage agent", state: "busy", detail: "Labelling 214 tickets", progress: 82 },
    { id: "r3", agent: "Citation checker", state: "finished", detail: "Done in 2m 14s", progress: 100 },
  ],
  blocked: [
    { id: "r1", agent: "Web researcher", state: "busy", detail: "Reading source 6 of 11", progress: 54 },
    { id: "r4", agent: "Email drafter", state: "blocked", detail: "Wants to send 14 emails to trial users", progress: 70 },
    { id: "r3", agent: "Citation checker", state: "finished", detail: "Done in 2m 14s", progress: 100 },
  ],
  failed: [
    { id: "r2", agent: "Triage agent", state: "failed", detail: "Rate limited by the model provider", progress: 38 },
    { id: "r3", agent: "Citation checker", state: "finished", detail: "Done in 2m 14s", progress: 100 },
  ],
  done: [
    { id: "r1", agent: "Web researcher", state: "finished", detail: "Done in 6m 02s", progress: 100 },
    { id: "r3", agent: "Citation checker", state: "finished", detail: "Done in 2m 14s", progress: 100 },
  ],
};

const MENUS: MenuBarMenu[] = [
  { id: "app", label: "Relay", strong: true, items: [{ id: "about", label: "About Relay" }, { id: "settings", label: "Settings…", shortcut: "⌘," }] },
  { id: "file", label: "File", items: [{ id: "new-chat", label: "New chat", shortcut: "⌘N" }] },
  { id: "view", label: "View", items: [{ id: "agents", label: "Agents", shortcut: "⌘1" }] },
];

const STATE_TEXT: Record<RunState, string> = { busy: "Working", blocked: "Needs you", failed: "Failed", finished: "Done" };

/** One status for the whole fleet: anything waiting on a person first, then failures, then work in progress. */
function overall(runs: AgentRun[], paused: boolean): StatusDotState {
  if (paused) return "idle";
  if (runs.some((r) => r.state === "blocked")) return "blocked";
  if (runs.some((r) => r.state === "failed")) return "failed";
  if (runs.some((r) => r.state === "busy")) return "busy";
  return "finished";
}

export default function StatusItemExample() {
  const [scenario, setScenario] = useState("blocked");
  const [runs, setRuns] = useState(SCENARIOS.blocked ?? []);
  const [paused, setPaused] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const busy = runs.filter((r) => r.state === "busy").length;
  const count = (state: RunState) => runs.filter((r) => r.state === state).length;
  const status = overall(runs, paused);
  const update = (id: string, patch: Partial<AgentRun>) => setRuns((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const summary = paused
    ? "Paused. Agents finish their current step, then wait."
    : status === "blocked"
      ? "One agent is waiting for your approval."
      : status === "failed"
        ? "A run stopped. Retry it or open the trace."
        : busy
          ? `${busy} running`
          : "All runs finished.";

  return (
    <>
      <div className="overflow-hidden rounded-[12px] border border-border bg-card">
        <MenuBar
          aria-label="Relay"
          menus={MENUS}
          onSelect={(item) => setNote(`Picked ${String(item.label)}`)}
          end={
            <StatusItem
              label="Agents"
              icon={<Sparkles />}
              status={status}
              statusLabel={paused ? "Paused" : undefined}
              defaultOpen
              text={
                // The text names the same state as the dot: what needs a person first, then failures, then work in progress.
                paused
                  ? "Paused"
                  : status === "blocked"
                    ? `${count("blocked")} needs you`
                    : status === "failed"
                      ? `${count("failed")} failed`
                      : busy
                        ? `${busy} running`
                        : undefined
              }
            >
              <div className="flex items-start justify-between gap-3 border-b border-border px-3 py-2.5">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="m-0 text-[13px] font-medium">Agents</p>
                  <p className="m-0 text-[12px] text-muted-foreground">{summary}</p>
                </div>
                <Switch aria-label="Pause all agents" label="Pause" checked={paused} onCheckedChange={setPaused} className="mt-0.5 flex-none gap-2 text-[12.5px] text-muted-foreground" />
              </div>
              <ul className="m-0 flex max-h-72 list-none flex-col overflow-y-auto p-1.5">
                {runs.map((r) => (
                  <li key={r.id} className="flex flex-col gap-1.5 rounded-[8px] px-1.5 py-2">
                    <div className="flex items-center gap-2">
                      <StatusDot state={paused && r.state === "busy" ? "idle" : r.state} pulse={false} label={false} />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{r.agent}</span>
                      <span className="flex-none text-[12px] text-muted-foreground">{paused && r.state === "busy" ? "Paused" : STATE_TEXT[r.state]}</span>
                    </div>
                    <p className="m-0 pl-4 text-[12px] text-muted-foreground">{r.detail}</p>
                    {r.state === "busy" && (
                      <Progress aria-label={`${r.agent} progress`} value={r.progress} size="sm" tone={paused ? "neutral" : "info"} className="pl-4" />
                    )}
                    {r.state === "blocked" && (
                      <div className="flex gap-1.5 pl-4">
                        <Button size="xs" onClick={() => update(r.id, { state: "busy", detail: "Sending 14 emails", progress: 72 })}>
                          Approve
                        </Button>
                        <Button size="xs" variant="ghost" onClick={() => update(r.id, { state: "failed", detail: "Stopped: you declined the send" })}>
                          Decline
                        </Button>
                      </div>
                    )}
                    {r.state === "failed" && (
                      <div className="flex gap-1.5 pl-4">
                        <Button size="xs" variant="secondary" onClick={() => update(r.id, { state: "busy", detail: "Retrying from the last step", progress: 40 })}>
                          Retry
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between gap-2 border-t border-border p-1.5">
                <Button size="xs" variant="ghost" onClick={() => setNote("Opened the agents dashboard")}>
                  Open dashboard
                </Button>
                <Button size="xs" variant="ghost" onClick={() => setNote("Opened agent settings")}>
                  Settings…
                </Button>
              </div>
            </StatusItem>
          }
        />
        {/* Tall enough for the open panel, so a first look shows the item at work without covering the page. */}
        <div className="flex min-h-[27rem] flex-col justify-end p-5">
          <p role="status" className="m-0 min-h-4 text-[12px] text-muted-foreground">
            {note ?? "The sparkle opens the agents panel; its dot and text show the most urgent state."}
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Agents">
            <SegmentedControl
              aria-label="Agents"
              size="sm"
              value={scenario}
              onValueChange={(v) => {
                setScenario(v);
                setRuns(SCENARIOS[v] ?? []);
                setPaused(false);
              }}
              options={[
                { value: "working", label: "Working" },
                { value: "blocked", label: "Needs you" },
                { value: "failed", label: "Failed" },
                { value: "done", label: "All done" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

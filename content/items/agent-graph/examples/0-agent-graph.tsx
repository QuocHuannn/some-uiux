"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AgentGraph, type AgentGraphHandle, type AgentGraphLayout } from "@/components/ui/some-uiux/agent-graph/agent-graph";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { createAgentRun, type AgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent } from "@/lib/some-uiux/types";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Agent Graph";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

type Scenario = "10" | "20" | "45" | "grow";

const toolId = (label: string) => `tool-${label.toLowerCase().replace(/\s+/g, "-")}`;

interface AgentDef {
  id: string;
  label: string;
  model: string;
  spend: number;
  parent: string;
  tools: string[];
}

const CORE: AgentDef[] = [
  { id: "researcher", label: "Researcher", model: "Lumen 2 Pro", spend: 0.12, parent: "orchestrator", tools: ["Pagebook"] },
  { id: "writer", label: "Writer", model: "Atlas 5", spend: 0.08, parent: "orchestrator", tools: [] },
  { id: "coder", label: "Coder", model: "Nova 5", spend: 0.19, parent: "orchestrator", tools: [] },
];
const LEAD_TOOLS = ["Web search", "Forge", "Main DB", "Huddle"];

const EXTRA_AGENTS: AgentDef[] = [
  { id: "reviewer", label: "Reviewer", model: "Atlas Max 5", spend: 0.06, parent: "orchestrator", tools: ["Ticketry", "Canvasly"] },
  { id: "analyst", label: "Analyst", model: "Nova 5", spend: 0.09, parent: "orchestrator", tools: ["Paylane", "Python"] },
  { id: "planner", label: "Planner", model: "Lumen 2 Pro", spend: 0.04, parent: "orchestrator", tools: ["Ticketry"] },
  { id: "support", label: "Support", model: "Atlas 5", spend: 0.05, parent: "orchestrator", tools: ["Mail", "Helpdesk"] },
  { id: "ops", label: "Ops", model: "Nova 5", spend: 0.07, parent: "orchestrator", tools: ["Containers", "Cache", "Cloud"] },
  { id: "growth", label: "Growth", model: "Atlas Max 5", spend: 0.03, parent: "orchestrator", tools: ["Leadbook", "Tables"] },
  { id: "design", label: "Designer", model: "Lumen 2 Pro", spend: 0.05, parent: "orchestrator", tools: ["Canvasly", "Browser"] },
  { id: "data", label: "Data", model: "Nova 5", spend: 0.08, parent: "analyst", tools: ["Notebook", "Search index"] },
  { id: "qa", label: "QA", model: "Atlas 5", spend: 0.04, parent: "coder", tools: ["Shell", "Errorwatch"] },
  { id: "docs", label: "Docs", model: "Atlas Max 5", spend: 0.03, parent: "writer", tools: ["Drive"] },
];

function build(scenario: Scenario): { actors: Actor[]; links: [string, string][] } {
  const agents = [...CORE, ...(scenario === "10" || scenario === "grow" ? [] : EXTRA_AGENTS.slice(0, scenario === "20" ? 5 : EXTRA_AGENTS.length))];
  const leadTools = [...LEAD_TOOLS, ...(scenario === "45" ? ["Deployhub", "Pulsewatch", "Community", "Calendar", "SQL DB", "Docs DB"] : [])];
  const actors: Actor[] = [
    { id: "you", type: "human", label: "You" },
    { id: "orchestrator", type: "agent", label: "Orchestrator", model: "Atlas Max 5", spend: 0.1, root: true },
  ];
  const links: [string, string][] = [["you", "orchestrator"]];
  const seen = new Set<string>();
  const addTool = (label: string, owner: string) => {
    const id = toolId(label);
    if (seen.has(id)) return;
    seen.add(id);
    actors.push({ id, type: "tool", label });
    links.push([owner, id]);
  };
  for (const a of agents) {
    actors.push({ id: a.id, type: "agent", label: a.label, model: a.model, spend: a.spend });
    links.push([a.parent, a.id]);
  }
  for (const t of leadTools) addTool(t, "orchestrator");
  for (const a of agents) for (const t of a.tools) addTool(t, a.id);
  if (scenario === "45") {
    // Fill up to ~45 nodes with sub-agents of sub-agents and their tools.
    const names = ["Scraper", "Summariser", "Linter", "Tester", "Deployer", "Triager", "Translator", "Archivist"];
    names.forEach((n, i) => {
      const id = `sub-${i}`;
      actors.push({ id, type: "agent", label: n, model: i % 2 ? "Atlas 5" : "Nova 5", spend: 0.02 });
      links.push([agents[i % agents.length].id, id]);
    });
  }
  return { actors, links };
}

function useGraphRun(scenario: Scenario): AgentRun {
  const run = useMemo(() => createAgentRun(), []);
  useEffect(() => {
    const { actors, links } = build(scenario);
    const now = Date.now();
    run.emit([
      { type: "reset" },
      ...actors.map((actor): AgentEvent => ({ type: "actor", actor })),
      ...links.map(([from, to]): AgentEvent => ({ type: "link", from, to })),
      

      { type: "span.start", id: "seed-2", from: "orchestrator", to: "researcher", summary: "Compare pricing pages", at: now - 1200 },
    ]);
  }, [run, scenario]);
  return run;
}

export default function AgentGraphExample() {
  const [layout, setLayout] = useState<AgentGraphLayout>("tree");
  const [scenario, setScenario] = useState<Scenario>("10");
  const [sim, setSim] = useState(true);
  const [fixed, setFixed] = useState(false);
  const [needsYou, setNeedsYou] = useState(false);
  const [fails, setFails] = useState(false);
  const graph = useRef<AgentGraphHandle>(null);
  const run = useGraphRun(scenario);

  // The simulation: a call between a linked pair every second or so; each answers back.
  useEffect(() => {
    if (!sim) return;
    let n = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const loop = setInterval(() => {
      const { links } = build(scenario);
      const pairs = links.filter(([a]) => a !== "you");
      const [from, to] = pairs[(n * 7 + 3) % pairs.length];
      const id = `sim-${scenario}-${n++}`;
      run.emit({ type: "span.start", id, from, to, summary: "Working" });
      const t = setTimeout(() => {
        timers.delete(t);
        run.emit({ type: "span.end", id });
      }, 700 + ((n * 211) % 900));
      timers.add(t);
    }, 1100);
    return () => {
      clearInterval(loop);
      timers.forEach(clearTimeout);
    };
  }, [sim, scenario, run]);

  useEffect(() => {
    run.emit({ type: "actor", actor: { id: "writer", type: "agent", label: "Writer", state: needsYou ? "blocked" : "idle", activity: needsYou ? "Waiting for your approval" : undefined } });
  }, [needsYou, run, scenario]);
  useEffect(() => {
    run.emit({ type: "actor", actor: { id: "coder", type: "agent", label: "Coder", state: fails ? "failed" : "idle", activity: fails ? "Tests failed" : undefined } });
    if (fails) {
      const id = `fail-${Date.now()}`;
      run.emit([{ type: "span.start", id, from: "orchestrator", to: "coder", summary: "Run the tests" }, { type: "span.end", id, outcome: "failure", error: "3 tests failed" }]);
    }
  }, [fails, run, scenario]);

  return (
    <>
      <AgentGraph
        ref={graph}
        key={`${scenario}-${layout}-${fixed}`}
        run={run}
        layout={layout}
        height={fixed ? 420 : undefined}
        intro={scenario === "grow" ? "grow" : false}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={layout}
              onValueChange={(v) => setLayout(v as AgentGraphLayout)}
              options={[
                { value: "tree", label: "Tree" },
                { value: "horizontal", label: "Horizontal" },
                { value: "center", label: "Center" },
                { value: "radial", label: "Radial" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Scenario">
            <SegmentedControl
              aria-label="Scenario"
              size="sm"
              value={scenario}
              onValueChange={(v) => setScenario(v as Scenario)}
              options={[
                { value: "10", label: "10 nodes" },
                { value: "20", label: "~20 nodes" },
                { value: "45", label: "~45 nodes" },
                { value: "grow", label: "Grow from You" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={sim} icon={sim ? <Check /> : undefined} className={sim ? PRESSED : UNPRESSED} onClick={() => setSim((v) => !v)}>
            Run the simulation
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={fixed} icon={fixed ? <Check /> : undefined} className={fixed ? PRESSED : UNPRESSED} onClick={() => setFixed((v) => !v)}>
            Fixed frame
          </Button>
          <span className="flex-1" />
          <Button variant="secondary" size="sm" aria-pressed={needsYou} className={needsYou ? PRESSED : undefined} onClick={() => setNeedsYou((v) => !v)}>
            Writer needs you
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={fails} className={fails ? PRESSED : undefined} onClick={() => setFails((v) => !v)}>
            Coder fails
          </Button>
          <Button variant="secondary" size="sm" onClick={() => graph.current?.replayIntro()}>
            Replay intro
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { AgentHandoff } from "@/components/ui/some-uiux/agent-handoff/agent-handoff";
import { Button } from "@/components/ui/some-uiux/button";
import { createAgentRun, type AgentRun } from "@/lib/some-uiux/run";
import type { AgentEvent, TaskItem } from "@/lib/some-uiux/types";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Agent Handoff";

const TOOLS = ["Pagebook", "Forge", "Huddle"];
const toolId = (label: string) => `tool-${label.toLowerCase()}`;

/** The three jobs that pass through the relay, the tool each is made in, and what is handed along at each step. */
const JOBS: { key: string; title: string; tool: string; brief: TaskItem[]; draft: TaskItem[] }[] = [
  {
    key: "macro",
    title: "Support macro for refunds",
    tool: "Huddle",
    brief: [
      { id: "replies", label: "50 good replies", kind: "data" },
      { id: "policy", label: "refund-policy.md", kind: "file" },
    ],
    draft: [
      { id: "draft", label: "Macro draft", kind: "file" },
      { id: "tone", label: "Tone: warm", kind: "note" },
    ],
  },
  {
    key: "notes",
    title: "API release notes",
    tool: "Forge",
    brief: [
      { id: "prs", label: "PRs #120–#141", kind: "link" },
      { id: "changelog", label: "Changelog v1", kind: "file" },
    ],
    draft: [
      { id: "draft", label: "Draft v2", kind: "file" },
      { id: "examples", label: "3 examples", kind: "note" },
      { id: "thread", label: "#eng-internal thread", kind: "link", lost: { reason: "Private channel: the writer had no access" } },
    ],
  },
  {
    key: "onboarding",
    title: "Onboarding email",
    tool: "Pagebook",
    brief: [
      { id: "funnel", label: "Activation funnel", kind: "data" },
      { id: "welcome", label: "Welcome email v3", kind: "file" },
    ],
    draft: [
      { id: "draft", label: "Email draft", kind: "file" },
      { id: "subjects", label: "Subject lines × 4", kind: "note" },
    ],
  },
];

/** A task on `actor` from `from` to `to` seconds (relative to `t0`), with one call into its tool. */
function task(t0: number, id: string, actor: string, title: string, tool: string, from: number, to?: number, end?: Omit<Extract<AgentEvent, { type: "task.end" }>, "type" | "id" | "at">): AgentEvent[] {
  const at = (s: number) => t0 + s * 1000;
  const events: AgentEvent[] = [
    { type: "task.start", id, actor, title, at: at(from) },
    { type: "span.start", id: `${id}-call`, from: actor, to: toolId(tool), at: at(from + 0.5) },
  ];
  if (to !== undefined) events.push({ type: "span.end", id: `${id}-call`, at: at(to - 0.5) }, { type: "task.end", id, at: at(to), ...end });
  return events;
}

/**
 * Researcher briefs, Writer drafts, Reviewer checks: three jobs passed down the relay. The reviewer flags the
 * onboarding email, a link was lost on the release notes, and the researcher has moved on to a new job.
 */
function story(t0: number): AgentEvent[] {
  return [
    { type: "reset" },
    { type: "actor", actor: { id: "researcher", type: "agent", label: "Researcher", model: "Atlas Max 5", spend: 0.84, description: "Finds the sources, pulls the facts and decides the angle." } },
    { type: "actor", actor: { id: "writer", type: "agent", label: "Writer", model: "Nova 5", spend: 0.31, description: "Turns the brief into a first draft in the team's voice." } },
    { type: "actor", actor: { id: "reviewer", type: "agent", label: "Reviewer", model: "Lumen 2 Pro", spend: 0.12, description: "Checks every claim against its source before it ships." } },
    ...TOOLS.map((label): AgentEvent => ({ type: "actor", actor: { id: toolId(label), type: "tool", label } })),
    ...JOBS.flatMap((j, i) => {
      const s = i * 6;
      return [
        ...task(t0, `r-${j.key}`, "researcher", j.title, j.tool, s, s + 5, { handoffTo: "writer", handoffItems: j.brief }),
        ...task(t0, `w-${j.key}`, "writer", j.title, j.tool, s + 6, s + 9, { handoffTo: "reviewer", handoffItems: j.draft }),
        ...task(t0, `v-${j.key}`, "reviewer", j.title, j.tool, s + 9.5, j.key === "onboarding" ? s + 13 : s + 11, j.key === "onboarding" ? { outcome: "failure", summary: "Two claims have no source" } : {}),
      ];
    }),
    ...task(t0, "r-reply", "researcher", "Reply to churned team", "Huddle", 18),
  ];
}

/** Plays the relay from the start, at speed: each job is briefed, drafted and reviewed in turn. */
function play(run: AgentRun): () => void {
  const now = Date.now();
  const events = story(now);
  const timers = [setTimeout(() => run.emit(events.filter((e) => e.type === "reset" || e.type === "actor")), 0)];
  for (const e of events) {
    if (!("at" in e) || e.at === undefined) continue;
    timers.push(setTimeout(() => run.emit({ ...e, at: undefined } as AgentEvent), e.at - now));
  }
  return () => timers.forEach(clearTimeout);
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function AgentHandoffExample() {
  const run = useMemo(() => createAgentRun(), []);
  const [playing, setPlaying] = useState(true);

  // Settled on first paint, then the relay replays from the start while "Run the simulation" is on.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    run.emit(story(Date.now() - 23_000));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- demo state set once on mount
    setSettled(true);
  }, [run]);
  useEffect(() => {
    if (!playing || !settled) return;
    let stop = () => {};
    const loop = () => {
      stop = play(run);
    };
    const id = setInterval(loop, 26_000);
    return () => {
      clearInterval(id);
      stop();
    };
  }, [playing, settled, run]);

  return (
    <>
      <AgentHandoff run={run} verb={(agent) => (agent === "researcher" ? "Researching" : agent === "writer" ? "Drafting" : "Reviewing")} />
      <p className="mt-2.5 text-xs text-muted-foreground">Hover an agent to follow its lines. Drag a handoff onto a later agent, or focus it and press Space.</p>
      <ExamplePanel>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={playing} icon={playing ? <Check /> : undefined} className={playing ? PRESSED : UNPRESSED} onClick={() => setPlaying((v) => !v)}>
            Run the simulation
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

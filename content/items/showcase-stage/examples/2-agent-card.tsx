"use client";

import { ShowcaseStage } from "@/components/ui/some-uiux/illustrations/showcase-stage/showcase-stage";
import { AgentCardSubject, PEERS, RESEARCHER } from "@/components/ui/some-uiux/illustrations/inspect/inspect";
import type { Actor, Span } from "@/lib/some-uiux/types";

export const title = "Agent card";

// The card shows how long each call took, not when it ran, so the calls can start at a fixed time.
const span = (id: string, from: string, to: string, summary: string, ms: number): Span => ({ id, from, to, startedAt: 0, endedAt: ms, outcome: "success", summary });

export default function AgentCardExample() {
  const calls = [span("s1", "researcher", "fetch", "pricing page", 412), span("s2", "researcher", "search", "3 results", 286), span("s3", "writer", "researcher", "brief", 1840)];
  const researcher: Actor = { ...RESEARCHER, state: "busy", activity: "reading 4 sources", spend: 0.42 };
  const writer: Actor = { id: "writer", type: "agent", label: "Writer", state: "busy", activity: "drafting the brief", spend: 0.18 };
  const planner: Actor = { id: "planner", type: "agent", label: "Planner", state: "finished", activity: "plan sent to Researcher", spend: 0.07 };
  return (
    <div className="w-full px-4 py-10 sm:px-8 sm:py-14">
      <ShowcaseStage
        label="Agent card, with notes"
        before={<AgentCardSubject actor={planner} state="finished" recent={calls.slice(0, 2)} peers={PEERS} spansPerMinute={2} />}
        after={<AgentCardSubject actor={writer} state="busy" recent={calls.slice(1)} peers={PEERS} spansPerMinute={3} />}
        comments={[
          { target: "p", text: "Live state, spend and what it is doing now" },
          { target: "ul > li:first-child", text: "Every call, with how long it took" },
          { target: (root) => root.firstElementChild?.lastElementChild, text: "Calls in the last minute, at a glance" },
        ]}
      >
        <AgentCardSubject actor={researcher} state="busy" recent={calls} peers={PEERS} spansPerMinute={6} />
      </ShowcaseStage>
    </div>
  );
}

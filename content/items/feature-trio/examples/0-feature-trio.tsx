"use client";

import { AgentCursors, type CursorDoc, type Presence, type Suggestion } from "@/components/ui/some-uiux/agent-cursors/agent-cursors";
import { FeatureTrio } from "@/components/ui/some-uiux/blocks/marketing/feature-trio";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { UptimeBar, type UptimeDay } from "@/components/ui/some-uiux/uptime-bar/uptime-bar";
import { dayRange } from "@/components/ui/some-uiux/uptime-bar/uptime-bar-utils";
import type { Actor } from "@/lib/some-uiux/types";

export const title = "Feature Trio";

const TITLE = "Harbor 3.2 release notes";
const SEARCH = "Search across 10,000 notes in under a second";

const DOC: CursorDoc = {
  path: "Harbor / Releases / 3.2",
  blocks: [
    { id: "title", type: "heading", text: TITLE },
    { id: "b1", type: "paragraph", text: "\u00a0" },
    { id: "b2", type: "bullet", text: SEARCH },
    { id: "b3", type: "paragraph", text: "\u00a0" },
  ],
};

const SUGGESTIONS: Suggestion[] = [
  { id: "p1", agentId: "editor", blockId: "title", range: [TITLE.indexOf("release notes"), TITLE.length], insert: "brings sync that keeps up" },
  { id: "p2", agentId: "fact", blockId: "b2", range: [SEARCH.indexOf("10,000"), SEARCH.indexOf("10,000") + 6], insert: "50,000" },
];

const PRESENCE: Record<string, Presence> = {
  editor: { target: "p1", action: "Sharpening the title" },
  fact: { target: "p2", action: "Fixing the number" },
  coder: { away: true },
  designer: { away: true },
};

const ACTORS: Actor[] = [
  { id: "editor", label: "Editor", type: "agent", root: true, spend: 0.18 },
  { id: "fact", label: "Fact-checker", type: "agent", spend: 0.07 },
  { id: "coder", label: "Coder", type: "agent", spend: 0.11 },
  { id: "designer", label: "Designer", type: "agent", spend: 0.05 },
];

const DAYS: UptimeDay[] = dayRange("2026-11-15", 60).map((date) => {
  if (date === "2026-10-10") return { date, status: "degraded", downtimeMinutes: 41, note: "Slow tool calls after a deploy." };
  if (date === "2026-10-28") return { date, status: "down", downtimeMinutes: 9, note: "Model endpoint failed over." };
  return { date, status: "up" };
});

export default function FeatureTrioExample() {
  return (
    <FeatureTrio
      title="One place for the work your agents do"
      cards={[
        {
          mark: "Collaborate",
          lead: "Your agents edit beside you.",
          text: "Each one has a name, a cursor and a reason, and every change waits for your yes.",
          visual: <AgentCursors actors={ACTORS} doc={DOC} suggestions={SUGGESTIONS} presence={PRESENCE} typing={false} />,
        },
        {
          mark: "Monitor",
          lead: "Know when a run slows down.",
          text: "Uptime and spend sit next to the work, not in another tab.",
          visual: (
            <div className="flex flex-col gap-4">
              <p className="flex items-baseline gap-3">
                <span className="text-[40px] leading-none font-semibold tracking-[-0.03em] tabular-nums">99.97%</span>
                <span className="text-[13px] text-muted-foreground">uptime</span>
              </p>
              <UptimeBar days={DAYS} label="Run API" sublabel="60 days" showUptime={false} quiet />
            </div>
          ),
        },
        {
          mark: "Ask",
          lead: "Ask in plain words.",
          text: "The answer comes back with the trace it came from.",
          visual: (
            <div className="flex flex-col gap-4">
              <ChatComposer footer={false} placeholder="Ask your agent" defaultValue="Why did checkout p95 spike at 02:14?" onSubmit={() => {}} />
              <div className="flex flex-col gap-2 px-1" aria-hidden="true">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-3/5" />
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}

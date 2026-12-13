"use client";

import { useState } from "react";
import { ChangelogTimeline } from "@/components/ui/some-uiux/blocks/content/changelog-timeline";
import type { ChangelogEntry } from "@/components/ui/some-uiux/blocks/content/changelog-feed";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Changelog Timeline";

const ENTRIES: ChangelogEntry[] = [
  {
    id: "v2-6-0-digest",
    version: "2.6.0",
    date: "2026-11-10",
    title: "A weekly digest of every run",
    tags: ["new"],
    summary: "One email on Monday with what ran, what failed and what is waiting for you.",
    blocks: [
      { type: "p", text: "The digest groups runs by workspace and lists the three that need a decision first." },
      { type: "ul", items: ["Turn it on under Settings, Notifications.", "Pick the day and the time zone.", "Reply-to goes to your workspace owner."] },
    ],
    links: [{ label: "Notification settings", href: "#settings" }],
  },
  { id: "v2-6-0-sort", version: "2.6.0", date: "2026-11-10", title: "Sort runs by cost", tags: ["improved"], summary: "The runs table sorts by spend, and remembers your choice." },
  {
    id: "v2-5-2-timeout",
    version: "2.5.2",
    date: "2026-11-04",
    title: "Long tool calls no longer time out at 30 seconds",
    tags: ["fixed"],
    summary: "A tool that streams progress now keeps its run alive until it finishes or you stop it.",
    blocks: [{ type: "p", text: "Before, a call that sent no bytes for 30 seconds was cut, even when it reported progress." }],
    note: { title: "Upgrade", text: "Set toolTimeoutMs if you relied on the old limit." },
  },
  {
    id: "v2-5-0-plans",
    version: "2.5.0",
    date: "2026-10-22",
    title: "Approve a plan before a run starts",
    tags: ["new"],
    summary: "Agents show their plan first. You approve, edit a step or stop it.",
    media: { alt: "The plan view with three steps and an Approve button", caption: "The plan view." },
    blocks: [
      { type: "p", text: "Plans are optional per agent. Turn them on for the ones that touch money or customers." },
      { type: "callout", tone: "tip", text: "Start with approval on for new agents and relax it once you trust them." },
    ],
    links: [{ label: "Plan view docs", href: "#plans" }],
  },
  { id: "v2-5-0-search", version: "2.5.0", date: "2026-10-22", title: "Search across runs from anywhere", tags: ["improved"], summary: "Press the shortcut on any page and search runs, agents and tools together." },
  { id: "v2-4-1-export", version: "2.4.1", date: "2026-10-09", title: "CSV export keeps leading zeros", tags: ["fixed"], summary: "Ids like 007 were exported as 7. They are now written as text." },
  {
    id: "v2-4-0-teams",
    version: "2.4.0",
    date: "2026-09-30",
    title: "Teams and roles",
    tags: ["new", "improved"],
    summary: "Invite people, give them a role per workspace and see who changed what.",
    blocks: [{ type: "ul", items: ["Owner, Admin, Member and Viewer roles.", "An audit log of changes, filterable by person.", "Single sign-on on the Business plan."] }],
    links: [{ label: "Roles", href: "#roles" }],
  },
  { id: "v2-3-3-dark", version: "2.3.3", date: "2026-09-18", title: "Charts follow the dark theme", tags: ["fixed"], summary: "Axis labels were unreadable on a dark background." },
  {
    id: "v2-3-0-budgets",
    version: "2.3.0",
    date: "2026-09-03",
    title: "Budgets per agent",
    tags: ["new"],
    summary: "Set a monthly limit and Relaybox pauses the agent when it is reached.",
    blocks: [{ type: "p", text: "You get an email at 80% and a pause at 100%. Resume from the agent page." }],
  },
  {
    id: "v2-2-0-api",
    version: "2.2.0",
    date: "2026-08-19",
    title: "A public API for runs",
    tags: ["new"],
    summary: "List, start and stop runs over HTTP with a personal token.",
    links: [{ label: "API reference", href: "#api" }],
  },
  {
    id: "v2-2-0-breaking",
    version: "2.2.0",
    date: "2026-08-19",
    title: "Run ids are now strings",
    tags: ["breaking"],
    summary: "Ids in webhooks and exports changed from numbers to strings like run_9f2k.",
    note: { title: "Migration", text: "Read ids as strings. Old numeric ids still resolve for 90 days." },
  },
  { id: "v2-1-2-mobile", version: "2.1.2", date: "2026-07-28", title: "The sidebar opens on small screens", tags: ["fixed"], summary: "The menu button did nothing below 640px." },
  {
    id: "v2-1-0-tools",
    version: "2.1.0",
    date: "2026-07-08",
    title: "Connect tools in two clicks",
    tags: ["new", "improved"],
    summary: "Pick a tool from the list, sign in and choose what agents may do with it.",
    media: { alt: "The tools list with a Connect button on each row" },
  },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function ChangelogTimelineExample() {
  const [expand, setExpand] = useState<"one" | "many">("many");
  const [filter, setFilter] = useState(true);
  const [latest, setLatest] = useState(true);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);

  return (
    <>
      <div ref={setRoot} className="h-[640px] overflow-y-auto px-4 py-6 sm:px-6">
        <ChangelogTimeline
          entries={ENTRIES}
          description="What changed in Relaybox, month by month."
          expand={expand}
          filter={filter}
          latest={latest}
          scrollRoot={root}
          actions={<Button variant="secondary" size="md">Subscribe</Button>}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Details open">
            <SegmentedControl
              aria-label="Details open"
              size="sm"
              value={expand}
              onValueChange={(v) => setExpand(v as "one" | "many")}
              options={[
                { value: "many", label: "Many at once" },
                { value: "one", label: "One at a time" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={filter} icon={filter ? <Check /> : undefined} className={filter ? PRESSED : UNPRESSED} onClick={() => setFilter((o) => !o)}>
            Filter chips
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={latest} icon={latest ? <Check /> : undefined} className={latest ? PRESSED : UNPRESSED} onClick={() => setLatest((o) => !o)}>
            Latest line
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

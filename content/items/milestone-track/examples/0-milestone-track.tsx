"use client";

import { useId, useState } from "react";
import { MilestoneTrack, type Milestone } from "@/components/ui/some-uiux/milestone-track/milestone-track";
import { IssueStatusGlyph, type IssueStatus } from "@/components/ui/some-uiux/issue-chip";

export const title = "Milestone Track";

const MILESTONES: Milestone[] = [
  { id: "research", title: "Research", due: "Oct 16", state: "done" },
  { id: "prototype", title: "Prototype", due: "Nov 6", state: "done" },
  { id: "private-beta", title: "Private beta", due: "Dec 4", state: "active", progress: 0.6, meta: "4 open" },
  { id: "public-beta", title: "Public beta", due: "Jan 15", state: "upcoming", progress: 0.1, meta: "9 open" },
  { id: "launch", title: "Launch", due: "Feb 3", state: "upcoming", progress: 0, meta: "3 open" },
];

const TASKS: { id: string; title: string; status: IssueStatus; milestone: string }[] = [
  { id: "BTA-12", title: "Invite the first 50 teams", status: "in-progress", milestone: "private-beta" },
  { id: "BTA-14", title: "Feedback button in the app", status: "in-review", milestone: "private-beta" },
  { id: "BTA-15", title: "Crash reports to the on-call channel", status: "todo", milestone: "private-beta" },
  { id: "BTA-16", title: "Beta terms page", status: "todo", milestone: "private-beta" },
  { id: "BTA-9", title: "Usage limits for beta workspaces", status: "done", milestone: "private-beta" },
  { id: "BTA-21", title: "Waitlist import", status: "todo", milestone: "public-beta" },
  { id: "BTA-22", title: "Pricing page draft", status: "backlog", milestone: "public-beta" },
  { id: "BTA-24", title: "Status page", status: "todo", milestone: "public-beta" },
  { id: "LCH-3", title: "Launch post", status: "backlog", milestone: "launch" },
  { id: "LCH-5", title: "Press kit", status: "backlog", milestone: "launch" },
  { id: "PRT-8", title: "Clickable prototype", status: "done", milestone: "prototype" },
  { id: "RSC-2", title: "Twelve customer interviews", status: "done", milestone: "research" },
];

export default function MilestoneTrackExample() {
  const [value, setValue] = useState<string | null>("private-beta");
  const listId = useId();
  const rows = value ? TASKS.filter((t) => t.milestone === value) : TASKS;
  return (
    <div className="mx-auto w-full max-w-[680px] overflow-hidden rounded-2xl border bg-card">
      <MilestoneTrack milestones={MILESTONES} value={value} onValueChange={setValue} controls={listId} label="Beta milestones" />
      <ul id={listId} aria-label={value ? `Tasks in ${MILESTONES.find((m) => m.id === value)?.title}` : "All tasks"} className="max-h-[300px] overflow-y-auto border-t">
        {rows.map((t) => (
          <li key={t.id} className="flex h-[37px] items-center gap-3 border-b px-6 text-[13.5px] last:border-b-0">
            <IssueStatusGlyph status={t.status} label={t.status.replace("-", " ")} />
            <span className="w-[52px] flex-none text-muted-foreground tabular-nums">{t.id}</span>
            <span className="truncate">{t.title}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

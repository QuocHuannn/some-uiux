"use client";

/** Triage: new issues from the branches with what the Sorter proposes (project, milestone, owner, priority, labels) and why. Change any pill, then approve to create the task. */
import { AgentInbox } from "@/components/ui/some-uiux/agent-inbox/agent-inbox";
import type { InboxItem } from "@/components/ui/some-uiux/agent-inbox/agent-inbox-utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { PillPicker } from "@/components/ui/some-uiux/pill-picker";
import { LABELS, NOW, PRIORITIES, PROJECTS, type NewIssue, type Priority, type Proposal } from "./projects-app-data";
import { Face, PriorityIcon, ProjectMark, RouteLink, TaskKey, useApp } from "./projects-app-parts";
import { milestoneInfo, milestonesOf, milestoneOf, nameOf, projectOf } from "./projects-app-utils";

function ProposalCard({ issue }: { issue: NewIssue }) {
  const { tasks, people, editProposal } = useApp();
  const p = issue.proposal;
  const set = (patch: Partial<Proposal>) => editProposal(issue.id, { ...p, ...patch });
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <p className="text-[13px] font-medium">Sorter proposes</p>
      <div className="flex flex-wrap gap-1.5">
        <PillPicker
          label="Project"
          size="sm"
          value={[p.project]}
          options={PROJECTS.map((x) => ({ value: x.id, label: x.name, icon: <ProjectMark project={x.id} size={14} /> }))}
          onChange={([v]) => {
            if (!v || v === p.project) return;
            const m = milestoneInfo(v, tasks).find((x) => x.state === "active") ?? milestoneInfo(v, tasks)[0];
            set({ project: v, milestone: m?.id ?? "" });
          }}
        />
        <PillPicker label="Milestone" size="sm" value={[p.milestone]} options={milestonesOf(p.project).map((m) => ({ value: m.id, label: m.title }))} onChange={([v]) => v && set({ milestone: v })} />
        <PillPicker
          label="Owner"
          size="sm"
          emptyText="No owner"
          value={p.owner ? [p.owner] : []}
          options={people.map((x) => ({ value: x.id, label: x.name, icon: <Face id={x.id} size="xs" className="size-3.5!" /> }))}
          onChange={([v]) => set({ owner: v })}
        />
        <PillPicker
          label="Priority"
          size="sm"
          value={[p.priority]}
          options={PRIORITIES.map((x) => ({ value: x.id, label: x.title, icon: <PriorityIcon priority={x.id} /> }))}
          onChange={([v]) => v && set({ priority: v as Priority })}
        />
        <PillPicker label="Labels" size="sm" multiple value={p.labels} options={LABELS.map((l) => ({ value: l, label: l }))} onChange={(v) => set({ labels: v })} />
      </div>
      <p className="text-[13px] leading-5 text-muted-foreground">{issue.why}</p>
      <p className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted-foreground">
        Read
        {issue.read.map((id) => (
          <RouteLink key={id} to={{ screen: "task", id }} className="px-0.5 hover:text-foreground">
            <TaskKey id={id} className="text-foreground underline decoration-foreground/30 underline-offset-2" />
          </RouteLink>
        ))}
      </p>
    </div>
  );
}

export function TriageScreen() {
  const { issues, approveIssue, dismissIssue } = useApp();
  const items: InboxItem[] = issues.map((i) => ({
    id: i.id,
    kind: "custom",
    label: "New issue",
    agent: "Sorter",
    title: i.title,
    createdAt: i.at,
    summary: `${i.from} · ${projectOf(i.proposal.project)?.name ?? ""}, ${milestoneOf(i.proposal.milestone)?.title ?? ""}`,
    urgency: i.proposal.priority === "urgent" || i.proposal.priority === "high" ? "high" : "normal",
    unread: i.unread,
    actions: [{ action: "approve", label: "Approve" }, { action: "deny", label: "Not a task" }, "done"],
  }));
  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex max-w-2xl flex-col gap-1.5">
          <h1 className="text-[20px] leading-7 font-semibold tracking-[-0.01em]">Triage</h1>
          <p className="text-[14px] leading-[22px] text-pretty text-muted-foreground">
            New issues from the branches and the beta forms. Sorter read each one against the open tasks and proposes where it goes. Change anything, then approve.
          </p>
        </div>
        <Badge tone={issues.length ? "warning" : "success"} size="sm" dot>
          {issues.length ? `${issues.length} waiting` : "All caught up"}
        </Badge>
      </header>
      <AgentInbox
        items={items}
        now={NOW}
        className="h-[38rem] max-sm:h-[44rem]"
        onResolve={(item, r) => {
          const issue = issues.find((i) => i.id === item.id);
          if (!issue) return;
          if (r.action === "approve") approveIssue(issue);
          else dismissIssue(issue);
        }}
        renderItem={(item) => {
          const fresh = issues.find((i) => i.id === item.id);
          if (!fresh) return null;
          return (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <p className="text-[14px] leading-[22px]">{fresh.body}</p>
                <p className="text-[12.5px] text-muted-foreground">From {fresh.from}</p>
              </div>
              <ProposalCard issue={fresh} />
              {fresh.proposal.owner && (
                <p className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                  <Face id={fresh.proposal.owner} size="xs" />
                  Approving gives it to {nameOf(fresh.proposal.owner)}, in To do.
                </p>
              )}
            </div>
          );
        }}
      />
    </>
  );
}

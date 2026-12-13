"use client";

import { ChangelogReleases, type ChangelogRelease } from "@/components/ui/some-uiux/blocks/content/changelog-feed";

export const title = "Releases";
export const flush = true;

const Pro = (
  <span aria-label="Pro" className="inline-flex rounded-full bg-indigo-500/12 px-1.5 py-px text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
    Pro
  </span>
);
const link = (label: string) => ({ label, href: `#${label.toLowerCase().replace(/\W+/g, "-")}` });

const RELEASES: ChangelogRelease[] = [
  {
    version: "2.4.0",
    date: "2026-11-04",
    title: "Plans",
    summary: "Agents now show a plan before they start, and you can approve or edit it. Runs also got faster to scan.",
    entries: [
      { id: "r240-plan", date: "2026-11-04", title: "Approve a plan before a run starts", tags: ["new"], summary: "The agent lists its steps first. Approve, edit a step, or stop it.", links: [link("Plan view"), link("Approvals")] },
      { id: "r240-team", date: "2026-11-04", title: "Team plans with shared approvals", tags: ["new"], badge: Pro, flags: ["pro"], summary: "Anyone on the team can approve a plan, and every approval is on the record.", links: [link("Teams"), link("Audit log")] },
      { id: "r240-trace", date: "2026-11-04", title: "Traces open at the slowest step", tags: ["improved"], summary: "The waterfall scrolls to the step that took longest, so the cause is in view first." },
      { id: "r240-retry", date: "2026-11-04", title: "A retried tool call no longer shows twice", tags: ["fixed"], summary: "Retries now update the original row instead of adding a new one." },
    ],
  },
  {
    version: "2.3.0",
    date: "2026-10-12",
    title: "Webhooks v2",
    summary: "Webhooks carry the whole run, signed, with retries you can see.",
    entries: [
      { id: "r230-payload", date: "2026-10-12", title: "Webhook payloads are now one run object", tags: ["breaking"], summary: "Events arrive as one signed run object instead of one call per step.", note: { title: "Migration", text: "Read run.steps instead of the step field, and verify the Relaybox-Signature header." }, links: [link("Webhooks")] },
      { id: "r230-replay", date: "2026-10-12", title: "Replay a webhook from the dashboard", tags: ["new"], summary: "Send any delivery again, with the same payload and a new signature." },
      { id: "r230-connectors", date: "2026-10-12", title: "Connectors for twelve more sources", tags: ["new"], badge: Pro, flags: ["pro"], summary: "Pull issues, docs and tickets into a run without writing glue code.", links: ["Forge", "Ticketry", "Taskline", "Pagebook", "Huddle", "Helpdesk", "Planboard", "Inbox", "Tables", "Wikiroom", "Leadbook", "Canvasly"].map(link) },
    ],
  },
  {
    version: "2.2.1",
    date: "2026-09-28",
    entries: [{ id: "r221-tz", date: "2026-09-28", title: "Run times show in your time zone", tags: ["fixed"], summary: "Times were in UTC on the run list. They now follow your settings." }],
  },
  {
    version: "2.2.0",
    date: "2026-09-09",
    title: "Costs",
    summary: "See what each run costs, and set a ceiling before it starts.",
    entries: [
      { id: "r220-cost", date: "2026-09-09", title: "Cost per run", tags: ["new"], summary: "Tokens and tool time add up to one number on every run.", links: [link("Usage")] },
      { id: "r220-limits", date: "2026-09-09", title: "Spend limits per workspace", tags: ["new"], badge: Pro, flags: ["pro"], summary: "A run pauses and asks before it goes over the limit." },
      { id: "r220-csv", date: "2026-09-09", title: "CSV export includes tool calls", tags: ["improved"], summary: "Each call is its own row, with its duration and cost." },
    ],
  },
  {
    version: "2.1.0",
    date: "2026-08-20",
    title: "Mobile",
    entries: [
      { id: "r210-phone", date: "2026-08-20", title: "Approve from your phone", tags: ["new"], summary: "Approval requests open in a small view that fits one hand." },
      { id: "r210-group", date: "2026-08-20", title: "Fewer, grouped notifications", tags: ["improved"], summary: "Steps of one run come as one notification instead of many." },
    ],
  },
];

export default function ChangelogReleasesExample() {
  return (
    <div className="px-8 pt-10 pb-12">
      <ChangelogReleases releases={RELEASES} description="What changed in Relaybox, release by release." flags={[{ flag: "pro", label: "Pro" }]} rssHref="#rss" />
    </div>
  );
}

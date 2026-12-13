"use client";

import { useMemo, useState } from "react";
import { ActivityFeed, type ActivityItem } from "@/components/ui/some-uiux/blocks/application/activity-feed";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED } from "@/components/docs/example-kit";

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const OFF = "bg-transparent text-muted-foreground dark:bg-transparent";

export const title = "Activity Feed";

const NOW = Date.UTC(2026, 10, 7, 14, 30);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const av = (name: string) => `/demo/workspace/avatars/${name}.svg`;

const PEOPLE = {
  olivia: { name: "Olivia Bennett", src: av("olivia-bennett") },
  mara: { name: "Mara Lindqvist", src: av("mara-lindqvist") },
  tomas: { name: "Tomás Ortega", src: av("tomas-ortega") },
  priya: { name: "Priya Raman", src: av("priya-raman") },
  jonas: { name: "Jonas Weber", src: av("jonas-weber") },
  ana: { name: "Ana Costa", src: av("ana-costa") },
  lena: { name: "Lena Fischer", src: av("lena-fischer") },
};

const ITEMS: ActivityItem[] = [
  { id: "a1", at: NOW - 3 * MIN, type: "deploy", actor: PEOPLE.olivia, verb: "deployed", object: "atlas-web to Production", unread: true, project: "Atlas", snippet: "v2.14.0 is live. 41s, all 212 checks passed, no rollbacks needed.", details: { kind: "tool", name: "deploy", input: "--env production --version 2.14.0", output: "ok, 41s" } },
  { id: "a2", at: NOW - 22 * MIN, type: "change", actor: PEOPLE.mara, verb: "pushed 3 commits to", object: "feat/export-csv", unread: true, project: "Atlas", snippet: "Adds the CSV writer, a download button and tests.", details: { kind: "diff", files: 5, added: 142, removed: 18 } },
  { id: "a3", at: NOW - 41 * MIN, type: "change", actor: { name: "support-triage", agent: true }, verb: "opened a pull request", object: "#431", project: "Helpdesk", snippet: "Routes refund questions to billing instead of the general queue." },
  { id: "a4", at: NOW - 70 * MIN, type: "comment", actor: PEOPLE.tomas, verb: "commented on", object: "KNU-142", unread: true, project: "Atlas", snippet: "Can we keep the header row when the export is empty? Finance parses it by name." },
  { id: "a5", at: NOW - 3 * HOUR, type: "file", actor: PEOPLE.priya, verb: "uploaded", object: "export-spec.pdf", unread: true, project: "Atlas", snippet: "Three pages: columns, quoting rules and two worked examples." },
  { id: "a6", at: NOW - DAY - 20 * MIN, type: "change", actor: PEOPLE.priya, verb: "merged", object: "fix/empty-state", project: "Atlas", snippet: "Shows the empty message instead of a blank table.", details: { kind: "diff", files: 2, added: 24, removed: 6 } },
  { id: "a7", at: NOW - DAY - 2 * HOUR, type: "deploy", actor: { name: "Release agent", agent: true }, verb: "deployed v2.13 to", object: "Staging", project: "Atlas", snippet: "Smoke tests passed, 41s.", details: { kind: "tool", name: "deploy", input: "--env staging --version 2.13", output: "ok, 41s" } },
  { id: "a8", at: NOW - DAY - 4 * HOUR, type: "comment", actor: { name: "eval-bot", agent: true }, verb: "flagged a regression on", object: "prompt v14", unread: true, project: "Evals", snippet: "Refusal rate rose from 2.1% to 4.8% on the billing set; 9 cases changed." },
  { id: "a9", at: NOW - 2 * DAY - HOUR, type: "invite", actor: PEOPLE.jonas, verb: "invited Ana Costa to", object: "Northwind", project: "Workspace", snippet: "Editor access to Atlas and Helpdesk." },
  { id: "a10", at: NOW - 2 * DAY - 3 * HOUR, type: "comment", actor: PEOPLE.ana, verb: "commented on", object: "PR #411", project: "Helpdesk", snippet: "Looks good once the retry count comes from config." },
  { id: "a11", at: NOW - 3 * DAY - HOUR, type: "deploy", actor: { name: "Migration agent", agent: true }, verb: "failed to deploy", object: "db/owner-column", project: "Atlas", snippet: "Step 3 of 5: column \"owner_id\" already exists.", details: { kind: "text", text: "Step 3 of 5: column \"owner_id\" already exists. The migration was rolled back." } },
  { id: "a12", at: NOW - 3 * DAY - 4 * HOUR, type: "file", actor: PEOPLE.jonas, verb: "uploaded", object: "pricing-v3.xlsx", project: "Finance", snippet: "Updated seat tiers for the Q4 renewal." },
  { id: "a13", at: NOW - 4 * DAY - 2 * HOUR, type: "invite", actor: PEOPLE.lena, verb: "joined", object: "Northwind", project: "Workspace", snippet: "Accepted the invite from Mara Lindqvist." },
];

/** What "Add event" brings, in turn. */
const INCOMING: Omit<ActivityItem, "id" | "at">[] = [
  { type: "change", actor: { name: "support-triage", agent: true }, verb: "opened a pull request", object: "#432", unread: true, project: "Helpdesk", snippet: "Adds a macro for password reset requests." },
  { type: "comment", actor: PEOPLE.ana, verb: "commented on", object: "PR #418", unread: true, project: "Atlas", snippet: "Rebased on main, ready for another look." },
  { type: "deploy", actor: PEOPLE.olivia, verb: "deployed", object: "helpdesk-web to Staging", unread: true, project: "Helpdesk", snippet: "v1.9.2 is on staging. 29s, all checks passed." },
  { type: "file", actor: PEOPLE.priya, verb: "uploaded", object: "export-notes.md", unread: true, project: "Atlas", snippet: "Notes from the review of the CSV export." },
];

export default function Example() {
  const [filters, setFilters] = useState(true);
  const [empty, setEmpty] = useState(false);
  const [state, setState] = useState<{ now: number; added: ActivityItem[] }>({ now: NOW, added: [] });
  const [run, setRun] = useState(0);
  const items = useMemo(() => (empty ? [] : [...state.added, ...ITEMS]), [empty, state.added]);

  const add = () =>
    setState((s) => {
      const now = s.now + MIN;
      const next = INCOMING[s.added.length % INCOMING.length]!;
      return { now, added: [{ ...next, id: `n${s.added.length + 1}`, at: now }, ...s.added] };
    });
  const reset = () => {
    setState({ now: NOW, added: [] });
    setFilters(true);
    setEmpty(false);
    setRun((r) => r + 1);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[640px] pb-7">
        <ActivityFeed key={run} className="h-[560px]" items={items} now={state.now} timeZone="UTC" filters={filters} />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" aria-pressed={filters} icon={filters ? <Check className="-ml-0.5" /> : undefined} className={filters ? PRESSED : OFF} onClick={() => setFilters((v) => !v)}>
              Filters
            </Button>
            <Button variant="secondary" size="sm" aria-pressed={empty} icon={empty ? <Check className="-ml-0.5" /> : undefined} className={empty ? PRESSED : OFF} onClick={() => setEmpty((v) => !v)}>
              Empty
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={add}>
              Add event
            </Button>
            <Button variant="secondary" size="sm" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

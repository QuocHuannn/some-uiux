"use client";

import { useId, useState } from "react";
import { RelatedLinks, moveResolved, type RelatedLinksGroup } from "@/components/ui/some-uiux/related-links";
import { IssueStatusGlyph } from "@/components/ui/some-uiux/issue-chip";
import { Input } from "@/components/ui/some-uiux/input";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { doc, issue } from "./_data";

export const title = "Related Links";
export const flush = true;

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const GraphIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden className="size-3.5">
    <circle cx="4" cy="4" r="1.75" />
    <circle cx="12" cy="4" r="1.75" />
    <circle cx="8" cy="12.5" r="1.75" />
    <path d="M5.2 5.3 7 11M10.8 5.3 9 11" />
  </svg>
);

const GROUPS: RelatedLinksGroup[] = [
  { id: "blocked-by", label: "Blocked by", tone: "attention", items: [issue("DATA-23", "Nightly job retries partial uploads", "in-progress"), issue("API-64", "Signed URLs for large report files", "done")] },
  { id: "blocks", label: "Blocks", items: [issue("APP-260", "Monthly report email for team owners", "todo")] },
  {
    id: "related",
    label: "Related",
    items: [issue("APP-231", "PDF export keeps the page orientation", "done"), issue("APP-244", "Progress bar while a report builds", "in-review"), doc("reports-guide", "Reports troubleshooting guide", { kindLabel: "Doc, mentions this issue", removable: false })],
  },
];

export default function RelatedLinksExample() {
  const id = useId();
  const [groups, setGroups] = useState(GROUPS);
  const [rail, setRail] = useState("280");
  const [resolved, setResolved] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [draft, setDraft] = useState("");
  const shown = resolved ? moveResolved(groups, { from: "blocked-by", to: "related", isResolved: (i) => Boolean(i.done) }) : groups;
  return (
    <div className="flex justify-center px-4 py-8 sm:px-6">
      <div className="flex w-full max-w-[680px] overflow-hidden rounded-2xl border bg-card shadow-xs max-sm:flex-col">
        <div className="min-w-0 flex-1 p-5">
          <p className="text-[12.5px] text-muted-foreground tabular-nums">APP-238</p>
          <h3 className="mt-1 text-[15px] font-semibold">Download a saved report as PDF</h3>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">Team owners pick a saved report and get a PDF of exactly what it shows, keeping the charts and the date range. Reports over 40 pages are split, and the file is built in the background with a link once it is ready.</p>
          <div aria-hidden className="mt-5 grid gap-2">
            <div className="h-2 w-3/5 rounded-full bg-muted" />
            <div className="h-2 w-4/5 rounded-full bg-muted" />
            <div className="h-2 w-1/2 rounded-full bg-muted" />
          </div>
        </div>
        <aside style={{ width: `${rail}px` }} className="flex-none border-l p-4 max-sm:w-full! max-sm:border-t max-sm:border-l-0">
          <dl className="grid grid-cols-[5rem_1fr] gap-y-2 text-[13px]">
            <dt className="text-muted-foreground">Status</dt>
            <dd className="flex items-center gap-1.5">
              <IssueStatusGlyph status="in-progress" />
              In progress
            </dd>
            <dt className="text-muted-foreground">Assignee</dt>
            <dd>Aiko Mori</dd>
            <dt className="text-muted-foreground">Cycle</dt>
            <dd>Cycle 14</dd>
          </dl>
          <hr className="my-4" />
          <RelatedLinks
            groups={shown}
            readOnly={readOnly}
            action={
              <a href="#graph" aria-label="Open in graph" className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                <GraphIcon />
              </a>
            }
            onOpen={(_, __, e) => e.preventDefault()}
            onRemove={(item, group) => setGroups((gs) => gs.map((g) => ({ ...g, items: g.id === group.id || resolved ? g.items.filter((i) => i.id !== item.id) : g.items })))}
            renderAdd={({ close }) => (
              <form
                className="mt-2 flex gap-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const key = draft.trim().toUpperCase();
                  if (key) setGroups((gs) => gs.map((g) => (g.id === "related" ? { ...g, items: [...g.items, issue(key, "Linked from the add form", "backlog")] } : g)));
                  setDraft("");
                  close();
                }}
              >
                <Input id={`${id}-key`} size="sm" aria-label="Issue key to link" placeholder="APP-123" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
                <Button type="submit" size="sm" variant="secondary">
                  Link
                </Button>
              </form>
            )}
          />
        </aside>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rail">
            <SegmentedControl aria-label="Rail width" size="sm" value={rail} onValueChange={setRail} options={[{ value: "240", label: "240px" }, { value: "280", label: "280px" }, { value: "320", label: "320px" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon={resolved ? <Check /> : undefined} className={resolved ? PRESSED : UNPRESSED} aria-pressed={resolved} onClick={() => setResolved(!resolved)}>
            Blocker done
          </Button>
          <Button variant="secondary" size="sm" icon={readOnly ? <Check /> : undefined} className={readOnly ? PRESSED : UNPRESSED} aria-pressed={readOnly} onClick={() => setReadOnly(!readOnly)}>
            Read-only
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

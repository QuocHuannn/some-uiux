"use client";

import { useEffect, useMemo, useState } from "react";
import { AgentCursors, cellId, type CursorComment, type CursorDoc, type CursorTable, type Presence, type Suggestion } from "@/components/ui/some-uiux/agent-cursors/agent-cursors";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { Actor } from "@/lib/some-uiux/types";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Agent Cursors";

const TITLE = "Harbor 3.2 release notes";
const INTRO = "Harbor now syncs your notes in the background, even on a weak connection. Edits you make offline are merged line by line when you are back, so no change gets lost.";
const CONFIG = `export const sync = {
  interval: 30, // seconds between checks
  batch: 200,
  retry: "linear",
};`;
const SEARCH = "Search across 10,000 notes in under a second";

const DOC: CursorDoc = {
  path: "Harbor / Releases / 3.2",
  blocks: [
    { id: "title", type: "heading", text: TITLE },
    { id: "intro", type: "paragraph", text: INTRO },
    { id: "panel", type: "image", alt: "The sync panel: two devices side by side with the changes each still has to send", width: 300, height: 170, caption: "The sync panel shows what each device still has to send." },
    { id: "conflicts", type: "paragraph", text: "Conflicts used to turn into duplicate files. Now Harbor shows both versions side by side and you pick the lines to keep." },
    { id: "settings", type: "heading", level: 2, text: "Sync settings" },
    { id: "config", type: "code", lang: "ts", text: CONFIG },
    { id: "also", type: "heading", level: 2, text: "Also in this release" },
    { id: "b1", type: "bullet", text: "Background sync on iOS and Android" },
    { id: "b2", type: "bullet", text: SEARCH },
    { id: "b3", type: "bullet", text: "A quieter badge for notes that are still sending" },
  ],
};

const TABLE: CursorTable = {
  columns: ["Launch task", "Owner", "Status", "Due"],
  rows: [
    { id: "notes", cells: ["Release notes", "Editor", "Draft", "Mar 10"] },
    { id: "shots", cells: ["Sync panel screenshots", "Designer", "In progress", "Mar 9"] },
    { id: "retry", cells: ["Retry backoff", "Coder", "In review", "Mar 8"] },
    { id: "check", cells: ["Number check", "Fact-checker", "Not started", "Mar 9"] },
  ],
};

/** A replace on the first occurrence of `find` in `text`. */
const swap = (id: string, agentId: string, blockId: string, text: string, find: string, insert: string): Suggestion => {
  const start = text.indexOf(find);
  return { id, agentId, blockId, range: [start, start + find.length], insert };
};

type Cue = { at: number; suggestion?: Suggestion; comment?: CursorComment; presence?: Record<string, Presence>; spend?: [number, number, number, number] };

/** One pass of the story, in ms. It loops after CYCLE. */
const CYCLE = 17_400;
const CUES: Cue[] = [
  { at: 800, suggestion: swap("s-title", "editor", "title", TITLE, "release notes", "brings sync that keeps up"), presence: { editor: { target: "s-title", action: "Sharpening the title" } } },
  { at: 1500, suggestion: swap("s-interval", "coder", "config", CONFIG, "30", "15"), presence: { coder: { target: "s-interval", action: "Tuning the interval" } } },
  { at: 2500, suggestion: { id: "s-panel", agentId: "designer", blockId: "panel", kind: "resize", width: 420 }, presence: { designer: { target: "s-panel", action: "Resizing the panel" } } },
  { at: 3500, suggestion: swap("s-search", "fact", "b2", SEARCH, "10,000", "50,000"), presence: { fact: { target: "s-search", action: "Fixing the number" } } },
  { at: 4300, spend: [0.22, 0.1, 0.14, 0.07] },
  { at: 5000, comment: { id: "c-dupes", agentId: "fact", blockId: "conflicts", text: "Beta data: duplicate files fell from 4.1% to 0.3% of syncs. Worth a line here?", at: "now" }, presence: { fact: { target: "c-dupes", action: "Writing a comment" } } },
  { at: 5600, suggestion: swap("s-intro", "editor", "intro", INTRO, "even on a weak connection", "even on a train with one bar of signal"), presence: { editor: { target: "s-intro", action: "Making it concrete" } } },
  { at: 7800, suggestion: swap("s-retry", "coder", "config", CONFIG, '"linear"', '"exponential"'), presence: { coder: { target: "s-retry", action: "Switching the backoff" } } },
  { at: 8700, presence: { designer: { target: "panel", action: "Resizing the panel", away: true } } },
  { at: 9200, spend: [0.27, 0.16, 0.18, 0.07] },
  { at: 9800, suggestion: { id: "t-retry", agentId: "coder", blockId: cellId("retry", 2), range: [0, 9], insert: "Done" }, presence: { coder: { target: cellId("retry", 2), action: "Updating the checklist" } } },
  { at: 10_800, suggestion: { id: "t-check", agentId: "fact", blockId: cellId("check", 2), range: [0, 11], insert: "In progress" }, presence: { fact: { target: cellId("check", 2), action: "Updating the checklist" } } },
  { at: 11_600, suggestion: { id: "t-notes", agentId: "editor", blockId: cellId("notes", 3), range: [0, 6], insert: "Mar 11" }, presence: { editor: { target: cellId("notes", 3), action: "Moving the date" } } },
  {
    at: 12_700,
    presence: {
      editor: { target: cellId("notes", 3), action: "Waiting for review" },
      fact: { target: cellId("check", 2), action: "Waiting for review" },
      coder: { target: cellId("retry", 2), action: "Done for now" },
    },
  },
];

const AGENTS = [
  { id: "editor", label: "Editor", model: "Atlas 5" },
  { id: "fact", label: "Fact-checker", model: "Lumen 2 Pro" },
  { id: "coder", label: "Coder", model: "Nova 5" },
  { id: "designer", label: "Designer", model: "Gale Large" },
] as const;
const START_SPEND: [number, number, number, number] = [0.18, 0.07, 0.11, 0.05];
const START_PRESENCE: Record<string, Presence> = {
  editor: { target: "title", action: "Reading" },
  fact: { target: "b2", action: "Reading" },
  coder: { target: "config", action: "Reading" },
  designer: { target: "panel", action: "Reading" },
};

/** Everything the story has put on the page by `t` ms into the pass. */
function frameAt(t: number) {
  const suggestions: Suggestion[] = [];
  const comments: CursorComment[] = [];
  const presence = { ...START_PRESENCE };
  let spend = START_SPEND;
  for (const c of CUES) {
    if (c.at > t) break;
    if (c.suggestion) suggestions.push(c.suggestion);
    if (c.comment) comments.push(c.comment);
    if (c.presence) Object.assign(presence, c.presence);
    if (c.spend) spend = c.spend;
  }
  const actors: Actor[] = AGENTS.map((a, i) => ({ ...a, type: "agent", spend: spend[i] }));
  return { suggestions, comments, presence, actors };
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function AgentCursorsExample() {
  const [motion, setMotion] = useState<"calm" | "lively">("calm");
  const [running, setRunning] = useState(true);
  // The story clock: ms into the current pass, and which pass (a new pass remounts the view from a clean page).
  const [clock, setClock] = useState({ pass: 0, t: 800 });

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      if (document.hidden) return;
      setClock((c) => (c.t + dt >= CYCLE ? { pass: c.pass + 1, t: 0 } : { ...c, t: c.t + dt }));
    }, 100);
    return () => window.clearInterval(id);
  }, [running]);

  // The page only changes when a cue fires: recompute then, so the view gets stable arrays between cues.
  const step = CUES.filter((c) => c.at <= clock.t).length;
  const frame = useMemo(() => frameAt(step ? CUES[step - 1].at : 0), [step]);

  return (
    <div>
      <AgentCursors
        key={clock.pass}
        actors={frame.actors}
        doc={DOC}
        table={TABLE}
        suggestions={frame.suggestions}
        comments={frame.comments}
        presence={frame.presence}
      />
      <p aria-hidden className="mt-[18px] min-h-5 text-[12.5px] text-muted-foreground">
        Hover or focus a suggestion to accept or reject it. Switch to Table to watch the checklist.
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Motion">
            <SegmentedControl
              aria-label="Motion"
              size="sm"
              value={motion}
              onValueChange={(v) => setMotion(v as "calm" | "lively")}
              options={[
                { value: "calm", label: "Calm" },
                { value: "lively", label: "Lively" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex items-center justify-between gap-3">
          <Button variant="secondary" size="sm" aria-pressed={running} icon={running ? <Check /> : undefined} className={running ? PRESSED : UNPRESSED} onClick={() => setRunning((r) => !r)}>
            Run the agents
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setClock((c) => ({ pass: c.pass + 1, t: 0 }));
              setRunning(true);
            }}
          >
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

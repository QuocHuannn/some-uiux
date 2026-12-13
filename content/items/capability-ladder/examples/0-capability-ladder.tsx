"use client";

import { useState } from "react";
import { CapabilityLadder, type Gap } from "@/components/ui/some-uiux/capability-ladder/capability-ladder";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Capability Ladder";

export const GAPS: Gap[] = [
  {
    id: "voice-memos",
    title: "Turn voice memos into notes",
    steps: [
      { rung: "reuse", state: "skipped", text: "Nothing on the team does this yet" },
      { rung: "install", state: "skipped", text: "Found one tool; it wanted your whole mic history" },
      { rung: "build", state: "active", text: "Writing a transcriber in a sandbox · 2 of 3 tests pass" },
      { rung: "hire", state: "pending", text: "Only if building fails" },
    ],
  },
  {
    id: "contracts",
    title: "Read scanned contracts",
    steps: [
      { rung: "reuse", state: "skipped", text: "Inbox Sorter reads text, not pictures of text" },
      { rung: "install", state: "waiting", text: "Paperlens fits; waiting for you to allow it" },
    ],
  },
  {
    id: "weekly",
    title: "Post the weekly update",
    steps: [{ rung: "reuse", state: "waiting", text: "Standup Scribe can draft it; posting needs your yes while it is on trial" }],
  },
  {
    id: "receipts",
    title: "File receipts to the ledger",
    steps: [
      { rung: "reuse", state: "skipped", text: "Nobody on the team files receipts" },
      { rung: "install", state: "skipped", text: "Two tools found, both wanted your bank login" },
      { rung: "build", state: "skipped", text: "Too many receipt layouts for a script" },
      { rung: "hire", state: "done", text: "Steward built Receipt Clerk; on trial since last night" },
    ],
  },
  {
    id: "threads",
    title: "Summarise long threads",
    steps: [{ rung: "reuse", state: "done", text: "Inbox Sorter already summarises; it now does threads too" }],
  },
];

export const noteOf = (g: Gap) => (g.id === "voice-memos" ? "Install skipped: it asked for more than the job needs." : null);

export default function CapabilityLadderExample() {
  const [single, setSingle] = useState(false);
  return (
    <>
      <div className="py-2">
        <CapabilityLadder gaps={GAPS} defaultOpen={["voice-memos"]} single={single} note={noteOf} />
      </div>
      <ExamplePanel>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={single} className={single ? PRESSED : UNPRESSED} onClick={() => setSingle((v) => !v)}>
            One open at a time
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

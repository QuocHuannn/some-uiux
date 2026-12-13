"use client";

import { useState } from "react";
import { applyDecision, DecisionFigure, DecisionStack, type Decision, type DecisionPick } from "@/components/ui/some-uiux/decision-stack/decision-stack";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Options with consequences";

const KEEPER = { name: "Schema Keeper", hue: "#0ea5e9" };
const NOTE = "Can't be undone. Three saved reports still read legacy_sku and break until someone moves them.";
const Code = ({ children }: { children: string }) => <code className="font-mono text-[0.92em]">{children}</code>;

const QUEUE: Decision[] = [
  {
    id: "orders",
    agent: KEEPER,
    risk: "high",
    title: "How should I roll out the orders change?",
    yes: "",
    no: "",
    message: (
      <>
        The new <Code>fulfil_by</Code> column needs a backfill over 4.1M rows. Every way in has a cost, so I need you to pick one.
      </>
    ),
    proof: <DecisionFigure label="Backfill, measured on a copy" value="9 min" aside="460k rows a minute" />,
    options: [
      {
        id: "tonight",
        label: "Run it tonight at 02:00",
        recommended: "Traffic is lowest then, and checkout reads stay live the whole time.",
        effects: ["Writes pause for about 4 minutes", { text: <>Drops the column <Code>legacy_sku</Code></>, note: NOTE }],
      },
      { id: "now", label: "Ship it now, in place", effects: ["Done in 9 minutes", "Checkout slows down during the lunch peak", { text: <>Drops the column <Code>legacy_sku</Code></>, note: NOTE }] },
      { id: "both", label: "Keep both columns for a week", effects: ["No pause at all", "38 GB more storage until the cleanup", "A second migration next Tuesday"] },
    ],
    other: true,
  },
  {
    id: "index",
    agent: KEEPER,
    risk: "medium",
    title: "Which index should I add for the search page?",
    yes: "",
    no: "",
    message: "Search on customer email takes 1.8 s at the 95th percentile. Two indexes fix it; they trade disk for write speed.",
    options: [
      { id: "btree", label: "A plain index on email", recommended: true, effects: ["Search under 40 ms", "3 GB on disk"] },
      { id: "trgm", label: "A trigram index", effects: ["Partial matches too", "11 GB on disk", "Inserts 8% slower"] },
    ],
    other: { label: "Other…", placeholder: "Tell Schema Keeper what to do" },
  },
  {
    id: "vacuum",
    agent: KEEPER,
    title: "When should the weekly cleanup run?",
    yes: "",
    no: "",
    options: [
      { id: "sun", label: "Sunday 03:00", recommended: "Nobody imports on Sundays.", effects: ["Reads stay live"] },
      { id: "wed", label: "Wednesday 03:00", effects: ["Overlaps the mid-week import"] },
      { id: "skip", label: "Skip this week", effects: [{ text: "Tables keep growing", note: "About 6 GB more until next week." }] },
    ],
  },
];

const REPLY: Record<string, string> = {
  tonight: "Scheduled for 02:00. I'll move the three reports first and post the result in #data.",
  now: "Starting now. I'll watch checkout latency and stop if it doubles.",
  both: "Both columns stay. I've put the cleanup migration on next Tuesday.",
  btree: "Adding it now; it builds without locking the table.",
  trgm: "Adding the trigram index tonight, when inserts are quiet.",
  sun: "Moved to Sunday 03:00.",
  wed: "Kept on Wednesday; I'll run it after the import finishes.",
  skip: "Skipped. I'll run it next Sunday.",
};

export default function Example() {
  const [queue, setQueue] = useState(QUEUE);
  const [replies, setReplies] = useState(true);
  const decide = (d: Decision, c: DecisionPick) => {
    setQueue((q) => applyDecision(q, d.id, c));
    if (!replies || c === "later") return;
    if (typeof c === "object" && "other" in c) return new Promise<string>((r) => setTimeout(() => r(`Understood: “${c.other}”. I'll do that and report back.`), 700));
    return typeof c === "object" ? REPLY[c.option] : undefined;
  };
  return (
    <>
      <div className="w-full py-2">
        <DecisionStack decisions={queue} total={QUEUE.length} onDecide={decide} />
        <p className="mt-4 text-[12.5px] text-muted-foreground">Click the stack, then press 1, 2 or 3, or 4 for Other.</p>
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" size="sm" className={replies ? PRESSED : UNPRESSED} aria-pressed={replies} onClick={() => setReplies((r) => !r)}>
            Agent replies
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setQueue(QUEUE)}>
            Reset the queue
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

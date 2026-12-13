"use client";

import { useRef, useState } from "react";
import { CheckpointHistory, type HistoryCheckpoint } from "@/components/ui/some-uiux/checkpoint-history/checkpoint-history";

export const title = "Checkpoint History";

const CHECKPOINTS: HistoryCheckpoint[] = [
  { id: "c1", label: "Read the billing module", at: "14:02", dateTime: "2026-12-12T14:02:00Z", files: 0 },
  { id: "c2", label: "Added the proration line", at: "14:06", dateTime: "2026-12-12T14:06:00Z", files: 2 },
  { id: "c3", label: "Rounded once on the invoice total", at: "14:09", dateTime: "2026-12-12T14:09:00Z", files: 1 },
  { id: "c4", label: "Covered a leap-year billing cycle in the proration tests", at: "14:13", dateTime: "2026-12-12T14:13:00Z", files: 3 },
  { id: "c5", label: "Renamed prorate() to prorateByDay()", at: "14:18", dateTime: "2026-12-12T14:18:00Z", files: 7 },
];

export default function CheckpointHistoryExample() {
  const [current, setCurrent] = useState("c5");
  const calls = useRef(0);
  const restore = () =>
    new Promise<void>((resolve, reject) => {
      calls.current += 1;
      const fail = calls.current === 2;
      setTimeout(() => (fail ? reject(new Error("The working tree has uncommitted edits. Commit or stash them, then try again.")) : resolve()), 700);
    });
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-3 py-4">
      <CheckpointHistory checkpoints={CHECKPOINTS} currentId={current} onCurrentChange={setCurrent} onRestore={restore} />
      <p className="text-[12.5px] text-muted-foreground">Hover or focus a checkpoint and press Restore. Later ones stay as Redo until the agent changes something. The second restore fails so the message can be seen.</p>
    </div>
  );
}

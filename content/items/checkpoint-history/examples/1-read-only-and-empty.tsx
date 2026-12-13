"use client";

import { CheckpointHistory, type HistoryCheckpoint } from "@/components/ui/some-uiux/checkpoint-history/checkpoint-history";

export const title = "Restored, read-only and empty";

const CHECKPOINTS: HistoryCheckpoint[] = [
  { id: "a", label: "Scaffolded the settings page", at: "09:41", files: 4 },
  { id: "b", label: "Wired the notification toggles", at: "09:47", files: 3 },
  { id: "c", label: "Added the quiet-hours picker", at: "09:55", files: 2 },
  { id: "d", label: "Moved the form to server actions", at: "10:03", files: 6 },
];

export default function ReadOnlyAndEmptyExample() {
  return (
    <div className="mx-auto grid w-full max-w-[400px] gap-4 py-4">
      <CheckpointHistory title="Restored to an earlier point" checkpoints={CHECKPOINTS} defaultCurrentId="b" />
      <CheckpointHistory checkpoints={[]} />
    </div>
  );
}

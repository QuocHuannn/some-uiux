"use client";

import { SpeculativeDecoding } from "@/components/ui/some-uiux/speculative-decoding/speculative-decoding";

export const title = "Recorded run";

export default function SpeculativeDecodingRecordedRun() {
  return (
    <SpeculativeDecoding
      className="mx-auto"
      title="Replay from the server"
      draftLabel="Small model"
      draftDetail="1B, sample"
      targetLabel="Large model"
      targetDetail="70B, sample"
      defaultCompare
      rounds={[
        { draft: ["Your", " order", " ships"], accepted: 2, target: " left" },
        { draft: [" the", " warehouse", " at"], accepted: 3, target: " 4" },
        { draft: [":30", " pm", " and"], accepted: 1, target: " today" },
        { draft: [" and", " should", " arrive"], accepted: 3, target: " Thursday" },
        { draft: [], accepted: 0, target: "." },
      ]}
    />
  );
}

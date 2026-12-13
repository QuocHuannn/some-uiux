"use client";

import { ThreadSummary } from "@/components/ui/some-uiux/resolve-summary/resolve-summary";

export const title = "The summary on its own";

export default function ThreadSummaryExample() {
  return (
    <div className="w-full max-w-xl px-4 py-10">
      <ThreadSummary
        author={{ id: "atlas", name: "Atlas" }}
        lines={[
          { label: "Decided", text: "Ship the new order on Feb 25 with the rest of 2.0." },
          { label: "Owner", text: "@Mara Lind owns QA, starting Feb 17." },
          { label: "Open", text: "The invite email wording, with @Ines Duarte." },
        ]}
      />
    </div>
  );
}

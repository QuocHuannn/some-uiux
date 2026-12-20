"use client";

import { PollResults } from "@/components/ui/some-uiux/poll-results/poll-results";

export const title = "Closed and tied";

export default function ClosedAndTiedExample() {
  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 p-5 sm:grid-cols-2">
      <div className="rounded-xl border border-border bg-card p-4">
        <PollResults
          closed
          question="Name for the new meeting room on the third floor"
          options={[
            { id: "lantern", label: "Lantern", votes: 142 },
            { id: "harbour", label: "Harbour", votes: 97 },
            { id: "orchard", label: "Orchard", votes: 58 },
          ]}
        />
      </div>
      <div className="rounded-xl border border-border bg-card p-4">
        <PollResults
          closed
          question="Snack for the Friday demo"
          options={[
            { id: "dumplings", label: "Steamed dumplings", votes: 21 },
            { id: "fruit", label: "Cut fruit", votes: 9 },
            { id: "focaccia", label: "Rosemary focaccia", votes: 21 },
          ]}
          noun={(n) => (n === 1 ? "ballot" : "ballots")}
        />
      </div>
    </div>
  );
}

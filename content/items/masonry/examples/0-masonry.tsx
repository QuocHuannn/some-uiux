"use client";

import { useState } from "react";
import { Masonry } from "@/components/ui/some-uiux/masonry/masonry";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Masonry";

const NOTES = [
  { title: "Release checklist", body: "Freeze the branch, run the migration on staging, then post the notes in the team channel." },
  { title: "Retro", body: "Shorter stand-ups worked. Keep the demo on Fridays." },
  { title: "Questions for design", body: "Do empty states need an illustration, or is one line of copy enough? What does the card look like with a long title that wraps onto a third line in a narrow column?" },
  { title: "Groceries", body: "Oats, lemons, coffee." },
  { title: "Reading", body: "The chapter on queues and back-pressure, and the follow-up on retries with jitter." },
  { title: "Idea", body: "Let people pin a note to the top of the board." },
  { title: "Bug", body: "Search loses the cursor position when results stream in. Happens on slow networks only, and only on the second query." },
  { title: "Call notes", body: "Budget approved for the second quarter. Hiring one more engineer. Next check-in in two weeks." },
  { title: "Draft", body: "Two short sentences." },
  { title: "Travel", body: "Train at 08:12, platform 4. Return ticket in the wallet app. Hotel check-in after 15:00." },
  { title: "Metrics", body: "Weekly active up 6%. Churn flat." },
  { title: "Someday", body: "Learn to fix the bike properly, not just the chain." },
];

export default function MasonryExample() {
  const [gap, setGap] = useState("12");
  const [order, setOrder] = useState("shortest");

  return (
    <div className="w-full py-2">
      <Masonry role="list" aria-label="Notes" columnWidth={200} gap={Number(gap)} linear={order === "linear"}>
        {NOTES.map((n, i) => (
          <article key={n.title} className="rounded-[12px] border border-border bg-card p-3.5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="m-0 text-[13.5px] font-medium">{n.title}</h3>
              <span className="text-[11.5px] text-muted-foreground tabular-nums">{i + 1}</span>
            </div>
            <p className="m-0 mt-1.5 text-[13px] leading-5 text-muted-foreground">{n.body}</p>
          </article>
        ))}
      </Masonry>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Gap">
            <SegmentedControl aria-label="Gap" size="sm" value={gap} onValueChange={setGap} options={["8", "12", "20"].map((g) => ({ value: g, label: `${g}px` }))} />
          </PanelRow>
          <PanelRow label="Placement">
            <SegmentedControl
              aria-label="Placement"
              size="sm"
              value={order}
              onValueChange={setOrder}
              options={[
                { value: "shortest", label: "Shortest column" },
                { value: "linear", label: "Row by row" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

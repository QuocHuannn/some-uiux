"use client";

import { useRef, useState } from "react";
import { FeatureVoting, type FeatureRequest } from "@/components/ui/some-uiux/feature-voting/feature-voting";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Status filters and comments";

const REQUESTS: FeatureRequest[] = [
  {
    id: "r1",
    title: "Download a whole region for riding offline",
    details: "Mountain passes have no signal, and caching one route at a time misses the detours.",
    votes: 412,
    status: "progress",
    area: "Maps",
    createdAt: "2026-09-02",
    trend: 38,
    thread: [
      { id: "r1c1", by: "Tomasz W.", body: "Even a coarse version without contour lines would already help on multi-day trips.", when: "3 weeks ago" },
      { id: "r1c2", by: "Mira (Routes team)", body: "We are testing region packs up to 2 GB with a few riders this month. Contours come later.", when: "4 days ago", staff: true },
    ],
  },
  {
    id: "r2",
    title: "Warn me before a climb steeper than 10%",
    votes: 268,
    status: "planned",
    area: "Routes",
    createdAt: "2026-10-19",
    trend: 51,
    thread: [{ id: "r2c1", by: "Ana P.", body: "A vibration on the watch 300 m before would be perfect.", when: "1 week ago" }],
  },
  { id: "r3", title: "Share my live location with one person during a ride", votes: 197, status: "progress", area: "Safety", createdAt: "2026-08-11", trend: 12, thread: [] },
  {
    id: "r4",
    title: "Prefer quiet roads over the fastest line",
    details: "A slider between quiet and fast when planning, remembered per bike.",
    votes: 143,
    status: "review",
    area: "Routes",
    createdAt: "2026-12-01",
    trend: 44,
    thread: [{ id: "r4c1", by: "Jules R.", body: "Yes, and let gravel count as quiet.", when: "2 days ago" }],
  },
  { id: "r5", title: "Show water fountains along the route", votes: 89, status: "review", area: "Maps", createdAt: "2026-12-12", trend: 30, thread: [] },
  {
    id: "r6",
    title: "Pause the ride automatically at red lights",
    votes: 356,
    status: "shipped",
    area: "Watch app",
    createdAt: "2026-05-20",
    trend: 2,
    thread: [{ id: "r6c1", by: "Mira (Routes team)", body: "Out in version 4.2 for every watch we support.", when: "2 months ago", staff: true }],
  },
];

export default function FiltersAndThreadsExample() {
  const [next, setNext] = useState("saves");
  const nextRef = useRef(next);
  return (
    <>
      <FeatureVoting
        className="mx-auto"
        title="Ride app requests"
        description="Vote, follow the status, and talk it through with the team."
        defaultRequests={REQUESTS}
        statusFilter
        areas={["Maps", "Routes", "Safety", "Watch app"]}
        currentUser="You"
        onReply={async (_id, text, signal) => {
          const { promise, resolve, reject } = Promise.withResolvers<void>();
          const t = setTimeout(() => (nextRef.current === "fails" ? reject(new Error("The comment service did not answer.")) : resolve()), 700);
          signal.addEventListener("abort", () => clearTimeout(t));
          await promise;
          return { id: `saved-${text.length}-${Math.round(performance.now())}`, by: "You", body: text, when: "just now" };
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next comment">
            <SegmentedControl
              aria-label="Next comment"
              size="sm"
              value={next}
              onValueChange={(v) => {
                setNext(v);
                nextRef.current = v;
              }}
              options={[
                { value: "saves", label: "Saves" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

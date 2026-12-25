"use client";

import { useState } from "react";
import { MeetingSummary, type MeetingNotes } from "@/components/ui/some-uiux/meeting-summary/meeting-summary";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const EMPTY: MeetingNotes = { title: "Quick sync (dropped after two minutes)", when: "Tue 4 Nov · 11:00–11:02", durationMinutes: 2, attendees: [{ name: "Aiko Mori" }, { name: "Ben Okoro" }], points: [], decisions: [], followUps: [] };

const CROWDED: MeetingNotes = {
  title: "Quarterly all-hands for the northern region depots, with the new routing rollout and the shift pattern review",
  when: "Fri 31 Oct · 13:00–14:30",
  durationMinutes: 90,
  words: 14930,
  attendees: ["Aiko Mori", "Ben Okoro", "Carla Vidal", "Dmitri Volkov", "Esi Boateng", "Farid Nouri", "Greta Holm", "Hugo Brandt", "Isla Fraser"].map((name) => ({ name })),
  points: [{ id: "c1", text: "Depots that moved to the new routing tool in September cut empty return trips on the coastal and inland loops by about a fifth, with the biggest drop on the long Monday runs that used to come back with half-empty trailers." }],
  decisions: [],
  followUps: [{ id: "c2", text: "Write up the routing results per depot, with the before and after figures for every loop and a note on the two depots where the change made things worse", owner: "Maximiliana Oyelaran-Whitfield", due: "Thu 13 Nov" }],
};

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("crowded");
  return (
    <>
      <MeetingSummary key={kind} className="mx-auto" notes={kind === "empty" ? EMPTY : CROWDED} autoPlay={false} model={kind === "empty" ? null : { name: "Lumen Swift 2" }} onCreateTask={async () => ({ reference: "OPS-412" })} onRegenerate={() => {}} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "crowded", label: "Long text, many people" },
                { value: "empty", label: "No transcript" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

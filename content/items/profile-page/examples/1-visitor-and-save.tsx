"use client";

import { useState } from "react";
import { ProfilePage, type ProfileDetails, type ProfileStation } from "@/components/ui/some-uiux/profile-page/profile-page";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Visitor view and save errors";

type Mode = "owner-ok" | "owner-fail" | "visitor";

const PERSON: ProfileDetails = {
  name: "Saoirse Ndlovu-Brandt",
  role: "Pastry lead, night shift",
  base: "Cork",
  link: "crumbandember.example",
  bio: "Laminated dough, sourdough starters with names, and a firm belief that the 4 a.m. bake is the honest one.",
  handle: "saoirse.bakes",
  since: "August 2023",
};

const OVENS: ProfileStation[] = [
  { id: "o1", name: "Deck oven two", river: "Main bakehouse", summary: "Stone deck for loaves; runs hot at the back left, so trays rotate at the halfway bell.", access: "team", crew: ["SN", "MO"], updated: "1h ago", followers: 7 },
];

export default function VisitorAndSaveExample() {
  const [mode, setMode] = useState<Mode>("owner-fail");
  const [last, setLast] = useState("Nothing saved yet");
  return (
    <>
      <ProfilePage
        key={mode}
        className="mx-auto"
        profile={PERSON}
        stats={[
          { id: "bakes", label: "Bakes logged", value: 312 },
          { id: "recipes", label: "Recipes", value: 24 },
        ]}
        log={[
          { id: "a", kind: "note", text: "Rewrote the method for", subject: "Rye with caraway", when: "2h ago", group: "Tonight" },
          { id: "b", kind: "flagged", text: "Reported a door seal fault on", subject: "Deck oven two", detail: "Losing about 15 degrees on each opening.", when: "Sun", group: "This week" },
        ]}
        stations={OVENS}
        editable={mode !== "visitor"}
        shareUrl="https://crumbandember.example/team/saoirse"
        onSave={async (next) => {
          const { promise, resolve } = Promise.withResolvers<void>();
          setTimeout(resolve, 500);
          await promise;
          if (mode === "owner-fail") throw new Error("The server is offline for a moment. Your edits are still here; try Save again.");
          setLast(`Saved "${next.name}", ${next.bio.length} character bio`);
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Viewer">
            <SegmentedControl
              size="sm"
              value={mode}
              aria-label="Viewer"
              onValueChange={(v) => setMode(v as Mode)}
              options={[
                { value: "owner-ok", label: "Owner" },
                { value: "owner-fail", label: "Save fails" },
                { value: "visitor", label: "Visitor" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last onSave">
            <span className="text-xs text-muted-foreground">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

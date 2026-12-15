"use client";

import { useState } from "react";
import { PresenceStack, type PresencePerson } from "@/components/ui/some-uiux/presence-stack/presence-stack";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Call roster";

const CALL: PresencePerson[] = [
  { id: "me", name: "Ines Albuquerque", status: "active", detail: "Presenting" },
  { id: "c1", name: "Maximilian Oyelaran-Whitfield", status: "typing", detail: "Writing in the chat" },
  { id: "c2", name: "Sun-hee Park", status: "active", detail: "Speaking" },
  { id: "c3", name: "Rafael Quintero", status: "idle", detail: "Camera off, back in 5" },
  { id: "c4", name: "Aditi Kulkarni", status: "active" },
  { id: "c5", name: "Jonas Lindqvist", status: "active" },
  { id: "c6", name: "Folake Adeyemi", status: "idle" },
  { id: "c7", name: "Mateo Russo", status: "active" },
  { id: "c8", name: "Yuki Nakamura", status: "active", detail: "Sharing a sketch" },
  { id: "c9", name: "Thandiwe Mokoena", status: "active" },
  { id: "c10", name: "Oskar Nieminen", status: "idle" },
  { id: "c11", name: "Leila Haddadi", status: "active" },
];

export default function CallRosterExample() {
  const [roster, setRoster] = useState("full");
  const [following, setFollowing] = useState<string | null>(null);
  const people = roster === "full" ? CALL : roster === "you" ? CALL.slice(0, 1) : [];
  const followed = people.find((p) => p.id === following);

  return (
    <>
      <div className="mx-auto w-full max-w-[400px] p-4 sm:p-6">
        <div className="flex items-center justify-between gap-4 rounded-[14px] bg-card px-4 py-3 shadow-[0_0_0_1px_var(--border)] [--su-presence-ring:var(--card)]">
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold tracking-[-0.01em]">Design crit, room 3</p>
            <p className="truncate text-[12.5px] text-muted-foreground" aria-live="polite">
              {followed ? `Following ${followed.name}` : "Open the faces to follow"}
            </p>
          </div>
          <PresenceStack people={people} selfId="me" max={4} size="lg" align="end" label="On the call" heading="On the call" onPersonSelect={(p) => setFollowing(p.id)} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Roster">
            <SegmentedControl
              aria-label="Roster"
              size="sm"
              value={roster}
              onValueChange={(v) => {
                setRoster(v);
                setFollowing(null);
              }}
              options={[{ value: "full", label: "Twelve" }, { value: "you", label: "Just you" }, { value: "empty", label: "Nobody" }]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

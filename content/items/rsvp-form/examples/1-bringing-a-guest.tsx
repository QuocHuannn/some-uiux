"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { RsvpForm, type RsvpEvent, type RsvpGuest } from "@/components/ui/some-uiux/rsvp-form/rsvp-form";

export const title = "Bringing a guest";
export const flush = true;

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

const GUESTS: readonly RsvpGuest[] = [
  { id: "ines", name: "Ines" },
  { id: "plus", name: "Your guest", open: true },
];
const EVENTS: readonly RsvpEvent[] = [
  { id: "sing", name: "Open rehearsal", when: "Friday 11 June, 7 pm", where: "St Olave’s, side door", note: "For singers only.", guests: ["ines"] },
  { id: "concert", name: "The choir turns 25", when: "Saturday 12 June, 6 pm", where: "St Olave’s" },
  { id: "supper", name: "Supper after", when: "Saturday 12 June, 9 pm", where: "The boathouse", meals: [{ id: "fish", label: "Fish stew" }, { id: "beans", label: "Beans and greens" }] },
];

export default function BringingAGuestExample() {
  const [line, setLine] = useState("down");
  return (
    <div className="mx-auto grid min-h-[480px] w-full max-w-2xl content-start gap-4 px-3 py-6 sm:py-10">
      <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted-foreground">
        Connection
        <SegmentedControl aria-label="Connection" size="sm" value={line} onValueChange={setLine} options={[{ value: "down", label: "Down" }, { value: "up", label: "Works" }]} />
      </div>
      <RsvpForm
        title="Sing, listen, eat"
        description="You may bring one person. Let us know by 1 June."
        guests={GUESTS}
        events={EVENTS}
        needsLabel="Anything to keep off the plate"
        noteLabel={null}
        after="Something changed? Come back to this page until 1 June."
        locale="en-GB"
        onSubmit={async () => {
          await later(800);
          if (line === "down") throw new Error("We couldn’t save that. Your answers are still here, so try again in a moment.");
        }}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import { RingPlanner, type PlannerBook, type PlannerChange } from "@/components/ui/some-uiux/ring-planner/ring-planner";

export const title = "Saved outside, with its last change";

const START: PlannerBook = {
  "2027-03-08": [
    { id: "m1", text: "Rounds on ward 4", time: "07:30" },
    { id: "m2", text: "Team meeting", time: "09:10" },
    { id: "m3", text: "Handover notes", time: "15:00" },
    { id: "m4", text: "Swap Friday with Noor?" },
  ],
  "2027-03-09": [
    { id: "t1", text: "Training, room 12", time: "10:00" },
    { id: "t2", text: "Return the borrowed pager" },
  ],
};
const VERB: Record<PlannerChange["type"], string> = { add: "Written", edit: "Changed", tick: "Ticked", move: "Moved", remove: "Deleted" };

export default function Example() {
  const [book, setBook] = useState(START);
  const [last, setLast] = useState<PlannerChange | null>(null);
  const all = Object.values(book).flat();
  return (
    <div className="mx-auto w-full max-w-5xl">
      <RingPlanner
        value={book}
        onChange={(next, change) => {
          setBook(next);
          setLast(change);
        }}
        defaultDate="2027-03-08"
        today="2027-03-08"
        min="2027-03-01"
        max="2027-03-31"
        start="07:00"
        end="16:00"
        locale="en-GB"
        className="[--su-planner-cover:color-mix(in_oklab,var(--chart-3)_50%,black)] [--su-planner-ink:color-mix(in_oklab,var(--chart-3)_80%,black)]"
      />
      <p className="mt-3 text-center text-[13px] text-muted-foreground tabular-nums">
        {last ? `${VERB[last.type]}: ${last.entry.text}` : "Nothing changed yet"} · {all.filter((e) => e.done).length} of {all.length} done in March
      </p>
    </div>
  );
}

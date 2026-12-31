"use client";

import { RingPlanner, type PlannerBook } from "@/components/ui/some-uiux/ring-planner/ring-planner";

export const title = "A programme to read";

const PROGRAMME: PlannerBook = {
  "2027-06-18": [
    { id: "f1", text: "Doors open, soup and bread", time: "17:00" },
    { id: "f2", text: "Welcome in the barn", time: "18:30" },
    { id: "f3", text: "Songs from the river, with the village choir", time: "20:00" },
    { id: "f4", text: "Bring a cup" },
    { id: "f5", text: "Tents on the lower field only" },
  ],
  "2027-06-19": [
    { id: "s1", text: "Walk to the old mill", time: "10:00" },
    { id: "s2", text: "How to tune a fiddle", time: "13:30" },
    { id: "s3", text: "Two pianos", time: "16:00" },
    { id: "s4", text: "Dance until the lamps go out", time: "21:00" },
    { id: "s5", text: "If it rains, the walk is on Sunday" },
  ],
  "2027-06-20": [
    { id: "u1", text: "Late breakfast", time: "10:30" },
    { id: "u2", text: "Everyone plays", time: "12:00" },
    { id: "u3", text: "Last bus", time: "15:40" },
    { id: "u4", text: "Lost things are at the gate" },
  ],
};

export default function Example() {
  return (
    <div className="pt-4">
      <RingPlanner
        value={PROGRAMME}
        readOnly
        defaultDate="2027-06-18"
        today="2027-06-18"
        min="2027-06-18"
        max="2027-06-20"
        start="10:00"
        end="22:00"
        step={60}
        weekStart={1}
        messages={{ label: "Festival programme", list: "Good to know", plan: "Programme", today: "Now" }}
        className="[--su-planner-cover:color-mix(in_oklab,var(--chart-4)_62%,black)]"
      />
    </div>
  );
}

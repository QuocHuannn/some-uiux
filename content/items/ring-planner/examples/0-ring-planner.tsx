"use client";

import { RingPlanner, type PlannerBook } from "@/components/ui/some-uiux/ring-planner/ring-planner";

export const title = "Ring Planner";

const BOOK: PlannerBook = {
  "2027-01-11": [
    { id: "a1", text: "Open the studio, heating on", time: "08:30", done: true },
    { id: "a2", text: "Glaze tests out of the kiln", time: "10:00", done: true },
    { id: "a3", text: "Order more stoneware", done: true },
  ],
  "2027-01-12": [
    { id: "b1", text: "Kiln check", time: "08:00", done: true },
    { id: "b2", text: "Throwing class, six people", time: "09:30", done: true },
    { id: "b3", text: "Lunch with Ines", time: "12:30" },
    { id: "b4", text: "Photograph the new bowls", time: "14:00" },
    { id: "b5", text: "Call about the shop window", time: "16:30" },
    { id: "b6", text: "Answer the café about 40 cups", done: true },
    { id: "b7", text: "Wrap order 118 and 121" },
    { id: "b8", text: "Clean the slab roller" },
    { id: "b9", text: "Price list for spring, with the small plates this time" },
  ],
  "2027-01-13": [
    { id: "c1", text: "Post office before it gets busy", time: "09:00" },
    { id: "c2", text: "Trim yesterday’s mugs", time: "10:30" },
    { id: "c3", text: "Bisque firing on", time: "15:00" },
    { id: "c4", text: "Write to the clay supplier" },
    { id: "c5", text: "New apron hooks" },
  ],
  "2027-01-14": [
    { id: "d1", text: "Dentist", time: "11:00" },
    { id: "d2", text: "Sketch the lamp base" },
  ],
};

export default function Example() {
  return (
    <div className="pt-4">
      <RingPlanner defaultValue={BOOK} defaultDate="2027-01-12" today="2027-01-12" />
    </div>
  );
}

"use client";

import { FloorPlan, type PlanFloor } from "@/components/ui/some-uiux/floor-plan/floor-plan";

export const title = "Stands at a market hall";
export const flush = true;

/** Two rows of stalls under one roof, with a round bar in the middle. Units are half metres. */
const HALL: PlanFloor[] = [
  {
    id: "hall",
    name: "Hall",
    walls: "M8 0H112L120 8V62L112 70H8L0 62V8Z",
    marks: [
      { x: 4, y: 35, icon: "entrance", label: "West door" },
      { x: 116, y: 35, icon: "toilet", label: "Toilets" },
    ],
    spaces: [
      { id: "s1", name: "Holm Dairy", kind: "Cheese", points: [[8, 2], [28, 2], [28, 18], [2, 18], [2, 8]], note: "Closes at 17:00", keywords: "milk butter", description: "Four cheeses, all from one valley. Ask for the one behind the counter." },
      { id: "s2", name: "Oven Yard", kind: "Bread", x: 30, y: 2, w: 18, h: 16, note: "Closes when it is sold out", keywords: "loaf cake" },
      { id: "s3", name: "Brine", kind: "Pickles", x: 50, y: 2, w: 12, h: 16, note: "Closes at 17:00" },
      { id: "s4", name: "Salt Bay Fish", kind: "Fish", x: 64, y: 2, w: 26, h: 16, note: "Tuesday to Saturday", description: "The boat comes in at six. What is on the ice was swimming yesterday." },
      { id: "s5", name: "Marsh Honey", kind: "Honey", points: [[92, 2], [112, 2], [118, 8], [118, 18], [92, 18]], note: "Closes at 15:00" },
      { id: "bar", name: "Bar", kind: "Coffee and wine", points: [[52, 28], [68, 28], [74, 35], [68, 42], [52, 42], [46, 35]], note: "Closes at 22:00", keywords: "drink espresso" },
      { id: "s6", name: "Two Fields", kind: "Vegetables", points: [[2, 52], [34, 52], [34, 68], [8, 68], [2, 62]], note: "Closes at 17:00", keywords: "fruit salad", description: "Grown an hour from here, picked this morning." },
      { id: "s7", name: "Knife and Stone", kind: "Repairs", x: 36, y: 52, w: 14, h: 16, note: "Fridays only", keywords: "sharpen scissors" },
      { id: "s8", name: "Noodle Bench", kind: "Hot food", x: 52, y: 52, w: 24, h: 16, note: "Closes at 21:00", keywords: "soup lunch dinner" },
      { id: "s9", name: "Empty stall", kind: "To let", points: [[78, 52], [118, 52], [118, 62], [112, 68], [78, 68]], state: "free", note: "from March", description: "Forty square metres with water and a drain." },
    ],
  },
];

export default function MarketExample() {
  return (
    <div className="mx-auto w-full max-w-[1000px] p-3 sm:p-6">
      <FloorPlan label="Quay market hall" floors={HALL} words={{ free: "To let", search: "Find a stall or what it sells" }} />
    </div>
  );
}

"use client";

import { useState } from "react";
import { GoalRings, type GoalRing, type GoalRingsDay } from "@/components/ui/some-uiux/blocks/analytics/goal-rings";

export const title = "Day picker";

const GOALS: GoalRing[] = [
  { label: "Practice", value: 0, goal: 45, unit: "min" },
  { label: "Flashcards", value: 0, goal: 80, unit: "cards" },
  { label: "Listening", value: 0, goal: 20, unit: "min" },
  { label: "Sentences", value: 0, goal: 10, unit: "written" },
];

const DAYS: GoalRingsDay[] = [
  { id: "d1", short: "Fri", label: "Friday, March 5", values: [50, 64, 12, 10] },
  { id: "d2", short: "Sat", label: "Saturday, March 6", values: [20, 80, 25, 4] },
  { id: "d3", short: "Sun", label: "Sunday, March 7", values: [0, 35, 30, 0] },
  { id: "d4", short: "Mon", label: "Monday, March 8", values: [61, 96, 18, 12] },
  { id: "d5", short: "Tue", label: "Tuesday, March 9", values: [33, 52, 9, 6] },
];

export default function DayPickerExample() {
  const [day, setDay] = useState("d5");
  return (
    <div className="max-w-[560px] p-3 sm:p-4">
      <GoalRings title="Spanish streak" goals={GOALS} days={DAYS} day={day} onDayChange={setDay} />
    </div>
  );
}

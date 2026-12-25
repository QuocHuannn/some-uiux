"use client";

import { useState } from "react";
import { FloorPlan, type PlanFloor, type PlanSpace, type SpaceState } from "@/components/ui/some-uiux/floor-plan/floor-plan";

export const title = "Floor Plan";
export const flush = true;

/** Desks in pairs, back to back. Units are decimetres. */
const desks = (prefix: string, x: number, y: number, across: number, states: Record<number, [SpaceState, string?]>): PlanSpace[] =>
  Array.from({ length: across * 2 }, (_, i) => {
    const [state, note] = states[i + 1] ?? ["free"];
    return { id: `${prefix}${i + 1}`, name: `Desk ${prefix.toUpperCase()}${i + 1}`, short: `${prefix.toUpperCase()}${i + 1}`, kind: "Desk", x: x + (i % across) * 17, y: y + Math.floor(i / across) * 9, w: 16, h: 8, state, note };
  });

const FLOORS: PlanFloor[] = [
  {
    id: "ground",
    name: "Ground",
    walls: "M0 0H300V170H0Z",
    marks: [
      { x: 151, y: 162, icon: "entrance", label: "Entrance" },
      { x: 247, y: 64, icon: "stairs", label: "Stairs" },
      { x: 265, y: 64, icon: "lift", label: "Lift" },
      { x: 283, y: 64, icon: "toilet", label: "Toilets" },
    ],
    spaces: [
      { id: "heron", name: "Heron", kind: "Meeting room", x: 0, y: 0, w: 52, h: 48, seats: 6, state: "free", note: "until 14:30", features: ["Screen", "Whiteboard", "Window"], description: "The quiet corner. The screen connects without a cable." },
      { id: "teal", name: "Teal", kind: "Meeting room", x: 52, y: 0, w: 40, h: 48, seats: 4, state: "taken", note: "until 11:15", features: ["Screen"] },
      { id: "wren", name: "Wren", kind: "Phone booth", x: 92, y: 0, w: 20, h: 23, seats: 1, state: "free" },
      { id: "finch", name: "Finch", kind: "Phone booth", x: 92, y: 23, w: 20, h: 25, seats: 1, state: "taken", note: "until 10:45" },
      { id: "kitchen", name: "Kitchen", x: 112, y: 0, w: 62, h: 48, note: "Coffee until 16:00", keywords: "coffee tea lunch" },
      { id: "osprey", name: "Osprey", kind: "Board room", x: 174, y: 0, w: 126, h: 48, seats: 14, state: "soon", note: "at 11:00", features: ["Two screens", "Camera", "Hearing loop"], description: "Can be split in two with the sliding wall. Ask the front desk." },
      ...desks("a", 12, 74, 4, { 2: ["taken", "by Mara"], 3: ["yours", "today"], 6: ["taken", "by Leo"], 7: ["closed", "broken lamp"] }),
      ...desks("b", 12, 112, 4, { 1: ["taken", "by Priya"], 4: ["taken", "by Tove"], 5: ["soon", "at 13:00"] }),
      { id: "library", name: "Reading room", kind: "Quiet room", x: 174, y: 84, w: 66, h: 86, seats: 10, note: "No calls, no booking" },
      { id: "store", name: "Bikes", x: 240, y: 84, w: 60, h: 40, note: "Badge needed" },
      { id: "desk", name: "Front desk", x: 240, y: 124, w: 60, h: 46, note: "Parcels and lost things" },
    ],
  },
  {
    id: "first",
    name: "First",
    walls: "M0 0H300V104H196V170H0Z",
    marks: [
      { x: 247, y: 88, icon: "stairs", label: "Stairs" },
      { x: 265, y: 88, icon: "lift", label: "Lift" },
      { x: 283, y: 88, icon: "toilet", label: "Toilets" },
    ],
    spaces: [
      { id: "workshop", name: "Workshop", kind: "Project room", points: [[0, 0], [96, 0], [96, 40], [58, 40], [58, 78], [0, 78]], seats: 12, state: "free", note: "all day", features: ["Pin walls", "Sink", "Large table"], description: "For work that makes a mess. Leave the table as you found it." },
      { id: "plover", name: "Plover", kind: "Meeting room", x: 96, y: 0, w: 48, h: 40, seats: 5, state: "taken", note: "until 12:00", features: ["Screen"] },
      { id: "tern", name: "Tern", kind: "Meeting room", x: 144, y: 0, w: 52, h: 40, seats: 5, state: "free", note: "until 16:00", features: ["Screen", "Window"] },
      { id: "terrace", name: "Terrace", x: 196, y: 0, w: 104, h: 74, note: "Open when it is dry" },
      ...desks("c", 82, 62, 5, { 1: ["taken", "by Samir"], 8: ["taken", "by Inês"], 9: ["taken", "by Jonas"] }),
      ...desks("d", 82, 104, 5, { 2: ["taken", "by Noor"], 5: ["closed", "being painted"] }),
      { id: "archive", name: "Archive", x: 0, y: 104, w: 58, h: 66, note: "Paper, mostly" },
    ],
  },
];

export default function FloorPlanExample() {
  const [floors, setFloors] = useState(FLOORS);
  const put = async (id: string, state: SpaceState, note?: string) => {
    // A real one asks the server here, and throws when somebody was quicker.
    await new Promise((done) => setTimeout(done, 500));
    setFloors((all) => all.map((f) => ({ ...f, spaces: f.spaces.map((s) => (s.id === id ? { ...s, state, note } : s)) })));
  };
  return (
    <div className="mx-auto w-full max-w-[1120px] p-3 sm:p-6">
      <FloorPlan label="The Mill" floors={floors} defaultSelected="heron" onBook={(s) => put(s.id, "yours", "today")} onRelease={(s) => put(s.id, "free")} />
    </div>
  );
}

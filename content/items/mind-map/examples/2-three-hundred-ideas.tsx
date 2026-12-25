"use client";

import { MindMap, type MindNode } from "@/components/ui/some-uiux/mind-map/mind-map";

export const title = "Three hundred ideas";
export const flush = true;

const ROOMS = ["Kitchen", "Workshop", "Garden", "Attic", "Hallway", "Bathroom", "Study", "Cellar"];
const JOBS = ["Sort out", "Repair", "Paint", "Give away", "Measure"];
const THINGS = ["shelves", "window frames", "old lamps", "the big table", "tools", "boxes from the move", "tiles"];

/** Eight rooms, five jobs in each, seven things to do for every job: 328 ideas. */
const HOUSE: MindNode = {
  id: "house",
  text: "The whole house",
  children: ROOMS.map((room, r) => ({
    id: `r${r}`,
    text: room,
    children: JOBS.map((job, j) => ({
      id: `r${r}j${j}`,
      text: job,
      children: THINGS.map((thing, t) => ({ id: `r${r}j${j}t${t}`, text: thing })),
    })),
  })),
};

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-6xl p-3 sm:p-6">
      <MindMap label="Work on the house" defaultValue={HOUSE} height={620} />
    </div>
  );
}

"use client";

import { EventSchedule, type ScheduleSession } from "@/components/ui/some-uiux/event-schedule/event-schedule";

export const title = "One room, over four weeks";
export const flush = true;

const EVENINGS: ScheduleSession[] = [
  { id: "w1-a", title: "Reading a map without a phone", start: "2027-03-02T18:30", end: "2027-03-02T20:00", room: "hall", speakers: ["ruth"], description: "Scale, contour lines and the art of folding it again." },
  { id: "w2-a", title: "Weather you can see", start: "2027-03-09T18:30", end: "2027-03-09T20:00", room: "hall", speakers: ["ruth"], description: "Six clouds worth knowing, and what the wind does before rain." },
  { id: "w3-a", title: "Feet, socks and boots", start: "2027-03-16T18:30", end: "2027-03-16T19:15", room: "hall", speakers: ["noor"] },
  { id: "w3-b", title: "What to carry, and what to leave", start: "2027-03-16T19:30", end: "2027-03-16T20:30", room: "hall", speakers: ["noor", "ruth"], notice: "Bring your own rucksack, packed as you would" },
  { id: "w4-a", title: "A night walk to try it all", start: "2027-03-23T19:00", end: "2027-03-23T22:00", speakers: ["ruth", "noor"], notice: "Meets at the bus stop, not in the hall" },
];

export default function CourseExample() {
  return (
    <div className="mx-auto w-full max-w-2xl p-3 sm:p-6">
      <EventSchedule
        label="Walking course"
        sessions={EVENINGS}
        rooms={[{ id: "hall", name: "Village hall" }]}
        speakers={[
          { id: "ruth", name: "Ruth Calloway", detail: "Walks in all weathers" },
          { id: "noor", name: "Noor Haddad", detail: "Mountain rescue" },
        ]}
        timeZone="Europe/London"
        now={Date.parse("2027-02-20T12:00Z")}
      />
    </div>
  );
}

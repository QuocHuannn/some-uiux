"use client";

import { EventSchedule, type ScheduleRoom, type ScheduleSession } from "@/components/ui/some-uiux/event-schedule/event-schedule";

export const title = "Stages, past midnight";
export const flush = true;

const STAGES: ScheduleRoom[] = [
  { id: "lake", name: "Lake stage" },
  { id: "pines", name: "Under the pines" },
  { id: "boat", name: "Boathouse", note: "200 people" },
];
const set = (id: string, title: string, room: string, start: string, end: string, notice?: string): ScheduleSession => ({ id, title, room, start, end, notice });
const SETS: ScheduleSession[] = [
  set("a1", "Salt Choir", "lake", "2027-07-16T18:00", "2027-07-16T18:45"),
  set("a2", "Nettle and Drum", "pines", "2027-07-16T18:30", "2027-07-16T19:15"),
  set("a3", "Little Weather", "lake", "2027-07-16T19:30", "2027-07-16T20:30"),
  set("a4", "The Slow Ferry", "boat", "2027-07-16T20:00", "2027-07-16T21:00"),
  set("a5", "Oda Kvist", "pines", "2027-07-16T20:15", "2027-07-16T21:15", "Alone, with a piano"),
  set("a6", "Copper Moths", "lake", "2027-07-16T21:30", "2027-07-16T22:45"),
  set("a7", "Paper Tigers of Bragança", "boat", "2027-07-16T22:30", "2027-07-16T23:30"),
  set("a8", "Night Bus", "pines", "2027-07-16T23:00", "2027-07-17T00:30"),
  set("a9", "Till the boats go: Ana Reis", "boat", "2027-07-17T00:30", "2027-07-17T03:00"),
  set("b1", "Morning Radio Orchestra", "pines", "2027-07-17T12:00", "2027-07-17T13:00", "For children too"),
  set("b2", "Hollow Coast", "lake", "2027-07-17T19:00", "2027-07-17T20:00"),
  set("b3", "Juniper Lane", "pines", "2027-07-17T19:30", "2027-07-17T20:30"),
  set("b4", "Great Northern Kites", "lake", "2027-07-17T21:00", "2027-07-17T22:30"),
  set("b5", "Tape Hiss", "boat", "2027-07-17T22:00", "2027-07-18T01:00"),
];

export default function StagesExample() {
  return (
    <div className="mx-auto w-full max-w-[1000px] p-3 sm:p-6">
      <EventSchedule label="Lake nights" sessions={SETS} rooms={STAGES} timeZone="Europe/Lisbon" visitorZone="America/New_York" dayStart={6} walkMinutes={10} defaultStarred={["a3", "a5", "a6", "a8", "a9"]} hourCycle="h12" locale="en-US" now={Date.parse("2027-06-30T12:00Z")} />
    </div>
  );
}

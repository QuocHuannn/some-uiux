"use client";

import { TripItinerary, type TripEntry } from "@/components/ui/some-uiux/trip-itinerary/trip-itinerary";

export const title = "Settled, only to read";
export const flush = true;

const TRIP: TripEntry[] = [
  { id: "bus", kind: "travel", title: "Bus to the trailhead", start: "2027-06-12T08:10", end: "2027-06-12T09:25", city: "Bergen", endCity: "Voss", cost: 21000 },
  { id: "up", kind: "visit", title: "Up to the hut", start: "2027-06-12T10:00", end: "2027-06-12T15:30", city: "Voss", note: "Eleven kilometres, most of it before lunch." },
  { id: "hut", kind: "stay", title: "Red hut", start: "2027-06-12T16:00", end: "2027-06-13T09:00", city: "Voss", cost: 64000, note: "Bring a sheet. There is no shop." },
  { id: "soup", kind: "meal", title: "Soup and bread", start: "2027-06-12T18:30", end: "2027-06-12T19:30", city: "Voss" },
  { id: "down", kind: "visit", title: "Down past the falls", start: "2027-06-13T09:30", end: "2027-06-13T13:45", city: "Voss" },
  { id: "home", kind: "travel", title: "Train home", start: "2027-06-13T15:12", end: "2027-06-13T16:31", city: "Voss", endCity: "Bergen", cost: 26800 },
];

export default function HutExample() {
  return (
    <div className="mx-auto w-full max-w-md p-3 sm:p-6">
      <TripItinerary label="A night in the hut" timeZone="Europe/Oslo" currency="NOK" defaultValue={TRIP} editable={false} />
    </div>
  );
}

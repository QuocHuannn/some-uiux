"use client";

import { TripItinerary, type TripEntry } from "@/components/ui/some-uiux/trip-itinerary/trip-itinerary";

export const title = "By ferry and night train";
export const flush = true;

const TALLINN = "Europe/Tallinn";
const TRIP: TripEntry[] = [
  { id: "ferry", kind: "travel", title: "Night ferry to Tallinn", start: "2027-08-20T17:30", end: "2027-08-21T10:45", endTimeZone: TALLINN, city: "Stockholm", endCity: "Tallinn", place: "Cabin 6114", cost: 18900, fixed: true },
  { id: "walls", kind: "visit", title: "Walk on the town walls", start: "2027-08-21T12:00", end: "2027-08-21T13:30", timeZone: TALLINN, city: "Tallinn", cost: 1000, open: { from: "11:00", to: "18:00" } },
  { id: "bus", kind: "travel", title: "Bus to Riga", start: "2027-08-21T15:00", end: "2027-08-21T19:20", timeZone: TALLINN, city: "Tallinn", endCity: "Riga", cost: 3400, needs: 30 },
  { id: "attic", kind: "stay", title: "Attic on Miera Street", start: "2027-08-21T20:00", end: "2027-08-22T11:00", timeZone: "Europe/Riga", city: "Riga", cost: 7800 },
  { id: "one", kind: "travel", title: "Train to the border", start: "2027-08-22T14:10", end: "2027-08-22T17:02", timeZone: "Europe/Riga", city: "Riga", endCity: "Valka", cost: 1200 },
  { id: "two", kind: "travel", title: "Train to Tartu", start: "2027-08-22T17:08", end: "2027-08-22T18:20", timeZone: "Europe/Riga", city: "Valka", endCity: "Tartu", cost: 700, needs: 15, note: "The next one leaves at 19:40." },
];

export default function FerryExample() {
  return (
    <div className="mx-auto w-full max-w-[1000px] p-3 sm:p-6">
      <TripItinerary label="Around the Baltic" timeZone="Europe/Stockholm" defaultValue={TRIP} to="2027-08-23" />
    </div>
  );
}

"use client";

import { TripItinerary, type TripEntry } from "@/components/ui/some-uiux/trip-itinerary/trip-itinerary";

export const title = "Trip Itinerary";
export const flush = true;

const MADRID = "Europe/Madrid";
const TRIP: TripEntry[] = [
  { id: "in", kind: "travel", title: "Flight to Lisbon", start: "2027-05-06T08:05", end: "2027-05-06T10:50", timeZone: "Europe/London", endTimeZone: "Europe/Lisbon", city: "London", endCity: "Lisbon", place: "North terminal", cost: 11800, fixed: true, note: "Two small bags each. Online check-in opens the day before." },
  { id: "tasca", kind: "meal", title: "Lunch at Tasca do Rio", start: "2027-05-06T13:00", end: "2027-05-06T14:15", city: "Lisbon", place: "Alfama", cost: 3800, open: { from: "12:00", to: "15:00" } },
  { id: "flor", kind: "stay", title: "Casa Flor", start: "2027-05-06T15:00", end: "2027-05-08T11:00", city: "Lisbon", place: "Rua da Graça 41", cost: 23500, note: "The key is in the box beside the door." },
  { id: "tiles", kind: "visit", title: "Tile workshop", start: "2027-05-06T16:30", end: "2027-05-06T18:30", city: "Lisbon", place: "Mouraria", cost: 7000, fixed: true },

  { id: "tower", kind: "visit", title: "The old lighthouse", start: "2027-05-07T10:00", end: "2027-05-07T11:30", city: "Lisbon", cost: 1200, open: { from: "09:30", to: "18:00" } },
  { id: "market", kind: "meal", title: "Fish at the market", start: "2027-05-07T12:45", end: "2027-05-07T14:00", city: "Lisbon", cost: 4200, open: { from: "11:00", to: "23:00" } },
  { id: "garden", kind: "visit", title: "Botanical garden", start: "2027-05-07T15:00", end: "2027-05-07T17:15", city: "Lisbon", open: { from: "09:00", to: "20:00" } },

  { id: "north", kind: "travel", title: "Train to Porto", start: "2027-05-08T11:39", end: "2027-05-08T14:36", city: "Lisbon", endCity: "Porto", place: "Coach 4, seats 31 and 32", cost: 6200, needs: 20 },
  { id: "ponte", kind: "stay", title: "Rooms over the bridge", start: "2027-05-08T15:00", end: "2027-05-10T10:00", city: "Porto", place: "Cais Novo 8", cost: 19000 },
  { id: "cellar", kind: "visit", title: "Down in the cellars", start: "2027-05-08T16:30", end: "2027-05-08T18:00", city: "Porto", cost: 3000, open: { from: "10:00", to: "19:00" } },
  { id: "supper", kind: "meal", title: "Supper on the quay", start: "2027-05-08T19:30", end: "2027-05-08T21:15", city: "Porto", cost: 5400, open: { from: "18:00", to: "23:00" } },

  { id: "coast", kind: "visit", title: "Tram to the sea", start: "2027-05-09T10:15", end: "2027-05-09T13:00", city: "Porto", cost: 900 },

  { id: "museum", kind: "visit", title: "Museum of paper", start: "2027-05-10T10:30", end: "2027-05-10T12:00", city: "Porto", cost: 1600, open: { from: "10:00", to: "18:00", days: [0, 2, 3, 4, 5, 6] }, note: "Moving it to Sunday would do." },
  { id: "east", kind: "travel", title: "Flight to Madrid", start: "2027-05-10T14:20", end: "2027-05-10T16:35", endTimeZone: MADRID, city: "Porto", endCity: "Madrid", cost: 9800, needs: 90, fixed: true },
  { id: "last", kind: "meal", title: "Dinner with Inês", start: "2027-05-10T20:30", end: "2027-05-10T22:30", timeZone: MADRID, city: "Madrid", place: "She chooses" },
];

export default function TripItineraryExample() {
  return (
    <div className="mx-auto w-full max-w-[1120px] p-3 sm:p-6">
      <TripItinerary label="Lisbon, Porto and a night in Madrid" timeZone="Europe/Lisbon" defaultValue={TRIP} />
    </div>
  );
}

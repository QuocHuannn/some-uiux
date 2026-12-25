"use client";

import { EventSchedule, type ScheduleRoom, type ScheduleSession, type ScheduleSpeaker, type ScheduleTrack } from "@/components/ui/some-uiux/event-schedule/event-schedule";

export const title = "Event Schedule";
export const flush = true;

const ROOMS: ScheduleRoom[] = [
  { id: "barn", name: "Long barn", note: "220 seats" },
  { id: "mill", name: "The mill", note: "60 seats" },
  { id: "yard", name: "Oven yard", note: "Outside, 25 places" },
  { id: "loft", name: "Loft", note: "40 seats, stairs" },
];
const TRACKS: ScheduleTrack[] = [
  { id: "grain", name: "Grain" },
  { id: "bake", name: "Baking" },
  { id: "shop", name: "Running a bakery" },
];
const SPEAKERS: ScheduleSpeaker[] = [
  { id: "mara", name: "Mara Lindqvist", detail: "Miller, Skåne", avatar: "/demo/avatars/mara-lindqvist.svg" },
  { id: "leo", name: "Leo Duarte", detail: "Bakes for two villages", avatar: "/demo/avatars/leo-duarte.svg" },
  { id: "priya", name: "Priya Raman", detail: "Grain breeder", avatar: "/demo/avatars/priya-raman.svg" },
  { id: "jonas", name: "Jonas Brandt", detail: "Builds wood ovens" },
  { id: "ines", name: "Inês Moreau", detail: "Runs a bakery with nine people" },
  { id: "tove", name: "Tove Aagaard", detail: "Food historian" },
  { id: "samir", name: "Samir Haddad", detail: "Flatbreads, and little else" },
];
const SESSIONS: ScheduleSession[] = [
  { id: "f-doors", title: "Doors and coffee", start: "2027-05-21T08:30", end: "2027-05-21T09:15", kind: "break" },
  { id: "f-open", title: "What a loaf used to weigh", start: "2027-05-21T09:15", end: "2027-05-21T10:00", speakers: ["tove"], description: "Four hundred years of bread laws, short weight and angry bakers, and why the baker’s dozen has thirteen." },
  { id: "f-rye", title: "Rye that stands up to rain", start: "2027-05-21T10:15", end: "2027-05-21T11:00", room: "barn", track: "grain", speakers: ["priya"], description: "Six years of trial fields, and the two lines that did not lie down in a wet July. Bring questions about your own soil." },
  { id: "f-stone", title: "Dressing a millstone", start: "2027-05-21T10:15", end: "2027-05-21T11:45", room: "mill", track: "grain", speakers: ["mara"], description: "The mill stops for this one. You will see a stone lifted, read and cut again.", notice: "Dusty. Wear something old." },
  { id: "f-fire", title: "First fire in a new oven", start: "2027-05-21T10:30", end: "2027-05-21T12:00", room: "yard", track: "bake", speakers: ["jonas", "samir"], description: "How to dry an oven without cracking it, and what to bake while you wait." },
  { id: "f-price", title: "The price of a loaf", start: "2027-05-21T10:15", end: "2027-05-21T10:45", room: "loft", track: "shop", speakers: ["ines"], description: "One bakery’s real numbers, line by line." },
  { id: "f-hours", title: "Sleeping past three", start: "2027-05-21T11:00", end: "2027-05-21T11:45", room: "loft", track: "shop", speakers: ["ines", "leo"], description: "Two bakeries that moved the night shift into the day, and what it did to the bread." },
  { id: "f-slow", title: "Cold dough, warm kitchen", start: "2027-05-21T11:15", end: "2027-05-21T12:00", room: "barn", track: "bake", speakers: ["leo"], description: "A day in the fridge fixes most things. Leo shows the ones it does not." },
  { id: "f-lunch", title: "Lunch in the orchard", start: "2027-05-21T12:00", end: "2027-05-21T13:15", kind: "break" },
  { id: "f-flat", title: "Flatbread for a hundred", start: "2027-05-21T13:15", end: "2027-05-21T14:45", room: "yard", track: "bake", speakers: ["samir"], description: "Everybody shapes, everybody bakes, everybody eats." },
  { id: "f-seed", title: "Swap your seed", start: "2027-05-21T13:15", end: "2027-05-21T14:00", room: "loft", track: "grain", speakers: ["priya"], description: "Bring a jar, take a jar." },
  { id: "f-hire", title: "The first person you hire", start: "2027-05-21T13:15", end: "2027-05-21T14:00", room: "barn", track: "shop", speakers: ["ines"], description: "Pay, hours and the day they are better than you." },
  { id: "f-sift", title: "How white is white", start: "2027-05-21T13:30", end: "2027-05-21T14:15", room: "mill", track: "grain", speakers: ["mara"], cancelled: true },
  { id: "f-close", title: "Bread from today’s ovens", start: "2027-05-21T15:00", end: "2027-05-21T16:00", description: "We cut everything that was baked during the day and talk about it." },

  { id: "s-coffee", title: "Coffee and yesterday’s bread", start: "2027-05-22T09:00", end: "2027-05-22T09:30", kind: "break" },
  { id: "s-field", title: "A walk through the trial fields", start: "2027-05-22T09:30", end: "2027-05-22T11:00", room: "yard", track: "grain", speakers: ["priya", "mara"], notice: "Meets at the yard gate. Two kilometres, grass.", description: "Forty strips of wheat, rye and barley, and what the crows think of each." },
  { id: "s-tin", title: "In defence of the tin", start: "2027-05-22T09:30", end: "2027-05-22T10:15", room: "barn", track: "bake", speakers: ["leo"], description: "The sandwich loaf, taken seriously." },
  { id: "s-rent", title: "Rent, flour, wages", start: "2027-05-22T10:00", end: "2027-05-22T10:45", room: "loft", track: "shop", speakers: ["ines"], description: "What goes up, what you can change, and when to say no to a second shop." },
  { id: "s-peel", title: "Sour for beginners", start: "2027-05-22T10:30", end: "2027-05-22T12:00", room: "barn", track: "bake", speakers: ["samir", "leo"], description: "You go home with a jar that is alive.", notice: "Moved here from the mill" },
  { id: "s-end", title: "Lunch and goodbye", start: "2027-05-22T12:00", end: "2027-05-22T13:30", kind: "break" },
];
/** Friday morning, so the example shows what is on. */
const NOW = Date.parse("2027-05-21T10:38+02:00");

export default function EventScheduleExample() {
  return (
    <div className="mx-auto w-full max-w-[1120px] p-3 sm:p-6">
      <EventSchedule label="Hearth, two days on bread" sessions={SESSIONS} rooms={ROOMS} tracks={TRACKS} speakers={SPEAKERS} timeZone="Europe/Copenhagen" venue="Holm Farm" walkMinutes={10} defaultStarred={["f-open", "f-stone", "f-slow", "f-flat"]} now={NOW} />
    </div>
  );
}

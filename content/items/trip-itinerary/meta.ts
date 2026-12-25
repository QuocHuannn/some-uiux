import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "trip-itinerary",
  title: "Trip Itinerary",
  description: "A trip day by day, with journeys, beds, meals and visits on one line per day in their real lengths. Move an entry to another hour or another day and it says what no longer fits: closed, overlapping, too short to change trains, no bed for the night. Time zones on the way, what each day costs, and the whole plan as text.",
  section: "Blocks",
  category: "Data display",
  usedFor: ["Holidays with several stops", "Business trips", "Tours sold by a travel agent"],
  examples: [
    { title: "Trip Itinerary", controls: [], registry: ["trip-itinerary"] },
    { title: "By ferry and night train", controls: [], registry: ["trip-itinerary"] },
    { title: "Settled, only to read", controls: [], registry: ["trip-itinerary"] }
  ],
  registry: ["trip-itinerary"],
  props: [
    {
      title: "TripItinerary",
      rows: [
        { name: "label / title", type: "string / ReactNode", default: "required / the label", description: "The name for screen readers; the heading." },
        { name: "timeZone", type: "string", default: "required", description: "IANA zone of an entry that names none." },
        { name: "value / defaultValue", type: "TripEntry[]", default: "- / []", description: "What is planned, in any order. A defaultValue that arrives late is taken up as long as nothing was moved." },
        { name: "onChange", type: "(entries) => void", description: "The whole plan after a move or an undo." },
        { name: "from / to", type: "string", default: "first and last entry", description: "\"2027-05-04\". Keeps days on which nothing is planned yet." },
        { name: "editable", type: "boolean", default: "true", description: "Whether entries can be moved. Without it the plan is for reading." },
        { name: "changeMinutes", type: "number", default: "10", description: "Minutes to change between two journeys, unless the second one says what it needs." },
        { name: "currency / locale / hourCycle", type: "string / string / \"h23\" | \"h12\"", default: "\"EUR\" / \"en-GB\" / \"h23\"", description: "How money, days and times are written." },
        { name: "renderExtra", type: "(entry) => ReactNode", description: "More in the details of an entry: a ticket, a map, a link." },
        { name: "className", type: "string", description: "Added to the outer element." }
      ]
    },
    {
      title: "TripEntry",
      rows: [
        { name: "id, kind, title", type: "string", default: "required", description: "kind is \"travel\", \"stay\", \"meal\" or \"visit\"." },
        { name: "start / end", type: "string", default: "required", description: "\"2027-05-04T09:15\", the clock on the wall there. For a journey the end is on the clock where it arrives; for a stay it is the morning you leave." },
        { name: "timeZone / endTimeZone", type: "string", description: "IANA zones of the start and of the end of a journey." },
        { name: "city / endCity", type: "string", description: "Where it is, and where a journey goes. With them the plan notices that you would be in another town by then." },
        { name: "open", type: "{ from, to, days? }", description: "Opening hours, and the weekdays from 0, Sunday. A place that closes after midnight ends on the next day." },
        { name: "needs", type: "number", description: "Minutes it needs after the entry before: to change trains, to get through the airport." },
        { name: "fixed", type: "boolean", description: "Booked at this time. It has a lock and cannot be moved." },
        { name: "cost, place, note", type: "number, string, string", description: "Cost in minor units, all in the one currency of the trip. A stay is shared over its nights." }
      ]
    },
    {
      title: "Helpers in trip-itinerary-utils.ts",
      rows: [
        { name: "tripWarnings", type: "(placed, options) => Map", description: "What does not fit, by entry. Take placed from placeEntries." },
        { name: "tripDays / costsByDay / tripText / moveEntry", type: "functions", description: "The lines of the days, the money, the text and a move, all without React." }
      ]
    }
  ],
  handles: [
    "A flight from 08:05 to 10:50 over a time zone is drawn as long as it takes, and the day says which way to turn your watch.",
    "The hours under a line follow the clock that counts there, also after landing.",
    "A night train or a ferry goes on at the start of the next line and counts as a bed.",
    "While you move something its warnings change under your hand, and the lines hold still.",
    "Moved to a day in another country, a visit keeps its length and takes on the clock there.",
    "Every move can be undone from the bar at the top. Booked entries cannot be moved at all.",
    "An entry whose date cannot be read, or lies more than a year after the first, is named at the top instead of being dropped.",
    "Something added to the plan while an entry is in the hand stays, also after an undo.",
    "The cents of a stay that do not divide by its nights go to the first nights.",
    "Two things at once lie under each other."
  ],
  states: [
    { state: "In the hand", moves: "The entry lifts and snaps to quarters of an hour, with its time and what would not fit over it; an outline marks where it came from", timing: "at once" },
    { state: "Does not fit", moves: "An amber edge and sign, and one sentence under the day", timing: "at once" },
    { state: "Entry opened", moves: "Its details unfold under the line", timing: "180ms" }
  ],
  worksWith: [
    { slug: "travel-ticket", title: "Travel Ticket", note: "The ticket of one journey, for renderExtra." },
    { slug: "split-bill", title: "Split Bill", note: "Who paid for what, once you are home." },
    { slug: "event-timeline", title: "Event Timeline", note: "Milestones to look at, without durations." }
  ],
  notes: [
    { title: "Keyboard", paragraphs: ["Space picks an entry up. Left and right move it by 15 minutes, up and down from day to day; Space or Enter puts it down and Escape puts it back. Enter on an entry opens its details, where day and hour can also be set. On a phone those fields are the way to move things."] },
    { title: "Which one to use", paragraphs: ["For one journey use the [Travel Ticket](/docs/travel-ticket). For appointments at home use the [Day Agenda](/docs/day-agenda), and for a programme with parallel rooms the [Event Schedule](/docs/event-schedule)."] }
  ],
  whenToUse: ["Things have to fit after one another, over days and places.", "People change the plan themselves."],
  whenNotToUse: ["Choosing between flights: that is a list with prices.", "Following a parcel or a train that is on its way: use the [Delivery Tracker](/docs/delivery-tracker)."]
};

export default meta;

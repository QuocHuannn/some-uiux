import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-museum",
  title: "Museum",
  description:
    "The website of a small museum where the calendar is a key cabinet. Every day hangs as a key: its length is the opening hours, each tooth is a time to come in, cut as deep as the places left, a steel key is a free day and a bare hook a day the museum is shut. Pick one and it lies on the counter with the day's programme under its hours; say who is coming and a dashed line shows how deep a tooth your party needs. Tickets for adults, concessions, children and members, a visit to move or cancel afterwards, and three locks to open by hand.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A small museum, gallery or historic house with timed tickets", "An attraction, garden or tour where places per half hour are limited", "A venue with free days, concessions and members", "The page a \"your visit\" link in a ticket mail opens"],
  examples: [
    { title: "Museum", controls: [], registry: ["template-museum"] },
    { title: "A room open three days a week", controls: [], registry: ["template-museum"] },
    { title: "A visit to move or cancel", controls: [], registry: ["template-museum"] },
  ],
  registry: ["template-museum"],
  props: [
    {
      rows: [
        { name: "museum", type: "Museum", default: "a made-up museum of locks in Sheffield", description: "Everything on the page. `hours` and `holidays` are what Opening Hours takes, `entry` how often a time starts, when the last one is, how far ahead and how many a booking may hold, `tickets` the kinds with their prices, `free` the nth weekday of a month nobody pays, `events` the weekly programme, `objects` the locks. Money is in minor units." },
        { name: "getDays", type: "(from, to) => Promise<DayPlaces[]>", default: "a made-up desk", description: "Places by day and time: `left` for anybody, `held` for members on top. Read again after every booking. A rejection shows a message with Try again." },
        { name: "onBook", type: "(visit, card | null) => Promise<string>", default: "a made-up bank", description: "Books a visit and returns its number. `card` is null when there is nothing to pay. Reject with an Error to keep the form and show its message." },
        { name: "onMove / onCancel", type: "(visit, card?) => Promise<void>", description: "Moves a visit, with a card when the new day costs more, or cancels it." },
        { name: "defaultVisit", type: "Visit", description: "Opens on a visit that exists, as from the link in the ticket mail." },
        { name: "defaultParty", type: "Record<string, number>", default: "two of the first ticket", description: "Who is coming before anybody says, by ticket id." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "museum-data.ts", description: "MUSEUM, its types and the demo desk. museum-utils.ts holds the rules without React; day-key.tsx the drawing of a day; mechanisms.tsx the three locks, usable on their own." },
      ],
    },
  ],
  handles: [
    "Shows which days are open, late, free or full before anything is pressed, and closes for holidays by name.",
    "Marks the times with room for the whole party. Eight people see other times than two.",
    "Lets members use the places kept for them first, and shows a time that only members can still book.",
    "Refuses children without a grown-up and parties past the limit, and says what to do instead.",
    "Sells a time until its half hour is over, on the museum's clock and not the visitor's.",
    "Lays talks and tours under the hours they happen in, and says which ones the chosen time misses.",
    "Asks for a card only when there is something to pay, and for a membership number only when a member comes.",
    "Keeps everything typed when a card is refused or somebody else takes the last places, and offers another time.",
    "Moves a visit as often as the visitor likes and asks for the difference when the new day costs more. Money goes back until the day before, not on the day itself.",
    "Three locks with working parts: pins that ride over the cuts of a key, letter rings with notches, and wards that stop the wrong key.",
  ],
  states: [
    { state: "Day picked", moves: "Its key leaves the hook, a painted outline stays, and the key drops onto the counter", timing: "420ms" },
    { state: "Party changed", moves: "The dashed line moves; teeth that are too short fade", timing: "at once" },
    { state: "Time picked", moves: "The tooth turns red", timing: "at once" },
    { state: "Loading", moves: "Grey blanks on the hooks, a grey key on the counter", timing: "until the desk answers" },
    { state: "Lock opened", moves: "The bolt slides back; in the chest lock it follows the key", timing: "500ms, or with the hand" },
    { state: "Reduced motion", moves: "Nothing drops or slides; every state is the same", timing: "0ms" },
  ],
  worksWith: [
    { slug: "opening-hours", title: "Opening Hours", note: "Installed with it. The status in the header and the week at the end; the cabinet reads the same schedule." },
    { slug: "add-to-calendar", title: "Add to Calendar", note: "Installed with it. On the ticket." },
    { slug: "number-field", title: "Number Field", note: "Installed with it. How many of each ticket." },
    { slug: "card-input", title: "Card Input", note: "Installed with it. Card number, expiry and code, checked as they are typed." },
    { slug: "seat-map", title: "Seat Map", note: "For a talk with numbered seats." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The cabinet and the blade are radio groups. Arrow keys go from open day to open day and from bookable time to bookable time; each one says its hours, its places and why it cannot be picked.",
        "On a narrow page the key stands up and the times become rows 44 pixels high. The locks work with the keyboard too, and typing a letter turns a ring to it.",
      ],
    },
    {
      title: "Taking real bookings",
      paragraphs: [
        "The demo desk makes its numbers up from the date. Return your own from `getDays`, and check the places again on the server when a booking arrives: `fits` and `partyProblem` in museum-utils.ts run there as well.",
        "The card fields are a demo and nothing is charged. Put your payment provider's hosted fields in their place, so card numbers never reach your code.",
      ],
    },
    {
      title: "Another kind of museum",
      paragraphs: [
        "Hours, prices, programme and texts are data. The keys suit any house with a door; the objects are locks, so for paintings or fossils replace the section that maps `museum.objects`, and keep the rest.",
        "Headings use Futura where the system has it and a geometric fallback elsewhere; set `--su-display` for a font of your own.",
      ],
    },
  ],
  whenToUse: ["Visitors choose a day first, and places per time are limited.", "Opening hours change through the week and the year."],
  whenNotToUse: ["One event on one date: use [Conference](/docs/template-conference).", "Appointments with a person: use [Clinic Booking](/docs/template-clinic-booking)."],
};

export default meta;

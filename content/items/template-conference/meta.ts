import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-conference",
  title: "Conference",
  description:
    "The website of a two-day conference where your choices become cloth. Three rooms run side by side as coloured warp, and the sessions you pick are a thread that goes over them and under the ones you skip. The same thread is drawn as the lanyard the organisers will weave for you. Overlaps come with ways out, times read in the venue's zone or yours, the schedule saves to any calendar, and the ticket that covers it is worked out for you. Cochineal pink by day, ink by night.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A conference, festival or symposium with parallel tracks", "A trade fair or open weekend with talks and workshops", "A summer school or training day with limited places", "Any programme where a visitor has to choose"],
  examples: [
    { title: "Conference", controls: [], registry: ["template-conference"] },
    { title: "A rigging weekend, read from Lisbon", controls: [], registry: ["template-conference"] },
  ],
  registry: ["template-conference"],
  props: [
    {
      rows: [
        { name: "conference", type: "Conference", default: "a made-up weaving conference in Łódź", description: "Everything on the page: the name and how it is woven, days, time zone, locale and currency, one to four rooms with their colours by day and night, sessions, speakers with their cloth, ready-made routes, tickets, lunch, group discount, tax, how long an order is held and how it is paid, venue, travel and beds." },
        { name: "onOrder", type: "(order) => Promise<string>", description: "Sends the order (name, email, the summed lines, the picked session ids and, after a change, the reference it `replaces`) and returns its reference. Reject with an Error to keep the form filled in and show its message." },
        { name: "onReturns", type: "(ticket, email) => Promise<void>", description: "Puts an address on the returns list of a sold out ticket." },
        { name: "defaultPicks", type: "string[]", default: "[]", description: "Session ids picked on a first visit. Once the visitor changes anything, their own list counts." },
        { name: "visitorZone", type: "string", default: "the browser's zone, after mount", description: "The IANA zone behind My time." },
        { name: "storageKey", type: "string | null", default: "from the name and year", description: "The localStorage key the picks are kept under. Null keeps them in memory." },
        { name: "plan", type: "ReactNode", default: "a yard with up to three rooms round it", description: "Your own drawing or map of the venue. Null leaves it out." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "conference-data.ts", description: "CONFERENCE and its types. conference-utils.ts holds the clock, clash, calendar and order maths without React; cloth.tsx draws the masthead, the samples and the lanyard." },
      ],
    },
  ],
  handles: [
    "Lays parallel sessions out by time and room on a wide screen, and as one list in time order on a phone. A session may run past midnight, and short ones get a taller hour so their words fit.",
    "Draws your picks as one thread through the day and as a ribbon where a quarter of an hour is one pick of weft and each kind of session has its own weave.",
    "Finds every overlap, marks the shared minutes on both sessions and offers what can be done: move one to its other sitting if that fits, keep either, or see half of each with the minute to leave.",
    "Reads every time in the venue's zone or any other, says when a session falls on the next or previous day, and never guesses the visitor's zone during render.",
    "Offers three ready-made routes to someone who does not know where to start, and keeps picks in the browser.",
    "Works out the cheapest ticket, or pair of day tickets, that covers the picks, caps counts at what is left, allows one lunch per person and day, takes the group discount off venue tickets only and shows the tax inside the total.",
    "Saves the picks as an .ics file in UTC, so every calendar shows them at the right hour.",
  ],
  states: [
    { state: "First render", moves: "Venue times and an empty schedule; kept picks and the visitor's zone arrive after hydration", timing: "after mount" },
    { state: "Masthead", moves: "The name is woven in, row by row", timing: "1.1s, once" },
    { state: "Session picked", moves: "The block takes its room's colour and the thread and ribbon go through it", timing: "150ms" },
    { state: "Clash", moves: "The shared minutes are hatched on both sessions and a note with the ways out leads the schedule", timing: "at once" },
    { state: "Session full", moves: "No plus; the details offer the other sitting when it fits", timing: "at once" },
    { state: "Order sending", moves: "The button waits, then the held order and the lanyard take the form's place, or a message explains the refusal", timing: "as onOrder answers" },
    { state: "Reduced motion", moves: "The masthead is there from the start", timing: "0ms" },
  ],
  worksWith: [
    { slug: "timezone-picker", title: "Timezone Picker", note: "Installed with it. My time, and the maths behind every clock." },
    { slug: "responsive-dialog", title: "Responsive Dialog", note: "Installed with it. Session details, a drawer on phones." },
    { slug: "sheet", title: "Sheet", note: "Installed with it. The schedule on phones and tablets." },
    { slug: "number-field", title: "Number Field", note: "Installed with it. Ticket counts capped at what is left." },
    { slug: "chip-group", title: "Chip Group", note: "Installed with it. Kinds of session." },
    { slug: "seat-map", title: "Seat Map", note: "When tickets are for numbered seats." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The programme is one ordered list in time order whatever the layout, so the keyboard walks the day from morning to evening. Each session says its time and room in words; the colours, the warp and the thread only repeat them. The plus is a toggle button, and adding, moving or removing announces the new count and any clash.",
        "After an order is held, focus moves to the heading that replaced the form. A button that disappears once pressed, as in a clash note, leaves the focus on your schedule.",
      ],
    },
    {
      title: "Type",
      paragraphs: ["Headings use a narrow face the system already has: Avenir Next Condensed on Apple, Bahnschrift on Windows, Roboto Condensed on Android. Sizes leave room for a wide sans where none of them exists. The name of the event is drawn in thread, so it looks the same everywhere."],
    },
    {
      title: "Your own cloth",
      paragraphs: [
        "A speaker's sample is a draft: one repeat as strings of 1 and 0, plus the colour order of the warp and the weft. Any draft from a weaving book works. If your subject is not cloth, the second example shows the same page for rope and sails with two rooms.",
      ],
    },
  ],
  whenToUse: ["An event with parallel tracks where the visitor's real problem is choosing.", "You sell a few kinds of ticket and take payment by link or on your own next page."],
  whenNotToUse: ["One evening with one stage: [Seat Map](/docs/seat-map) and a date are enough.", "Your own diary, or a team's: use [Calendar App](/docs/template-calendar-app)."],
};

export default meta;

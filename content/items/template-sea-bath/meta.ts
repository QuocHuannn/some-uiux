import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-sea-bath",
  title: "Sea Bath",
  description:
    "The site of a sauna on a harbour wall, where the sea is the timetable. A stone stair of eleven steps goes down into the water, and every session is a column as high as the tide will be then, with the number of steps it covers. Choose one and the headline and the stair beside it flood or drain to that height. The page keeps first-timers out of deep water, finds the nearest session that suits, prints the receipt out of the pay button, and lets the booking move with the tide or be given up by the terms.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A sauna, sea bath, lido, tidal pool, cold plunge or wild swimming place", "A spa or bath house that sells places by the hour", "Surf schools, boat trips and anything else where the tide decides", "The page a booking mail links to, for changes"],
  examples: [
    { title: "Sea Bath", controls: [], registry: ["template-sea-bath"] },
    { title: "A stair with half a sea", controls: [], registry: ["template-sea-bath"] },
    { title: "Already booked", controls: [], registry: ["template-sea-bath"] },
  ],
  registry: ["template-sea-bath"],
  props: [
    {
      rows: [
        { name: "bath", type: "Bath", default: "a made-up bath in the west of Scotland", description: "Everything on the page: the stair in `steps`, the `tide`, what the `sea` is like by the number of wet steps, session `times`, `closed` days, `price`, `extras`, `terms`, and the texts. Money is in the smallest unit of `currency`." },
        { name: "getTaken", type: "(days) => Promise<Taken[]>", default: "a made-up book", description: "Places that are gone by day and time, the visitor's own included. A rejection keeps the tide on screen and offers to try again. Read again after every change." },
        { name: "onBook", type: "(request, card) => Promise<string>", description: "Takes the money, books it and returns its number. Reject with an Error to refuse: the paper jerks, your message stands under the button and the form stays." },
        { name: "onMove", type: "(booking, to) => Promise<void>", description: "Another session for the same people. A rejection leaves the old one standing and says so." },
        { name: "onCancel", type: "(booking, back) => Promise<void>", description: "Gives it up. `back` is what goes back to the card by `bath.terms`." },
        { name: "onWrite", type: "(entry) => Promise<void>", description: "A line in the book by the door. A rejection keeps what was typed." },
        { name: "defaultBooking", type: "Booking", description: "Opens on a booking, as from the link in the mail, with its receipt printed." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "sea-bath-data.ts", description: "ELEVEN, its types and the made-up book. sea-bath-utils.ts holds the tide, the light, the rules and the sums without React." },
      ],
    },
  ],
  handles: [
    "Works out the tide, high and low water and how many steps are wet when people go in and when they come out.",
    "Works out where the sun is, so a session before dawn stands in a night sky and says that the lamps are lit.",
    "Keeps a first-timer out of deep water from going in to coming out, and says which sessions are over, full, too small for the party or without a sea.",
    "Says why a choice no longer stands when more people come or one of them is new to it, and offers the nearest session that suits, in one press.",
    "Holds what was typed when a card is refused, and never says that money was taken when it was not.",
    "Moves a booking to another tide until two hours before, with a new receipt, and says what giving it up costs before it is pressed.",
    "Runs on the bath's clock, wherever the visitor is, across the change to summer time too.",
  ],
  states: [
    { state: "Another session", moves: "The sea climbs or falls through the headline and over the stair; the swimmer walks to a step where it reaches the hips; the float hops to the new column", timing: "about 900ms" },
    { state: "Another day", moves: "Every column fills or drains to that day's tide", timing: "700ms" },
    { state: "Book not read", moves: "The tide is there, the places are not, with a button to try again", timing: "at once" },
    { state: "Paid", moves: "The receipt feeds out of the button, line by line", timing: "up to 2.6s" },
    { state: "Giving up", moves: "The sentence is erased while the button is held", timing: "1.2s" },
    { state: "Held still", moves: "A button under the stair stops the water and starts it again; a new session is shown at once", timing: "0ms" },
    { state: "Reduced motion", moves: "Still water, at the right height at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "waterline-headline", title: "Waterline Headline", note: "Installed with it. The headline, with `level` set by the tide." },
    { slug: "fogged-pane", title: "Fogged Pane", note: "Installed with it, as the sauna's window." },
    { slug: "receipt-printer", title: "Receipt Printer", note: "Installed with it, as the pay button." },
    { slug: "sentence-confirm", title: "Sentence Confirm", note: "Installed with it, for giving up a place." },
    { slug: "shared-line-stats", title: "Shared Line Stats", note: "Installed with it. A year of water, air and swimmers." },
    { slug: "mood-slider", title: "Mood Slider", note: "Installed with it, in the book by the door." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Days and sessions are two groups of ordinary radio buttons. Each session says its hour, how many steps are under water, what that is like and how many places are left; the picture of it is decoration.",
        "The answer to a choice stands in a live region under the columns. Booking moves the focus to what happened next, and the headline stays one plain heading at any height of the water.",
      ],
    },
    {
      title: "Your own stair",
      paragraphs: [
        "Measure two things: the height of one step, and the height of the lowest one on the scale of your tide tables. `steps` wants both in metres. In `sea`, write what the water is like up to so many steps, and give a line `shut`, with the reason, when nobody may go in. `first` is asked of every step the sea covers from going in to coming out.",
        "The headline is set in lines, the longest first, so that the stair has room to come down beside it.",
      ],
    },
    {
      title: "The tide is a forecast",
      paragraphs: [
        "`tide` is a mean height and a few parts, each with its period, its lift and a moment when it was at its highest. Three parts give the shape of it, springs and neaps included; a real port needs more, with values from its own tables. Compare it with the official tables for your port before you sell by it, and never use it for navigation.",
        "A place without a tide can use one part with a lift of 0: every column is then the same, and the page is about places.",
      ],
    },
    {
      title: "On your server",
      paragraphs: ["The page works from what `getTaken` said a moment ago. Count the places and the price again where the booking is written, and reject with an Error when they do not agree. A reference in a link is not a login: send `defaultBooking` only to somebody who has proved it is theirs."],
    },
  ],
  whenToUse: ["Places are sold by the hour, and something outside decides what the hour is like."],
  whenNotToUse: ["Rooms by the night: start from [Guesthouse](/docs/template-guesthouse).", "Weekly classes with teachers: start from [Fitness Studio](/docs/template-fitness-studio)."],
};

export default meta;

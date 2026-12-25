import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-walking-tours",
  title: "Walking Tours",
  description:
    "The website of a small operator of guided walks, where every day is a strip map timed to your own legs. Each strip is one day's road, read from the bottom up, with the inns, fords and hilltops drawn beside it. Say how long 10 flat kilometres take you and how long a day may be, and the hours slide along the roads to where you would be: past sunset on the chosen date the strip goes dark, and past your longest day the road breaks into a dashed line and names the stop where the van can fetch you. Then dates with places, guide and group size, a booking with shared or own rooms, a deposit now and the rest later, and the booking afterwards to pay off, save or cancel. Heather by day, moss and lit windows by night.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A walking, trekking or pilgrimage operator with a few guided routes and fixed departures", "Cycling, kayak or ski tours sold by the day's distance and difficulty", "A small travel company or tour guide taking deposits for group trips", "The page a booking email links to, to pay the balance or cancel"],
  examples: [
    { title: "Walking tours", controls: [], registry: ["template-walking-tours"] },
    { title: "Another coast", controls: [], registry: ["template-walking-tours"] },
    { title: "A booking to pay off", controls: [], registry: ["template-walking-tours"] },
  ],
  registry: ["template-walking-tours"],
  props: [
    {
      rows: [
        { name: "operator", type: "Operator", default: "a made-up operator in Wales", description: "Everything on the page: name, headline, time zone, currency, where the walks are (for the sunset), when the group sets off, the walks with every stop on every day, terms, guides, questions, and `shore` for a coast on one side of the strips. A day marked `inland` is drawn without it." },
        { name: "getDepartures", type: "(today) => Promise<Departure[]>", default: "a made-up year", description: "Every departure with its places, how many are booked, rooms of one's own left and the guide. Asked again after a booking or a refusal. A rejection shows a message with Try again." },
        { name: "onBook", type: "(booking) => Promise<string>", description: "Takes the first payment and the places, and returns the reference. Reject with an Error to keep the form and show its message; the places are then read again." },
        { name: "onPay / onCancel", type: "(booking) => Promise<void>", description: "Takes the rest of the price; gives the booking up after the confirmation, which says what comes back." },
        { name: "onWait", type: "(departure, email) => Promise<void>", description: "Puts an address on the waiting list of a full departure." },
        { name: "defaultBooking", type: "Booking | (today) => Booking", description: "Opens on a booking, as from the link in an email." },
        { name: "defaultLegs", type: "{ ten, limit }", default: "{ ten: 150, limit: 450 }", description: "Minutes for 10 flat km, and the longest day in minutes." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "walking-tours-data.ts", description: "OPERATOR, COAST, their types and the demo departures. walking-tours-utils.ts holds the timing, sunset, price and refund rules without React; strip.tsx draws one day from its stops." },
      ],
    },
  ],
  handles: [
    "Times every stop for one person: distance, climb and the stops along the way, so two visitors read two different days off the same strip.",
    "Works out the sunset for each day of the chosen date and darkens the road that would be walked after it.",
    "Compares every day with the longest one somebody wants, and says whether the walk suits them, suits them with the van, or is too long.",
    "Lists dates with places taken and left, whether the date is sure to go, still needs walkers or was called off for want of them, and what the days are like for these legs on it. Full dates take an address for the waiting list; months with nothing say so and offer the others.",
    "Prices a party as it changes: rooms for two or one, somebody without a partner, the deposit and the day the rest is due, or the whole price when the start is close.",
    "Keeps the form when a booking is refused, reads the places again and lowers the party to what is left.",
    "After booking the page is about that walk: days to go, what is owed, a calendar file, the strips for those dates, and a cancellation that says what comes back today.",
  ],
  states: [
    { state: "Another walk", moves: "Its strips unroll from the bottom, one after another", timing: "620ms, 60ms apart" },
    { state: "Sliders", moves: "The hours slide along every road, the dark and the broken line move with them", timing: "with the thumb" },
    { state: "Another date", moves: "Sunset moves on every strip", timing: "at once" },
    { state: "Dates loading, failed or none", moves: "Quiet rows, a message with Try again, or a way to other months and walks", timing: "at once" },
    { state: "Reduced motion", moves: "Strips are simply there", timing: "0ms" },
  ],
  worksWith: [
    { slug: "slider", title: "Slider", note: "Installed with it. Pace and the longest day." },
    { slug: "number-field", title: "Number Field", note: "Installed with it. Walkers and rooms." },
    { slug: "confirm-popover", title: "Confirm Popover", note: "Installed with it. Says what a cancellation gives back." },
    { slug: "email-input", title: "Email Input", note: "Installed with it. The booking and the waiting list." },
    { slug: "add-to-calendar", title: "Add to Calendar", note: "Installed with it. The whole walk as one entry." },
    { slug: "delivery-tracker", title: "Delivery Tracker", note: "A drawn route with somebody moving along it now." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The strips are pictures; each is inside a button that reads the day, both ends, the distance and when you would be in. The stops stand from the bottom up like the road but read in walking order. The list of walks is one Tab stop with arrow keys.",
        "Late and long are written as well as coloured. Opening a day, choosing a date, booking and cancelling move focus to the heading of what comes next.",
      ],
    },
    {
      title: "Your own walks",
      paragraphs: [
        "A day is a list of stops with kilometres, height and what stands there; the strip is drawn from it. Give a day `climb` when the ground rolls between stops. Every 120 m of climb counts as one flat kilometre; change it in `walking-tours-utils.ts` if your terrain is rougher. Sunset is computed from `place` and is good to about two minutes, without the hills around you.",
        "Mark stops a vehicle can reach with `van`. Only those are offered as a way to shorten a long day.",
      ],
    },
  ],
  whenToUse: ["Trips sold by the day, where people worry about whether they can manage it.", "Fixed departures with a group size, a deposit and a balance."],
  whenNotToUse: ["A place to stay by the week: start from [Floorplan Landing](/docs/template-floorplan-landing).", "An event with sessions to choose: use [Conference](/docs/template-conference)."],
};

export default meta;

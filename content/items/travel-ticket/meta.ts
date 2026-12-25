import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "travel-ticket",
  title: "Travel Ticket",
  description:
    "A boarding pass, or a ticket for a train, a bus or a ferry, that keeps up with the trip. Times stand in the zone of each end, a new gate or a delay shows what it was before, and the code really scans. More passengers are a stack to swipe through, and the trip goes to a calendar or onto paper.",
  section: "Components",
  category: "Data display",
  usedFor: ["The page after check-in, and the link in the reminder mail", "Train, bus and ferry bookings with several people", "A trip planner or a company’s travel desk"],
  examples: [
    { title: "Travel Ticket", controls: ["What the airline sends", "New gate Delay Boarding Cancel Start again"], registry: ["travel-ticket"] },
    { title: "A family on a night train", controls: [], registry: ["travel-ticket"] },
    { title: "Little is known yet", controls: ["Load it again"], registry: ["travel-ticket"] },
  ],
  registry: ["travel-ticket"],
  props: [
    {
      title: "TravelTicket",
      rows: [
        { name: "trip", type: "TravelTrip", description: "The trip and its passengers. Leave it out while it loads. Pass a new object when something changes; the ticket works out what did." },
        { name: "passenger / defaultPassenger / onPassengerChange", type: "string / string / (id) => void", default: "the first", description: "Who is in front." },
        { name: "actions / extra", type: '("calendar" | "print")[] / ReactNode', default: "both / -", description: "The buttons under the ticket, and your own beside them." },
        { name: "locale / hourCycle", type: "string / 12 | 24", default: '"en-US" / from the locale', description: "How dates and times read." },
        { name: "messages / className", type: "Partial<TravelTicketMessages> / string", description: "Every word on it. The calendar menu has its own words." },
      ],
    },
    {
      title: "TravelTrip",
      rows: [
        { name: "id / kind / carrier / number", type: 'string / "flight" | "train" | "bus" | "ferry" / string / string', description: "The id stays the same for the trip: a calendar replaces its entry by it." },
        { name: "from / to", type: "TravelStop", description: "{ name, code?, place?, time, expected?, timeZone }. Times are the clock there, such as 2027-03-04T21:35. expected is set only when it differs." },
        { name: "gate / gateWas / boards", type: "string / string / string", description: "Gate, platform, bay or pier; the one before; when boarding starts." },
        { name: "status / message", type: '"on-time" | "boarding" | "departed" | "arrived" | "cancelled" / string', default: '"on-time" / -', description: "Late and early follow from the times. The message is a line on the ticket." },
        { name: "reference / passengers", type: "string / TravelPassenger[]", description: "{ id, name, code, seat?, coach?, travelClass?, note? }. code is printed as it is, so pass what the gate reads." },
      ],
    },
    {
      title: "Helpers in travel-ticket-utils.ts",
      rows: [{ name: "tripTimes / tripEvent", type: "functions", description: "How late, how long and how many dates later; the trip as a calendar entry." }],
    },
  ],
  handles: [
    "A gate that changes while the page is open keeps the old one beside it, and a screen reader hears it once.",
    "A delay strikes the old time through. When only the start is late, the arrival and the boarding time move with it.",
    "The length of the trip is real time: across zones, across midnight and across a clock change.",
    "An arrival on another date carries +1, or −1 when the trip crosses the date line.",
    "Cancelled takes the code away, so nobody stands at a gate with it, and tells a calendar to strike the entry out.",
    "The code stays dark on light in dark mode, where scanners need it.",
    "No gate yet, no seat, no passenger, no trip: each has a place that does not jump when it comes in.",
    "Printing puts every passenger on paper, dark on white, and nothing else of the page.",
  ],
  states: [
    { state: "Loading", moves: "The paper with grey lines", timing: "until it is there" },
    { state: "New gate, new time, new status", moves: "The new word settles into place", timing: "180ms" },
    { state: "Next passenger", moves: "The front ticket slides off the stack; it follows a finger first", timing: "280ms, at once with reduced motion" },
    { state: "Departed", moves: "The code fades back", timing: "none" },
  ],
  worksWith: [
    { slug: "qr-code", title: "QR Code", note: "Draws the code. An airline that needs another symbol brings its own image." },
    { slug: "add-to-calendar", title: "Add to Calendar", note: "The menu under the ticket." },
    { slug: "ticket-tear", title: "Ticket Tear", note: "When handing the ticket in is the moment." },
  ],
  notes: [
    { title: "What goes in the code", paragraphs: ["The component prints what you give it and does not sign anything. Create the text on your server, and let the gate check it there."] },
    { title: "Keyboard", paragraphs: ["The buttons go through the passengers; with focus on them the left and right arrows do too."] },
  ],
  whenToUse: ["Somebody will show this at a gate, on a platform or to a conductor.", "A trip whose times and gate still change."],
  whenNotToUse: [
    "A ticket that is used once, with a stub to tear off: use [Ticket Tear](/docs/ticket-tear).",
    "Money, pots and payments: use [Wallet Card](/docs/wallet-card).",
    "Choosing between trips: use a list with prices, then show this after booking.",
  ],
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "seat-map",
  title: "Seat Map",
  description:
    "Pick exact seats for a show from a plan drawn out of seat coordinates. The sample is a circus in the round: four stands around a ring, three price rings, seats that are taken, held by another buyer or kept for wheelchairs, each with its own shape. The plan zooms and pans on a smooth camera (buttons, keys, Ctrl or Cmd with the wheel, drag and pinch), and price chips dim the other prices while the camera flies to the chosen ones. Picks land in a summary with remove buttons, the booking fee and a rolling total, and Reserve holds them with a countdown.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Reserved seating for shows, talks, matches and screenings", "Any plan of priced places: tables, desks, cabins or pitches", "A short hold on seats before the payment step"],
  examples: [
    { title: "Seat Map", controls: [], registry: ["seat-map"] },
    { title: "Your box office", controls: ["Reservation", "Goes through Seat taken", "Callbacks"], registry: ["seat-map", "segmented-control"] },
  ],
  registry: ["seat-map"],
  props: [
    {
      rows: [
        { name: "event", type: "{ name, date, venue }", description: "The header. date is preformatted text." },
        { name: "venue", type: "SeatVenue", default: "an arena in the round with 314 seats", description: "{ extent, stage, sections, seats } in your own map units. The map shows -extent to extent on both axes around the stage. A section is { id, name, labelX, labelY, labelRotate? }, where its name is drawn. Each seat is { id, section, row, number, x, y, angle, tier, status, access?, note? }; angle turns a wheelchair square to face the stage. Rows are numbered from the stage outwards." },
        { name: "tiers", type: "{ id, name, price, color }[]", description: "Prices in cents, shown as chips in this order. color is any CSS colour; chart series tokens keep both themes readable." },
        { name: "maxSeats", type: "number", default: "8", description: "Most picks per order. One more shows a short notice on the plan and is announced, and the seat stays free." },
        { name: "fee / currency / locale", type: "number / string / string", default: "none (375 in the sample) / \"EUR\" / \"en-IE\"", description: "Booking fee per seat in cents and how money is written. Without a fee there is no fee line, and nothing is added to the total. The locale is fixed so the server and the browser print the same text." },
        { name: "holdMinutes", type: "number", default: "8", description: "Length of a hold. At zero the picks are cleared and onRelease fires with \"expired\"; match it to your server's hold." },
        { name: "defaultSelected", type: "string[]", default: "a wheelchair bay and the two seats beside it", description: "Ids picked on first render. Taken seats and any past maxSeats are skipped." },
        { name: "onSelectionChange", type: "(seats) => void", description: "Every change to the picks, in the order they were made." },
        { name: "onHold / onRelease", type: "(seats, signal) => Promise<void> / (seats, reason) => void", description: "onHold reserves the picks: resolve to start the countdown, reject with an Error whose message is a sentence to show it with Try again. onRelease fires with reason \"released\" (the button) or \"expired\". Without onHold the request is simulated." },
        { name: "seatNeighbour", type: "(venue, seat, key) => Seat | undefined", description: "The arrow-key walk the plan uses, exported for tests and custom controls." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of event, venue, tiers or defaultSelected is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Taken seats shrink to a dot, seats held elsewhere become a ring with a dot, wheelchair bays are squares with a glyph and your picks fill dark with a check, so no state depends on colour",
    "The camera never overshoots and can be grabbed mid-flight; dragging, two-finger pinches and modifier-wheel zoom track the hand with no lag, one transform per frame",
    "On a touch screen the first tap on the whole plan zooms in around the finger, so seats are far enough apart to hit; once zoomed in, drag with one finger to pan and pinch with two, while at full view vertical swipes keep scrolling the page",
    "The seat under the mouse or the keyboard focus gets a tooltip with its price and state; arrow keys pan the plan when the next seat is out of view",
    "The summary rolls the totals, removes seats with named buttons and keeps focus on the next row or the heading; Reserve swaps for Release in the same spot and ignores a second press within half a second",
    "At 832px of card width and up, the summary moves beside the plan; under 512px the plan is shorter and stand names hide",
  ],
  states: [
    { state: "Picking", moves: "The seat fills dark and its check draws in; a row folds into the summary and the totals roll", timing: "200ms check, 410ms fold, 420ms roll" },
    { state: "Price chip", moves: "Other prices fade to a quarter and the camera flies to the chosen seats", timing: "camera spring" },
    { state: "Limit / taken", moves: "A short notice at the top of the plan; nothing is picked", timing: "2.6s" },
    { state: "Reserving", moves: "Reserve spins and keeps focus", timing: "until onHold settles" },
    { state: "Held", moves: "Countdown under the totals (amber in the last minute); Release replaces Reserve and picks lock", timing: "1s ticks" },
    { state: "Expired / failed", moves: "Seats clear with an announcement, or the error shows with Try again", timing: "instant" },
    { state: "Reduced motion", moves: "The camera jumps, no folds, rolls or check drawing; focus and announcements stay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "checkout", title: "Checkout", note: "Pay for the held seats." },
    { slug: "order-summary", title: "Order Summary", note: "The tickets beside the payment step." },
    { slug: "receipt-card", title: "Receipt Card", note: "The tickets once paid." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Seats use the checkbox role with a full spoken name, for example South stand, row 4, seat 9. Lower ring, €78.00. Aisle seat; taken and held seats are aria-disabled and say why when pressed. Seats are grouped by stand and the plan carries its key instructions through aria-describedby.",
        "The plan takes a single tab stop. Left and Right walk along a row and carry on into the next stand, Up and Down change row by jumping to the nearest seat, Home and End go to a row's first and last seat, and Enter or Space picks. Plus and minus zoom and 0 resets the view. The focused seat gets a ring in the focus colour.",
        "Price chips, zoom buttons and every remove button are buttons with specific names. Picks, removals, the limit, holds, release and expiry are announced politely.",
      ],
    },
    {
      title: "Wiring it",
      paragraphs: [
        "Lay seats out in any units: the map shows -extent to extent around the stage. Each seat's status is available, held (in someone else's basket) or sold. onHold should call your reservation endpoint and resolve once the seats are yours. The countdown runs in the browser; set holdMinutes to the length your server holds for.",
      ],
    },
  ],
  whenToUse: ["Buyers choose exact seats or places and the price depends on where they are.", "A short hold must protect seats while the buyer pays."],
  whenNotToUse: [
    "General admission: a quantity stepper is enough.",
    "Picking a time rather than a place: use [Time Slots](/docs/time-slots).",
    "Comparing values across regions without picking any: use [Map View](/docs/map-view).",
  ],
};

export default meta;

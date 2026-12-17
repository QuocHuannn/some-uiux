import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "charge-session",
  title: "Charge Session",
  description:
    "A live charging card for a vehicle, a machine or any battery. Packets of energy leave the charger, run down the cable and settle in the pack, whose fill climbs to a limit you set by dragging or with the keys. Power follows a curve that falls away as the pack gets full, and the charge, the power, the time to the limit, the energy added and the cost move with it. Stopping drains the flow; resume, raise the limit or start a new session.",
  section: "Components",
  category: "Data display",
  usedFor: ["An EV, fleet or farm-machine app showing one charging session", "An operator console watching power, energy and cost for one charger", "A product page explaining time to full and cost"],
  examples: [{ title: "Charge Session", controls: ["Clock", "×30 ×90 Hold", "Last event"], registry: ["charge-session", "segmented-control"] }],
  registry: ["charge-session"],
  props: [
    {
      rows: [
        { name: "name / place", type: "string", default: "\"Charge session\" / \"\"", description: "The heading (the vehicle or the bay) and a line under it (the site and the charger's power); an empty place hides the line." },
        { name: "capacityKwh", type: "number", default: "64", description: "Usable pack size in kWh. A bigger pack climbs more slowly, and each percent of it costs more." },
        { name: "peakKw", type: "number", default: "110", description: "Top charging power, held from 10% until the taper begins." },
        { name: "startPercent", type: "number", default: "18", description: "Charge when the session starts, and where a new session starts again." },
        { name: "defaultLimit / minLimit", type: "number", default: "90 / 40", description: "The limit to begin with and the lowest one allowed. The card owns the limit after mount; read it with onLimitChange." },
        { name: "taperFrom", type: "number", default: "55", description: "Charge (%) where the power starts to fall. Below 10% the power ramps up from 60% of peak; past this point it falls away to about an eighth of peak at full." },
        { name: "pricePerKwh / currency / locale", type: "number / string / string", default: "0.36 / \"USD\" / \"en-US\"", description: "Price of the energy and how the cost and the numbers are written." },
        { name: "timeScale", type: "number", default: "60", description: "Simulated seconds per real second. Set 0 to freeze the charge; the packets still travel." },
        { name: "percent / powerKw", type: "number", description: "A live charge (and optionally power) from your backend. With percent the card shows it instead of simulating; energy and cost count from startPercent." },
        { name: "paused", type: "boolean", default: "false", description: "Stops time and the animation where they are. Dragging the limit and pressing the button keep working." },
        { name: "onLimitChange", type: "(limit: number) => void", description: "A limit change has settled: the end of a drag or a key press." },
        { name: "onSessionChange", type: "(state: \"charging\" | \"stopped\" | \"full\", snapshot: ChargeSnapshot) => void", description: "Charging stopped, started again, reached the limit or a new session began, with percent, kwh, cost and limit at that moment. Wire it to your backend: stopping here is local." },
        { name: "label / className / style", type: "string / string / CSSProperties", description: "Accessible name of the card (default the name), and the root's class and style." },
      ],
    },
  ],
  handles: [
    "What the charger delivers is the curve's value scaled by a 0-to-1 supply factor that climbs when charging begins and decays when it stops, so the figures, the packet speed and the dot on the curve sink as one",
    "Packets keep an even pace along the cable thanks to a length table of its curve, then carry on inside the pack up to the edge of the fill, which glows a little each time one arrives",
    "Raising the limit after the pack has reached it carries on charging; lowering it under the charge finishes the session",
    "One frame loop writes text, SVG attributes and styles through a cache; React renders only when the state or the limit changes, and the loop stops once the flow has drained, offscreen, in a hidden tab and while paused",
    "The drawing scales with its width; the limit pill is HTML, so its text and its 44 px target keep their real size",
  ],
  states: [
    { state: "Charging", moves: "Packets flow, the pack fills, the point rides the curve, values roll", timing: "continuous" },
    { state: "Stop", moves: "Power drains to zero, the last packets land, the point drops", timing: "about 1s" },
    { state: "Limit reached", moves: "Same drain; the button offers a new session", timing: "about 1s" },
    { state: "Drag the limit", moves: "Marker, hatching and pill follow the pointer 1:1", timing: "1:1" },
    { state: "Reduced motion", moves: "Packets stand still at even spacing; values update four times a second", timing: "250ms" },
  ],
  worksWith: [
    { slug: "usage-meter", title: "Usage Meter", note: "A fixed quota and the room left in it." },
    { slug: "gauge", title: "Gauge", note: "One live reading against a range, without a session." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A heading names the card, which is a group. The three figures under the drawing sit in a dl, so a screen reader hears each term before its value. The limit pill is a slider called Charge limit; while charging, its spoken value also says roughly how many minutes remain. One arrow press is one percent; Page keys or Shift plus an arrow make it ten; Home goes to the lowest allowed limit and End to 100%.",
        "Polite announcements cover pausing, carrying on, hitting the limit, starting over and every limit you settle on, each with the current percent, kWh and price. The single button swaps between Stop, Resume and New session without changing its width. Colour is never the only signal: the chip has an icon and a word (Charging, Paused, At limit).",
      ],
    },
    {
      title: "Simulated or live",
      paragraphs: [
        "Without percent, everything on the card is worked out from the pack size, the peak power, the taper point and the price. For a real vehicle, feed percent (and powerKw when known) from your backend; otherwise keep timeScale low and label the numbers as an estimate.",
      ],
    },
  ],
  whenToUse: ["A single charging session where people want to know when it will be done and what it will cost."],
  whenNotToUse: ["A static quota or a plain percentage: use [Usage Meter](/docs/usage-meter) or [Progress](/docs/progress).", "Comparing many sessions: use a table or a chart."],
};

export default meta;

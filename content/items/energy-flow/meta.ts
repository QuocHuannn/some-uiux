import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "energy-flow",
  title: "Energy Flow",
  description:
    "Where a home's power comes from and where it goes: panels, battery, grid and home with dots that run faster the more power there is, the day's solar and use to drag through, and what came in against what went out. Every figure comes from the same readings, so the two sides always match.",
  section: "Blocks",
  category: "Data display",
  usedFor: ["The app of a solar installer, battery or energy supplier", "A home dashboard on the kitchen wall", "Explaining a bill: when the home bought power, and when it sold some"],
  examples: [
    { title: "Energy Flow", controls: ["Sky"], registry: ["energy-flow"] },
    { title: "Winter evening on night-rate power", controls: [], registry: ["energy-flow"] },
    { title: "Two panels on a balcony", controls: [], registry: ["energy-flow"] },
  ],
  registry: ["energy-flow"],
  props: [
    {
      title: "EnergyFlow",
      rows: [
        { name: "readings", type: "EnergyReading[]", default: "required", description: "{ at, solar, home, battery?, charge? }, oldest first. `at` is minutes since midnight at the end of the interval; solar, home and battery are average kW over it, battery below zero while it gives power back; charge is 0 to 100. The last one is now." },
        { name: "title / meta / headingLevel", type: "ReactNode / ReactNode / 2 | 3 | 4", default: "\"Energy\" / - / 3", description: "The heading and a muted line under it." },
        { name: "selected / defaultSelected / onSelect", type: "\"solar\" | \"battery\" | \"grid\" | \"home\" | null", description: "The node whose links stand out and whose table is shown." },
        { name: "onMomentChange", type: "(at: number | null) => void", description: "The time somebody dragged to, or null when it follows the last reading again." },
        { name: "locale / hourCycle / className", type: "string / 12 | 24 / string", default: "\"en-US\" / 24 / -", description: "How numbers and times read." },
      ],
    },
    {
      title: "Helpers in energy-flow-utils.ts",
      rows: [
        { name: "flowsOf(reading) / energyOf(readings)", type: "Record<link, kW> / Record<link, kWh>", description: "Power over each link at one moment, and energy over a stretch of readings." },
        { name: "gridPower(reading)", type: "number", description: "Bought above zero, sold below." },
      ],
    },
  ],
  handles: [
    "The grid is worked out from the other three, so a reading cannot contradict itself.",
    "Power in and power out match at every node, and the rounded figures still add up to the rounded total.",
    "The home is served first from the panels, then the battery, then the grid; what is left fills the battery and then goes out.",
    "Drag along the day and the diagram, the battery and the totals show that moment. New readings do not move it.",
    "Pick a node to see only its links and its share of each source.",
    "Arrows show the direction when nothing moves. The dots rest off screen, in a hidden tab and with reduced motion.",
    "Leave the battery out and its node and links are gone. Nothing under 0.05 kW is drawn as a flow.",
  ],
  states: [
    { state: "New reading", moves: "Figures count to the new value, dots ease to the new speed", timing: "280ms" },
    { state: "Earlier moment", moves: "The label says At instead of Now, with a way back", timing: "none" },
    { state: "Node picked", moves: "Other links fade", timing: "280ms" },
    { state: "No readings", moves: "One line that says so", timing: "none" },
    { state: "Reduced motion", moves: "Dots stand still and arrows give the direction", timing: "0ms" },
  ],
  worksWith: [
    { slug: "charge-session", title: "Charge Session", note: "One car or battery while it fills." },
    { slug: "sankey-chart", title: "Sankey Chart", note: "Flows with many sources, over a month or a year." },
  ],
  notes: [
    { title: "Keyboard", paragraphs: ["The time is a slider: Left and Right move one reading, Page Up and Page Down jump, Home and End go to the first reading and to now. The four nodes are toggle buttons."] },
    { title: "Which power is whose", paragraphs: ["Electricity has no name on it. The split follows the usual rule, own power first. If your supplier counts differently, its bill will too."] },
    { title: "Clock changes", paragraphs: ["The day is drawn as 24 hours. On the two days a year that are longer or shorter, give `at` as the clock shows it and expect a gap or an overlap of one hour."] },
  ],
  whenToUse: ["A home or small shop with solar panels.", "People who want to know if now is a good time to run the washing machine."],
  whenNotToUse: ["One figure over time: use a [Chart](/docs/chart).", "A single charging session: use [Charge Session](/docs/charge-session)."],
};

export default meta;

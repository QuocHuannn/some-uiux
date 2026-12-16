import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "goal-rings",
  title: "Goal Rings",
  description: "A compact card of progress rings, with a stat for each ring. Point at a ring or a stat to bring it forward; a ring past its goal laps the start. Give it a few days and a row of small rings under the card switches between them.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A daily or weekly goals card on a dashboard",
    "A team's targets in one glance",
    "Progress against a few quotas that use different units"
  ],
  examples: [
    {
      title: "Goal Rings",
      controls: [
        "Day",
        "Today Yesterday"
      ],
      registry: [
        "goal-rings"
      ],
    },
    { title: "Day picker", controls: [], registry: ["goal-rings"] }
  ],
  registry: [
    "goal-rings"
  ],
  props: [
    {
      rows: [
        {
          name: "title / description / action",
          type: "ReactNode",
          description: "The card header. Action sits at the end, for a period switch."
        },
        {
          name: "goals",
          type: "{ label, value, goal, unit?, color? }[]",
          description: "One ring and one stat each, the first outermost. Progress is value over goal; past it the ring laps, up to three laps."
        },
        {
          name: "center / centerLabel",
          type: "\"total\" | ReactNode | false / string",
          default: "\"total\" / \"Overall\"",
          description: "The figure in the hole. \"total\" is the mean of each ring's progress, capped at 100% per ring."
        },
        {
          name: "size",
          type: "number",
          default: "184",
          description: "Diameter of the rings in px."
        },
        {
          name: "onSelect",
          type: "(index, goal) => void",
          description: "Makes the rings and the stats pressable."
        },
        {
          name: "days",
          type: "{ id, short, label, values: number[] }[]",
          description: "Adds a row of days under the card, each drawn as small rings. values line up with goals by index; the picked day's values replace each goal's value, and its label fills the description line when description is not given."
        },
        {
          name: "day / defaultDay / onDayChange",
          type: "string / string / (id) => void",
          default: "last day",
          description: "The picked day, controlled or not."
        }
      ]
    }
  ],
  handles: [
    "Draws one ring per goal with the Chart rings type, the first outermost, each with a faint track in its own colour.",
    "Lists a stat for each ring beside it: swatch, label, value, goal and percent. Below about 360px wide the stats go under the rings.",
    "Pointing at or focusing a ring, or its stat, brings that ring forward and dims the others. The matching stat highlights too.",
    "Laps the start when a goal is beaten, with a soft shadow on the arc's end, and writes the mean progress in the hole with each ring capped at 100%.",
    "Reaches every ring by keyboard: arrow keys read a ring, Tab reaches the stats, and each stat says its value, goal and percent to screen readers.",
    "With days, a radiogroup of small rings sits under the card with one tab stop: arrows move and pick, Home and End go to the ends, each day is read by its full label; switching days sweeps the rings and rolls the numbers to the new values."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The rings paint their final state",
      timing: "none"
    },
    {
      state: "Value changes",
      moves: "Each arc sweeps from its old length to the new one",
      timing: "280ms, ease in-out"
    },
    {
      state: "Ring or stat in focus",
      moves: "The other rings and stats drop to low opacity, the stat gets a tint",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Every change lands at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "chart",
      title: "Chart",
      note: "The rings type it is built on, also usable alone."
    },
    {
      slug: "animated-number",
      title: "Animated number",
      note: "Installed with it: the values roll when they change."
    },
    {
      slug: "card",
      title: "Card",
      note: "The surface it sits on."
    }
  ],
  notes: [],
  whenToUse: [
    "A goals card on a dashboard: a few measures, each against its own target, in one glance.",
    "Quotas in different units (runs, minutes, deploys) that should read as one set."
  ],
  whenNotToUse: [
    "One value against one limit: use [Progress](/docs/progress).",
    "A trend over time: use [Chart](/docs/chart).",
    "Many goals: a table reads better past five: use [Data Table](/docs/data-table)."
  ]
};

export default meta;

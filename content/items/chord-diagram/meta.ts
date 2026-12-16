import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "chord-diagram",
  title: "Chord Diagram",
  description:
    "Two-way flows between a handful of groups as ribbons inside a ring. Each arc is as long as what its group sends, and each ribbon is as wide at either end as the flow in that direction, so one shape shows both sides of an exchange. Pointing at or focusing a group leaves only its ribbons, a group can be pinned from the ring or the legend, any ribbon tells what goes each way, and another matrix reshapes every arc and ribbon in place.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Calls between services, before and after a change",
    "Conversations or tasks passed between agents or teams",
    "Workspaces, users or money moving between regions or plans",
  ],
  examples: [
    { title: "Chord Diagram", controls: ["Stage"], registry: ["chord-diagram"] },
    { title: "Controlled isolation", controls: [], registry: ["chord-diagram"] },
    { title: "Edge cases", controls: ["Data"], registry: ["chord-diagram"] },
  ],
  registry: ["chord-diagram"],
  props: [
    {
      rows: [
        { name: "groups", type: "{ id, label, category? }[]", default: "required", description: "Clockwise from the top. Stable ids keep each arc when the matrix changes." },
        { name: "matrix", type: "number[][]", default: "required", description: "Square: row i, column j holds what groups[i] sends to groups[j]. Self-flows on the diagonal and values of zero or less are skipped." },
        { name: "label", type: "string", default: "required", description: "Describes the exchanged thing; used as the accessible name and as the caption of the off-screen matrix." },
        { name: "categories", type: "{ id, label }[]", description: "Families of groups; the first four take the chart hues and a key names them. Without categories, up to four groups take their own hue and more share the accent." },
        { name: "formatValue", type: "(value) => string", default: "compact numbers", description: "Flows and totals in the legend, tooltip, announcements and table." },
        { name: "size", type: "number", default: "380", description: "Largest diameter in px, labels included; the ring redraws at the size it gets." },
        { name: "active / defaultActive / onActiveChange", type: "string | null", default: "null", description: "The pinned group. Hover and focus isolate on top of it for a moment; click or Enter pins and releases." },
        { name: "legend", type: "boolean", default: "true", description: "A row per group with what it sends; rows isolate on hover and focus and pin on click." },
        { name: "empty", type: "ReactNode", default: "\"No flows yet\"", description: "Shown in a dashed box when every flow is zero." },
        { name: "className", type: "string", description: "On the root figure." },
      ],
    },
  ],
  handles: [
    "Sizes every arc by its row sum and lays the outgoing shares inside it clockwise from the next group, so ribbons fan out from their roots instead of crossing there.",
    "Keeps a path for every pair of groups, so a new matrix interpolates each arc span and ribbon end on one spring and a flow that appears or stops grows or thins instead of popping in or out.",
    "Draws the ring first on the first view and pours the ribbons in after it.",
    "Colours a ribbon by the side that sends more, places labels along the ring and hides any that would not fit its arc (the legend and table still carry them).",
    "Keeps the tooltip inside the ring and reads both directions of a ribbon, or what a group sends and receives.",
  ],
  states: [
    { state: "First view", moves: "Arcs draw around the ring, then the ribbons fade in", timing: "spring, about 800ms" },
    { state: "New matrix", moves: "Every arc and ribbon end slides to its new size", timing: "spring, about 450ms" },
    { state: "Isolate a group", moves: "Its ribbons deepen, the rest fade to a trace, other arcs dim", timing: "120ms" },
    { state: "Hover a ribbon", moves: "Only that ribbon stays; tooltip with both directions", timing: "120ms" },
    { state: "Empty", moves: "A dashed note", timing: "instant" },
    { state: "Reduced motion", moves: "The final geometry at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "sankey-chart", title: "Sankey Chart", note: "Flows through ordered stages rather than between peers." },
    { slug: "node-graph-editor", title: "Node Graph Editor", note: "Many nodes with sparse, directed links." },
    { slug: "confusion-matrix", title: "Confusion Matrix", note: "The same square matrix read as a grid of exact counts." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The ring is one tab stop. Left and Right move between groups and isolate the one in focus, Down and Up walk its exchanges from the largest, Enter or Space pins or releases it, and Escape first leaves the ribbon for its group, then drops the isolation. Escape on a legend row releases the pin too, and a ribbon opened by a tap closes with the next tap outside the ring.",
        "Every move is read in a polite live region with both directions of flow. Legend rows are toggle buttons (aria-pressed), and an off-screen table gives the full matrix with senders down the side.",
      ],
    },
    {
      title: "Reading it",
      paragraphs: ["An arc's length is what the group sends; what it receives is in the tooltip and the legend announcement. A group that only receives gets a thin sliver of arc, where the ribbons that reach it narrow to a point."],
    },
  ],
  whenToUse: ["Two-way flows among four to ten groups where the balance of each exchange matters."],
  whenNotToUse: [
    "Flows through ordered stages: use [Sankey Chart](/docs/sankey-chart).",
    "Many nodes with sparse links: use [Node Graph Editor](/docs/node-graph-editor).",
    "Exact counts between every pair: use [Confusion Matrix](/docs/confusion-matrix) or a table.",
  ],
};

export default meta;

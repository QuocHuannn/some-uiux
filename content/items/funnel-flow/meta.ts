import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "funnel-flow",
  title: "Funnel Flow",
  description: "Stages of a conversion path as centred bars on one scale, joined by tapered connectors that carry the step conversion; each stage shows its value and share of the top, the biggest drop is marked, an earlier period can be drawn as a dashed outline, and a tooltip on hover and keyboard focus reads the stage, the step and the change.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A self-serve signup path from pricing page to paid plan",
    "Workspace activation: created, connected, invited, active",
    "An agent pipeline: requests, tool calls, answers accepted",
    "Any ordered path where each step keeps part of the one before",
  ],
  examples: [{ title: "Funnel Flow", controls: ["Data", "Shape", "Compare"], registry: ["funnel-flow"] }],
  registry: ["funnel-flow"],
  props: [
    {
      rows: [
        { name: "stages", type: "FunnelStage[]", default: "required", description: "{ label, value, previous?, key? } in funnel order. previous draws the earlier period as a dashed outline." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech." },
        { name: "format / unit", type: "(n) => string / string", default: "grouped integers / -", description: "A value as text, and the thing counted after it in the tooltip and for screen readers." },
        { name: "align", type: "\"center\" | \"start\"", default: "\"center\"", description: "center draws a classic funnel; start lines the bars up on the left like a bar list." },
        { name: "highlightDrop", type: "boolean", default: "true", description: "Mark the step that loses the largest share: a stronger connector and the rate in red with \"biggest drop\"." },
        { name: "currentLabel / previousLabel", type: "string", default: "\"This period\" / \"Previous period\"", description: "The two periods in the legend and the tooltip." },
        { name: "color", type: "string", default: "var(--chart-1)", description: "Any CSS colour for the bars and the connectors." },
        { name: "empty", type: "string", default: "\"No data\"", description: "The text of the dashed empty state." },
        { name: "Motion", type: "120 ms ease-out", description: "Hover and focus tint the row and step the other bars back (opacity only). Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Draws every stage on one scale shared by both periods, so a bar and its dashed earlier outline compare directly, and keeps a 3 px sliver for a tiny stage instead of nothing.",
    "Joins two stages with a tapered connector (an SVG stretched to the track) and writes the step conversion beside it; the step that loses the largest share gets a stronger connector, the rate in red and the words \"biggest drop\", so it never relies on colour.",
    "Writes each stage's value and its share of the top stage in a right-hand column, and puts the label beside the bar when the card is wide or above it when narrow (a container query).",
    "Is one tab stop: Up, Down, Home and End move between stages, Escape hides the tooltip, and each stage is read with its value, share of top, step conversion, the number lost and the earlier period.",
    "Shows a dashed empty state with no stages.",
  ],
  states: [
    { state: "Hover or focus a stage", moves: "The row tints, the other bars step back to 55%, the tooltip shows the stage, step and change", timing: "120ms, ease-out" },
    { state: "Compare", moves: "A dashed outline per stage for the earlier period and a legend over the chart", timing: "none" },
    { state: "Empty", moves: "A dashed box with the empty text", timing: "none" },
    { state: "Reduced motion", moves: "Every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "sankey-chart", title: "Sankey Chart", note: "When the path branches instead of only losing people." },
    { slug: "bar-list", title: "Bar List", note: "Unordered categories, ranked." },
    { slug: "spark-chart", title: "Spark Chart", note: "Each stage's trend over time." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The funnel is an ordered list with one tab stop; each stage is read as \"Verified email: 9,870 people. 20% of Visited pricing. 76% from Started signup, 3,070 lost. 30 days before: 8,610.\". The bars, connectors and tooltip are hidden from screen readers because the name carries the same facts.",
      ],
    },
  ],
  whenToUse: ["An ordered path where each step keeps part of the previous one, and you want to see where people drop."],
  whenNotToUse: [
    "Flows that branch or merge: use [Sankey Chart](/docs/sankey-chart).",
    "Categories with no order: use [Bar List](/docs/bar-list).",
    "A compact funnel card with progress bars and no comparison: use [Funnel Chart](/docs/funnel-chart).",
  ],
};

export default meta;

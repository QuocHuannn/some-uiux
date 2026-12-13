import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sankey-chart",
  title: "Sankey Chart",
  description: "Flows between stages as ribbons whose width is the amount: nodes in columns by longest path, ordered so ribbons cross less, a label and value beside each node, hover or arrow keys on a node to trace every path through it, a tooltip with its inflows and outflows, and every flow in a screen-reader table.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Tokens from each team through the model the router picked to how the request ended",
    "Spend by model split into input, output and cache costs",
    "Traffic from sources through a signup flow to plans",
    "Any amount that splits and merges across two to five stages",
  ],
  examples: [{ title: "Sankey Chart", controls: ["Data", "Ribbons"], registry: ["sankey-chart"] }],
  registry: ["sankey-chart"],
  props: [
    {
      rows: [
        { name: "nodes", type: "SankeyNode[]", default: "required", description: "{ id, label?, color?, column? }. A node with no flow is left out; column pins it to a column." },
        { name: "links", type: "SankeyLink[]", default: "required", description: "{ source, target, value }. Values of 0 or less and links to unknown nodes are skipped." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the table of flows." },
        { name: "format", type: "(n) => string", default: "compact (1.2M)", description: "A value as text beside the nodes, in the tooltip and the table." },
        { name: "columns", type: "string[]", description: "A heading over each column: [\"Team\", \"Model\", \"Outcome\"]." },
        { name: "linkColor", type: "\"source\" | \"target\"", default: "\"source\"", description: "A ribbon takes the colour of the node it leaves or of the one it reaches." },
        { name: "align", type: "\"justify\" | \"left\"", default: "\"justify\"", description: "justify puts every end node in the last column; left keeps each node right after its sources." },
        { name: "height / nodeWidth / nodePadding", type: "number", default: "320 / 10 / 12", description: "The drawing height, the node bar width and the least gap between two nodes of a column, in px." },
        { name: "empty", type: "string", default: "\"No data\"", description: "The text of the dashed empty state." },
        { name: "Motion", type: "120 ms ease-out", description: "Tracing a path fades the other ribbons and nodes (opacity only). Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Places nodes in columns by their longest path from a source, sizes every column on one shared scale, and runs a few relaxation sweeps so each node sits near the weighted centre of its neighbours and ribbons cross less.",
    "Stacks the ribbons on each node edge in the order of their far end, and colours a node by its largest inflow unless you give it a colour, so a flow keeps its colour across stages.",
    "Writes each node's name and value beside it, fitted to the gap with the page font and an ellipsis, and drops a label that would collide with a bigger neighbour (it stays in the tooltip and the table).",
    "Traces every path through a node on hover or arrow keys: the ribbons upstream and downstream stay, the rest fade. A ribbon on hover shows its flow and its share of both ends.",
    "Is one tab stop: Left and Right move between columns to the nearest node, Up and Down within a column, Home and End to the first and last node, Escape hides the tooltip.",
  ],
  states: [
    { state: "Hover or arrow keys on a node", moves: "Its paths stay, the rest fade to 8%; the tooltip lists where it comes from and goes to with shares", timing: "120ms, ease-out" },
    { state: "Hover a ribbon", moves: "That ribbon and its two nodes stay; the tooltip shows the flow and its share of each end", timing: "120ms, ease-out" },
    { state: "Empty", moves: "A dashed box with the empty text", timing: "none" },
    { state: "Reduced motion", moves: "Fades are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "funnel-chart", title: "Funnel Chart", note: "One path with the drop at each step instead of a branching flow." },
    { slug: "bar-list", title: "Bar List", note: "The totals of one column, ranked." },
    { slug: "cost-meter", title: "Cost Meter", note: "The live spend the sankey breaks down." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The drawing is one focusable image named with a summary (nodes, flows, total, the largest flow). Arrow keys announce each node with its inflows and outflows in a polite live region, and a visually hidden table lists every flow with its share of the source. The tooltip only repeats that and is hidden from screen readers.",
        "Colour never carries meaning alone: every node is named beside it or in the tooltip and the table.",
      ],
    },
  ],
  whenToUse: ["An amount that splits and merges across a few stages, where both the size of each branch and the path matters."],
  whenNotToUse: [
    "A single path where each step loses some: use [Funnel Chart](/docs/funnel-chart).",
    "Shares of one whole at one stage: use [Bar List](/docs/bar-list) or a donut in [Chart](/docs/chart).",
  ],
};

export default meta;

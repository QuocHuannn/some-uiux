import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "waterfall-chart",
  title: "Waterfall Chart",
  description: "A value bridge: an opening total, increases and decreases that float from the running total, subtotals and a closing total, with dashed connectors, signed value labels, a running-total readout, a fitted or zero axis with a break mark, rows on a narrow card, and a tooltip on hover and keyboard focus.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "An MRR bridge: new, expansion, contraction and churn",
    "What moved the monthly model bill, with increases in red",
    "Token budget from allowance through each consumer to what is left",
    "Any total explained by the signed changes between two moments",
  ],
  examples: [{ title: "Waterfall Chart", controls: ["Data", "Axis", "Layout"], registry: ["waterfall-chart"] }],
  registry: ["waterfall-chart"],
  props: [
    {
      rows: [
        { name: "steps", type: "WaterfallStep[]", default: "required", description: "{ label, value?, type?, key? }. type: start (the first step's default), delta (the default after it), subtotal or total (the running total; value ignored)." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "format", type: "(n) => string", default: "compact (12.4K)", description: "A value as text on the axis, the labels, the readout, the tooltip and the table." },
        { name: "goodWhen", type: "\"up\" | \"down\" | \"none\"", default: "\"up\"", description: "Which way is good news: down for a cost bridge (increases red, decreases green); none draws increases in the accent and decreases in grey." },
        { name: "baseline", type: "\"zero\" | \"fit\"", default: "\"zero\"", description: "zero starts the axis at 0; fit zooms on the changes and marks each cut total bar with a break." },
        { name: "orientation", type: "\"auto\" | \"vertical\" | \"horizontal\"", default: "\"auto\"", description: "Columns on a wide card, rows (label, floating bar, value) below 520 px." },
        { name: "readout / runningLabel", type: "boolean / string", default: "true / \"Running total\"", description: "The running total and the change since the start over the chart; it follows hover and focus." },
        { name: "height", type: "number", default: "300", description: "The columns drawing height in px." },
        { name: "empty", type: "string", default: "\"No data\"", description: "The text of the dashed empty state." },
        { name: "Motion", type: "120 ms ease-out", description: "Hover and focus step the other bars back (opacity only). Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Resolves the steps into floating bars with running totals (waterfallBars is exported for your own table or export), joins them with dashed connectors at the running level, and writes each change signed (+ or −) so direction never depends on colour.",
    "Colours changes by goodWhen with the chart's meaning colours, draws totals in the neutral, and shows a value label when it fits the column (always on the active one).",
    "Fits the axis with round ticks, or starts it at zero; a fitted axis cuts the total bars and marks the cut with a break so they are not read as small.",
    "Switches from columns to rows on a narrow card: label, floating bar on the shared axis and the signed value, with the connectors running between rows.",
    "Is one tab stop (arrow keys, Home, End, Escape hides the tooltip); the readout follows the active step, a live region or each row's name reads it, and a hidden table lists every step.",
  ],
  states: [
    { state: "Hover or focus a step", moves: "Its band tints, the others step back to 55%, the readout shows the running total after it, the tooltip shows change, share, before and after", timing: "120ms, ease-out" },
    { state: "Narrow card", moves: "Columns become rows", timing: "none" },
    { state: "Empty", moves: "A dashed box with the empty text", timing: "none" },
    { state: "Reduced motion", moves: "Every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "cost-meter", title: "Cost Meter", note: "The live spend the bridge explains." },
    { slug: "dumbbell-chart", title: "Dumbbell Chart", note: "Many items between two moments, rather than one total." },
    { slug: "chart", title: "Chart", note: "Installed with it for its tick helper." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Columns are one focusable image: arrow keys announce each step as \"Churn: down $9.8K. MRR: $204.4K.\" in a polite live region. Rows are a list with one tab stop and each row carries the same sentence. A visually hidden table lists every step, its change and the running total.",
      ],
    },
  ],
  whenToUse: ["A total at two moments explained by the signed contributions between them: revenue, cost, headcount, a token budget."],
  whenNotToUse: [
    "A series over time: use [Chart](/docs/chart).",
    "Many items that each moved between two moments: use [Dumbbell Chart](/docs/dumbbell-chart).",
    "A span timeline of a run: use [Trace Waterfall](/docs/trace-waterfall).",
  ],
};

export default meta;

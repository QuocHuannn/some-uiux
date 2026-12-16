import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "kpi-drilldown",
  title: "KPI Drilldown",
  description:
    "Headline metrics as a grid of cards, each with its figure for the chosen span, how it moved against the span before and a small trend line. Press a card and it expands over the grid: its box widens to fill the block while the label and figure slide to the top corner, and then a daily chart with a cursor, an optional dashed prior-period line and a table split by channel, region or any dimension you supply fade in. Close it, or press Escape, and it shrinks back to its place in the grid. Switching between 7, 30 and 90 days reshapes every trend line and counts every figure; tabs let people flip between metrics without closing, and compact cards make a slim strip for the top of a page.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "The first screen of an analytics or finance product, with every figure one press from its detail",
    "A weekly business review comparing the last 30 days with the 30 before",
    "A slim health strip of four metrics with tabs to flip between their charts",
  ],
  examples: [
    { title: "KPI Drilldown", controls: [], registry: ["kpi-drilldown"] },
    { title: "Compact cards with metric tabs", controls: [], registry: ["kpi-drilldown"] },
    { title: "Selection kept in the URL", controls: ["Metric"], registry: ["kpi-drilldown"] },
    { title: "Edge cases", controls: ["Data"], registry: ["kpi-drilldown"] },
  ],
  registry: ["kpi-drilldown"],
  props: [
    {
      rows: [
        { name: "kpis", type: "Kpi[]", default: "required", description: "{ id, label, shortLabel?, description?, unit, aggregate?, lowerIsBetter?, values, breakdowns? }. values are daily, oldest first, ending on `end`; give twice the longest range so the comparison exists. unit is currency, count or percent (values already in percent). aggregate is last (levels), sum (flows) or mean." },
        { name: "end", type: "string", default: "required", description: "The day of the last value, as YYYY-MM-DD." },
        { name: "dimensions", type: "{ value, label }[]", default: "keys of the first breakdowns", description: "Breakdown dimensions; each value is a key in a metric's breakdowns. Rows are { id, label, values } with daily values aligned to the metric." },
        { name: "ranges / range / defaultRange / onRangeChange", type: "number[] / number", default: "[7, 30, 90] / 30", description: "The range switch in days, controlled or not. With one range there is no switch." },
        { name: "selected / defaultSelected / onSelectedChange", type: "string | null", default: "null", description: "Which metric is expanded, or null for the cards. Mirror it in a query parameter and a link opens straight to that metric." },
        { name: "compare / defaultCompare / onCompareChange", type: "boolean", default: "false", description: "The dashed previous-period line, its value in the cursor readout and its legend entry." },
        { name: "tabs", type: "boolean", default: "false", description: "Metric tabs across the top of the open panel." },
        { name: "card", type: "\"chart\" | \"compact\"", default: "\"chart\"", description: "chart: a tall filled sparkline. compact: a short line with an end dot and the range beside the change." },
        { name: "columns", type: "2 | 3 | 4", default: "3", description: "Most cards per row on a wide container; two from 520px, one below." },
        { name: "currency", type: "string", default: "\"$\"", description: "Symbol for currency metrics." },
        { name: "title / meta", type: "ReactNode", default: "\"Key metrics\" / none", description: "Heading and a quiet note beside it." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Turns each range into one figure the way the metric needs it (the last day for MRR-like levels, the sum for orders, the mean for rates) and compares it with the same span just before; rates change in points, everything else in percent, and lowerIsBetter flips the colours",
    "Resamples every range to a fixed number of points, so a range switch morphs lines instead of redrawing them; a metric switch inside the panel glides each point as a share of the axis",
    "Opens with a clip-path from the card's box to the panel's while the label and figure translate from the card's spot, then fades the rest in; a close or reopen mid-flight reverses the running animations instead of jumping",
    "Sizes the block to the panel once it has grown (the cards step out of the flow, and step back in before it shrinks), scrolls a block whose top is off screen into view as a card opens, and puts chart and table side by side from a 760px container",
    "Moves focus to the close button on open and back to the card on close, keeps the grid inert while the panel is open, and clears the cursor before folding on Escape",
  ],
  states: [
    { state: "Open a card", moves: "The card grows into the panel; label and figure travel to the top; chart, comparison and table fade in", timing: "glide, about 410ms; fade 280ms after 90ms" },
    { state: "Close", moves: "The panel folds back into the card of the metric shown", timing: "glide, about 410ms" },
    { state: "Range switch", moves: "Every trend line reshapes and the big chart follows; figures count; table rows rise in and their share bars fill one after another", timing: "spring, about 450ms; rows 30ms apart" },
    { state: "Prior period", moves: "The dashed previous line grows out of the current one or fades", timing: "spring, about 450ms" },
    { state: "Metric tab", moves: "Figure counts, line and axis glide to the new metric", timing: "spring, about 450ms" },
    { state: "Empty", moves: "A dashed note instead of the grid", timing: "instant" },
    { state: "Reduced motion", moves: "The panel fades in and out; lines and figures land at once", timing: "120ms" },
  ],
  worksWith: [
    { slug: "live-metrics", title: "Live Metrics", note: "Cards that follow a live feed instead of a fixed range." },
    { slug: "revenue-explorer", title: "Revenue Explorer", note: "MRR and its parts over a long history with a brush." },
    { slug: "segmented-control", title: "Segmented control", note: "The range, metric tab and breakdown switches." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "A card's accessible name reads the metric, its figure and the change in words. Enter or Space expands it and puts focus on the close button, which advertises Escape. Escape clears the chart cursor first, then shrinks the panel and hands focus back to the card. While a panel is open the cards behind it are inert and hidden from assistive tech.",
        "The panel is a labelled region (a tab panel when tabs are on). The chart is a slider: Left and Right move a day, Home and End jump to the ends, and each step reads the date, the value and the previous period's value when the comparison is on. The breakdown is a real table with row headers.",
        "Changes never rely on colour alone: each carries an arrow and a sign. A polite live region reports the open metric, a range switch and the comparison.",
      ],
    },
    {
      title: "Data",
      paragraphs: ["Six metrics fit the grid best. Breakdown rows for sums should add up to the metric; for rates, pass each row's own rate and the share column is left out."],
    },
  ],
  whenToUse: [
    "A dashboard front page where people should be able to open any figure without going to another screen.",
    "Comparing the current range with the one before across a handful of metrics.",
  ],
  whenNotToUse: [
    "Figures that change every second: use Live Metrics.",
    "Static tiles with no drill-down: use Stat Strip from Live Metrics.",
    "Revenue split into new, expansion and churn over many months: use Revenue Explorer.",
    "A budget to watch against a forecast: use Usage Forecast.",
  ],
};

export default meta;

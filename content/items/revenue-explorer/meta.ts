import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "revenue-explorer",
  title: "Revenue Explorer",
  description:
     "Monthly recurring revenue taken apart: what new customers brought in and what existing customers added are stacked above zero, and what was lost hangs below it. Under the chart, a strip carries the full history. Move its window, stretch either edge, or choose 3 months, 6 months, a year or the lot, and the chart zooms there on a spring, curves and both scales together, while the three figures on top (MRR at the window end, average monthly net add and monthly churn, each set against the span before) count to the new values. Series switch off by shrinking away, a dashed overlay repeats the span just before, and the pointer or arrow keys read single months.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "The revenue page of a subscription business: what drove MRR, and when",
    "Zooming in on a quarter where churn rose and comparing it with the one before",
    "A finance review that needs a long history and a close look at once",
  ],
  examples: [
    { title: "Revenue Explorer", controls: [], registry: ["revenue-explorer"] },
    { title: "Window kept by the page", controls: ["Window"], registry: ["revenue-explorer"] },
    { title: "Edge cases", controls: ["Data"], registry: ["revenue-explorer"] },
  ],
  registry: ["revenue-explorer"],
  props: [
    {
      rows: [
        { name: "months", type: "RevenueMonth[]", default: "required", description: "{ month: \"YYYY-MM\", mrr, new, expansion, churn }, oldest first. mrr is the closing MRR of the month; churn is a positive amount (cancellations and downgrades). At least two months; fewer shows a note." },
        { name: "window / onWindowChange", type: "[number, number] / (window) => void", default: "the default range", description: "Controlled window as inclusive month indexes. It is kept inside the data and at least two months wide." },
        { name: "defaultRange", type: "\"3\" | \"6\" | \"12\" | \"all\"", default: "\"12\"", description: "The preset to open on when the window is not controlled." },
        { name: "defaultSeries", type: "RevenueSeries[]", default: "all three", description: "Series switched on at first render. The last one on cannot be switched off." },
        { name: "compare / defaultCompare / onCompareChange", type: "boolean", default: "false", description: "Dashed lines for the same number of months just before the window, where that history exists." },
        { name: "currency", type: "string", default: "\"$\"", description: "Symbol in front of every amount." },
        { name: "title / description", type: "ReactNode", default: "\"MRR breakdown\" / the months in view", description: "Heading and the line under it." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Draws every month once and clips to the plot, so a zoom only moves the x domain: x, y and the series weights share one critically damped spring, and a new range mid-flight starts from what is drawn",
    "Fits the value axis to the months in view (and the comparison months when it is on), so a quiet stretch fills the plot instead of hugging zero",
    "Measures the headline figures against the window of the same length just before; with no such history it says so instead of inventing a change",
    "Snaps the brush to whole months, keeps the window at least two months wide, and centres it on the month you press when you press the strip outside it",
    "Thins month labels to keep them 52px apart, writes the year on Januaries, and marks year boundaries on the strip",
  ],
  states: [
    { state: "Range, brush or controlled window", moves: "The zoom springs to the new months, scales and gridlines included, and the figures count", timing: "spring, about 450ms, no overshoot" },
    { state: "Series toggle", moves: "The series grows from or shrinks to nothing and the axis refits", timing: "spring, about 450ms" },
    { state: "Overlay", moves: "Dashed lines fade in or out", timing: "180ms" },
    { state: "Read a month", moves: "Crosshair, dots and tooltip follow the pointer or the arrow keys", timing: "120ms" },
    { state: "Too little data", moves: "A dashed note instead of the chart", timing: "instant" },
    { state: "Reduced motion", moves: "Everything lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "mrr-waterfall", title: "MRR Waterfall", note: "One period as a bridge from opening to closing MRR, with a customer list per step." },
    { slug: "brush-chart", title: "Brush Chart", note: "One long daily series with an overview strip." },
    { slug: "switch", title: "Switch", note: "The comparison toggle." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is a slider over the months in view: Left and Right step a month, Home and End jump to the window's edges, and each step reads the month's MRR and its parts. Escape anywhere inside clears the readout.",
        "The strip has three sliders: the window (arrows move it a month, Shift three months, Home and End to the ends of the history) and one for each edge (arrows move that edge). Every change made from the keyboard, a preset or a finished drag announces the new range and its MRR once.",
        "Series toggles are buttons with a pressed state, and the comparison is a switch. A hidden table lists the months in view.",
      ],
    },
    {
      title: "Data",
      paragraphs: ["Monthly rows suit this chart; aggregate daily billing events to months first. Net add is new plus expansion minus churn; monthly churn divides the churned amount by the MRR the month opened with."],
    },
  ],
  whenToUse: [
    "Monthly MRR with its parts over a history long enough to need zooming.",
    "When people need to compare a stretch of months with the stretch before it.",
  ],
  whenNotToUse: [
    "Explaining one move from a start date to an end date: use MRR Waterfall.",
    "A row of headline numbers that open into charts: use KPI Drilldown.",
    "A small trend inside a card: use Spark Chart.",
  ],
};

export default meta;

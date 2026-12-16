import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "usage-forecast",
  title: "Usage Forecast",
  description:
     "How much of a metered allowance this billing cycle has used, and where the current daily rate takes it by the close, drawn as a line that turns into a dashed projection inside a shaded 80% band. The cap is a horizontal line with a handle: drag it, or step it from the keyboard, and the chart marks the day usage would cross it, turns everything past it the destructive colour and works out the overage. A sentence on top names that day, three figures give the cycle so far, the close estimate and the overage, and notification chips at 50, 80 and 100% each show the day they fired or are due. Hover or arrow along the plot to read a single day.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A billing screen that tells a customer, days ahead, when their metered cap will run out",
    "Choosing a spend cap by dragging it over the projection and watching the date move",
    "Threshold notifications that show which already fired and when the next is due",
  ],
  examples: [
    { title: "Usage Forecast", controls: [], registry: ["usage-forecast"] },
    { title: "Budgets kept by the page", controls: ["Budgets"], registry: ["usage-forecast", "button"] },
    { title: "Edge cases", controls: ["Data"], registry: ["usage-forecast"] },
  ],
  registry: ["usage-forecast"],
  props: [
    {
      rows: [
        { name: "metrics", type: "UsageMetric[]", default: "required", description: "{ id, label, unit, readings, budget, budgetMin?, budgetMax?, budgetStep?, price?, alerts?, format? }. readings are running totals, one per finished day, with today last. price is { per, rate, unitLabel } and prices what goes past the cap; alerts is { at, on }[] with at as a share of the cap. A format that includes the unit is used as is in sentences." },
        { name: "period", type: "{ start, days }", default: "required", description: "The billing period: first day as YYYY-MM-DD and its length in days. Every metric shares it." },
        { name: "metric / defaultMetric / onMetricChange", type: "string / string / (id) => void", default: "first metric", description: "The metric shown, controlled or not. With one metric there is no switch." },
        { name: "budgets", type: "Record<string, number>", description: "Controlled budgets by metric id. A missing id uses the metric's own budget." },
        { name: "onBudgetChange", type: "(metricId, budget) => void", description: "Called with the snapped budget when a drag ends or a key moves the handle, not on every pointer move." },
        { name: "onAlertChange", type: "(metricId, at, on) => void", description: "Called when a notification threshold is switched on or off." },
        { name: "currency", type: "string", default: "\"$\"", description: "Symbol in front of the overage cost." },
        { name: "title / description", type: "ReactNode", default: "\"Usage forecast\" / none", description: "Heading and the line under it." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Carries the mean daily increment of the last seven readings forward from today; the 80% band grows with the square root of the days ahead, and where its edges meet the cap gives the early and late dates",
    "Writes a different headline for each case: already over (since when), running out (the day, and a window when the band is wide) or on track (the close estimate)",
    "Moves the cap by the distance the pointer travels, so an off-centre grab or text rewrapping above the chart never makes it jump; the date, figures and colours follow live, and the snapped value is reported once on release",
    "Morphs between metrics with different units by gliding every point as a share of the axis; when only the budget moves, the axis grows or shrinks on the same spring",
    "Prices the overage when a metric has a rate, and shows what is left of the cap at the close when it does not",
  ],
  states: [
    { state: "Drag the cap", moves: "Line, crossing marker, date chip and figures follow the pointer", timing: "direct" },
    { state: "Release or key press", moves: "The line settles on the snapped step", timing: "spring, about 300ms" },
    { state: "Metric switch", moves: "Lines, cone, budget and axis glide to the new metric; figures count; the sentence settles with a short rise", timing: "spring, about 450ms, no overshoot" },
    { state: "Inspect a day", moves: "Crosshair, dot and tooltip follow the pointer or the arrow keys", timing: "120ms" },
    { state: "Notification toggle", moves: "A check appears and the marker joins or leaves the chart", timing: "120ms" },
    { state: "Empty", moves: "A dashed note instead of the chart", timing: "instant" },
    { state: "Reduced motion", moves: "Everything lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "usage-meter", title: "Usage Meter", note: "Where a plan's allowance went, as one stacked bar." },
    { slug: "mrr-waterfall", title: "MRR Waterfall", note: "The revenue side of the same billing data." },
    { slug: "segmented-control", title: "Segmented control", note: "The metric switch." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "There are two sliders. The plot: Left and Right move a day, Page Up and Page Down a week, Home and End jump to the first and last day; each step reads the date, the use, the likely range for forecast days and the share of the budget. The budget handle: arrows move one step, Page Up and Page Down five, Home and End the minimum and maximum. Escape anywhere inside clears the inspected day.",
        "Each notification chip is a toggle button; its name says the threshold and whether it already fired, is due on a date or is not due this cycle. After a cap change the new crossing is announced politely, as are the headline figures after a metric switch. Every day of the cycle is in a hidden table.",
        "Over budget never depends on colour alone: the sentence, the date chip and the percentage labels say it in words.",
      ],
    },
    {
      title: "Data",
      paragraphs: ["Pass cumulative readings, one per finished day. The forecast is a straight run rate, which suits steady metered use; for strongly seasonal use, compute your own projection and pass it as readings of a separate metric."],
    },
  ],
  whenToUse: [
    "Metered billing where a customer should see a budget coming before they hit it.",
    "Letting people set a cap by seeing what it would mean for this period.",
  ],
  whenNotToUse: [
    "A plain allowance bar with what used it: use Usage Meter.",
    "KPIs with no budget to watch: use KPI Drilldown.",
    "Pricing a plan before purchase: use a pricing calculator instead.",
  ],
};

export default meta;

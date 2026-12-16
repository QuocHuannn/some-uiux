import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "budget-variance",
  title: "Budget Variance",
  description:
    "Planned against actual operating spend, department by department, as bullet charts that share one scale: the budget tick sits in the same place on every row, a band marks the tolerance, and anything past the tick turns the destructive colour. Each row carries a signed variance that reads favourable or unfavourable. Switching between month, quarter and year to date springs every bar and counts every figure; a department opens in place to its budget lines, and a total row on top always reconciles.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Month-end close: which teams went over, which came in under, by how much",
    "Cloud or headcount spend by team against plan",
    "A controller's quarterly review with drill-down into budget lines",
  ],
  examples: [
    { title: "Budget Variance", controls: ["Tolerance"], registry: ["budget-variance"] },
    { title: "Edge cases", controls: ["Data"], registry: ["budget-variance"] },
  ],
  registry: ["budget-variance"],
  props: [
    {
      rows: [
        { name: "departments", type: "BudgetDepartment[]", default: "required", description: "{ id, name, owner?: { name, avatar? }, lines }. Each line is { id, name, budget, actual } with one amount per window id. Department and total figures are summed from the lines, so they always add up." },
        { name: "windows", type: "{ id, label, caption, phrase? }[]", default: "required", description: "The reporting windows in the switch. caption sits under the title; phrase goes into the sentence read out on a switch (\"in November\"). With one window there is no switch." },
        { name: "window / defaultWindow / onWindowChange", type: "string / string / (id) => void", default: "first window", description: "The window shown, controlled or not." },
        { name: "expanded / defaultExpanded / onExpandedChange", type: "string | null", default: "null", description: "The open department. One opens at a time: opening another closes the first and reports the new id once; closing reports null." },
        { name: "tolerance", type: "[number, number]", default: "[0.9, 1.1]", description: "Edges of the tolerance band as shares of budget. Past the upper edge the track steps darker." },
        { name: "onPlan", type: "number", default: "0.005", description: "Below this share of budget, a variance counts as on plan and is drawn in a neutral colour." },
        { name: "currency", type: "string", default: "\"$\"", description: "The currency symbol in front of each figure; large figures are written with k and M." },
        { name: "title / description", type: "ReactNode", default: "\"Spending by department\" / the window's caption", description: "Heading and the line under it." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Normalises every row to its own budget, so the tick lines up down the table and never moves between windows; the scale ends at the largest ratio in any window, at least 120%",
    "Draws the overspend as its own bar starting at the tick, scaled from the same drawn value as the actual bar, so the colour flips exactly where the bar crosses budget",
    "Plays one critically damped spring for every bar and figure on a window switch, and starts again from what is drawn if you switch mid-flight",
    "Turns into a table from a 768px container (name, chart, variance, chevron in aligned columns); below that the chart runs the full width under each row",
    "Wraps long names instead of truncating them, keeps figures in tabular numerals, and treats a line with no budget as spend with no budget set",
  ],
  states: [
    { state: "Window switch", moves: "Bars scale and numbers count to the new window", timing: "spring, about 450ms, no overshoot" },
    { state: "Open department", moves: "Its lines unfold under it and the row tints; the chevron turns", timing: "glide, about 410ms; closing 120ms" },
    { state: "Focus", moves: "Inset ring on the row; Up and Down move it", timing: "instant" },
    { state: "Empty", moves: "A dashed note instead of the table", timing: "instant" },
    { state: "Reduced motion", moves: "Bars, numbers and lines land at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "category-budget", title: "Category Budget", note: "A personal or team budget for one month with a pace marker and limits to edit." },
    { slug: "waterfall-chart", title: "Waterfall Chart", note: "How one total moved from start to end." },
    { slug: "segmented-control", title: "Segmented control", note: "The window switch." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The window switch is a radio group with arrow keys. The departments are one tab stop: Up and Down move between them, Home and End jump to the first and last, Enter or Space opens and closes the lines.",
        "Every department button is named with a full sentence (spent, budget, the gap, favourable or unfavourable, the owner), and the total and each budget line carry the same sentence as hidden text. The drawn figures are hidden from assistive tech, so nothing is read mid-count. A window switch announces the window and the new total once.",
        "Variance never depends on colour: each amount has a plus or minus sign, and each percentage says over, under or on plan in words.",
      ],
    },
    {
      title: "Data",
      paragraphs: ["All departments and lines are treated as spending, so coming in under budget is favourable. Pass a budget and an actual for every window on every line; a missing amount counts as zero."],
    },
  ],
  whenToUse: [
    "Comparing planned and actual spend across departments or cost centres for one window at a time.",
    "When the reader needs to see over and under at a glance and then open the lines behind a number.",
  ],
  whenNotToUse: [
    "A trend across many periods: use Chart's lines or bars.",
    "Explaining how one total moved: use Waterfall Chart.",
    "Dozens of cost centres where sorting matters most: use Data Table.",
    "A personal monthly budget with limits to edit: use Category Budget.",
  ],
};

export default meta;

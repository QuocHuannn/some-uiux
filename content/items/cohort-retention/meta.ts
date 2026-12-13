import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cohort-retention",
  title: "Cohort Retention",
  description: "A cohort triangle as a real table: one row per signup cohort, one column per period since, each cell shaded by the share still active, with percent or count, a size-weighted average row, sticky cohort column, arrow-key cells and a tooltip on hover and focus.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Weekly or monthly retention by signup cohort",
    "Workspaces still running agents after onboarding changes",
    "Repeat purchase or reactivation by first-order month",
    "Checking whether newer cohorts hold on better than older ones",
  ],
  examples: [
    { title: "Cohort Retention", controls: ["Cells", "Accent", "Data"], registry: ["cohort-retention"] },
    { title: "Accents", controls: [], registry: ["cohort-retention"] },
  ],
  registry: ["cohort-retention"],
  props: [
    {
      rows: [
        { name: "cohorts", type: "RetentionCohort[]", default: "required", description: "{ label, size, values } per cohort: values[period] is how many were still active, from period 0; null or missing is not reached yet." },
        { name: "label", type: "string", default: "required", description: "Names the table for assistive tech." },
        { name: "periodLabel", type: "(period) => string", default: "Week 0, Week 1...", description: "The heading of each period column." },
        { name: "display", type: "\"percent\" | \"count\"", default: "\"percent\"", description: "What a cell shows; the other one is in the tooltip and read out." },
        { name: "average", type: "boolean", default: "true", description: "A footer row with each period's average, weighted by cohort size, over the cohorts that reached it." },
        { name: "unit / format", type: "string / (n) => string", default: "\"users\" / grouped integers", description: "The people counted, and a count as text." },
        { name: "legend", type: "boolean", default: "true", description: "The 0% to 100% shade legend under the table." },
        { name: "onSelect", type: "(cohort, period) => void", description: "Called on Enter, Space or a click on a cell with a value; cohort is -1 for the average row." },
        { name: "--su-accent", type: "CSS variable", default: "var(--primary)", description: "The shade colour; any accent works. The text on each shade is picked in the browser by measured contrast (theme foreground or background) and measured again when the theme or accent changes." },
        { name: "--cr-bg", type: "CSS variable", default: "var(--card)", description: "The surface behind the sticky cohort column." },
        { name: "Motion", type: "120 ms", description: "The active cell gets a ring and its row and column labels brighten. Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Builds the triangle from counts: each share is measured against its own cohort size, and periods a cohort has not reached stay empty, never 0%.",
    "Shades on a fixed 0 to 100% scale in seven even steps of the accent, and picks each shade's text by its measured contrast (WCAG luminance of the rendered colour), so any accent stays readable in light and dark and follows a theme or accent change.",
    "Adds a footer row with the size-weighted average of each period over the cohorts that reached it.",
    "Is a real table with column and row headers and a sticky cohort column that scrolls sideways on a phone, and one tab stop: arrow keys between cells, Home and End to a row's ends, Ctrl+Home and Ctrl+End to the corners, Enter or Space selects, Escape hides the tooltip.",
    "Shows a tooltip with the share and the count of the cell on hover and keyboard focus, and reads each cell as cohort, period, share and count.",
  ],
  states: [
    { state: "Hover or focus a cell", moves: "The cell gets a ring, its row and column labels brighten, the tooltip fades in above it", timing: "120ms, ease-out" },
    { state: "Not reached yet", moves: "An empty cell; the tooltip and screen readers say Not reached yet", timing: "none" },
    { state: "No cohorts", moves: "A dashed No cohorts yet box", timing: "none" },
    { state: "Reduced motion", moves: "Every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "heatmap", title: "Heatmap", note: "Installed with it for its grid keys; the same shading idea for any two axes." },
    { slug: "spark-chart", title: "Spark Chart", note: "The retention curve of one cohort in a stat tile." },
    { slug: "category-bar", title: "Category Bar", note: "Where one cohort stands today, split by plan." },
  ],
  notes: [
    {
      title: "Reading the triangle",
      paragraphs: [
        "Read down a column to see whether newer cohorts keep more people after the same number of weeks. Read along a row to see how one cohort drops off. The empty corner is time that has not happened yet.",
      ],
    },
  ],
  whenToUse: ["Retention or repeat behaviour by the period people started, where both the drop-off and the change between cohorts matter."],
  whenNotToUse: [
    "Any two axes that are not cohorts and periods: use [Heatmap](/docs/heatmap).",
    "One retention curve: use [Chart](/docs/chart) or [Spark Chart](/docs/spark-chart).",
  ],
};

export default meta;

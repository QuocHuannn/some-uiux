import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "retention-explorer",
  title: "Retention Explorer",
  description:
     "Signup cohorts read two ways from one dataset: a shaded grid with a row per cohort and a column per month since joining, and a chart with a line per cohort plus a bold mean weighted by cohort size. Switching is one motion: each cell slides to its point on its cohort's line while the lines appear, and back again. Picking another segment repaints the grid in a diagonal wave and moves the points on the lines. Two headline months set the three newest cohorts against the three oldest, beside how many signed up, and a single keyboard cursor reads any cell.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A growth review asking whether newer cohorts retain better than older ones",
    "Comparing plans or acquisition channels by how long their customers stay",
    "A customer success screen that wants the grid and the lines from the same numbers",
  ],
  examples: [
    { title: "Retention Explorer", controls: [], registry: ["retention-explorer"] },
    { title: "Weekly cohorts, view kept by the page", controls: ["View"], registry: ["retention-explorer"] },
    { title: "Edge cases", controls: ["Data"], registry: ["retention-explorer"] },
  ],
  registry: ["retention-explorer"],
  props: [
    {
      rows: [
        { name: "segments", type: "RetentionSegment[]", default: "required", description: "{ id, label, cohorts }. Each cohort is { label, size, retained } where retained[k] is how many were still active in period k + 1, and null (or missing) where the cohort has not got there. Give every segment the same cohorts so a switch rewashes in place. With one segment there is no switch." },
        { name: "segment / defaultSegment / onSegmentChange", type: "string / string / (id) => void", default: "first segment", description: "The segment shown, controlled or not." },
        { name: "view / defaultView / onViewChange", type: "\"heatmap\" | \"curves\"", default: "\"heatmap\"", description: "Grid (heatmap) or lines (curves), controlled or not." },
        { name: "periodLabel", type: "string", default: "\"Month\"", description: "The period word in headings, the axis and sentences: Week, Quarter." },
        { name: "highlights", type: "[number, number]", default: "[1, 6]", description: "The two periods (1-based) shown as headline figures." },
        { name: "unit", type: "string", default: "\"accounts\"", description: "What a cohort member is, for the third figure, the tooltip and sentences." },
        { name: "title / description", type: "ReactNode", default: "\"Retention by cohort\" / none", description: "Heading and the line under it." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Keeps every period in the same column in both views, so the morph only changes a cell's height and y and shrinks it to a dot; the row labels hand over to a 0 to 100% axis on the same spring",
    "Colours cells in seven steps on one scale across every segment (so a switch compares like with like), and skips the middle of the ramp so cell numbers keep their contrast in light and dark",
    "Averages by cohort size over the cohorts that reached each period, and compares the newest three with the oldest three only when six have reached it",
    "Picks the nearest cohort line under the pointer in the curves view and highlights it, dimming the rest",
    "Hides cell numbers when columns get narrower than 18px and thins the period axis on a phone",
  ],
  states: [
    { state: "View switch", moves: "Cells slide into their curve points (and back) while lines and the axis fade in", timing: "spring, about 450ms, no overshoot" },
    { state: "Segment switch", moves: "Colours rewash along the diagonal; points move to the new rates; figures count", timing: "280ms, up to 300ms stagger; spring for the points" },
    { state: "Cursor", moves: "A ring around the cell or point, with a tooltip", timing: "120ms" },
    { state: "Empty", moves: "A dashed note instead of the chart", timing: "instant" },
    { state: "Reduced motion", moves: "Views, colours and figures land at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "cohort-retention", title: "Cohort Retention", note: "The same triangle as a real table with counts, a sticky column and selectable cells." },
    { slug: "journey-flow", title: "Journey Flow", note: "Where users go between funnel steps." },
    { slug: "segmented-control", title: "Segmented control", note: "The segment and view switches." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The chart is one focusable group described by the cursor's sentence. Focusing it from the keyboard puts the cursor on the first cell; arrows move between cohorts and periods (the average is the last row), Home and End jump to the first and last period of the row, and Escape clears the cursor from anywhere inside. Each move reads the cohort, the period, the share and the count.",
        "Segment and view changes announce once through a polite live region. A hidden table holds every cohort's share by period, with sizes.",
      ],
    },
    {
      title: "Data",
      paragraphs: ["Pass counts, not rates: the block divides by cohort size and weights the averages by it. For a quick table with selection and counts in the cells, use Cohort Retention instead."],
    },
  ],
  whenToUse: [
    "Comparing how groups of signups retain, period by period, and whether that is improving.",
    "When readers need both the cohort grid and the curves from one dataset.",
  ],
  whenNotToUse: [
    "A plain, selectable cohort table: use Cohort Retention.",
    "Paths between funnel steps: use Journey Flow.",
    "Revenue over time: use Revenue Explorer.",
    "Day-by-day activity with no cohorts: use Activity Graph.",
  ],
};

export default meta;

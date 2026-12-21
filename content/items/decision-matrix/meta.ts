import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "decision-matrix",
  title: "Decision Matrix",
  description:
    "Weigh a few options side by side: each option is a column and each criterion a row, grouped into sections, with the criteria column pinned while the options scroll. Each column header picks its option, columns can be added and removed, rows that know which way is better mark their winner among the columns on screen, and Only differences hides the rows where every column agrees.",
  section: "Components",
  category: "Data display",
  usedFor: ["Choosing between vendors, plans or tools", "Hardware and spec comparisons", "Shortlists in a buying flow", "Benchmark results across a few candidates", "Feature-by-feature reviews before a decision"],
  examples: [{ title: "Decision Matrix", controls: ["Mark the best", "Only differences", "Add column"], registry: ["decision-matrix"] }],
  registry: ["decision-matrix"],
  props: [
    {
      rows: [
        { name: "options", type: "T[]", description: "Everything that can be compared. The column pickers list all of them; an option already in another column is disabled there." },
        { name: "getId / getName", type: "(option) => string", description: "A stable id, and the plain-text name used in the pickers and in Remove <name>." },
        { name: "renderHeader", type: "(option) => ReactNode", description: "Lines under a column's picker, such as a tag line or a price." },
        { name: "criteria", type: "{ id, label, group?, hint?, value, format?, better? }[]", description: "One row each. value(option) reads the cell; format shows it (default: grouped numbers, a check or a dash for true and false, text as is, a dash for missing). better: \"higher\" or \"lower\" lets the row mark a winner; without it the row only describes." },
        { name: "columns / defaultColumns / onColumnsChange", type: "string[]", default: "the first three options", description: "Which options are on screen, in order. Unknown and repeated ids are dropped." },
        { name: "maxColumns / minColumns", type: "number", default: "4 / 2", description: "Add column stops at the maximum; Remove hides at the minimum." },
        { name: "defaultMarkBest / defaultDifferencesOnly", type: "boolean", default: "true / false", description: "The starting state of the two switches above the table." },
        { name: "label", type: "string", description: "Required. The table caption and the name of its scroll region." },
        { name: "criteriaLabel", type: "ReactNode", default: "\"Criteria\"", description: "The header of the pinned column." },
      ],
    },
  ],
  handles: [
    "Pins the criteria column (and each group name) to the start edge while the options scroll sideways, with a soft edge shadow once scrolled, mirrored in right-to-left pages.",
    "Works out each row's winner from the columns on screen only, so swapping or removing a column moves the marks; ties all win, and a row where every value is equal marks nothing.",
    "Shows a winner as bold text with a check and a spoken \", best\", never by colour alone; yes and no read as Yes and No to screen readers.",
    "Hides rows where every column agrees with Only differences, and says so when nothing is left.",
    "Moves focus to the new column's picker after Add column, and to the neighbouring picker after Remove, so focus never drops to the page.",
  ],
  states: [
    { state: "Swap, add or remove a column", moves: "The column changes in place and the marks update at once", timing: "none" },
    { state: "Scroll sideways", moves: "A soft shadow appears on the pinned column's edge", timing: "120ms" },
    { state: "Reduced motion", moves: "Nothing moves to begin with; the shadow still appears", timing: "120ms" },
  ],
  worksWith: [
    { slug: "select", title: "Select", note: "The column pickers." },
    { slug: "switch", title: "Switch", note: "Mark the best and Only differences." },
    { slug: "data-table", title: "Data Table", note: "When each row is a record rather than a criterion." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is a real table: column headers hold the pickers, every criterion is a row header and every group a row-group header, so a screen reader reads a cell with its criterion and option.",
        "The scroll region is focusable and named, so keyboard users can scroll it with the arrow keys.",
      ],
    },
  ],
  whenToUse: ["Two to four options read across the same list of criteria, where the reader wants to change which ones are on screen.", "A spec or benchmark sheet where it matters which option wins each row."],
  whenNotToUse: [
    "Pricing tiers on a marketing page: use [Comparison Table](/docs/comparison-table).",
    "Many records with the same fields, to sort and filter: use [Data Table](/docs/data-table).",
  ],
};

export default meta;

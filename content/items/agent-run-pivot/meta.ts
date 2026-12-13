import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-run-pivot",
  title: "Agent Run Pivot",
  description: "A pivot explorer for agent runs. Drag fields into Filters, Columns, Rows and Values, watch the table change while you drag, and read subtotals, totals and hot cells. Everything works from the keyboard, and you can ask for a pivot in words.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [],
  examples: [
    {
      title: "Agent Run Pivot",
      controls: [
        "`Drag Model into Columns, or press Enter on a field. Click a cell for Filter to this and Open runs.`"
      ],
      registry: [
        "agent-run-pivot"
      ],
    },
    {
      title: "Controlled layout",
      controls: [
        "Cost by model Slow tools Failures by agent"
      ],
      registry: [
        "agent-run-pivot"
      ],
    },
    {
      title: "Ask to pivot",
      controls: [],
      registry: [
        "agent-run-pivot"
      ],
    }
  ],
  registry: [
    "agent-run-pivot"
  ],
  props: [
    {
      rows: [
        {
          name: "recordsrequired",
          type: "Record<string, string | number>[]",
          default: "required",
          description: "One object per run. Dimension fields are read as text, measures as numbers. About 5,000 records compute in a few milliseconds; the table is memoised on the records and the layout."
        },
        {
          name: "fieldsrequired",
          type: "PivotField[]",
          default: "required",
          description: "{ id, label, kind: \"dimension\" | \"measure\" }. A dimension may have order (display order of its values), aliases and valueAliases (words that mean it in a question). A measure may have source (the record key), aggs (the aggregations it offers, first is the default; sum, avg, min, max, count, p95; a measure that can be summed also gets % of total) and format (number, compact, currency, percent, ms)."
        },
        {
          name: "layout",
          type: "PivotLayout",
          default: "uncontrolled",
          description: "{ filters: { field, include }[], columns: string[], rows: string[], values: { field, agg, heat? }[] }. Pass it with onLayoutChange to control the pivot. An unknown field or a misplaced one is dropped."
        },
        {
          name: "defaultLayout",
          type: "PivotLayout",
          default: "empty",
          description: "The starting layout when you do not control it."
        },
        {
          name: "onLayoutChange",
          type: "(layout) => void",
          description: "Runs after every move, aggregation change, filter, Swap, Clear and Ask result."
        },
        {
          name: "interpret",
          type: "(text, fields, signal) => Promise<Partial<PivotLayout>>",
          description: "Turns a question into a layout (your model). Without it the Ask row is hidden. The row shows thinking with Stop, an error with Try again, and the result with Undo. It runs only on Ask, never while typing. fields carry each dimension's values as options."
        },
        {
          name: "interpretKeywords",
          type: "(text, fields, options) => PivotLayout | null",
          description: "The small deterministic reader the demo uses: measures it names, by for rows, per or across for columns, only or where for filters (values and their aliases), and aggregation words. Use it as a fallback or a starting point."
        },
        {
          name: "suggestions",
          type: "string[]",
          description: "Example questions under the input. Clicking one fills the input and does not run."
        },
        {
          name: "onCellAction",
          type: "(action: CellAction) => void",
          description: "A cell's menu has Filter to this (applied for you, then reported) and Open runs (reported with the matching records, the row and column path and the current filters, so you can open a run list or Agent Monitor). Without it Open runs is hidden."
        },
        {
          name: "fileName",
          type: "string",
          default: "agent-run-pivot",
          description: "The name of the CSV that Export CSV saves, without the extension."
        },
        {
          name: "title / description",
          type: "string",
          description: "The heading and a line under it."
        },
        {
          name: "heat",
          type: "boolean",
          default: "true",
          description: "Low to High shading on the deepest rows."
        },
        {
          name: "maxHeight",
          type: "number",
          default: "420",
          description: "The table height in pixels before it scrolls."
        },
        {
          name: "Wide layout",
          type: "rules",
          description: "When the block is 768px wide or more, the fields become a list on the left, each tagged with where it is used, and the table fills the rest like a sheet. Narrower, they are chips above the wells. Expand opens the same pivot full screen (Escape closes it)."
        },
        {
          name: "Wells",
          type: "rules",
          description: "Dimensions go in Filters, Columns and Rows; measures in Values. A dimension is in Rows or Columns, not both; it can also be a filter. A measure is in Values once; its chip menu has Summarize by (Sum, Average, Count, % of total, P95), a Heat shading switch and Remove."
        },
        {
          name: "Table",
          type: "rules",
          description: "Nested row groups collapse. A group row shows its subtotal, the last row is the grand total and, with more than one column group, the last columns are the total. Cells shade from Low to High among the deepest rows. The header and first column stay in place and the table scrolls inside its card."
        },
        {
          name: "Keyboard",
          type: "fields and wells",
          description: "Enter on a field opens Add to, with the wells that can take it. In a well the arrow keys reorder the chip, Delete removes it and Enter opens its options (aggregation, move, or the values a filter keeps). Dragging opens a slot where the chip will land and shows the table as it would be; Escape cancels and dropping outside the wells removes a chip."
        },
        {
          name: "a11y",
          type: "table",
          description: "A real table with scope on every header and a caption. Moves, previews and Ask results are announced in a polite status line. Focus follows a chip you reorder. With reduced motion the chevron and fades stop."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Letting people slice a table of agent runs themselves: cost by model, p95 latency by tool, error rate by week.",
    "A report page where the question changes every time, so a fixed chart would not do. Totals, subtotals and hot cells show where to look."
  ],
  whenNotToUse: [
    "Spend and quota against a plan: use [Usage Meter](/docs/usage-meter).",
    "Following when each step of one run happened: use [Trace Waterfall](/docs/trace-waterfall).",
    "A plain sortable list with no grouping: use [Data Table](/docs/data-table)."
  ]
};

export default meta;

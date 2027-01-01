import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "data-table",
  title: "Data Table",
  description: "A real table with multi-column sort, search and filters, range selection, column visibility and density, paged or virtualised for thousands of rows.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Run history",
    "Ticket lists",
    "Eval results",
    "Usage by model",
    "Audit logs"
  ],
  examples: [
    {
      title: "Data Table",
      controls: [
        "Filter bar Filter row Loading Empty"
      ],
      registry: [
        "data-table"
      ],
    },
    {
      title: "Rows that travel when sorted",
      controls: ["Glide", "On Off", "Sort"],
      registry: ["data-table"],
    }
  ],
  registry: [
    "data-table"
  ],
  props: [
    {
      rows: [
        {
          name: "title / titleAs",
          type: "ReactNode / \"h2\" | \"h3\" | \"h4\" | \"div\"",
          default: "- / \"h3\"",
          description: "Toolbar title and its tag. Pick the level that follows the page's headings, or div for a name only."
        },
        {
          name: "rows / columns / getRowId",
          type: "T[] / DataColumn<T>[] / (row) => string",
          description: "Column: { id, header, accessor? (key or fn), cell?, align?, width?, sortable?, compare?, filterable?, searchable?, hideable?, defaultHidden?, label? }. The accessor feeds sort, search and filters."
        },
        {
          name: "sort / defaultSort / onSortChange",
          type: "{ id, desc }[]",
          default: "[]",
          description: "Header click: ascending → descending → off. Shift-click adds a rule (multi-sort; the rank shows as a small number). Natural order (“Agent 2” before “Agent 10”); empty values last. aria-sort on headers."
        },
        {
          name: "selectable / selected / defaultSelected / onSelectedChange",
          type: "boolean / string[]",
          default: "false",
          description: "Checkbox column. Shift-click selects or clears the range from the last clicked row, in display order. The header box selects the shown rows (mixed when some are)."
        },
        {
          name: "search / filterRow",
          type: "boolean",
          default: "true / false",
          description: "Toolbar search across searchable columns; a row of per-column filter fields under the sticky header."
        },
        {
          name: "filterBar / filters / defaultFilters / onFiltersChange",
          type: "boolean / FilterState",
          default: "false",
          description: "A bar of filter chips, one per column with a `variant`. State is one plain object keyed by column id: { kind: \"select\", values } | { kind: \"range\", min, max } | { kind: \"date\", from, to } | { kind: \"text\", value }. Controlled or not."
        },
        {
          name: "column variant / options / formatFilter",
          type: "\"text\" | \"select\" | \"range\" | \"date\" / { value, label? }[] / (n) => string",
          description: "What chip the column gets. A select lists its values with how many rows carry each (counted with the other filters applied), from `options` or from the data. A range is a slider with two number fields; a date is a calendar range."
        },
        {
          name: "rowFilter",
          type: "(row) => boolean",
          description: "One more rule every row must pass, from your own filter UI. It composes with search, the chips and the filter row."
        },
        {
          name: "bulkActions / bulkNoun",
          type: "({ ids, rows, clear }) => ReactNode / [string, string]",
          description: "Buttons for the selected rows (needs selectable). The bar rises in with the count and a clear button, Esc clears, and it counts only selected rows still in the filtered list. Also exported alone: DataTableActionBar."
        },
        {
          name: "noun / getRowLabel",
          type: "[string, string] / (row) => string",
          default: "bulkNoun or [\"row\", \"rows\"] / first visible column with text",
          description: "What a row is called in the count (\"1 member\", \"3 of 24 members\"), the search and the select-all label; and the name each row's checkbox reads (\"Select Ada Lovelace\")."
        },
        {
          name: "pageSize / pageSizes",
          type: "number | false / number[]",
          default: "25 / [10, 25, 50, 100]",
          description: "Paging with a rows-per-page select. false: one scrolling list."
        },
        {
          name: "virtualizeAbove / maxHeight",
          type: "number / px",
          default: "200 / 480",
          description: "With pageSize false, past this many rows only those in view render, with spacer rows; aria-rowcount and aria-rowindex keep the position known."
        },
        {
          name: "density / defaultDensity / onDensityChange",
          type: "\"compact\" | \"default\" | \"comfortable\"",
          default: "\"default\"",
          description: "Row height 32 / 40 / 48. The toolbar switch shows with controls."
        },
        {
          name: "controls",
          type: "boolean",
          default: "true",
          description: "Density switch and the Columns menu (switch rows; the last visible column can't be hidden)."
        },
        {
          name: "loading / empty",
          type: "boolean / ReactNode",
          default: "false / -",
          description: "Skeleton rows with aria-busy; empty text tells “no rows yet” from “no rows match”."
        },
        {
          name: "toolbar / title / onRowClick",
          type: "ReactNode / ReactNode / (row) => void",
          description: "Extra toolbar content (e.g. bulk actions for the selection); the title names the region and the table."
        },
        {
          name: "rowClassName",
          type: "(row) => string | undefined",
          description: "Extra classes for one row, for example an enter animation on a row that just arrived."
        },
        {
          name: "glide",
          type: "boolean",
          default: "false",
          description: "Rows travel from their old place to their new one when the order changes (a sort, a filter, a search), so the eye can follow a row. Paged and scrolling tables; not virtualised rows. Reduced motion: rows just appear in their new order."
        },
        {
          name: "footer",
          type: "\"calculate\" | \"static\" | false",
          default: "false",
          description: "A totals row. \"calculate\": each cell is a small menu (Sum, Average, Min, Max, Count, Unique; Count and Unique for text), starting from the column's aggregate. \"static\": only columns with an aggregate, no menu."
        },
        {
          name: "aggregates / onAggregatesChange",
          type: "Record<string, Aggregate | null>",
          description: "The picked aggregate per column id, controlled."
        }
      ]
    }
  ],
  handles: [
    "Renders a real table element with `aria-sort` on headers, and adds `aria-rowcount` and `aria-rowindex` when the rows are virtualised.",
    "Sorts by clicking a header and adds a second rule on Shift-click, using each column's `accessor` or your own `compare` function.",
    "Searches every column marked searchable, and filters with `filterBar`: one chip per column with a `variant`, a select that counts rows per value, a number range, a date range or text, or a `filterRow` of fields.",
    "Selects rows with a checkbox column when `selectable` is set, Shift-click picks a range, and `bulkActions` adds a bar with the count, your buttons, a clear button and Esc.",
    "Pages the rows with `pageSize` and `pageSizes`, or with `pageSize` false it scrolls inside `maxHeight` and only renders the rows in view above `virtualizeAbove`.",
    "Switches density between compact, default and roomy, hides columns from a Columns menu, and shows built-in `loading` and `empty` states.",
    "With `glide`, rows that stay on screen glide to their new place on the kit's glide curve (transform only, interruptible mid-glide); a pure reorder skips the body fade, and rows that newly appear keep it."
  ],
  states: [
    { state: "Sort with glide", moves: "Each row that stays on screen glides from its old place to its new one", timing: "410ms, glide" },
    { state: "New result", moves: "The body fades from 40% to full", timing: "120ms" },
    { state: "Reduced motion", moves: "Rows and results appear in place", timing: "0ms" }
  ],
  worksWith: [],
  notes: [
    {
      title: "Data from a server",
      paragraphs: [
        "The table sorts, searches, filters and pages in the browser, over the `rows` you give it. It has no prop for a total and no callback for a page change, so give it all the rows, or do the parts below yourself.",
        "To sort on a server, keep `sort` in your own state, fetch again in `onSortChange` and pass the new `rows`, with `loading` while you wait. Give each sortable column `compare: () => 0`: the rows then stay in the order the server sent. Only rows with an empty value in that column still go last.",
        "Filter chips work the same way with `filters` and `onFiltersChange`; the table also applies them to the rows it gets. The search field reports nothing, so set `search={false}` and put a field of your own in `toolbar`.",
        "To page on a server, set `pageSize={false}`, pass one page of rows and place [Pagination](/docs/pagination) under the table: it takes `total`, `page` and `onPageChange`."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;

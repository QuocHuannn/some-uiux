import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "table-query-builder",
  title: "Table Query Builder",
  description: "A filter builder and a multi-sort builder for a data table: rules of field, operator and value joined by and or or, saved as plain JSON, and a sort list ordered by priority.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Saved views of a run table",
    "Audit log filters",
    "Eval result slices",
    "Spend reports"
  ],
  examples: [
    {
      title: "Table Query Builder",
      controls: [],
      registry: [
        "table-query-builder"
      ],
    }
  ],
  registry: [
    "table-query-builder"
  ],
  props: [
    {
      rows: [
        {
          name: "FilterBuilder fields",
          type: "{ id, label, type, get, options? }[]",
          description: "What a rule can filter on. type is text, number, select or date and decides the operators; get reads the cell value from a row; options are the choices of a select."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "QueryGroup",
          default: "{ join: \"and\", rules: [] }",
          description: "The query: { join, rules: { id, field, op, value }[] }. Plain JSON, so it can be saved or put in a URL. Values are strings (numbers as \"12.5\", days as \"2026-11-12\"), a list for is any of, a pair for is between."
        },
        {
          name: "compileQuery(group, fields)",
          type: "(row) => boolean | undefined",
          description: "Turns the query into one row test for DataTable's rowFilter. A rule with no value yet is skipped, and no live rules returns undefined (every row passes)."
        },
        {
          name: "addLabel / empty / aria-label",
          type: "ReactNode / string",
          default: "\"Add filter\"",
          description: "The add button, the text with no rules, and the name of the group."
        },
        {
          name: "SortBuilder columns",
          type: "{ id, label }[]",
          description: "The columns that can be sorted; use the ids of your DataTable columns."
        },
        {
          name: "SortBuilder value / defaultValue / onValueChange",
          type: "{ id, desc }[]",
          default: "[]",
          description: "The same shape as DataTable's sort. Order is priority: move a rule up or down, remove it, or change its column and direction."
        },
        {
          name: "Operators",
          type: "-",
          description: "Text: contains, does not contain, is, is not, is empty. Number: = ≠ > ≥ < ≤, between, is empty. Select: is, is not, is any of, is empty. Date: on, before, after, between, is empty."
        },
        {
          name: "Motion",
          type: "-",
          description: "Rules and sorts slide in and out over 180ms (ease out); reduced motion shows them at once."
        },
        {
          name: "a11y",
          type: "group",
          description: "Each control is a native select, input or button with a name that says which rule it belongs to; changing the filter count is announced politely."
        }
      ]
    }
  ],
  handles: [
    "Offers the operators that fit a field's type: text contains and is, numbers compare and fall between, selects are one or any of a list, dates are on, before, after or between.",
    "Resets a rule when its field changes, and keeps what was typed when only its operator changes and the new operator can use it.",
    "Joins every rule with and or or from one select on the second rule, so a query is one group and reads in a single sentence.",
    "Skips a rule that has no value yet, so a half-built query never empties the table, and turns the rest into one row test with `compileQuery`.",
    "Keeps the whole query as plain JSON with string values, so it can be saved as a view, put in a URL or stored in a database column.",
    "Orders the sort rules by priority with a column, a direction and move up, move down and remove buttons, in the same shape as DataTable's `sort`."
  ],
  states: [
    {
      state: "Rule added",
      moves: "The row slides in and fades in",
      timing: "180ms, ease out"
    },
    {
      state: "Rule removed",
      moves: "The row fades out and its space closes",
      timing: "180ms, ease out"
    },
    {
      state: "Value typed",
      moves: "The table filters as you type, and the count of live filters updates",
      timing: "none"
    },
    {
      state: "Hover or focus",
      moves: "Icon buttons change colour",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Rows appear and go at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "data-table",
      title: "Data table",
      note: "Installed with it. `compileQuery` feeds its `rowFilter` and SortBuilder drives its `sort`."
    },
    {
      slug: "menu",
      title: "Menu",
      note: "Installed with it. The is any of operator picks its values in a menu of switches."
    },
    {
      slug: "select",
      title: "Select",
      note: "Installed with it. Fields, operators and directions are native selects."
    }
  ],
  notes: [],
  whenToUse: [
    "Letting people build their own view of a table: several rules over text, numbers, choices and dates, joined by and or or.",
    "A saved-views feature, where the query has to be stored as JSON and loaded back."
  ],
  whenNotToUse: [
    "Two or three fixed filters people always use: chips are quicker: use [Data Table](/docs/data-table).",
    "A quick search across every column: use [Data Table](/docs/data-table)."
  ]
};

export default meta;

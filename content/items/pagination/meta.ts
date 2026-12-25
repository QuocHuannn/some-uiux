import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pagination",
  title: "Pagination",
  description: "Move through pages: numbers with ellipsis, previous and next, a page size select and a compact variant.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "Run history pages",
    "Ticket list paging",
    "Search results",
    "Audit log pages"
  ],
  examples: [
    {
      title: "Pagination",
      controls: [],
      registry: [
        "pagination"
      ],
    },
    {
      title: "Orders that add up",
      controls: [],
      registry: [
        "pagination",
        "segmented-control"
      ],
    },
    {
      title: "Back to where you were",
      controls: [],
      registry: [
        "pagination",
        "button"
      ],
    }
  ],
  registry: [
    "pagination"
  ],
  props: [
    {
      rows: [
        {
          name: "page / defaultPage / onPageChange",
          type: "number / number / (page) => void",
          default: "- / 1",
          description: "1-based current page. Controlled or not."
        },
        {
          name: "total + pageSize, or pageCount",
          type: "number",
          default: "- / 20",
          description: "Item count and page size give the page count and the summary; or pass pageCount alone."
        },
        {
          name: "pageSizeOptions + onPageSizeChange",
          type: "number[] / (size) => void",
          description: "Adds a 'Per page' Select. Changing it goes back to page 1."
        },
        {
          name: "variant",
          type: "\"default\" | \"compact\"",
          default: "\"default\"",
          description: "Compact shows Prev · Page 3 of 12 · Next."
        },
        {
          name: "siblings",
          type: "number",
          default: "1",
          description: "Pages on each side of the current one. The row keeps the same length while you page."
        },
        {
          name: "showSummary / noun",
          type: "boolean / string",
          default: "true / \"items\"",
          description: "\"21–40 of 1,243 runs\" when total is known."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "Button size (28 or 32px)."
        }
      ]
    }
  ],
  handles: [
    "Builds the page list with pageRange: first and last pages, siblings around the current one, and an ellipsis for each gap, keeping the row the same length as you page.",
    "Gets the page count from total and pageSize, or takes pageCount directly, and clamps page to a real page.",
    "Writes a summary like 21-40 of 243 runs from total and noun, and says No runs when the total is zero.",
    "Adds a Per page Select from pageSizeOptions, which calls onPageSizeChange and returns to page 1.",
    "Switches to a compact Prev, Page 3 of 12, Next row through variant, and below 640px drops the button labels and the sibling pages.",
    "Dims Previous on the first page and Next on the last but keeps them focusable, so keyboard focus is not lost at the ends, and marks the current page with aria-current page."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The row paints with the current page marked",
      timing: "none"
    },
    {
      state: "Page changes",
      moves: "The current page mark and the summary update at once",
      timing: "none"
    },
    {
      state: "Page size changes",
      moves: "The page returns to 1 and the count recalculates at once",
      timing: "none"
    },
    {
      state: "Narrow screen",
      moves: "Button labels and sibling pages drop out of the row",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Previous, Next and every page number are Buttons."
    },
    {
      slug: "select",
      title: "Select",
      note: "Installed with it. The Per page control is a small Select."
    },
    {
      slug: "data-table",
      title: "Data table",
      note: "Pairs with it: put Pagination under the table and feed it the table's total."
    }
  ],
  notes: [
    {
      title: "Keeping your place",
      paragraphs: [
        "When a filter makes the list shorter, set the page back to 1 yourself. When someone opens a row and comes back, show the page that holds the row and move focus to it.",
        "Hold the height of a full page while there is more than one, so a short last page does not move the buttons."
      ]
    }
  ],
  whenToUse: [
    "Moving through pages of results with a page size choice."
  ],
  whenNotToUse: [
    "Tables that already page or virtualise rows: use [Data Table](/docs/data-table)."
  ]
};

export default meta;

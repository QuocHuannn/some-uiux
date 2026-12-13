import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "bar-list",
  title: "Bar List",
  description: "A ranked list of horizontal bars with the name inside each bar and the value beside it: sorted, with an optional share column, a limit with Show all, rows you can select or follow as links, and a tooltip on hover and keyboard focus.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Top sources, pages, countries or referrers",
    "Tool calls or models ranked by use",
    "A breakdown that doubles as a filter",
    "Any top-N list where the size of each value matters more than an axis",
  ],
  examples: [
    { title: "Bar List", controls: ["Sort", "Share", "Data"], registry: ["bar-list"] },
    { title: "Select and show all", controls: [], registry: ["bar-list"] },
  ],
  registry: ["bar-list"],
  props: [
    {
      rows: [
        { name: "data", type: "BarListItem[]", default: "required", description: "{ name, value, key?, href?, icon? } per row. key defaults to the name; icon is a 16px mark before it." },
        { name: "label", type: "string", default: "required", description: "Names the list for assistive tech: Top sources, last 7 days." },
        { name: "format", type: "(value) => string", default: "grouped numbers", description: "A value as text, in the row and the tooltip." },
        { name: "sortOrder", type: "\"descending\" | \"ascending\" | \"none\"", default: "\"descending\"", description: "none keeps the order you pass." },
        { name: "share", type: "boolean", default: "false", description: "Adds a column with each row's share of the total. Without it the share is still in the tooltip and read out." },
        { name: "header", type: "{ name, value, share? }", description: "Small column headings over the list." },
        { name: "limit", type: "number", description: "Shows the first rows only, with a Show all N button that expands the list in place." },
        { name: "color", type: "string", default: "var(--chart-1)", description: "Any CSS colour for the bars; they mix it into the surface, so light and dark follow." },
        { name: "onSelect / selectedKey", type: "(item) => void / string | null", description: "Rows become toggle buttons; the selected bar gets stronger and the other rows step back." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in a dashed box when data is empty." },
        { name: "Motion", type: "120 ms opacity", description: "Only the row highlight, the bar tint and the tooltip fade; nothing moves, and with reduced motion they change at once." },
      ],
    },
  ],
  handles: [
    "Sorts the rows, scales every bar to the largest value and keeps a tiny bar visible for small non-zero values, while a zero gets none.",
    "Lines up the value and share columns across rows on a shared grid, and truncates a long name inside its bar with the full name in the tooltip.",
    "Is one tab stop: Up, Down, Home and End move between rows, the row in focus or under the pointer shows a tooltip with the full name, the value and its share, and Escape hides it.",
    "Turns rows into toggle buttons with onSelect (aria-pressed) or into links with href, and reads each row with its value and share.",
    "Shows the first rows with limit and expands in place with Show all, and shows a dashed empty state with no data.",
  ],
  states: [
    { state: "Hover or focus a row", moves: "The row tints, the bar gets stronger and the tooltip fades in above the end of the bar", timing: "120ms, ease-out" },
    { state: "Selected row", moves: "Its bar stays strong, the other rows step back to 55% opacity", timing: "120ms" },
    { state: "Show all", moves: "The rest of the rows appear in place", timing: "instant" },
    { state: "Reduced motion", moves: "Every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "category-bar", title: "Category Bar", note: "One bar for the same split when the parts add up to a whole." },
    { slug: "spark-chart", title: "Spark Chart", note: "A trend per row in a table next to the totals." },
    { slug: "chart", title: "Chart", note: "A full bar chart when an axis and comparisons over time matter." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The list is a real list with a name. Each row is read with its name, value and share of the total. The tooltip only repeats what is already read, so it is hidden from screen readers.",
        "Bars are tinted, never the only carrier of meaning: the value is always written beside them.",
      ],
    },
  ],
  whenToUse: [
    "A ranked top-N where the reader compares sizes at a glance and wants the exact number beside each bar.",
    "A breakdown that also filters the rest of the page.",
  ],
  whenNotToUse: [
    "Parts of one whole that should read as a single bar: use [Category Bar](/docs/category-bar).",
    "Values over time: use [Chart](/docs/chart) or [Spark Chart](/docs/spark-chart).",
  ],
};

export default meta;

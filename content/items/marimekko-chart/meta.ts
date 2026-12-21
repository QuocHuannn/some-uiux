import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "marimekko-chart",
  title: "Marimekko Chart",
  description: "Shares two ways at once: each column is as wide as its share of the total and is split into cells as tall as each category's share inside it, so both the size of a group and its mix read in one picture. Percentages appear in cells that fit them, column names shorten or step aside when narrow, and the legend hides categories to re-split the rest.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Sales by segment and channel",
    "Market or budget mix by region and category",
    "Survey answers by group when group sizes differ",
  ],
  examples: [
    { title: "Marimekko Chart", controls: ["Year"], registry: ["marimekko-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["marimekko-chart"] },
  ],
  registry: ["marimekko-chart"],
  props: [
    {
      rows: [
        { name: "categories", type: "{ key, label, color? }[]", default: "required", description: "The stack inside every column, top to bottom, in legend order. Colours default to the chart colours." },
        { name: "data", type: "{ key, label, values }[]", default: "required", description: "One column per group; `values` follows `categories`. Negative and missing values count as 0, and columns with nothing in them are left out." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "format", type: "(value) => string", default: "grouped numbers", description: "Values in the tooltip, announcements and table." },
        { name: "legend", type: "boolean", default: "true", description: "Legend buttons that hide and show categories; the last one shown cannot be hidden. Columns re-split and change width as you toggle." },
        { name: "activeKey / onActiveChange", type: "string | null", description: "The column in focus, controlled or not; the others fade." },
        { name: "height", type: "number", default: "280", description: "Plot height in px, above a 26px row of column names." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Writes a column's name with its share when it fits, the name alone when only that fits, and nothing when neither does; every name is in the tooltip and table.",
    "Writes a cell's share only in cells at least 40px wide and 22px tall.",
    "Collapses hidden or zero cells in place and closes their gaps, so the rest glide to fill the column.",
    "Ends the last column name at the right edge so it never runs off the chart.",
  ],
  states: [
    { state: "First view", moves: "Cells fade in column by column, top to bottom", timing: "80ms per column, 40ms per cell, once" },
    { state: "New data or a legend toggle", moves: "Columns change width and cells change height in place", timing: "spring, about 450ms" },
    { state: "Focus", moves: "Other columns fade to 40%; the focused cell deepens and gets an outline; the tooltip lists the column's mix", timing: "180ms; spring follow" },
    { state: "Reduced motion", moves: "Everything lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "treemap", title: "Treemap", note: "Shares nested in a hierarchy rather than two crossed groupings." },
    { slug: "waffle-chart", title: "Waffle chart", note: "One split, counted in squares." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop. Focus picks the first cell of the first column; Left and Right move between columns (keeping the category where it can), Up and Down between the cells of a column, Home and End jump to the first and last column, and Escape clears the focus. Each cell is announced with the column's share of the total, the value and its share of the column.",
        "A hidden table lists every column's share of the total and each category's value and share, and follows the legend.",
      ],
    },
  ],
  whenToUse: [
    "Groups of very different sizes whose mix you want to compare without losing their size.",
    "Two to eight columns and two to five categories.",
  ],
  whenNotToUse: [
    "Exact comparison of values: area is hard to judge; use grouped bars.",
    "Many small columns: they turn into slivers; group the small ones as Other first.",
  ],
};

export default meta;

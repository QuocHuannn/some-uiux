import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "masonry",
  title: "Masonry",
  description: "Cards of different heights in balanced columns. Each card goes to the shortest column, so the columns end close together, while the cards stay in the DOM in the order you pass them, so Tab and screen readers follow that order.",
  section: "Components",
  category: "Data display",
  usedFor: ["A board of notes or ideas", "A photo or media grid with mixed shapes", "Testimonials or quotes of different lengths", "Search results shown as cards"],
  examples: [
    { title: "Masonry", controls: ["Gap", "8px 12px 20px", "Placement", "Shortest column Row by row"], registry: ["masonry"] },
    { title: "Photos", controls: [], registry: ["masonry"] },
    { title: "Many items, Tab order", controls: [], registry: ["masonry"] },
  ],
  registry: ["masonry"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Each child is one item, in reading order. Give each a key." },
        { name: "columnWidth", type: "number", default: "240", description: "The narrowest a column may get, in px. As many columns fit as the width allows, stretched to fill it." },
        { name: "columns", type: "number | Record<number, number>", description: "A fixed count, or counts by the container's width: { 0: 1, 480: 2, 768: 3 }. Overrides columnWidth." },
        { name: "maxColumns", type: "number", description: "An upper limit on the count from columnWidth or breakpoints." },
        { name: "gap", type: "number | { row, column }", default: "16", description: "Space between items in px." },
        { name: "linear", type: "boolean", default: "false", description: "Rows read left to right: item i stays in column i mod n unless that column runs more than one and a half items ahead." },
        { name: "role / aria-label", type: "string", description: "Pass role=\"list\" and each item gets role=\"listitem\"." },
      ],
    },
  ],
  handles: [
    "Places each item in the shortest column (the leftmost on a tie), so the columns end close together and the visual order reads roughly row by row.",
    "Keeps the DOM, Tab and screen reader order the same as the order you pass. CSS columns would read down each column instead, and a grid with row spans needs fixed row heights.",
    "Re-lays out when the container width changes and when any item changes height, such as an image loading or text wrapping, at most once per frame.",
    "Measures before the browser paints, so new items and option changes never show at the wrong place.",
    "Renders a CSS grid with the same column count and widths until the first measure (server render, before JavaScript), so the first layout only closes the gaps under shorter items.",
    "Keeps its last layout while hidden (display: none or a closed tab) and lays out again when shown.",
  ],
  states: [
    { state: "First paint", moves: "CSS grid with the final column widths", timing: "until hydration" },
    { state: "Resize or item change", moves: "Items move to their new places", timing: "next frame, no animation" },
    { state: "Reduced motion", moves: "Nothing animates", timing: "0ms" },
  ],
  worksWith: [
    { slug: "card", title: "Card", note: "The usual item." },
    { slug: "media-library", title: "Media library", note: "A full file browser when the grid needs selection, upload and filters." },
  ],
  notes: [
    {
      title: "Order",
      paragraphs: [
        "Tab moves through the items in the order you pass them. With shortest-column placement that order runs across the columns from top to bottom, close to how the eye reads the grid; with linear it follows the rows exactly. Number the items while you tune a layout to see it.",
      ],
    },
    {
      title: "Images",
      paragraphs: [
        "Give images a width and height, or an aspect-ratio class, so the card has its final height before the file arrives. Without them the layout still follows as each image loads, but the cards below it move.",
      ],
    },
    {
      title: "Large lists",
      paragraphs: [
        "Every item is rendered and measured. That is fine for a few hundred cards; for thousands use a virtual list.",
      ],
    },
  ],
  whenToUse: ["Cards whose heights depend on their content, where equal rows would leave large gaps.", "A browsing view, such as photos or notes, where people scan rather than compare row by row."],
  whenNotToUse: [
    "Items of the same height: use a CSS grid.",
    "Data people compare across a row, or sort: use [Data Table](/docs/data-table).",
  ],
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sunburst",
  title: "Sunburst",
  description:
    "A hierarchy drawn as rings around a centre. Choose a segment and it becomes the middle: every arc rotates and stretches around it, ring widths adapt to the levels that remain, the breadcrumb follows and the middle total rolls digit by digit. A legend beside or under the ring lists the middle node's parts, each with value and percentage, labels follow the ring where they fit, and the whole tree is readable by keyboard, live region and a hidden table.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Support tickets by product area, topic and detail",
    "Token or storage use by workspace, project and resource",
    "Headcount or hours by department, team and role",
  ],
  examples: [
    { title: "Sunburst", controls: ["Month", "Rings"], registry: ["sunburst"] },
    { title: "Controlled focus", controls: [], registry: ["sunburst"] },
    { title: "Edge cases", controls: ["Data"], registry: ["sunburst"] },
  ],
  registry: ["sunburst"],
  props: [
    {
      rows: [
        { name: "data", type: "{ id, label, value?, children? }", default: "required", description: "The root. A leaf has a value; a branch adds up its children. Unique, stable ids let a zoom or a new dataset morph." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech, the breadcrumb landmark and the table caption." },
        { name: "formatValue", type: "(value) => string", default: "grouped numbers", description: "The centre total, legend, tooltip and table." },
        { name: "depth", type: "number", default: "3", description: "Rings around the centre at once. A branch with fewer levels below it spreads them over the whole ring." },
        { name: "size", type: "number", default: "340", description: "Largest diameter in px. The ring shrinks to its container, and the legend moves under it when there is no room beside it." },
        { name: "focus / defaultFocus / onFocusChange", type: "string", default: "the root", description: "The node in the centre. Segments, breadcrumb, legend rows and the centre all zoom through it; a leaf or unknown id falls back to the root." },
        { name: "legend", type: "boolean", default: "true", description: "The parts of the middle node in ring order (clockwise from the top), with value and share; rows that have parts zoom in. More than eight collapse into a last line." },
        { name: "partsLabel", type: "string", default: "\"parts\"", description: "The word after the count in the centre: \"5 areas\"." },
        { name: "empty", type: "ReactNode", default: "\"No data yet\"", description: "Shown in a dashed box when the total is zero." },
        { name: "className", type: "string", description: "On the root figure." },
      ],
    },
  ],
  handles: [
    "Partitions the tree once into angles of the full turn, then places every arc around the focus: its span stretches to the whole ring, the rest collapse onto an edge, ancestors fold into the hole and deeper levels wait at the rim, so a zoom and a new dataset are the same smooth interpolation.",
    "Runs that interpolation on one spring that writes path attributes directly, with a touch of overshoot on a zoom; the first view sweeps the rings out clockwise from 12 o'clock.",
    "Gives every top-level branch a chart hue, steps its descendants lighter by depth and varies the shade between siblings, so colour tells the branch at any zoom and the parts of the centre stay apart in the ring and the legend; past four branches the rest stay neutral.",
    "Places labels after an arc lands: along the ring when the arc is long enough, across it when the ring is thick enough, otherwise none (the tooltip, legend and table still have the name).",
    "Rolls the centre total digit by digit and lists the parts of the centre in a legend that lights its arc on hover.",
  ],
  states: [
    { state: "First view", moves: "Rings sweep out clockwise from the top", timing: "spring, about 700ms" },
    { state: "Zoom in or out", moves: "Every arc swings around the new centre, rings re-share the radius, the total rolls", timing: "spring with a small overshoot, about 600ms" },
    { state: "New dataset", moves: "Arcs morph to their new share in place", timing: "spring, about 450ms" },
    { state: "Hover or arrow keys", moves: "Its branch and children stay, the rest fade; tooltip with path and shares", timing: "120ms" },
    { state: "Labels", moves: "Rise in once the arcs land", timing: "280ms, ease-out" },
    { state: "Empty", moves: "A dashed note", timing: "instant" },
    { state: "Reduced motion", moves: "Arcs land at once, text swaps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "treemap", title: "Treemap", note: "The same hierarchy as rectangles, better for many leaves." },
    { slug: "tree-table", title: "Tree Table", note: "Exact values across many rows of the same tree." },
    { slug: "sankey-chart", title: "Sankey Chart", note: "Amounts that split and merge rather than nest." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The ring is one tab stop. Focusing it reads the first part of the centre; Left and Right move between siblings, Down goes to the first child, Up back to the parent, Enter or Space zooms into the segment, Escape or Backspace zooms out; Escape also zooms out from a breadcrumb or legend row.",
        "Each move says the path, value and share of the parent; a zoom says the new centre and how many parts it has. The breadcrumb is a navigation landmark with the current level marked, legend rows that zoom say so, and a hidden table lists every node's path, value and share.",
        "Clicking a breadcrumb or a legend row moves focus to the ring, so focus never disappears with the control that was pressed.",
      ],
    },
  ],
  whenToUse: [
    "Drilling down, level by level, through a tree two to four levels deep where proportions matter.",
    "A compact overview that should answer both how big a part is and what it belongs to.",
  ],
  whenNotToUse: [
    "A single level of parts: use a donut in [Chart](/docs/chart) or [Bar List](/docs/bar-list).",
    "Exact values across many rows: use [Tree Table](/docs/tree-table).",
    "Trees with well over a hundred leaves: arcs get too thin to see or hit; use [Treemap](/docs/treemap).",
  ],
};

export default meta;

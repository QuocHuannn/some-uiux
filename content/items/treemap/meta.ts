import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "treemap",
  title: "Treemap",
  description: "A squarified treemap of a hierarchy, such as revenue by region, country and plan. Click a branch and its tiles grow to fill the view, with a breadcrumb back; switch the measure and every tile morphs to its new size. Tiles keep their branch's hue and can deepen with a second measure.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Revenue by region, country and plan",
    "Token spend by team and project",
    "Storage by bucket and kind",
    "Any hierarchy of parts where sizes matter more than exact comparisons",
  ],
  examples: [
    { title: "Treemap", controls: ["Measure"], registry: ["treemap"] },
    { title: "Drill from outside", controls: [], registry: ["treemap"] },
    { title: "Edge cases", controls: ["Data"], registry: ["treemap"] },
  ],
  registry: ["treemap"],
  props: [
    {
      rows: [
        { name: "data", type: "{ id, label, value?, color?, children? }", default: "required", description: "The root; its label is the first breadcrumb. Leaves carry `value`; a branch is the sum of its children. Ids must be unique and stable: a tile that survives a data change morphs to its new size." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "format", type: "(value) => string", default: "grouped numbers", description: "Values on tiles, in the total, the tooltip and the table." },
        { name: "colorLabel / formatColor / colorDomain", type: "string / (value) => string / [number, number]", description: "A second measure on the leaves (`color`), such as growth. With a label, tiles deepen in five steps within their branch's hue and a stepped scale shows under the map. Branches use the size-weighted mean." },
        { name: "focus / defaultFocus / onFocusChange", type: "string", default: "the root", description: "The node that fills the view, controlled or not. A leaf id falls back to the root." },
        { name: "height", type: "number", default: "420", description: "Height of the tiles in px." },
        { name: "empty", type: "ReactNode", default: "\"No data yet\"", description: "Shown in Chart's dashed empty box when the tree has no value." },
      ],
    },
  ],
  handles: [
    "Squarifies each level and nests children under a header line that names the branch and its total, two levels deep at a time.",
    "Zooms by carrying every tile through the branch that grows to fill the view (or shrinks back into its tile), so the eye keeps its place.",
    "Sizes tiles each frame instead of scaling them, so text never stretches, and hides names and values in tiles too small to hold them.",
    "Gives each top-level branch one hue (the accent, green, amber, then the neutral chart colour; red stays free for meaning) and keeps a fifth and beyond neutral instead of reusing a hue.",
    "Rolls the total of what fills the view when you drill or switch measure.",
  ],
  states: [
    { state: "First render", moves: "Nothing plays: the first layout is the final one, as in Chart", timing: "none" },
    { state: "Drill in or out", moves: "The branch grows to fill the view (or shrinks back); its children fade in inside it; the total rolls", timing: "spring with a light overshoot, about 600ms" },
    { state: "New measure", moves: "Every tile morphs to its new size and place", timing: "same spring" },
    { state: "Point or focus a tile", moves: "A 2px ring on the tile, its branch outlined, other branches dim to 50%", timing: "120ms" },
    { state: "Reduced motion", moves: "Layouts land at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "context-treemap", title: "Context treemap", note: "The same layout specialised for an agent's context window." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch the measure; tiles morph." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The map is one tab stop. Arrow keys hop to the nearest top-level tile in that direction, Home and End to the first and last, Enter or Space zooms into a branch, and Escape or Backspace zooms out (or clears the focus at the root). The breadcrumb buttons jump to any level.",
        "Each tile is announced with its path, value, share of its parent and the second measure. A hidden table lists every node with the same.",
      ],
    },
  ],
  whenToUse: [
    "A hierarchy of parts where people want the big blocks at a glance and the detail on demand.",
    "Many parts at once (dozens), where a bar chart would be too long.",
  ],
  whenNotToUse: [
    "Exact comparisons between similar sizes: areas are hard to compare; use Chart's bars.",
    "A flat list of a few parts: use a waffle chart or a donut.",
  ],
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "bump-chart",
  title: "Bump Chart",
  description: "Rank over time: a row per place, number one on top, and a smooth line per item through its place in each period, with ringed points and the name at the end of each line. Pass values and the ranks are worked out, highest or lowest first; a period where an item was not measured breaks its line.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Best sellers week by week",
    "League or leaderboard positions over a season",
    "Fastest or cheapest options across rounds",
    "Any ranking where who passed whom matters more than by how much",
  ],
  examples: [
    { title: "Bump Chart", controls: ["Store"], registry: ["bump-chart"] },
    { title: "Lowest first", controls: [], registry: ["bump-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["bump-chart"] },
  ],
  registry: ["bump-chart"],
  props: [
    {
      rows: [
        { name: "periods", type: "string[]", default: "required", description: "Period names along the foot. Names are thinned out so they never touch." },
        { name: "series", type: "{ key, label, values }[]", default: "required", description: "One line per item; `values` follows `periods`, null where the item was not measured. Keys keep lines across datasets, so switching slides them." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "rankBy", type: "\"desc\" | \"asc\"", default: "\"desc\"", description: "Largest value first, or smallest first for times, costs and positions. Ties take neighbouring rows in name order, so every period runs 1 to n, and the tooltip, announcement and table mark them as tied." },
        { name: "format", type: "(value) => string", default: "grouped numbers", description: "The value under the rank in the tooltip, announcements and table." },
        { name: "highlightKey", type: "string | null", description: "Draws one item thicker in the accent and the rest in a neutral ink. Without it each item takes the next chart colour." },
        { name: "activeKey / onActiveChange", type: "string | null", description: "The item in focus, controlled or not; the others fade to 18%." },
        { name: "rowHeight", type: "number", default: "36", description: "Px between rank rows." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Ranks items per period from their values, among only the items measured in that period.",
    "Draws each step as an S-curve with flat ends, so crossings sit between periods and points stay readable.",
    "Puts each name at the item's last ranked point, so an item that drops out is still named where it left.",
    "Draws the highlighted or focused line over the others.",
    "Slides every line and point to its new place on a spring when the data changes; a gap that opens or closes lands at once.",
  ],
  states: [
    { state: "First view", moves: "Lines draw left to right, points pop in as the line reaches them, names fade in at the ends", timing: "800ms per line, 70ms stagger, once" },
    { state: "New data", moves: "Lines, points and names slide to their new places", timing: "spring, about 450ms" },
    { state: "Focus", moves: "Other lines fade to 18%, the focused point grows and a dashed guide marks the period", timing: "180ms; spring follow" },
    { state: "Reduced motion", moves: "Everything lands at once; nothing draws", timing: "0ms" },
  ],
  worksWith: [
    { slug: "race-bar-chart", title: "Race bar chart", note: "The same ranking played over time with the values as bars." },
    { slug: "slope-chart", title: "Slope chart", note: "Only two moments to compare." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop. Focus picks the item in first place at the last period. Up and Down move one place within the period, Left and Right move along the item (skipping periods where it was not ranked), Home and End jump to its first and last period, and Escape clears the focus. Each point is announced with its rank, value and move since the item's first period.",
        "A hidden table lists every item's rank and value per period, and a summary names the item most often in first place and the final order.",
      ],
    },
  ],
  whenToUse: [
    "The order is the story: who moved up, who fell, who held first place.",
    "Up to about ten items over three to twenty periods.",
  ],
  whenNotToUse: [
    "The size of the gaps matters: ranks hide them; use Chart's lines.",
    "Many items that barely move: a sorted table with a rank change column is clearer.",
  ],
};

export default meta;

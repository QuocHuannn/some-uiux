import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "venn-chart",
  title: "Venn Chart",
  description: "Overlap between two or three sets: tinted circles with a count in every region, and the sets listed with their totals beside the diagram, or under it on a phone. Point at a region to light its exact shape and read how many are only in one set, in two, or in all of them.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Members or customers across two or three activities or channels",
    "Users of an app, a website and a store",
    "Tags or labels that overlap on the same records",
  ],
  examples: [
    { title: "Venn Chart", controls: ["Season", "Sets"], registry: ["venn-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["venn-chart"] },
  ],
  registry: ["venn-chart"],
  props: [
    {
      rows: [
        { name: "sets", type: "{ key, label, color? }[]", default: "required", description: "Two or three sets. Any other count shows a note in the empty box instead of a wrong picture. Colours default to chart colours 1, 3 and 4." },
        { name: "data", type: "{ sets, value }[]", default: "required", description: "Exclusive counts: `sets` lists every set the region is in and no others. Missing regions count as 0; negative values count as 0." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "format", type: "(value) => string", default: "grouped numbers", description: "Counts in the regions, list, tooltip and table." },
        { name: "activeKey / onActiveChange", type: "string | null", description: "The region in focus, as set keys joined with \"&\" in `sets` order (\"a&b\"), controlled or not." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in Chart's dashed empty box when every count is 0." },
      ],
    },
  ],
  handles: [
    "Lights the region's true shape (inside its sets, outside the others) with clip paths and a mask, with ids unique to each chart.",
    "Works out each set's total from the exclusive counts and its share of everyone in any set.",
    "Moves the list under the diagram below 520px and caps the diagram at 360px.",
    "Writes zero regions in a muted ink instead of hiding them.",
  ],
  states: [
    { state: "First view", moves: "Circles grow and fade in one after another, then the counts fade in", timing: "420ms per circle, 90ms stagger, once" },
    { state: "Focus", moves: "The region lights, its circles' outlines thicken, other counts and sets outside it fade", timing: "120ms" },
    { state: "New data", moves: "Counts and totals update in place; the circles stay put", timing: "instant" },
    { state: "Reduced motion", moves: "Everything lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "bar-list", title: "Bar list", note: "More than three sets: list the combinations as bars." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch period or set count." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The diagram is one tab stop. Focus picks the region shared by every set; the arrow keys walk the regions (each set alone, then each pair, then all three), Home and End jump to the first and last, and Escape clears the focus. Each region is announced with its count and share.",
        "A hidden table lists every region, and a summary gives the total and each set's size.",
      ],
    },
    {
      title: "Circle sizes",
      paragraphs: ["Circles are all the same size and overlap by the same amount, so every region has room for its count. Region areas do not follow the counts; read the numbers, not the areas."],
    },
  ],
  whenToUse: [
    "Two or three groups where who is in several matters.",
    "Showing that an overlap exists and how big it is, in one picture.",
  ],
  whenNotToUse: [
    "Four or more sets: the regions stop being readable; use a list of combinations.",
    "Area must match the counts: draw proportional shapes instead.",
  ],
};

export default meta;

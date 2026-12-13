import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "category-bar",
  title: "Category Bar",
  description: "One bar split into coloured ranges (score bands, a budget split, storage by type) with cumulative tick labels, a marker for the current value, a legend, and a tooltip for each range and the marker on hover and keyboard focus.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A score against its bands: critical, needs attention, healthy",
    "Storage or a token budget split by type",
    "Spend so far against where it should be by today",
    "Any whole made of a few ranges, read left to right",
  ],
  examples: [
    { title: "Category Bar", controls: ["Score", "Ticks", "Legend"], registry: ["category-bar"] },
    { title: "Usage split", controls: [], registry: ["category-bar"] },
  ],
  registry: ["category-bar"],
  props: [
    {
      rows: [
        { name: "values", type: "number[]", default: "required", description: "The width of each range, left to right; the bar is their sum. Ranges of 0 are skipped." },
        { name: "label", type: "string", default: "required", description: "Names the bar for assistive tech. Every range and the marker are added to it." },
        { name: "labels", type: "string[]", default: "Range 1, Range 2...", description: "One name per range for the tooltip, the legend and screen readers." },
        { name: "colors", type: "string[]", default: "CATEGORY_BAR_COLORS", description: "One CSS colour per range. The default runs green, amber, red, accent, neutral." },
        { name: "marker", type: "{ value, label? }", description: "A pill at value on the same scale, in the colour of its range, with its own tooltip. Clamped to the bar." },
        { name: "ticks", type: "boolean", default: "true", description: "The cumulative labels over the bar: 0, each boundary that has room, and the total." },
        { name: "legend", type: "boolean", default: "false", description: "A swatch, the name and the width of each range under the bar. Pointing at an entry picks out its range." },
        { name: "format", type: "(n) => string", default: "integers, or one decimal", description: "A number as text on the ticks, in the tooltip and the legend." },
        { name: "--cb-bg", type: "CSS variable", default: "var(--card)", description: "The surface behind the bar, for the ring around the marker." },
        { name: "Motion", type: "120 ms opacity", description: "Other ranges step back while one is active; the marker stretches a little when it is. Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Splits one bar into ranges with a hairline gap between them and rounded ends, and drops ranges of 0.",
    "Places the cumulative tick labels by measured width, so boundary labels never collide with each other or with 0 and the total on a phone.",
    "Puts a marker in the colour of the range it sits in, with a ring that separates it from the bar.",
    "Is one tab stop: Left and Right walk the ranges in reading order with the marker after its range, Home and End jump to the ends, Escape hides the tooltip, and each stop is announced.",
    "Shows a tooltip for each range (name, from and to, share) and for the marker (value and range) on hover and on keyboard focus, kept inside the bar's width.",
    "Reads the whole bar to screen readers in one label, and shows a dashed empty state when every value is 0.",
  ],
  states: [
    { state: "Hover or arrow keys", moves: "The other ranges step back to 35%, the tooltip fades in over the range", timing: "120ms, ease-out" },
    { state: "Marker active", moves: "The marker stretches to 125% height, its tooltip shows the value and range", timing: "120ms" },
    { state: "No data", moves: "A dashed No data box", timing: "none" },
    { state: "Reduced motion", moves: "Every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "bar-list", title: "Bar List", note: "The same parts as ranked rows when exact values matter more than the whole." },
    { slug: "usage-meter", title: "Usage Meter", note: "One amount against one limit." },
    { slug: "goal-rings", title: "Goal Rings", note: "Progress toward several separate goals." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The bar is an image with a full description: every range from and to, and the marker with its range. Arrow keys announce each stop in a live region, so a screen reader user hears the same thing a sighted user reads in the tooltip.",
        "Colour is never the only carrier: names are in the tooltip, the legend and the description.",
      ],
    },
  ],
  whenToUse: [
    "A value against bands, or a whole split into a handful of ranges, where the reader cares about where things fall rather than exact ranks.",
  ],
  whenNotToUse: [
    "More than six or seven ranges, or ranges you need to compare precisely: use [Bar List](/docs/bar-list).",
    "One amount against one limit: use [Usage Meter](/docs/usage-meter).",
  ],
};

export default meta;

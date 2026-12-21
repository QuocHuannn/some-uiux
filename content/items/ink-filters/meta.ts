import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ink-filters",
  title: "Ink Filters",
  description:
    "A results count followed by a row of filter chips. Each chip you turn on slides up beside the count and flows into it like ink, so the count and the active filters read as one joined pill; the count rolls to its new value as you go. Turning a chip off lets it drop out of the ink and glide back to its place among the others. Plain toggle buttons underneath, with the count read out politely.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "A short set of yes-or-no filters over a list or a map, where the remaining count is the point",
    "Catalogue, listing and search pages that want the active filters to sit right next to the number",
    "Compact filter rows on phones, where a separate summary line would take too much room",
  ],
  examples: [{ title: "Ink Filters", controls: [], registry: ["ink-filters"] }],
  registry: ["ink-filters"],
  props: [
    {
      rows: [
        { name: "options", type: "InkFilterOption[]", default: "required", description: "The filters: `value`, `label` and optional `disabled`, in their resting order." },
        { name: "count", type: "number", default: "required", description: "How many results the active filters leave. You compute it; the component only shows and announces it." },
        { name: "value", type: "string[]", description: "Active values in the order they were turned on (controlled)." },
        { name: "defaultValue", type: "string[]", default: "[]", description: "Active values at first render (uncontrolled)." },
        { name: "onValueChange", type: "(values: string[]) => void", description: "Called with the new active values after each toggle." },
        { name: "resultsLabel", type: "string", default: '"results"', description: "The word after the count; pass the singular when the count is 1." },
        { name: "formatCount", type: "(count: number) => string", default: "String", description: "Text for the count, such as thousands separators." },
        { name: "announce", type: "boolean", default: "true", description: "Read \"12 results\" politely after each change." },
        { name: "aria-label", type: "string", default: '"Filters"', description: "Name of the group." },
      ],
    },
  ],
  handles: [
    "Active chips move to the front in the order they were turned on and glide there with the kit's FLIP; the ink under them moves on the same glide, so text and ink never come apart.",
    "The ink is a separate layer of plain pill shapes joined by an SVG goo filter, sized from the chips' own layout boxes and re-measured on every resize, so wrapping onto a second row just works; pieces on different rows never join.",
    "A chip that moves keeps focus. The count rolls digit by digit with the kit's Odometer, which screen readers read as plain text.",
    "Nothing slides on first render: positions settle in the first frame and only then start transitioning.",
    "Only transform and opacity move. Reduced motion jumps chips and ink to their places; the merged shape stays.",
    "Forced colours hide the ink and outline the count and active chips with system colours instead.",
  ],
  states: [
    { state: "Turn on", moves: "The chip glides beside the count; its ink grows from its leading edge and fuses with the pill", timing: "410ms glide, 360ms ink" },
    { state: "Turn off", moves: "The ink shrinks and fades as the chip glides back to its place", timing: "180ms after 75ms, 410ms glide" },
    { state: "Count change", moves: "Changed digits roll, up for more and down for fewer", timing: "420ms, 40ms per place" },
    { state: "Reduced motion", moves: "Chips and ink jump; the count swaps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "filter-chips", title: "Filter Chips", note: "A full filter bar with a menu per field; Ink Filters is for a few on/off filters." },
    { slug: "filter-grid", title: "Filter Grid", note: "The grid of results the count describes." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each chip is a toggle button with aria-pressed inside a labelled group, so Tab reaches every chip and Space or Enter toggles it. The count pill is hidden from assistive technology; a polite status reads \"12 packets\" after each change instead.",
        "Moving the active chips to the front changes their Tab order on purpose, so the active filters come first; focus stays on the chip you pressed.",
      ],
    },
  ],
  whenToUse: ["Up to about eight independent on/off filters with a live result count."],
  whenNotToUse: [
    "Filters with values (a price range, several options per field): use [Filter Chips](/docs/filter-chips).",
    "A single choice among options: use a [Segmented Control](/docs/segmented-control) or [Toggle Group](/docs/toggle-group).",
  ],
};

export default meta;

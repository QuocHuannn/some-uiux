import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "filter-grid",
  title: "Filter Grid",
  description:
    "Filter chips over a card grid that rearranges instead of blinking. Cards that stay glide to their new cells, cards that leave fade where they stood, new ones settle in, and the grid's height eases to fit. Each chip carries its count, one pill slides to the active filter, the arrow keys move between chips, focus never falls out with a card that leaves, and the result is announced once.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "A catalogue, gallery or library filtered by one category at a time",
    "Template pickers and integration directories with type tabs",
    "Any grid where people flick between a few filters and should see what moved",
  ],
  examples: [{ title: "Filter Grid", controls: ["Library", "12 tools 18 tools"], registry: ["filter-grid"] }],
  registry: ["filter-grid"],
  props: [
    {
      rows: [
        { name: "items", type: "T[]", default: "required", description: "Everything the grid can show." },
        { name: "filters", type: "{ id, label, match(item) }[]", default: "required", description: "The chips in order; the first is the default. Each chip shows how many items it keeps." },
        { name: "getKey", type: "(item) => string", default: "required", description: "A stable key per item, so a card that stays is recognised and glides." },
        { name: "renderItem", type: "(item) => ReactNode", default: "required", description: "The inside of a card." },
        { name: "label", type: "string", default: "required", description: "Names the chip group: \"Category\", \"Shelf\"." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (id) => void", description: "The active filter, controlled or not." },
        { name: "minColumnWidth", type: "number", default: "168", description: "The narrowest a column gets, in px. The grid fits as many columns as the width allows; on a phone that is often one or two." },
        { name: "gap", type: "number", default: "12", description: "Space between cards, in px." },
        { name: "empty", type: "ReactNode", default: "\"Nothing here yet\"", description: "Shown in a dashed box when a filter keeps nothing." },
        { name: "announce", type: "boolean", default: "true", description: "Read \"Kitchen: 4 of 12 shown\" politely after a change (never on load)." },
        { name: "itemClassName", type: "string", default: "a bordered card", description: "Classes for every card cell; replaces the default card look." },
      ],
    },
  ],
  handles: [
    "A card that leaves is lifted out of the flow at its last cell for its fade, so the cards that stay glide to their new places at once instead of waiting for it.",
    "Switching back before a fade ends brings the card back from where it is, with no jump or duplicate.",
    "The grid's height eases to the new row count, so the page under it does not jump.",
    "One pill slides between chips on the glide spring and follows them when they wrap to a new line.",
    "Chips are a radio group with one tab stop: arrows, Home and End move and pick; the counts are part of each chip's name.",
    "When the focused card is filtered out, focus moves to the grid itself, so the next Tab continues from there.",
    "Leaving cards are inert and hidden from assistive tech while they fade.",
    "Columns come from the width (auto-fill), so a phone never scrolls sideways.",
  ],
  states: [
    { state: "Card stays", moves: "Glides from its old cell to its new one", timing: "410ms glide" },
    { state: "Card leaves", moves: "Fades and shrinks to 97% where it stood", timing: "120ms, ease out" },
    { state: "Card arrives", moves: "Fades in from 96%, after the leaving ones start", timing: "180ms after 60ms" },
    { state: "Filter picked", moves: "The pill slides to the chip, stretching slightly along its travel", timing: "glide spring" },
    { state: "Rows change", moves: "The grid's height eases to fit", timing: "410ms glide" },
    { state: "Reduced motion", moves: "Cards and the pill change place at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chip-group", title: "Chip Group", note: "Several filters on at once, or chips that toggle instead of switching." },
    { slug: "filter-chips", title: "Filter Chips", note: "Field, operator and value filters for a table or a search." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The chips are radios named with their counts (\"Kitchen, 4\"), and the grid is a list named with the active filter and how many it shows. After a change a polite status line reads the result once. Cards that are fading out are inert and hidden, and if one of them held focus, focus moves to the list.",
      ],
    },
  ],
  whenToUse: ["A grid of cards filtered by one category at a time, where seeing cards move helps people keep track of them."],
  whenNotToUse: [
    "Several filters combined, or filters with operators: use [Filter Chips](/docs/filter-chips) over a table.",
    "Thousands of items: virtualise the list instead; every visible card here is measured on each change.",
  ],
};

export default meta;

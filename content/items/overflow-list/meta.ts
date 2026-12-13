import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "overflow-list",
  title: "Overflow List",
  description: "Avatars, badges or chips that fit the room they have: it shows what fits in one or more lines and folds the rest into a +N button that opens the full list.",
  section: "Components",
  category: "Data display",
  usedFor: ["Reviewers, watchers and members in a table cell", "Tags and topics on a card", "Models, tools or channels an agent uses", "Avatar stacks on photos and tinted headers"],
  examples: [{ title: "Overflow List", controls: ["Width", "Full · 72% · 44%", "Topic lines", "One · Two"], registry: ["overflow-list"] }],
  registry: ["overflow-list"],
  props: [
    {
      rows: [
        { name: "items", type: "T[]", description: "The data." },
        { name: "renderItem", type: "(item, index) => ReactNode", description: "One item: an Avatar, a Badge, a chip." },
        { name: "getLabel", type: "(item) => string", description: "The item's name, for the +N button's name and the default popover row." },
        { name: "getKey", type: "(item) => string", default: "getLabel", description: "Stable key per item." },
        { name: "variant", type: "\"wrap\" | \"stack\"", default: "\"wrap\"", description: "Rows with a gap (badges, chips), or overlapping circles (avatars)." },
        { name: "lines", type: "number", default: "1", description: "\"wrap\": how many rows to fill before folding." },
        { name: "itemSize / overlap / cutout", type: "number", default: "32 / size ÷ 4 / 2", description: "\"stack\": item diameter, how far each slides under the previous, and the gap the cut-out leaves (px)." },
        { name: "max", type: "number", description: "Show at most this many whatever the room." },
        { name: "renderListItem", type: "(item) => ReactNode", description: "A row in the +N popover. Default the item and its label." },
        { name: "label", type: "string", description: "Names the group, e.g. \"Reviewers\"." },
        { name: "overflowSize", type: "\"sm\" | \"md\"", default: "\"md\"", description: "\"wrap\": height of +N, to match sm or md badges." }
      ]
    }
  ],
  handles: [
    "Measures every item once (an inert, invisible copy) and re-fits on every width change of the list.",
    "Fills up to `lines` rows and keeps room for +N on the last one; never folds a single item, since +1 takes the room of the item it hides.",
    "Overlaps avatars with a real cut-out gap (a mask), not a ring in the page colour, so the stack stays clean on photos, gradients and tinted cards.",
    "Names +N with the hidden names (\"Show 5 more: Ana, Ivo and 3 others\") and opens a popover listing them; Escape or a click outside closes it and focus returns.",
    "Shows `max`, or a few items per line, on the server and before the first measure."
  ],
  states: [
    { state: "First render", moves: "A few items, clipped, until it has measured (before paint on the client)", timing: "none" },
    { state: "Width changes", moves: "Items appear or fold into +N, the count updates", timing: "none" },
    { state: "+N opened", moves: "The popover fades in under it", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "The popover appears without the fade", timing: "none" }
  ],
  worksWith: [
    { slug: "avatar", title: "Avatar", note: "Pairs with it: Avatar's own AvatarGroup folds by a fixed count; this one folds by the room it has." },
    { slug: "badge", title: "Badge", note: "Pairs with it: BadgeGroup folds by count; this fits by width and lines." },
    { slug: "popover", title: "Popover", note: "Used by it: the list behind +N." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The list is a named group; each visible item keeps its own name (an Avatar's role=\"img\" name, a Badge's text). +N is a button with aria-haspopup=\"dialog\" and a name that lists the hidden people; its popover is a labelled dialog. The measuring copy is aria-hidden and inert, so it is never read or focused."
      ]
    }
  ],
  whenToUse: ["A list of people or labels in a space whose width you do not control: table cells, cards, headers."],
  whenNotToUse: ["A fixed count is fine: use AvatarGroup in [Avatar](/docs/avatar) or BadgeGroup in [Badge](/docs/badge).", "Every item matters to the task: show them all and let them wrap."]
};

export default meta;

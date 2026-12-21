import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pinned-list",
  title: "Pinned List",
  description:
    "A list where pinning a row lifts it out of the flow and glides it up into a pinned group at the top, where it lands with a small settle while the rows below close the gap. Unpinning glides it back to its place in the original order. The whole list is one Tab stop with arrow keys and P to pin, a cap keeps the pinned group short, and every change is announced politely.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Saved prompts, snippets or templates where a few favourites should come first",
    "Sidebars of chats, channels or documents with a short pinned group",
    "Choosing which metrics or widgets lead a dashboard, with a hard limit",
  ],
  examples: [{ title: "Pinned List", controls: ["Limit", "3 5"], registry: ["pinned-list"] }],
  registry: ["pinned-list"],
  props: [
    {
      rows: [
        { name: "items", type: "PinnedListItem[]", default: "required", description: "Rows in their natural order: `id`, `title`, optional `meta` line and decorative `icon`. Unpinned rows always keep this order." },
        { name: "pinned", type: "string[]", description: "Pinned ids in pin order (controlled). Unknown ids and duplicates are ignored." },
        { name: "defaultPinned", type: "string[]", default: "[]", description: "Pinned ids at first render (uncontrolled)." },
        { name: "onPinnedChange", type: "(ids: string[]) => void", description: "Called with the new pinned ids after each pin or unpin." },
        { name: "maxPinned", type: "number", default: "5", description: "How many rows may be pinned. At the cap, unpinned rows dim and a press explains why nothing happened." },
        { name: "label", type: "string", default: '"Pinnable items"', description: "Accessible name of the list." },
        { name: "emptyText", type: "ReactNode", default: '"Pin a row to keep it here."', description: "Placeholder in the pinned group while it is empty." },
        { name: "renderItem", type: "(item, pinned) => ReactNode", description: "Replaces the default title, meta and icon inside a row. Keep it free of other controls: the row is the button." },
        { name: "announce", type: "boolean", default: "true", description: "Read each pin, unpin and refusal in a polite live region." },
        { name: "className", type: "string", description: "Classes for the root." },
      ],
    },
  ],
  handles: [
    "All rows live in one list, so a row that changes group is moved inside its parent and glides there with the kit's FLIP (useFlip); the rows it passes slide to make room on the same spring.",
    "The landing settle squashes the row to 98.5% and back, never above 100%, so it cannot poke out of a scrolling sidebar's clip.",
    "Focus stays on the row you pinned or unpinned even though it moved in the DOM, and the roving stop falls back to the first row if its row disappears.",
    "Pins keep their pin order; unpinning puts a row back where it sits in `items`, not at the end.",
    "At the cap, unpinned rows are aria-disabled rather than disabled, so they stay focusable and a press says \"Unpin one to pin …\" instead of doing nothing.",
    "Reduced motion: rows jump to their new place and nothing settles; the rail and pin glyph change without transitions.",
  ],
  states: [
    { state: "Pin", moves: "The row glides up into the pinned group, others slide down; the leading rail grows and the pin tilts 45°", timing: "410ms glide; settle 340ms after a short delay" },
    { state: "Unpin", moves: "The row glides back to its natural place; the rail shrinks", timing: "410ms glide" },
    { state: "Empty group", moves: "A dashed placeholder holds the pinned group's place", timing: "glides with the rows" },
    { state: "At the cap", moves: "Unpinned rows dim to 60%; pressing one announces the limit", timing: "180ms" },
    { state: "Reduced motion", moves: "Rows reorder at once, no settle", timing: "0ms" },
  ],
  worksWith: [
    { slug: "conversation-list", title: "Conversation List", note: "A full chat sidebar; use Pinned List for a short pick-your-favourites list." },
    { slug: "sortable", title: "Sortable", note: "When people need an exact order, not just pinned first." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The list is a single Tab stop. Up and Down move between rows, Home and End jump, Enter, Space or P pins and unpins. Each row is a toggle button named \"Pin <title>\" with aria-pressed, so a screen reader hears \"Pin Turn notes into minutes, pressed\" once it is pinned; the name never swaps.",
        "With `announce`, a polite status reads \"Pinned … 2 of 3 pinned\" after each change, and the refusal at the cap.",
      ],
    },
  ],
  whenToUse: ["A short list where a few rows should stay first, chosen by the person using it."],
  whenNotToUse: [
    "Arbitrary reordering: use [Sortable](/docs/sortable).",
    "Rows that already open something on click: give them a separate pin button in a menu, as [Conversation List](/docs/conversation-list) does.",
  ],
};

export default meta;

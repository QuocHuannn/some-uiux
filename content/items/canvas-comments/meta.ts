import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "canvas-comments",
  title: "Canvas Comments",
  description: "Numbered comment pins on a canvas, a mock or an image. Click a pin to open its card beside it, J and K to step through them, and in comment mode a click drops a new pin.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Design review",
    "Screenshot feedback",
    "Whiteboards",
    "Image annotation"
  ],
  examples: [
    {
      title: "Canvas Comments",
      controls: [],
      registry: [
        "canvas-comments"
      ],
    }
  ],
  registry: [
    "canvas-comments"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "The canvas: an image, a mock, a board. It sets the size."
        },
        {
          name: "pins",
          type: "{ id, x, y, author, body, meta?, resolved? }[]",
          description: "x and y run 0 to 1 across and down."
        },
        {
          name: "active, onActiveChange",
          type: "string | null",
          description: "The open pin."
        },
        {
          name: "renderActive",
          type: "(pin) => ReactNode",
          description: "What the open card shows. Default: the first comment."
        },
        {
          name: "adding, onAdd",
          type: "boolean, (x, y) => void",
          description: "Comment mode: a click calls onAdd with where it landed."
        },
        {
          name: "list",
          type: "boolean",
          default: "true",
          description: "The list of pins beside the canvas, under it when narrow."
        }
      ]
    }
  ],
  handles: [
    "Places numbered pins at points on a canvas, a mock or an image, by fraction so they hold at any size.",
    "Opens the selected pin's card beside it and flips it to the other side so it stays inside the canvas.",
    "Steps through pins with J and K, and drops a new pin where the person clicks in comment mode.",
    "Lists the pins beside the canvas, or under it on a phone, and draws resolved pins hollow."
  ],
  states: [
    {
      state: "First render",
      moves: "Pins sit in place; nothing plays",
      timing: "none"
    },
    {
      state: "Hover or select a pin",
      moves: "Its fill deepens, the selected pin turns ink",
      timing: "120ms ease out"
    },
    {
      state: "Reduced motion",
      moves: "Colours swap at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "anchored-comments",
      title: "Anchored Comments",
      note: "The same idea on text."
    },
    {
      slug: "comment",
      title: "Comment",
      note: "The thread inside the open card."
    },
    {
      slug: "ai-whiteboard",
      title: "AI Whiteboard",
      note: "A whole board to comment on."
    }
  ],
  notes: [],
  whenToUse: [
    "Feedback on a design, a screenshot or a board, pinned to the spot it is about.",
    "Design review where people step through every pin in order."
  ],
  whenNotToUse: [
    "Comments on text in a document: use [Anchored Comments](/docs/anchored-comments).",
    "A shared board people draw on: use [AI Whiteboard](/docs/ai-whiteboard)."
  ]
};

export default meta;

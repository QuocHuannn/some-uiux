import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "anchored-comments",
  title: "Anchored Comments",
  description: "Comments pinned to text in a document. The text is highlighted, its card sits in the margin level with it, cards never overlap, and a connector joins the selected one to its text. J and K step through them.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Doc review",
    "Spec feedback",
    "Copy edits",
    "Contract notes"
  ],
  examples: [
    {
      title: "Anchored Comments",
      controls: [],
      registry: [
        "anchored-comments"
      ],
    }
  ],
  registry: [
    "anchored-comments"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "The document. Wrap each commented range in <CommentMark id>."
        },
        {
          name: "notes",
          type: "{ id, author, body, meta? }[]",
          description: "One per mark: who started it and the first comment."
        },
        {
          name: "active, onActiveChange",
          type: "string | null",
          description: "The selected comment."
        },
        {
          name: "renderActive",
          type: "(note) => ReactNode",
          description: "What the selected card shows: the whole thread, a reply box."
        },
        {
          name: "marginWidth",
          type: "number",
          default: "300",
          description: "Width of the margin column."
        },
        {
          name: "narrowAt",
          type: "number",
          default: "720",
          description: "Below this width the cards go under the text."
        }
      ]
    }
  ],
  handles: [
    "Highlights each commented range and keeps its card level with it in the margin, pushing cards apart so they never overlap.",
    "Brings the selected card level with its text and draws a connector from the text to it.",
    "Steps through comments with J and K, scrolls the text into view, and lets go with Esc.",
    "Below 720px moves the cards under the text, numbered, with the same numbers on the highlights."
  ],
  states: [
    {
      state: "First render",
      moves: "Cards sit level with their text; nothing plays",
      timing: "none"
    },
    {
      state: "Select a comment",
      moves: "Its card moves level with the text, the others make room",
      timing: "180ms ease out"
    },
    {
      state: "Hover a highlight",
      moves: "The tint deepens",
      timing: "120ms ease out"
    },
    {
      state: "Reduced motion",
      moves: "Cards jump to place",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "comment",
      title: "Comment",
      note: "Show the whole thread in the selected card."
    },
    {
      slug: "canvas-comments",
      title: "Canvas Comments",
      note: "The same idea on a canvas or an image."
    },
    {
      slug: "diff",
      title: "Diff",
      note: "Suggested edits in the text itself."
    }
  ],
  notes: [],
  whenToUse: [
    "Reviewing a document, a spec or copy with comments tied to the exact words they are about.",
    "Any long text where the reader needs to see which comment belongs to which sentence."
  ],
  whenNotToUse: [
    "Comments on an image, a mock or a board: use [Canvas Comments](/docs/canvas-comments).",
    "One thread with no text to point at: use [Comment](/docs/comment)."
  ]
};

export default meta;

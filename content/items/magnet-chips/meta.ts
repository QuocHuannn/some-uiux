import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "magnet-chips",
  title: "Magnet Chips",
  description: "Prompt suggestions that answer the pointer. Chips lean toward it; a picked one flies into the input and types itself in while its neighbours are nudged away, nearest first. Any key finishes the typing at once, and Enter sends.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Starting points above a chat input",
    "An assistant's empty state",
    "Quick rewrites of a draft"
  ],
  examples: [
    {
      title: "Magnet Chips",
      controls: [
        "Lean toward the pointer",
        "Clear"
      ],
      registry: [
        "magnet-chips"
      ],
    }
  ],
  registry: [
    "magnet-chips"
  ],
  props: [
    {
      rows: [
        {
          name: "suggestionsrequired",
          type: "MagnetSuggestion[]",
          default: "required",
          description: "id, label, and optionally prompt (what goes into the input, the label by default) and an icon."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string",
          default: "\"\"",
          description: "The input's text, controlled or not. While a prompt types in, onValueChange gets each step."
        },
        {
          name: "onPick",
          type: "(s) => void",
          description: "A chip was picked, called at once before the flight and the typing."
        },
        {
          name: "onSubmit",
          type: "(text) => void",
          description: "Enter without Shift, or the send button."
        },
        {
          name: "placeholder / label",
          type: "string",
          default: "\"Ask anything\" / \"Message\"",
          description: "The input's placeholder and its name for assistive tech."
        },
        {
          name: "magnet",
          type: "boolean",
          default: "true",
          description: "Chips lean toward a mouse or pen pointer. Never on touch."
        },
        {
          name: "Motion",
          type: "-",
          description: "A lean of up to 6px on SPRING.glide; the pick kicks the others away in order of distance (14 to 55ms a step, 240ms in all); the copy flies in MOTION.travel, ease in-out; typing takes 420ms at most; chips press to 0.94. Reduced motion: no lean, push or flight; the prompt is in the input at once."
        }
      ]
    }
  ],
  handles: [
    "Leans the chips near a mouse or pen pointer a few px toward it, each on its own spring, and never on touch.",
    "Tells you a pick at once through onPick and moves focus to the input before anything moves.",
    "Kicks the other chips away from the pick along their bearing, nearest first, and lets them settle back.",
    "Flies a copy of the chip into the input and types the prompt in, 420ms at most however long it is.",
    "Finishes the typing at once on a key, a click in the input or Enter, so the text is never held back.",
    "Sends with Enter (Shift and Enter for a new line) or the send button, which stays disabled while the input is empty."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing",
      timing: "none"
    },
    {
      state: "Pointer near",
      moves: "The near chips lean toward it",
      timing: "none fixed: a spring (glide) that settles"
    },
    {
      state: "Chip pressed",
      moves: "It dips to 0.94",
      timing: "120ms, ease out"
    },
    {
      state: "Chip picked",
      moves: "The others are kicked away nearest first and the copy flies into the input",
      timing: "420ms, ease in-out"
    },
    {
      state: "Reduced motion",
      moves: "No lean, push or flight; the prompt is in the input at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "chat-composer",
      title: "Chat Composer",
      note: "The full input with attachments and menus, when the suggestions sit above it."
    },
    {
      slug: "ghost-text",
      title: "Ghost Text",
      note: "Completions inline while the person types."
    }
  ],
  notes: [],
  whenToUse: [
    "Prompt suggestions above a chat input, where picking one should feel like it lands in the box.",
    "Empty states of an assistant that offer three to six starting points."
  ],
  whenNotToUse: [
    "A full input with attachments, model and mode menus: use [Chat Composer](/docs/chat-composer).",
    "Inline completions while typing: use [Ghost Text](/docs/ghost-text)."
  ]
};

export default meta;

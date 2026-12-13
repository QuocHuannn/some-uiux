import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "message-actions",
  title: "Message Actions",
  description: "The quiet action bar under an assistant message: Copy, thumbs up and down with a short reason picker, Regenerate with a version switcher, and an overflow menu with Read aloud and your own actions.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Copy a reply",
    "Regenerate a reply",
    "Rate a response",
    "Switch reply versions",
    "Read a reply aloud"
  ],
  examples: [
    {
      title: "Message Actions",
      controls: [],
      registry: [
        "message-actions"
      ],
    }
  ],
  registry: [
    "message-actions"
  ],
  props: [
    {
      rows: [
        {
          name: "text",
          type: "string",
          description: "The message, for Copy and Read aloud."
        },
        {
          name: "onCopy",
          type: "() => void",
          description: "After the text is copied. The icon turns into a check for a moment."
        },
        {
          name: "onRegenerate / regenerating",
          type: "() => void | Promise / boolean",
          description: "Shows Regenerate. The icon spins while the promise is pending, or while regenerating is true."
        },
        {
          name: "version / versions / onVersionChange",
          type: "number / number / (v) => void",
          default: "1 / 1",
          description: "From two versions on, a ‹ 2/3 › switcher appears next to Regenerate."
        },
        {
          name: "feedback / onFeedback",
          type: "Feedback / (value, reason?) => void",
          description: "Thumbs up or down (click again to clear). Down opens a small picker; Send passes { reasons, note }."
        },
        {
          name: "reasons",
          type: "string[]",
          default: "5 defaults",
          description: "Chips in the picker."
        },
        {
          name: "readAloud / onReadAloud",
          type: "boolean / (playing) => void",
          default: "true",
          description: "Read aloud in the overflow menu, with the browser's speech where there is one. While reading, a Stop button with a small equalizer shows."
        },
        {
          name: "more / onMore",
          type: "MenuItem[] / (item) => void",
          description: "Your own actions in the overflow menu."
        }
      ]
    }
  ],
  handles: [
    "Copies the text prop to the clipboard, turns the icon into a check for about a second and a half, and calls onCopy.",
    "Shows Regenerate when you pass onRegenerate, spins until a returned promise settles, or follows the regenerating prop.",
    "Adds a version switcher such as 2/3 once versions is above one, and calls onVersionChange as you step through.",
    "Toggles thumbs up and down with aria-pressed, and a thumbs down opens a reason picker of chips and a short note before it sends.",
    "Puts Read aloud in the overflow menu using browser speech, with a live equalizer while it plays, and appends your own items from more.",
    "Acts as one toolbar: one tab stop, with arrow keys moving between buttons, and a polite live region announces each result."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The bar paints as it is",
      timing: "none"
    },
    {
      state: "Copy",
      moves: "The icon swaps to a check, then back",
      timing: "none"
    },
    {
      state: "Thumb pressed",
      moves: "The icon pops up and settles",
      timing: "280ms, ease out"
    },
    {
      state: "Reason picker opens",
      moves: "It slides in from slightly above",
      timing: "180ms, ease out"
    },
    {
      state: "Regenerating",
      moves: "The icon spins until it settles",
      timing: "none"
    },
    {
      state: "Reading aloud",
      moves: "Three equalizer bars move",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Pop, spin and equalizer stay still",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "menu",
      title: "Menu",
      note: "Installed with it. The overflow menu with Read aloud is a Menu."
    },
    {
      slug: "toggle-group",
      title: "Toggle group",
      note: "Installed with it. The reason chips in the thumbs-down picker are its Toggles."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Installed with it. Names each icon button."
    },
    {
      slug: "ai-answer",
      title: "AI answer",
      note: "Pairs with it: place the bar under a streamed answer once it is done."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- A toolbar with one tab stop: Left and Right Arrow move between buttons, Home and End jump to the ends.",
        "- Every button has a name and a tooltip; thumbs are toggle buttons (aria-pressed).",
        "- Copied, thanks and reading states are announced in a polite live region.",
        "- With reduced motion the pop, spin and equalizer are still."
      ]
    }
  ],
  whenToUse: [
    "Copy, rate, regenerate and read aloud under each assistant message.",
    "Collecting why an answer was bad, in two clicks, without leaving the chat."
  ],
  whenNotToUse: [
    "The input where people write: use [Chat Composer](/docs/chat-composer).",
    "Whole-page actions in a header: use [Page Header](/docs/page-header)."
  ]
};

export default meta;

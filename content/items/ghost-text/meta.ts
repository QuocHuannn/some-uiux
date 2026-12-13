import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ghost-text",
  title: "Ghost Text",
  description: "Inline AI completion in a text field or textarea. The suggestion shows as faint text after the caret, lined up with the real text across lines. Tab accepts it, Ctrl/Cmd + Right Arrow takes one word, Esc dismisses it, and typing the same characters consumes it.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Inline AI completion",
    "Autocomplete a prompt",
    "Suggest the next words",
    "Code-like completion",
    "Tab to accept"
  ],
  examples: [
    {
      title: "Ghost Text",
      controls: [],
      registry: [
        "ghost-text"
      ],
    }
  ],
  registry: [
    "ghost-text"
  ],
  props: [
    {
      rows: [
        {
          name: "value / onChange",
          type: "string / (value) => void",
          description: "The field's text. Ghost Text is controlled."
        },
        {
          name: "suggestion",
          type: "string | null",
          description: "The completion for the text as it is now. Typing the same characters consumes it; typing anything else hides it until the next one."
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description: "A suggestion is on its way: a faint shimmer after the caret, and aria-busy on the field."
        },
        {
          name: "onAccept",
          type: "(text, kind: \"all\" | \"word\") => void",
          description: "Called with what was accepted: the rest (Tab) or the next word (Ctrl/Cmd + Right Arrow)."
        },
        {
          name: "onDismiss",
          type: "() => void",
          description: "Esc hid the suggestion. It stays hidden until a new suggestion arrives."
        },
        {
          name: "multiline",
          type: "boolean",
          default: "false",
          description: "A textarea. The ghost wraps with the text, line for line."
        },
        {
          name: "rows",
          type: "number",
          default: "3",
          description: "Textarea rows."
        },
        {
          name: "variant",
          type: "\"default\" | \"mono\"",
          default: "\"default\"",
          description: "Mono is for code: monospace, tab size 2, no spellcheck."
        },
        {
          name: "showHint",
          type: "boolean",
          default: "true",
          description: "A small Tab key at the end of the field while a suggestion shows."
        },
        {
          name: "placeholder, disabled, id, name, autoFocus, aria-*",
          type: "-",
          description: "Passed to the input or textarea. aria-describedby is merged with the built-in hint."
        },
        {
          name: "fieldClassName / className",
          type: "string",
          description: "On the input or textarea / on the wrapper."
        }
      ]
    }
  ],
  handles: [
    "Shows the suggestion prop in faint text right after the caret, lined up with the real text by a mirror layer.",
    "Accepts the whole rest with Tab and one word at a time with Ctrl or Cmd plus Right Arrow when the caret is at the end, and reports the text through onAccept.",
    "Hides the suggestion with Escape and calls onDismiss until the next one arrives.",
    "Consumes the ghost as you type the same characters, and drops it when you type anything else or delete past where it began.",
    "Shows a faint shimmer after the caret while loading is true, and a Tab key hint at the field end while a suggestion is visible and focused.",
    "Works on an input or, with multiline and rows, a textarea, and variant=\"mono\" gives code-like text with tab size 2."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "A suggestion arrives",
      moves: "The ghost text fades in",
      timing: "180ms, ease out"
    },
    {
      state: "Tab key hint",
      moves: "The hint fades in and out with focus",
      timing: "180ms, ease out"
    },
    {
      state: "Loading",
      moves: "A shimmer sweeps after the caret",
      timing: "none"
    },
    {
      state: "Accept or dismiss",
      moves: "The ghost goes at once",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "No fade and no sweep",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "kbd",
      title: "Kbd",
      note: "Installed with it. Draws the Tab key hint at the end of the field."
    },
    {
      slug: "input",
      title: "Input",
      note: "Installed with it. Supplies the field styling the ghost layer mirrors."
    },
    {
      slug: "chat-composer",
      title: "Chat composer",
      note: "Pairs with it: complete a prompt inline before it is sent."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The suggestion lives in a mirror layer marked aria-hidden. Screen readers get it through aria-describedby: “Suggestion: … Press Tab to accept”.",
        "- A polite live region says once that a suggestion is available. It doesn't repeat on every keystroke.",
        "- Tab, Ctrl/Cmd + Right Arrow and Esc are only captured while a suggestion is visible. Otherwise Tab moves focus as usual.",
        "- The field never loses focus, and the ghost only shows with the caret at the end of the text.",
        "- With reduced motion, the shimmer and the fade-in are off."
      ]
    }
  ],
  whenToUse: [
    "Inline AI completion in a prompt box, a reply field or a code-like textarea.",
    "Suggestions the user takes with Tab, one word at a time, or ignores by typing on."
  ],
  whenNotToUse: [
    "A full chat input with attachments and a send button: use [Chat Composer](/docs/chat-composer).",
    "Picking from a list of known values: use [Combobox](/docs/combobox)."
  ]
};

export default meta;

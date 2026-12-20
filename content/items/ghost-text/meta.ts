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
    },
    {
      title: "Follow-up prompts",
      controls: ["Rail", "Send fails"],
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
          name: "hintPlacement",
          type: "\"end\" | \"inline\"",
          default: "\"end\"",
          description: "inline puts the Tab key right after the ghost text, also while unfocused, and a click on it accepts the whole suggestion."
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
    },
    {
      title: "Follow-up prompts",
      rows: [
        {
          name: "suggestions",
          type: "(string | { text, label? })[]",
          description: "Follow-up prompts in order. With nothing typed the active one shows in full; typing the start of any of them narrows to it (case does not matter). Labels become pills on the rail."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string",
          default: "\"\"",
          description: "Controlled or uncontrolled text."
        },
        {
          name: "onSubmit",
          type: "(value: string) => void",
          description: "Enter or the send button, with the trimmed text. Clear the value here when controlled."
        },
        {
          name: "onAccept",
          type: "(text, kind: \"all\" | \"word\") => void",
          description: "A suggestion was taken: the rest (Tab, the inline key or the rail) or one word."
        },
        {
          name: "showTabChip / showCycleControls",
          type: "boolean",
          default: "true / true",
          description: "The clickable Tab key after the ghost / the rail with pills, a counter and previous and next."
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description: "Sending: the send button spins and ignores presses, the suggestion hides, the field keeps focus."
        },
        {
          name: "error / onRetry",
          type: "string / () => void",
          description: "An alert under the composer, with Retry when the handler is set."
        },
        {
          name: "placeholder, disabled, aria-label, id, name, ref",
          type: "-",
          default: "\"Ask a follow-up…\", false, \"Follow-up prompt\"",
          description: "Passed to the field."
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
    "Works on an input or, with multiline and rows, a textarea, and variant=\"mono\" gives code-like text with tab size 2.",
    "Ships GhostPrompt (ghost-prompt.tsx): a chat composer that proposes the next prompt as ghost text, with a clickable Tab key at its tail, Up and Down (with nothing typed) or rail pills to cycle through several suggestions, a counter, send, loading and an error with Retry."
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
      state: "Prompt: cycle",
      moves: "The next suggestion fades in after the caret, its pill lights and the counter steps",
      timing: "180ms, ease out"
    },
    {
      state: "Prompt: sending",
      moves: "The send button spins; the suggestion hides until the send ends",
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
        "- With reduced motion, the shimmer and the fade-in are off.",
        "- GhostPrompt: the inline Tab key is skipped by Tab (the Tab key itself accepts); the rail's pills are toggle buttons with the full prompt as their title, previous and next are named buttons, and each cycle is announced as “Suggestion 2 of 4: …”. Send and Retry hand focus back to the field."
      ]
    }
  ],
  whenToUse: [
    "Inline AI completion in a prompt box, a reply field or a code-like textarea.",
    "Suggestions the user takes with Tab, one word at a time, or ignores by typing on.",
    "Proposing the next question after an answer, with a few alternatives to cycle through: GhostPrompt."
  ],
  whenNotToUse: [
    "A full chat input with attachments and a send button: use [Chat Composer](/docs/chat-composer).",
    "Picking from a list of known values: use [Combobox](/docs/combobox)."
  ]
};

export default meta;

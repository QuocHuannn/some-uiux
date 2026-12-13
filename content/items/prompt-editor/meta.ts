import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "prompt-editor",
  title: "Prompt Editor",
  description: "A prompt field that knows what a prompt is made of. {{Variables}} are chips with autocomplete, a suggestion waits as ghost text for Tab, and a token count says how much of the context window is left.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "System prompts",
    "Prompt templates",
    "Agent instructions",
    "Eval cases",
    "Read-only prompt history"
  ],
  examples: [
    {
      title: "Prompt Editor",
      controls: [
        "Context limit",
        "8,000 80",
        "Read only"
      ],
      registry: [
        "prompt-editor"
      ],
    },
    {
      title: "Read only",
      controls: [],
      registry: [
        "prompt-editor"
      ],
    }
  ],
  registry: [
    "prompt-editor"
  ],
  props: [
    {
      rows: [
        {
          name: "value / defaultValue / onChange",
          type: "string / (markdown, details) => void",
          description: "The prompt as markdown, controlled or uncontrolled. details has text, sanitized html, a token estimate and the variables used."
        },
        {
          name: "variables",
          type: "string[]",
          default: "[]",
          description: "The names you define. {{ lists them; a name outside the list gets an amber chip and a title."
        },
        {
          name: "contextLimit",
          type: "number",
          description: "Tokens the model accepts. The counter shows what is left, amber from 80% and red past the limit."
        },
        {
          name: "suggestion / loading",
          type: "string | null / boolean",
          description: "A continuation shown as ghost text at the end of the prompt. It shrinks as you type the same characters and goes when you type something else."
        },
        {
          name: "onAccept / onDismiss",
          type: "(text, kind) => void / () => void",
          description: "Tab takes all of the ghost, Ctrl or Cmd and Right takes a word, Escape drops it."
        },
        {
          name: "readOnly",
          type: "boolean",
          default: "false",
          description: "No editing, no suggestions. Chips, counter and selection still work."
        },
        {
          name: "placeholder / minHeight / maxHeight / footer",
          type: "-",
          default: "\"8rem\" / \"24rem\" / true",
          description: "The empty text, the height of the writing area (it scrolls past the max) and the counter strip."
        },
        {
          name: "Tokens",
          type: "~4 characters each",
          description: "An estimate for English text, shown with a ~. Swap in your tokenizer by showing your own count beside it."
        },
        {
          name: "Sanitizing",
          type: "DOMPurify",
          description: "Pasted HTML and the html in onChange keep only prose, lists, code, links (http, https, mailto) and the chip. No images, styles, iframes or event handlers; with no DOM it returns escaped text."
        },
        {
          name: "a11y",
          type: "textbox, listbox",
          description: "The editor is a multiline textbox with your label. The variable list is a listbox driven with aria-activedescendant. Suggestions and the token limit are announced in a status region."
        }
      ]
    }
  ],
  handles: [
    "Turns {{name}} into a chip you move across with the arrow keys and delete in one Backspace, and marks a name you did not define.",
    "Opens a list of your variables when you type {{, filters as you type, and picks with Enter or Tab, or a click.",
    "Shows a suggestion as ghost text at the end of the prompt, and takes it all with Tab or one word with Ctrl or Cmd and Right.",
    "Counts tokens as you write and says how many are left of the context limit, amber from 80% and red past it.",
    "Reads and writes markdown, and cleans anything pasted so no script, handler or javascript: link gets in.",
    "Switches to read-only for a prompt you only show, keeping chips, counter and copy."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The prompt paints as it is",
      timing: "none"
    },
    {
      state: "Type {{",
      moves: "The variable list fades in under the caret",
      timing: "120ms, ease out"
    },
    {
      state: "Pick or Escape",
      moves: "The list fades out",
      timing: "about 80ms, ease out"
    },
    {
      state: "Ghost text",
      moves: "Appears and goes with the text, no motion",
      timing: "none"
    },
    {
      state: "Counter near the limit",
      moves: "The colour changes",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The list appears and goes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "ghost-text",
      title: "Ghost text",
      note: "Installed with it. The same Tab, word and Escape keys, in a field instead of a textarea."
    },
    {
      slug: "prompt-templates",
      title: "Prompt templates",
      note: "Pairs with it: save what you wrote here as a template."
    },
    {
      slug: "chat-composer",
      title: "Chat composer",
      note: "Send the finished prompt from here."
    }
  ],
  notes: [],
  whenToUse: [
    "Writing a system prompt or an agent's instructions with variables, and seeing how much context it takes."
  ],
  whenNotToUse: [
    "A short message to send: use the composer: use [Chat Composer](/docs/chat-composer).",
    "Saved prompts with blanks to fill in, not to edit: use [Prompt Templates](/docs/prompt-templates)."
  ]
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "prompt-templates",
  title: "Prompt Templates",
  description: "Saved prompts you fill in place. Pick one from a searchable list and it reads as a sentence with its variables as fields inside the text; Tab moves between them. A count says what's left, the assembled prompt updates as you type, with a token estimate, Copy and Use prompt.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Prompt Templates",
      controls: [],
      registry: [
        "prompt-templates"
      ],
    },
    {
      title: "Ready to use",
      controls: [],
      registry: [
        "prompt-templates"
      ],
    }
  ],
  registry: [
    "prompt-templates"
  ],
  props: [
    {
      rows: [
        {
          name: "templates",
          type: "{ id, title, body, tag?, description? }[]",
          description: "Body syntax: {name} required, {name?} optional (dropped when empty), {name:a|b|c} one of a list, {name?:a|b}. {{ and }} are literal braces. Underscores and dashes in names read as spaces in the field."
        },
        {
          name: "selected / defaultSelected / onSelectedChange",
          type: "string / string / (id) => void",
          default: "the first",
          description: "Which template is open."
        },
        {
          name: "values / defaultValues / onValuesChange",
          type: "Record<id, Record<name, string>>",
          default: "{}",
          description: "What's typed, per template, so switching templates keeps each one's fields."
        },
        {
          name: "onUse / useLabel",
          type: "(text, values, template) => void / ReactNode",
          default: "- / \"Use prompt\"",
          description: "Use prompt: enabled once every required field is filled; before that, its tooltip says what's missing and a click moves focus to the first empty field. Ctrl or Cmd + Enter in a field does the same."
        },
        {
          name: "onCopy",
          type: "(text) => void",
          description: "Called after Copy puts the assembled prompt on the clipboard."
        },
        {
          name: "estimateTokens",
          type: "(text) => number",
          default: "about 4 chars a token",
          description: "Plug in your tokenizer; the count is shown with a ~."
        },
        {
          name: "emptyText",
          type: "ReactNode",
          default: "\"No templates match.\"",
          description: "Shown when the search finds nothing."
        },
        {
          name: "a11y",
          type: "labelled fields, list keys",
          description: "Each field is labelled with its variable name (and optional). Up and Down move through the list. The count is announced politely. One-of fields and, under about 670px wide, the template list open our Menu as a listbox: arrows, typeahead, Enter, and Tab moves on to the next field. Optional one-of fields offer None. Punctuation after a field stays on its line."
        },
        {
          name: "frame",
          type: "boolean",
          default: "true",
          description: "The card's border and radius. false renders flush, for a panel that has its own, like the composer panel above."
        },
        {
          name: "headingLevel",
          type: "2 | 3 | 4 | 5 | 6",
          default: "3",
          description: "Level of the open template's title heading, so it fits your page's outline (the example above uses 2, right under the page title)."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A library of saved prompts people reuse: pick one, fill in the blanks inside the sentence, send it.",
    "Teams sharing tested prompts, where a few variables (product, version, audience) change each time.",
    "Feeding a chat composer: Use prompt hands it the filled text once every required field is in."
  ],
  whenNotToUse: [
    "Writing a free-form prompt from scratch: use [Chat Composer](/docs/chat-composer).",
    "Suggesting the rest of a sentence as people type: use [Ghost Text](/docs/ghost-text)."
  ]
};

export default meta;

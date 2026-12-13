import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "textarea",
  title: "Textarea",
  description: "A multi-line field in the look of Input. It can grow with its text up to a row limit, and count characters or words against a soft or hard limit, read out only when you near it.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Prompt text",
    "System instruction",
    "Feedback comment",
    "Ticket description"
  ],
  examples: [
    {
      title: "Textarea",
      controls: [],
      registry: [
        "textarea"
      ],
    }
  ],
  registry: [
    "textarea"
  ],
  props: [
    {
      rows: [
        {
          name: "autosize",
          type: "boolean",
          default: "false",
          description: "Grow with the text from minRows up to maxRows, then scroll. Re-measures when the width changes."
        },
        {
          name: "minRows / maxRows",
          type: "number",
          default: "3 / 10",
          description: "Rows when empty, and the most rows before it scrolls (with autosize)."
        },
        {
          name: "count",
          type: "\"characters\" | \"words\"",
          description: "Show a counter under the field. Implied by limit and maxLength."
        },
        {
          name: "limit",
          type: "number",
          description: "A soft limit. Typing is allowed; passing it turns the counter red and sets aria-invalid."
        },
        {
          name: "maxLength",
          type: "number",
          description: "A hard limit in characters, enforced by the browser."
        },
        {
          name: "remaining",
          type: "boolean",
          default: "false",
          description: "Show \"380 left\" (or \"20 over\") instead of \"120 / 500\"."
        },
        {
          name: "resize",
          type: "\"none\" | \"vertical\"",
          default: "vertical (none with autosize)",
          description: "Whether the corner can be dragged."
        },
        {
          name: "invalid",
          type: "boolean",
          default: "false",
          description: "Red ring. Set automatically when over a soft limit."
        },
        {
          name: "a11y",
          type: "status",
          description: "The counter is part of the field's description. A polite status speaks only when you near (80%), reach or pass the limit, not on every key."
        }
      ]
    }
  ],
  handles: [
    "Grows with its text from minRows up to maxRows, then scrolls, by measuring scrollHeight again on every change and when the field's width changes.",
    "Counts characters or words with count, using code points for characters so an emoji counts once.",
    "Treats limit as a soft limit that turns the counter red and sets aria-invalid when passed, and maxLength as a hard limit that stops input.",
    "Shows 120 / 500 by default, or 380 left and 20 over with the remaining prop.",
    "Describes the counter to the field and speaks only when the state changes to near (from 80%), at or over the limit, not on every key.",
    "Sets resize to vertical for a fixed box and none for an auto-growing one unless you override it with the resize prop."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. Autosize measures before paint and sets the height",
      timing: "none"
    },
    {
      state: "Typing with autosize",
      moves: "The height follows the text line by line, up to maxRows",
      timing: "none, at once"
    },
    {
      state: "Focus",
      moves: "The hairline becomes a ring with a soft halo",
      timing: "180ms, ease out"
    },
    {
      state: "Counter at the limit",
      moves: "The counter text turns red",
      timing: "180ms, ease out"
    },
    {
      state: "Counter near the limit",
      moves: "A status message is announced; the visible text stays muted",
      timing: "none"
    },
    {
      state: "Disabled",
      moves: "The field dims and the cursor changes",
      timing: "none, at once"
    }
  ],
  worksWith: [
    {
      slug: "input",
      title: "Input",
      note: "Pairs with it: Input re-exports this field as Textarea with autoGrow mapped to autosize."
    },
    {
      slug: "chat-composer",
      title: "Chat composer",
      note: "Shares its useAutosize hook, so the composer and this field grow the same way."
    }
  ],
  notes: [],
  whenToUse: [
    "A message, a note or a prompt of more than one line, optionally with a character or word limit.",
    "A field that should grow with what people write instead of scrolling a small box."
  ],
  whenNotToUse: [
    "A single line of text: use [Input](/docs/input).",
    "A chat box with send, attachments and shortcuts: use [Chat Composer](/docs/chat-composer)."
  ]
};

export default meta;

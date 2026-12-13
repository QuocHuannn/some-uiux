import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tag",
  title: "Tag",
  description: "Quiet chips for filters, labels and context. Groups can be selectable and removable, with arrow-key focus and Delete to remove.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Active filters",
    "Ticket labels",
    "Prompt categories",
    "Recipient chips"
  ],
  examples: [
    {
      title: "Tag",
      controls: [],
      registry: [
        "tag"
      ],
    }
  ],
  registry: [
    "tag"
  ],
  props: [
    {
      rows: [
        {
          name: "tone",
          type: "\"neutral\" | \"accent\" | \"info\" | \"success\" | \"warning\" | \"danger\"",
          default: "\"neutral\"",
          description: "Tints the ring, the dot and a whisper of fill. Text stays neutral."
        },
        {
          name: "dot / icon / avatar",
          type: "boolean / ReactNode / ReactNode",
          description: "Leading mark: a tone dot, a 12–14px glyph, or a tiny round avatar or logo."
        },
        {
          name: "count",
          type: "number",
          description: "Muted number after the label."
        },
        {
          name: "onRemove",
          type: "() => void",
          description: "Shows an × button."
        },
        {
          name: "removeLabel",
          type: "string",
          default: "\"Remove <label>\"",
          description: "Accessible name of the × button."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "24 or 28px high."
        },
        {
          name: "TagGroup.items",
          type: "TagItem[]",
          description: "{ id, label, textValue?, tone?, dot?, icon?, avatar?, count?, disabled?, removable? }"
        },
        {
          name: "TagGroup.aria-label",
          type: "string",
          description: "Required name for the list."
        },
        {
          name: "TagGroup.selectionMode",
          type: "\"none\" | \"single\" | \"multiple\"",
          default: "\"none\"",
          description: "none: role=\"list\"; single / multiple: role=\"listbox\" with options and aria-selected. One tab stop; ← → Home End move."
        },
        {
          name: "TagGroup.value / defaultValue / onValueChange",
          type: "string[]",
          default: "[]",
          description: "Selected ids, controlled or not. Single mode toggles off when the selected tag is picked again."
        },
        {
          name: "TagGroup.onRemove",
          type: "(ids: string[]) => void",
          description: "Makes tags removable (× with the mouse, Backspace or Delete from the keyboard). Focus moves to the next tag."
        },
        {
          name: "TagGroup.max",
          type: "number",
          description: "Show this many, then a \"+N more\" button. Never \"+1 more\"."
        }
      ]
    }
  ],
  handles: [
    "Draws a quiet chip with an optional `dot`, `icon`, `avatar` and a muted `count` after the label.",
    "Comes in six tones and two sizes, sm and md, and takes `selected` and `disabled` looks.",
    "Shows a remove button with `onRemove`, named \"Remove <label>\" unless `removeLabel` says otherwise.",
    "Groups tags in TagGroup with roving focus: left and right arrows, Home and End move between tags.",
    "Selects in TagGroup with `selectionMode` single or multiple as a listbox, where Space or Enter toggles a tag.",
    "Removes the focused tag on Backspace or Delete, moves focus to the next one, and shows at most `max` tags with a \"+N more\" button."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Select or deselect",
      moves: "Background, ring and text colour change",
      timing: "180ms, ease out"
    },
    {
      state: "Hover on the remove button",
      moves: "The button background deepens",
      timing: "120ms, ease out"
    },
    {
      state: "Tag removed",
      moves: "The tag leaves at once and focus moves on",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "avatar",
      title: "Avatar",
      note: "Pairs with it: put a tiny avatar before the label for an owner filter."
    },
    {
      slug: "badge",
      title: "Badge",
      note: "Pairs with it: use Badge for a fixed status and Tag for a chosen value."
    },
    {
      slug: "data-table",
      title: "Data table",
      note: "Pairs with it: show the active filters of a table as removable tags above it."
    }
  ],
  notes: [],
  whenToUse: [
    "Quiet chips the user selects or removes, such as filters or labels on an item."
  ],
  whenNotToUse: [
    "A read-only status: use [Badge](/docs/badge)."
  ]
};

export default meta;

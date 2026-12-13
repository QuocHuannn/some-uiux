import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "select",
  title: "Select",
  description: "Pick from a list: the native select for simple forms, or Combobox for avatars, status dots, search and tags - all in the same field look and sizes.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Pick a model",
    "Choose a region",
    "Set a timezone",
    "Filter by status"
  ],
  examples: [
    {
      title: "Select",
      controls: [],
      registry: [
        "select"
      ],
    }
  ],
  registry: [
    "select"
  ],
  props: [
    {
      rows: [
        {
          name: "Select · options",
          type: "(string | { value, label, disabled? })[]",
          description: "A native <select> in the field look. Everything a native select takes (value, onChange, name, required…) passes through."
        },
        {
          name: "Select · size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "28, 32 or 36px; taller on touch screens. Same scale as Input, Combobox and Button."
        },
        {
          name: "Select · icon",
          type: "ReactNode",
          description: "Glyph inside the field, on the left."
        },
        {
          name: "Select · placeholder",
          type: "string",
          description: "Muted first option that cannot be picked again; pair with value=\"\" (or defaultValue=\"\")."
        },
        {
          name: "Select · invalid",
          type: "boolean",
          default: "false",
          description: "Red ring and aria-invalid. Inside a Field with an error this is set for you."
        },
        {
          name: "Combobox",
          type: "see Combobox",
          description: "Use it when options need search, avatars, status dots, descriptions, groups or multiple choice (summary or tags)."
        },
        {
          name: "Combobox · presentation",
          type: "\"popover\" | \"dialog\" | \"auto\"",
          default: "\"popover\"",
          description: "Dialog: a modal with a search field, the same rows, and (multiple) Clear / Cancel / Done (N); changes apply on Done. A bottom sheet below 640px. Auto: dialog below 640px or on touch."
        },
        {
          name: "Combobox · dialogTitle / dialogDescription",
          type: "ReactNode",
          default: "aria-label / label",
          description: "Heading and description of the dialog."
        }
      ]
    }
  ],
  handles: [
    "Renders a native select, so the keyboard, the mobile picker, autofill and form submission are the browser's own.",
    "Takes options as plain strings or as value, label and disabled objects.",
    "Shows a placeholder as an empty, hidden and disabled first option, and draws the text muted while that option is chosen.",
    "Sits in sm, md and lg sizes with the same height, padding and radius as Input, with room on the right for the chevron.",
    "Draws a leading icon that ignores the pointer and shifts the text to clear it.",
    "Marks the field with aria-invalid and the red ring through invalid, and sits inside an InputGroup beside an Input or Button."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The field paints as it is",
      timing: "none"
    },
    {
      state: "Focus",
      moves: "The hairline becomes a ring with a soft halo",
      timing: "180ms, ease out"
    },
    {
      state: "Open",
      moves: "The browser draws its own list; nothing here animates",
      timing: "none"
    },
    {
      state: "Invalid",
      moves: "The ring turns red",
      timing: "180ms, ease out"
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
      note: "Installed with it. Select takes its field look from Input and joins it in an InputGroup."
    },
    {
      slug: "combobox",
      title: "Combobox",
      note: "Pairs with it: switch to Combobox when options need search, avatars or multiple choice."
    }
  ],
  notes: [],
  whenToUse: [
    "A short list of plain options where the native control is enough."
  ],
  whenNotToUse: [
    "Long lists, search, icons or several values: use [Combobox](/docs/combobox).",
    "Two to five visible options: use [Radio Group](/docs/radio-group)."
  ]
};

export default meta;

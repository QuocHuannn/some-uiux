import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "input",
  title: "Input",
  description: "Text fields with one look: a hairline at rest, a soft halo on focus, red when something is wrong. Sizes, prefix and suffix, shortcuts, password reveal, groups, and Field for label, hint and error.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "API key field",
    "Search box",
    "Model name",
    "Webhook URL",
    "Password entry"
  ],
  examples: [
    {
      title: "Input",
      controls: [],
      registry: [
        "input"
      ],
    }
  ],
  registry: [
    "input"
  ],
  props: [
    {
      rows: [
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "28, 32 or 36px high; taller on touch screens. Matches Button sizes."
        },
        {
          name: "icon",
          type: "ReactNode",
          description: "Icon on the left."
        },
        {
          name: "prefix / suffix",
          type: "ReactNode",
          description: "Muted text inside the field, e.g. “https://” or “USD”. Clicking it focuses the input."
        },
        {
          name: "shortcut",
          type: "string",
          description: "Keyboard hint on the right, e.g. “⌘K”. Visual only: wire the key yourself."
        },
        {
          name: "trailing",
          type: "ReactNode",
          description: "Anything else on the right, such as a small button."
        },
        {
          name: "type=\"password\"",
          type: "",
          description: "Adds a show / hide button (aria-pressed)."
        },
        {
          name: "invalid",
          type: "boolean",
          default: "false",
          description: "Red ring and aria-invalid."
        },
        {
          name: "className",
          type: "string",
          description: "On the outer frame; ref and other props go to the input."
        }
      ]
    },
    {
      rows: [
        {
          name: "InputGroup",
          type: "div props",
          description: "Joins an Input with Buttons or Selects: square inner corners, one shared hairline. Give addons a fixed width (wrap a Select in a sized span)."
        },
        {
          name: "Field required / optional",
          type: "boolean / boolean | ReactNode",
          description: "An asterisk and aria-required on the control, or “Optional” next to the label."
        },
        {
          name: "Field tooltip",
          type: "ReactNode",
          description: "Help behind an info button next to the label."
        },
        {
          name: "Field hint / error",
          type: "ReactNode",
          description: "Under the control; also set aria-describedby (and aria-invalid for an error) on it."
        },
        {
          name: "Textarea maxLength",
          type: "number",
          description: "Shows “120 / 500” under the field; red at the limit."
        },
        {
          name: "Textarea autoGrow / maxRows",
          type: "boolean / number",
          default: "false / 8",
          description: "Grows with the text up to maxRows, then scrolls."
        }
      ]
    }
  ],
  handles: [
    "Wraps a native input in a field frame with an icon, a prefix, a suffix, a Kbd shortcut hint and a trailing slot, in sm, md and lg sizes.",
    "Puts the caret in the input when you click the prefix, suffix or padding, but leaves buttons and links inside the frame clickable.",
    "Shows a Show password eye button for type password, with aria-pressed, controlled through revealed and onRevealedChange or left to manage itself.",
    "Marks the field with aria-invalid through the invalid prop and draws a red ring around the whole frame.",
    "Joins an Input with Buttons or a Select through InputGroup, squaring the inner corners so the hairlines meet.",
    "Ships Field, which wires a label, hint, error, required asterisk, Optional text and an info tooltip to the single control inside through ids and aria-describedby."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The field paints as it is",
      timing: "none"
    },
    {
      state: "Focus",
      moves: "The hairline becomes a ring colour with a soft halo around the frame",
      timing: "180ms, ease out"
    },
    {
      state: "Invalid",
      moves: "The ring turns red",
      timing: "180ms, ease out"
    },
    {
      state: "Reveal password",
      moves: "The eye icon swaps between open and struck through and the text switches type at once",
      timing: "none, at once"
    },
    {
      state: "Eye hover",
      moves: "The eye button gains a muted background",
      timing: "120ms, ease out"
    },
    {
      state: "Disabled",
      moves: "The frame dims and the cursor changes",
      timing: "none, at once"
    }
  ],
  worksWith: [
    {
      slug: "textarea",
      title: "Textarea",
      note: "Installed with it. The multi-line field shares the same look and the same invalid ring."
    },
    {
      slug: "kbd",
      title: "Kbd",
      note: "Installed with it. The shortcut prop renders a Kbd on the right of the field."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Installed with it. Field's tooltip prop puts help text behind an info icon."
    },
    {
      slug: "select",
      title: "Select",
      note: "Pairs with it inside an InputGroup for a unit or currency next to a number."
    }
  ],
  notes: [],
  whenToUse: [
    "Single-line text, passwords and multi-line text with a label, hint and error."
  ],
  whenNotToUse: [
    "Writing a prompt for an agent: use [Chat Composer](/docs/chat-composer).",
    "Choosing from a known list: use [Combobox](/docs/combobox)."
  ]
};

export default meta;

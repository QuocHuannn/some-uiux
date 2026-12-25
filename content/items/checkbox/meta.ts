import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "checkbox",
  title: "Checkbox",
  description: "A native checkbox, restyled: label and description, an indeterminate state, two sizes, and CheckboxGroup with an optional select-all row.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Accept terms",
    "Pick tools for an agent",
    "Select all rows",
    "Notification options"
  ],
  examples: [
    {
      title: "Checkbox",
      controls: [],
      registry: [
        "checkbox"
      ],
    },
    {
      title: "Part of an order",
      controls: [],
      registry: [
        "checkbox",
        "button"
      ],
    },
    {
      title: "Terms with an error",
      controls: [],
      registry: [
        "checkbox",
        "button"
      ],
    }
  ],
  registry: [
    "checkbox"
  ],
  props: [
    {
      rows: [
        {
          name: "label / description",
          type: "ReactNode",
          description: "Clicking the label toggles the box."
        },
        {
          name: "indeterminate",
          type: "boolean",
          default: "false",
          description: "Shows a dash; screen readers hear “mixed”. A click still toggles checked."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "14 or 16px box."
        },
        {
          name: "aria-invalid",
          type: "boolean",
          description: "Draws a red ring around the box. Put the message under it and link it with aria-describedby."
        },
        {
          name: "…input props",
          type: "checked, defaultChecked, onChange, disabled, name…",
          description: "Everything else goes to the native input."
        }
      ]
    },
    {
      rows: [
        {
          name: "CheckboxGroup legend / description",
          type: "ReactNode",
          description: "On a fieldset and legend, so the group is named."
        },
        {
          name: "options",
          type: "{ value, label, description?, disabled? }[]",
          description: "One checkbox each."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string[] / string[] / (values) => void",
          default: "[]",
          description: "The checked values."
        },
        {
          name: "selectAll",
          type: "string",
          description: "Label of a parent row that checks or clears every enabled option, with a dash when only some are on."
        },
        {
          name: "name / size / disabled",
          type: "string / \"sm\" | \"md\" / boolean",
          description: "Passed to every checkbox."
        }
      ]
    }
  ],
  handles: [
    "Restyles a native checkbox, so form submission, the label click and the keyboard work as the browser defines them.",
    "Shows a dash and reports aria-checked mixed through the indeterminate prop, which it sets on the DOM property in an effect.",
    "Adds a label and a muted description beside the box, in sm 14px or md 16px, and dims both when the box is disabled.",
    "Reads the checked and indeterminate colour from --su-accent, falling back to --primary.",
    "Ships CheckboxGroup, a fieldset with a legend, a description, a name that submits one entry per checked value, and a group-wide disabled flag.",
    "Gives CheckboxGroup a select-all row whose box is checked, dashed or empty from selectAllState, and toggleAll leaves disabled options as they are."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The box paints in its checked or empty state",
      timing: "none"
    },
    {
      state: "Check",
      moves: "The fill takes the accent colour and the tick scales in from 90% while fading in",
      timing: "120ms, ease out"
    },
    {
      state: "Uncheck",
      moves: "The fill and the tick fade back out",
      timing: "120ms, ease out"
    },
    {
      state: "Indeterminate",
      moves: "A dash fades in across the box",
      timing: "120ms, ease out"
    },
    {
      state: "Keyboard focus",
      moves: "A focus ring appears around the box",
      timing: "none, at once"
    },
    {
      state: "Disabled",
      moves: "The box and its label dim",
      timing: "none, at once"
    },
    {
      state: "Invalid",
      moves: "A red ring appears around the box",
      timing: "120ms, ease out"
    }
  ],
  worksWith: [
    {
      slug: "switch",
      title: "Switch",
      note: "Pairs with it: a Switch applies at once, while a Checkbox waits for a form to be submitted."
    },
    {
      slug: "radio-group",
      title: "Radio group",
      note: "Pairs with it: a radio group picks one value, a CheckboxGroup picks any number."
    }
  ],
  notes: [
    {
      title: "Your own select-all row",
      paragraphs: [
        "CheckboxGroup covers a plain list. When rows carry more, such as a price or a status, build them from Checkbox and use the two helpers it exports: selectAllState(values, options) gives checked and indeterminate for the parent box, and toggleAll(values, options) gives the next values.",
        "Both leave disabled options out, so the parent box can be fully checked while an option that cannot be chosen stays empty."
      ]
    }
  ],
  whenToUse: [
    "Independent yes or no choices, and lists with select all."
  ],
  whenNotToUse: [
    "A setting that applies right away: use [Switch](/docs/switch).",
    "Exactly one of several options: use [Radio Group](/docs/radio-group)."
  ]
};

export default meta;

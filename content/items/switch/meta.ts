import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "switch",
  title: "Switch",
  description: "An on/off toggle for settings that apply at once. role=switch, controlled or uncontrolled.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Auto-approve tools",
    "Enable streaming",
    "Turn on alerts",
    "Pause a schedule"
  ],
  examples: [
    {
      title: "Switch",
      controls: [],
      registry: [
        "switch"
      ],
    }
  ],
  registry: [
    "switch"
  ],
  props: [
    {
      rows: [
        {
          name: "checked / defaultChecked",
          type: "boolean",
          default: "false",
          description: "Controlled or uncontrolled state."
        },
        {
          name: "onCheckedChange",
          type: "(checked: boolean) => void",
          description: "Called on every toggle."
        },
        {
          name: "label",
          type: "ReactNode",
          description: "Clickable label; without it, pass aria-label."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: ""
        },
        {
          name: "tone",
          type: "\"primary\" | \"emerald\"",
          default: "\"primary\"",
          description: "The on colour: --su-accent / --primary, or a semantic green."
        },
        {
          name: "name / value / required / form",
          type: "string / boolean",
          description: "Takes part in a form like a checkbox: name and value (default \"on\") are submitted while on, required blocks the submit while off, form joins a form it sits outside of."
        }
      ]
    }
  ],
  handles: [
    "Draws a track and a thumb on a button with role switch and aria-checked, so a screen reader hears On or Off instead of checked.",
    "Is controlled with checked and onCheckedChange, or uncontrolled with defaultChecked.",
    "Wraps the control and a text label in one label element when you pass label, so clicking the text flips it.",
    "Takes an id for an outside label and an aria-label for a switch that has no visible text.",
    "Reads the on colour from --su-accent, falling back to --primary, and exports switchVariants so you can restyle the track.",
    "Dims to half strength and takes no input when disabled."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The thumb sits at its saved side",
      timing: "none"
    },
    {
      state: "Turn on",
      moves: "The thumb slides across the track",
      timing: "180ms, ease in-out"
    },
    {
      state: "Track colour",
      moves: "The track changes from a neutral tint to the accent colour",
      timing: "120ms, ease out"
    },
    {
      state: "Keyboard focus",
      moves: "A focus ring appears around the track",
      timing: "none, at once"
    },
    {
      state: "Disabled",
      moves: "The switch dims and the cursor changes",
      timing: "none, at once"
    }
  ],
  worksWith: [
    {
      slug: "checkbox",
      title: "Checkbox",
      note: "Pairs with it: use the switch for settings that take effect now and the checkbox for choices in a form."
    },
    {
      slug: "menu",
      title: "Menu",
      note: "Pairs with it: a Menu row of kind switch draws the same on and off control inside a menu."
    }
  ],
  notes: [],
  whenToUse: [
    "Settings that take effect immediately, on or off."
  ],
  whenNotToUse: [
    "Choices submitted with a form: use [Checkbox](/docs/checkbox)."
  ]
};

export default meta;

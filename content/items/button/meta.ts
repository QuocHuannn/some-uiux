import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "button",
  title: "Button",
  description: "Calm by default, clear about state, comfortable to press - with a loading state that keeps focus.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Run an agent",
    "Confirm a delete",
    "Send a prompt",
    "Retry a failed run",
    "Open a model picker"
  ],
  examples: [
    {
      title: "Button",
      controls: [],
      registry: [
        "button"
      ],
    }
  ],
  registry: [
    "button"
  ],
  props: [
    {
      rows: [
        {
          name: "variant",
          type: "\"primary\" | \"secondary\" | \"ghost\" | \"destructive\" | \"quiet\"",
          default: "\"primary\"",
          description: "Solid chip, hairline chip, text only, soft red for deleting, or quiet: inline text actions like “Show more” with no chip and no lift."
        },
        {
          name: "size",
          type: "\"xs\" | \"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "24, 28, 32 or 36px high; taller on touch screens. xs is for dense clusters like zoom controls. Quiet buttons take only the text size."
        },
        {
          name: "icon / iconRight",
          type: "ReactNode",
          description: "Icons before / after the label. Icon only (no children) makes it square: add an aria-label."
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description: "Spinner replaces the left icon and a soft band sweeps the label. Stays focusable, sets aria-busy, ignores clicks."
        },
        {
          name: "...props",
          type: "button attributes",
          description: "Everything a native button takes, including ref, type and disabled."
        }
      ]
    }
  ],
  handles: [
    "Draws five variants (primary, secondary, ghost, destructive and quiet) in four sizes, xs to lg, from one cva map you can extend with a variant of your own.",
    "Turns into a square icon button when it has an icon and no children, so an aria-label is all an icon-only action needs.",
    "Takes the loading prop to swap the left icon for a Spinner, set aria-busy and ignore clicks while the button stays focusable.",
    "Reads the primary fill from --su-accent, falling back to --primary, so one token recolours every primary button on the page.",
    "Grows to 32, 36 or 40px high on touch screens through pointer-coarse, so a small button is still a fair target for a thumb.",
    "Exports buttonClass and buttonVariants so a link or a router anchor can wear the button look without being wrapped in a button."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Hover",
      moves: "Fill and ink change colour; ghost and quiet buttons brighten their text",
      timing: "120ms, ease out"
    },
    {
      state: "Pressed",
      moves: "Filled buttons shrink to 97% while the pointer is down; quiet buttons do not",
      timing: "120ms, ease out"
    },
    {
      state: "Keyboard focus",
      moves: "A focus ring appears around the button",
      timing: "none, at once"
    },
    {
      state: "Loading",
      moves: "A Spinner replaces the left icon and a soft band sweeps across the label on a loop",
      timing: "none"
    },
    {
      state: "Disabled",
      moves: "The button dims to half strength and the cursor changes",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "The press scale and the label sweep are off",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "spinner",
      title: "Spinner",
      note: "Installed with it. The loading prop puts a Spinner where the left icon was."
    },
    {
      slug: "dropdown",
      title: "Dropdown",
      note: "DropdownButton wraps Button with a chevron that turns while the menu is open."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Pairs with it: an icon-only Button needs a tooltip to say what it does."
    }
  ],
  notes: [],
  whenToUse: [
    "Any action the user triggers: submit, save, run, cancel, with a loading state that stays focusable."
  ],
  whenNotToUse: [
    "Navigation to another page: use a link.",
    "An on/off state: use [Switch](/docs/switch)."
  ]
};

export default meta;

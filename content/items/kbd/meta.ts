import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "kbd",
  title: "Kbd",
  description: "A keyboard key, for shortcuts in menus, tooltips and help text.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Shortcut hints",
    "Palette triggers",
    "Menu item keys",
    "Send-prompt key"
  ],
  examples: [
    {
      title: "Kbd",
      controls: [],
      registry: [
        "kbd"
      ],
    }
  ],
  registry: [
    "kbd"
  ],
  props: [
    {
      rows: [
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "md for help text and menus; sm fits inside a 28px button."
        },
        {
          name: "tone",
          type: "\"default\" | \"inverse\"",
          default: "\"default\"",
          description: "inverse is a translucent key in the ink of a primary (solid) button."
        },
        {
          name: "...props",
          type: "kbd attributes",
          description: "Everything a native kbd takes."
        }
      ]
    }
  ],
  handles: [
    "Renders a real kbd element for one key, so a shortcut is a row of them such as the command key and K.",
    "Comes in `md` for a standalone key and `sm` to fit inside a 28px button.",
    "Draws the key with a border and a thicker bottom edge so it reads as a key cap.",
    "Offers an `inverse` tone for a primary button, a translucent key in the button's own ink colour.",
    "Takes any kbd attribute and `className`, so a key can carry a title or a width.",
    "Sizes the key with a minimum width, so single characters and wider keys line up."
  ],
  states: [
    {
      state: "Any change",
      moves: "It updates at once",
      timing: "none"
    },
    {
      state: "Hover or focus",
      moves: "Nothing moves; the key is not interactive",
      timing: "none"
    },
    {
      state: "Theme change",
      moves: "The border and fill follow the theme tokens",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: an inverse small key shows the shortcut inside a primary button."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Pairs with it: a tooltip lists the shortcut next to an icon button."
    },
    {
      slug: "menu",
      title: "Menu",
      note: "Pairs with it: a menu row ends with the key that runs it."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing a key or shortcut in text or a hint."
  ],
  whenNotToUse: [
    "Labels for buttons: use [Badge](/docs/badge)."
  ]
};

export default meta;

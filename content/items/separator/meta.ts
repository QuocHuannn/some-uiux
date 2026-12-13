import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "separator",
  title: "Separator",
  description: "A thin divider between groups of content. Decorative by default.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Menu groups",
    "Toolbar dividers",
    "Card sections",
    "Sidebar breaks"
  ],
  examples: [
    {
      title: "Separator",
      controls: [],
      registry: [
        "separator"
      ],
    }
  ],
  registry: [
    "separator"
  ],
  props: [
    {
      rows: [
        {
          name: "orientation",
          type: "\"horizontal\" | \"vertical\"",
          default: "\"horizontal\"",
          description: ""
        },
        {
          name: "decorative",
          type: "boolean",
          default: "true",
          description: "Set false for a semantic separator (role=separator)."
        }
      ]
    }
  ],
  handles: [
    "Draws a 1px line in the border colour, horizontal across the full width or vertical stretching to the height of its row.",
    "Treats the line as decoration by default and gives it the role none, so screen readers skip it.",
    "Becomes a real separator with `decorative={false}`, and then exposes `aria-orientation` to match.",
    "Takes `orientation` as horizontal or vertical, and `className` for spacing or a different colour.",
    "Does not shrink inside a flex row, so a vertical rule keeps its width beside long text.",
    "Stays plain markup with no state, so it renders on the server."
  ],
  states: [
    {
      state: "Any change",
      moves: "It updates at once",
      timing: "none"
    },
    {
      state: "Hover or focus",
      moves: "Nothing moves; the line is not interactive",
      timing: "none"
    },
    {
      state: "Theme change",
      moves: "The colour follows the border token",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "card",
      title: "Card",
      note: "Pairs with it: a rule splits two groups of content inside a card."
    },
    {
      slug: "menu",
      title: "Menu",
      note: "Pairs with it: a rule sets the destructive items apart from the rest."
    }
  ],
  notes: [],
  whenToUse: [
    "Dividing groups in a menu, toolbar or panel."
  ],
  whenNotToUse: [
    "Separating page sections: spacing and headings usually do it better."
  ]
};

export default meta;

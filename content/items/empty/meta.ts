import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "empty",
  title: "Empty",
  description: "What a list shows when there is nothing in it: an icon, a title, one sentence on why, and the next step to take.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "No runs yet",
    "No search results",
    "Empty inbox",
    "No connected tools",
    "Cleared filters"
  ],
  examples: [
    {
      title: "Empty",
      controls: [],
      registry: [
        "empty"
      ],
    },
    {
      title: "Small, inside a card",
      controls: [],
      registry: [
        "empty"
      ],
    }
  ],
  registry: [
    "empty"
  ],
  props: [
    {
      rows: [
        {
          name: "titlerequired",
          type: "ReactNode",
          default: "required",
          description: "What is missing, in a few words."
        },
        {
          name: "description",
          type: "ReactNode",
          description: "One sentence on why it is empty and what to do."
        },
        {
          name: "icon",
          type: "ReactNode",
          description: "Drawn in a tile and hidden from screen readers."
        },
        {
          name: "actions",
          type: "ReactNode",
          description: "Buttons or links. The main one first."
        },
        {
          name: "bordered",
          type: "boolean",
          default: "false",
          description: "A dashed outline."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "Padding: a panel, a section, a screen."
        },
        {
          name: "Motion",
          type: "none",
          description: "It never animates."
        }
      ]
    }
  ],
  handles: [
    "Lays out an icon tile, a title, one sentence and an action row, centred and balanced so a short line never orphans a word.",
    "Draws a dashed outline when the region is a list or a drop target, and none when it sits inside a card.",
    "Comes in three sizes, for a panel, a page section and a whole screen.",
    "Takes any buttons or links as actions, with the main one first.",
    "Keeps the icon decorative so the title alone is read.",
    "Stays still: an empty state that appears with the page is not news, so nothing moves."
  ],
  states: [
    {
      state: "Any",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Action hover and press",
      moves: "Those of the Button you pass",
      timing: "120ms, ease out"
    }
  ],
  worksWith: [
    {
      slug: "empty-states",
      title: "Empty States",
      note: "(illustrations)Drawn artwork you can put in the icon slot for a bigger moment."
    },
    {
      slug: "button",
      title: "Button",
      note: "The usual actions."
    }
  ],
  notes: [],
  whenToUse: [
    "A list, search or panel with nothing in it yet, with the next step to take."
  ],
  whenNotToUse: [
    "Loading: show a skeleton: use [Skeleton](/docs/skeleton).",
    "A full-screen moment with artwork: use [Empty States](/docs/empty-states)."
  ]
};

export default meta;

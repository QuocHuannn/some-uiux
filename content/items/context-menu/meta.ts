import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "context-menu",
  title: "Context Menu",
  description: "The menu under the pointer. Right-click, the keyboard menu key, or a long press on touch opens the same rows a Dropdown has, at the spot you pointed.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Message actions",
    "Run row actions",
    "Canvas node actions",
    "File tree actions",
    "Right-click anywhere"
  ],
  examples: [
    {
      title: "Context Menu",
      controls: [],
      registry: [
        "context-menu"
      ],
    }
  ],
  registry: [
    "context-menu"
  ],
  props: [
    {
      rows: [
        {
          name: "childrenrequired",
          type: "ReactElement",
          default: "required",
          description: "The region. One element that passes props and a ref to a DOM node: it is cloned with the handlers."
        },
        {
          name: "itemsrequired",
          type: "MenuItem[] | MenuSection[]",
          default: "required",
          description: "Rows or sections, as in Menu: checked rows, danger rows, descriptions, submenus."
        },
        {
          name: "onSelectrequired",
          type: "(item, event) => void",
          default: "required",
          description: "Called for an enabled leaf row. The menu closes unless the row keeps it open."
        },
        {
          name: "longPress",
          type: "boolean",
          default: "true",
          description: "Open on a long press of 500ms for touch and pen. A drift over 8px counts as a scroll."
        },
        {
          name: "open / onOpenChange",
          type: "boolean / (open) => void",
          description: "Control it from outside."
        },
        {
          name: "aria-labelrequired",
          type: "string",
          default: "required",
          description: "Names the menu for screen readers."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Shift+F10 or the menu key opens, arrows move, Enter picks, Escape closes and returns focus."
        },
        {
          name: "Motion",
          type: "120ms ease-out",
          description: "Fade only, like Menu. Frequent keyboard use never moves."
        }
      ]
    }
  ],
  handles: [
    "Opens at the pointer on right-click, and at the region on Shift+F10 or the menu key, so keyboard users get it too.",
    "Opens on a long press on touch and pen, with a short rest and a small drift allowed, so a scroll never opens it.",
    "Keeps Menu's rows: sections, checked rows, danger rows, submenus and typeahead, with the arrows and Home and End to move.",
    "Stays inside the screen: it opens toward the side with more room and never runs off an edge.",
    "Returns focus to the region on close, and hides the iOS callout that would cover the menu.",
    "Hands you the picked row through onSelect, so one handler can run every action."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The region paints as it is",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The panel fades in at the pointer",
      timing: "120ms, ease out"
    },
    {
      state: "Close",
      moves: "The panel fades out",
      timing: "about 140ms, ease out"
    },
    {
      state: "Row hover or arrow",
      moves: "The highlight glides to the row",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The panel appears and goes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "menu",
      title: "Menu",
      note: "Built on it with openOn=contextmenu, so every Menu row type works here."
    },
    {
      slug: "dropdown",
      title: "Dropdown",
      note: "Same rows from a button instead of a region."
    }
  ],
  notes: [],
  whenToUse: [
    "Actions on a thing the user points at: a message, a run row, a node on a canvas, a file."
  ],
  whenNotToUse: [
    "Actions from a button: use [Dropdown](/docs/dropdown).",
    "The only way to reach an action: add a visible button too, since right-click is easy to miss: use [Menu](/docs/menu)."
  ]
};

export default meta;

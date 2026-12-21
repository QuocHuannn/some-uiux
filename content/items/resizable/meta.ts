import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "resizable",
  title: "Resizable Panels",
  description: "Split panels with a draggable divider you can also operate from the keyboard. Min and max sizes, panels that collapse, and sizes that come back on the next visit.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Chat and trace split",
    "Editor and preview",
    "Collapsible sidebar",
    "Log panel",
    "Side-by-side drafts"
  ],
  examples: [
    {
      title: "Resizable Panels",
      controls: [],
      registry: [
        "resizable"
      ],
    },
    {
      title: "Linked columns",
      controls: [],
      registry: [
        "resizable"
      ],
    }
  ],
  registry: [
    "resizable"
  ],
  props: [
    {
      rows: [
        {
          name: "direction",
          type: "\"horizontal\" | \"vertical\"",
          default: "\"horizontal\"",
          description: "Side by side, or stacked. Nest a group in a panel to split the other way."
        },
        {
          name: "storageKey",
          type: "string",
          description: "Saves the sizes in localStorage and restores them right after mount, so a server render shows the defaults."
        },
        {
          name: "onLayout",
          type: "(sizes: number[]) => void",
          description: "Sizes in %, after every change."
        },
        {
          name: "panel: defaultSize / minSize / maxSize",
          type: "number (%)",
          default: "equal / 10 / 100",
          description: "Panels without a defaultSize share what is left."
        },
        {
          name: "panel: collapsible",
          type: "boolean",
          default: "false",
          description: "Drag it below half its minSize to snap it shut, or press Enter on a neighbouring handle to collapse and reopen it."
        },
        {
          name: "handle: withGrip / label",
          type: "boolean / string",
          default: "false / \"Resize panels\"",
          description: "A grip in the middle of the line, and the accessible name of the divider."
        },
        {
          name: "keyboard",
          type: "role=separator",
          description: "Arrows move 1% (Shift: 10%), Home and End go to the panel's limits, Enter collapses, double click resets. aria-valuenow is the size of the panel before the handle."
        },
        {
          name: "layout",
          type: "children",
          description: "Give the group a height. Put panels and handles directly in the group (not inside a wrapper element), alternating."
        }
      ]
    },
    {
      title: "ResizableColumns",
      rows: [
        {
          name: "columns",
          type: "{ id, title, description?, content }[]",
          description: "One column each. The title names the column and its divider."
        },
        {
          name: "sizes",
          type: "number[] (px)",
          default: "[168, 208, 248, 288]",
          description: "The widths a drag settles on, and the steps the arrow keys move through."
        },
        {
          name: "width / defaultWidth / onWidthChange",
          type: "number / number / (px) => void",
          default: "- / second size / -",
          description: "Controlled or starting width. onWidthChange fires once a drag ends, on a key press and on a reset, never mid-drag."
        },
        {
          name: "skeleton",
          type: "boolean",
          default: "true",
          description: "While a divider is held, the content fades to placeholder bars so long text does not rewrap on every frame."
        },
        {
          name: "label / handleLabel",
          type: "string / (column) => string",
          default: "\"Columns\" / \"Resize all columns, after <title>\"",
          description: "Names the group and each divider."
        },
        {
          name: "keyboard",
          type: "role=separator",
          description: "Left and Right step one size (mirrored right to left), Home and End go to the smallest and largest, Escape during a drag puts the width back, double click resets. aria-valuenow is the width in px."
        }
      ]
    }
  ],
  handles: [
    "Splits a ResizablePanelGroup into panels sized in percent, side by side or stacked with `direction`, each with `defaultSize`, `minSize` and `maxSize`.",
    "Resizes by dragging a handle, or by focusing it and pressing the arrow keys for 1 percent and Shift with them for 10.",
    "Jumps to a panel's limits with Home and End, and resets the pair to its starting sizes on a double click.",
    "Collapses a `collapsible` panel to nothing when it is dragged past half its minimum, or with Enter on its handle, and reopens it the same way.",
    "Exposes each handle as a separator with `aria-valuenow`, `aria-valuemin` and `aria-valuemax` for the panel before it, named by `label`.",
    "Remembers the sizes in localStorage under `storageKey`, applied after mount, and reports every change through `onLayout`.",
    "Lines up columns of the same width with `ResizableColumns`: dragging any divider widens or narrows all of them together, so the divider stays under the pointer.",
    "Settles that shared width on the nearest of a few `sizes` when the drag ends, with a soft give past the smallest and largest."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The panels paint at their sizes",
      timing: "none"
    },
    {
      state: "Dragging a handle",
      moves: "The panels follow the pointer with no easing",
      timing: "none"
    },
    {
      state: "Keyboard, Enter or double click",
      moves: "The panels glide to the new sizes",
      timing: "180ms, ease out"
    },
    {
      state: "Handle hover or focus",
      moves: "The handle line changes colour",
      timing: "120ms, ease out"
    },
    {
      state: "Linked columns: dragging",
      moves: "Every column follows the pointer; content fades to placeholder bars",
      timing: "none; fade 120ms"
    },
    {
      state: "Linked columns: release or key press",
      moves: "The columns glide to the nearest size with a slight settle; content fades back",
      timing: "410ms glide curve"
    },
    {
      state: "Reduced motion",
      moves: "The sizes change at once; no fades",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "card",
      title: "Card",
      note: "Pairs with it: each panel usually holds a card or a scrolling list."
    },
    {
      slug: "tabs",
      title: "Tabs",
      note: "Pairs with it: a side panel can hold tabs that change what it shows."
    }
  ],
  notes: [],
  whenToUse: [
    "A workspace where people size the panes themselves: files beside an editor, an output panel under it.",
    "Layouts that should remember the sizes between visits.",
    "Several variants of the same thing read side by side (drafts, plans, outputs), where equal widths keep them comparable."
  ],
  whenNotToUse: [
    "An app sidebar that folds to a rail: use [Sidebar](/docs/sidebar).",
    "A fixed two-column layout with no resizing."
  ]
};

export default meta;

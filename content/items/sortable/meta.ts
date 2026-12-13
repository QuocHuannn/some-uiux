import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sortable",
  title: "Sortable",
  description: "A list you reorder by dragging or from the keyboard. Every move is announced to screen readers, the picked-up row lifts, and the rest slide aside to make room.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Prompt chain steps",
    "Tool order",
    "Pinned models",
    "Queue priority",
    "Dashboard widgets"
  ],
  examples: [
    {
      title: "Sortable",
      controls: [],
      registry: [
        "sortable"
      ],
    },
    {
      title: "Whole row",
      controls: [],
      registry: [
        "sortable"
      ],
    },
    {
      title: "Horizontal",
      controls: [],
      registry: [
        "sortable"
      ],
    }
  ],
  registry: [
    "sortable"
  ],
  props: [
    {
      rows: [
        {
          name: "valuerequired",
          type: "T[]",
          default: "required",
          description: "The items in their current order."
        },
        {
          name: "onValueChangerequired",
          type: "(next: T[]) => void",
          default: "required",
          description: "Called on drop with the reordered array."
        },
        {
          name: "getItemValue",
          type: "(item) => string | number",
          default: "the item",
          description: "A unique id. Needed when the items are objects."
        },
        {
          name: "getItemLabel",
          type: "(item) => string",
          default: "the id",
          description: "What a screen reader calls an item in its announcements."
        },
        {
          name: "orientation",
          type: "\"vertical\" | \"horizontal\"",
          default: "\"vertical\"",
          description: "The axis of the list and of the drag."
        },
        {
          name: "handle",
          type: "boolean",
          default: "false",
          description: "Drag only by a <SortableHandle>. The handle is a button: give it an aria-label."
        },
        {
          name: "onMove",
          type: "({ item, from, to }) => void",
          description: "Called after a move, for analytics or an undo."
        },
        {
          name: "childrenrequired",
          type: "(item, index) => ReactNode",
          default: "required",
          description: "Renders the content of one row. The row shell (an li) is the component's."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Space or Enter picks up and drops, arrows move, Escape cancels. Focus stays on the row or handle."
        },
        {
          name: "Motion",
          type: "180 ms ease-out",
          description: "Neighbours slide and the row settles with transform only. Reduced motion: no slide."
        },
        {
          name: "a11y",
          type: "live region",
          description: "Pick up, move, drop and cancel are each announced with the name and the position out of the total."
        }
      ]
    }
  ],
  handles: [
    "Reorders by pointer, touch or keyboard: space or enter picks a row up, the arrows move it, space drops it, escape cancels.",
    "Drags the whole row, or only a handle when the row holds buttons or fields that must stay clickable.",
    "Says every move aloud: the item name, its new position and how many there are, through dnd-kit's live region.",
    "Keeps the drag to the list's own axis and inside the list, vertical or horizontal.",
    "Lifts the picked-up row with a stronger border and a shadow at once, slides its neighbours aside and settles the row where it lands.",
    "Leaves the data to you: it hands back the reordered array and never keeps a copy."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The list paints as it is",
      timing: "none"
    },
    {
      state: "Pick up",
      moves: "The row takes a stronger border and a shadow",
      timing: "none, at once"
    },
    {
      state: "Neighbours make room",
      moves: "They slide to their new place",
      timing: "180ms, ease out"
    },
    {
      state: "Drop",
      moves: "The row settles into its slot",
      timing: "180ms, ease out"
    },
    {
      state: "Handle hover",
      moves: "Background and colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Rows jump to their place",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "stepper",
      title: "Stepper",
      note: "Shows the order you set here as a progress rail."
    },
    {
      slug: "agent-plan",
      title: "Agent Plan",
      note: "Lists the steps an agent will take, in this order."
    }
  ],
  notes: [],
  whenToUse: [
    "Letting people set the order of a short list: the steps of a prompt chain, the order tools run in, pinned models."
  ],
  whenNotToUse: [
    "Moving cards between columns: use [Agent Board](/docs/agent-board).",
    "Rows to sort by a column value: use [Data Table](/docs/data-table)."
  ]
};

export default meta;

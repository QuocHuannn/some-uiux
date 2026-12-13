import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "grouped-list",
  title: "Grouped List",
  description: "A grouped, collapsible issue list: sticky headers with counts, a ghost add row per group, a selected row, arrow-key focus across groups, and its own windowing so five thousand rows scroll smoothly.",
  section: "Blocks",
  category: "Operations",
  usedFor: [
    "An issue or task list grouped by status",
    "Projects with thousands of rows",
    "A list beside an open drawer"
  ],
  examples: [
    {
      title: "Grouped List",
      controls: [],
      registry: [
        "grouped-list"
      ],
    },
    {
      title: "5,000 rows",
      controls: [],
      registry: [
        "grouped-list"
      ],
    }
  ],
  registry: [
    "grouped-list"
  ],
  props: [
    {
      rows: [
        {
          name: "groups",
          type: "{ id, label, icon?, count?, items }[]",
          description: "Each item is { id, title?, leading?, trailing? }. `count` overrides the shown count when the items are a loaded page of more."
        },
        {
          name: "renderRow",
          type: "(item, { selected, active }) => ReactNode",
          description: "Draws a row's content; the row keeps selection, focus and hover."
        },
        {
          name: "selectedId / onSelect",
          type: "string / (item, group) => void",
          description: "The highlighted row, for an open drawer, and the click or Enter handler."
        },
        {
          name: "onAdd / addLabel",
          type: "(groupId) => void / string",
          default: "- / \"Add task\"",
          description: "Adds a ghost row under each open group."
        },
        {
          name: "collapsed / defaultCollapsed / onCollapsedChange",
          type: "string[]",
          description: "Collapsed group ids, controlled or not."
        },
        {
          name: "empty",
          type: "ReactNode",
          description: "Shown when no group has an item and nothing can be added."
        },
        {
          name: "onReorder / reorderAcrossGroups",
          type: "({ item, from, to, index }) => boolean | void / boolean",
          default: "- / false",
          description: "Rows get a grip to drag and Space lifts the focused row (arrows move it, Space or Enter drops, Escape cancels). `index` is the place in group `to` after the row left its old place; return false to reject. Across groups is off by default, and collapsed groups take no drops."
        },
        {
          name: "height / label / noun",
          type: "number / string / string",
          default: "fills the parent / \"Grouped list\" / \"task\"",
          description: "The viewport height, the spoken name and the item noun."
        }
      ]
    }
  ],
  handles: [
    "Groups rows under sticky headers with a chevron, an icon, a name and a count; the header pinned at the top is pushed away by the next one.",
    "Collapses a group on click, Enter or Space and reports it with aria-expanded; controlled or uncontrolled.",
    "Windows the rows itself, so 5,000 across groups scroll smoothly with no dependency; a collapsed group is one row.",
    "Moves focus with the arrow keys across headers, rows and add rows, with Home, End and Page keys; Enter selects.",
    "Highlights the selected row for an open drawer and ends every group with a ghost add row that calls onAdd.",
    "Leaves the row to you: slots for leading, title and trailing, or renderRow for anything else."
  ],
  states: [
    {
      state: "Collapse or expand",
      moves: "The chevron turns and the rows below move at once; the list is windowed, so there is no fold",
      timing: "120ms chevron"
    },
    {
      state: "Hover a row",
      moves: "Background",
      timing: "120ms"
    },
    {
      state: "Select a row",
      moves: "Highlight and aria-selected; focus stays where it is",
      timing: "none"
    },
    {
      state: "Data refresh",
      moves: "Rows update in place, nothing animates",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The chevron turns at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "priority-bars",
      title: "Priority Bars",
      note: "The three-bar priority icon for the leading slot."
    },
    {
      slug: "task-detail",
      title: "Task Detail",
      note: "The drawer a selected row opens."
    },
    {
      slug: "kanban-board",
      title: "Kanban Board",
      note: "The same tasks as columns."
    }
  ],
  notes: [],
  whenToUse: [
    "An issue or task list grouped by status, project or owner, with a drawer for the selected row.",
    "A list that can hold thousands of rows and must keep scrolling smoothly."
  ],
  whenNotToUse: [
    "The same tasks as columns on a board: use [Kanban Board](/docs/kanban-board).",
    "Many columns of sortable data: use [Data Table](/docs/data-table)."
  ]
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gantt-timeline",
  title: "Gantt Timeline",
  description: "Work items as bars on a day grid, grouped in phases, with today, weekends and the dependencies between them. Drag a bar or its ends, or use the arrow keys; a link a move breaks turns red. A proposal shows the old dates beside the new ones and changes nothing on its own.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Project and launch plans",
    "Work split between people and agents",
    "Rescheduling a late item",
    "Phases with milestones",
    "Reviewing a plan an agent proposes"
  ],
  examples: [
    {
      title: "Gantt Timeline",
      controls: [
        "Show the Planner's proposal Read only",
        "Approve the proposal Reset"
      ],
      registry: [
        "gantt-timeline"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "gantt-timeline"
      ],
    }
  ],
  registry: [
    "gantt-timeline"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "GanttItem[]",
          description: "id, title, start and end (ISO days, end included), and optionally group, status, owner, progress, deps (ids it waits on), milestone, note and icon (a glyph or an emoji string, drawn in a neutral 24px tile). Controlled: put a changed item back in to keep it."
        },
        {
          name: "range / today",
          type: "{ start, end } / string",
          description: "The days shown, and today (the pill, the line, and what counts as late)."
        },
        {
          name: "groups",
          type: "GanttGroup[]",
          description: "Phases, in order, each with an optional icon or emoji. Each gets a row with a span line, a count and \"2 of 6 done\", and folds."
        },
        {
          name: "onItemChange",
          type: "(next, edit) => void",
          description: "A drag, a resize or a key changed an item. edit says move or resize, the edge, the days and via pointer or keyboard."
        },
        {
          name: "selected / onSelect",
          type: "string | null / (id) => void",
          description: "The selected bar gets the ink ring and resize grips."
        },
        {
          name: "expanded",
          type: "{ id, list?, content }",
          description: "A row under that item; the rows below move down. Details, subtasks, a proposal."
        },
        {
          name: "proposal",
          type: "GanttChange[]",
          description: "Proposed dates: ghosts at the old ones, rings and chips at the new ones. Make them with knockOn(items, id, next, { mode })."
        },
        {
          name: "onOpen / onEscape / onLinkCreate",
          type: "callbacks",
          description: "Enter on a bar, Esc with nothing to cancel, and D on one bar then D or Enter on another."
        },
        {
          name: "dayWidth / minDayWidth",
          type: "\"fit\" | number / number",
          default: "\"fit\" / 14",
          description: "Fill the width, or a set width that scrolls. From 26px the header shows every day."
        },
        {
          name: "listWidth / compact",
          type: "number / boolean",
          default: "332 / false",
          description: "The list pane. compact puts the id over the title, for a phone."
        },
        {
          name: "readOnly",
          type: "boolean",
          default: "false",
          description: "No drag, resize or keys that change dates."
        },
        {
          name: "weekend / scrollTo / locale",
          type: "number[] / string / string",
          default: "[6, 0] / - / en-US",
          description: "Weekend days, the day to scroll to on mount, and the date format."
        },
        {
          name: "collapsed / onCollapsedChange",
          type: "string[] / (ids) => void",
          description: "Folded phases, controlled or not (defaultCollapsed)."
        },
        {
          name: "Utils",
          type: "gantt-timeline-utils.ts",
          description: "toDay, barBox, snapDays, moveSpan, resizeSpan, depEdges, brokenDeps, knockOn, applyChanges, keyAction, lateDays, formatRange."
        }
      ]
    }
  ],
  handles: [
    "Lays work items out on a day grid from a start to an end date, with months, week starts, hatched weekends and a today line, and fits the width or scrolls at a set day width.",
    "Colours bars by status only: planned neutral, in progress and running sky with a progress fill, waiting and late amber, done emerald. A late item adds a dashed overrun up to today and says how many days.",
    "Drags a bar to move it and its ends to resize it, snapped to whole days, with a ghost at the old dates, snap guides and the new dates in a chip; Esc cancels mid-drag.",
    "Draws finish-to-start dependencies as elbows and turns one red, with \"Starts before LRK-083 ends\", when a move breaks it.",
    "Opens a row under an item that pushes the rows below down, for details, subtasks or a proposal; the dependency lines follow.",
    "Shows a proposal without changing anything: the old dates as ghosts, the new ones with a ring and a +3d chip, and the chain drawn in ink."
  ],
  states: [
    {
      state: "First render",
      moves: "Bars sit at their dates; nothing animates in",
      timing: "none"
    },
    {
      state: "Hover or focus",
      moves: "The ring darkens and the dates show in a chip",
      timing: "120ms opacity, ease out"
    },
    {
      state: "Drag or resize",
      moves: "The bar follows by whole days; ghost and guides stay put",
      timing: "none, follows the pointer"
    },
    {
      state: "Open a phase",
      moves: "The chevron turns",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Chips and chevron change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "Approve or Reject a proposed reschedule, in the row under the item."
    },
    {
      slug: "data-table",
      title: "Data Table",
      note: "The same items as sortable columns."
    },
    {
      slug: "kanban-board",
      title: "Kanban Board",
      note: "The same work by status instead of by date."
    },
    {
      slug: "event-calendar",
      title: "Event Calendar",
      note: "Hours in a day or a week, for scheduled runs."
    },
    {
      slug: "template-project-work-items",
      title: "Project Work Items",
      note: "The whole project page built around it."
    }
  ],
  notes: [],
  whenToUse: [
    "A project or launch plan on a day grid: phases, owners (people and agents), dependencies, today and what is late.",
    "Rescheduling by drag or keys, and showing a plan someone else proposed before anyone approves it."
  ],
  whenNotToUse: [
    "Hours in a day or a week, such as scheduled runs: use [Event Calendar](/docs/event-calendar).",
    "Work by status rather than by date: use [Kanban Board](/docs/kanban-board).",
    "One agent run as a waterfall of spans: use [Trace Waterfall](/docs/trace-waterfall)."
  ]
};

export default meta;

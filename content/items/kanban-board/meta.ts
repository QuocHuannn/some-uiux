import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "kanban-board",
  title: "Kanban Board",
  description: "A task board for people and agents: columns with soft WIP limits, smooth drag and drop on mouse and touch, a full keyboard path, swimlanes per assignee and quick add.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["Task board for people and agents", "Drag and drop columns", "Sprint or ticket board", "Swimlanes per assignee"],
  examples: [
    {
      title: "Kanban Board",
      controls: [
        "Cards",
        "Sample board 100 cards"
      ],
      registry: [
        "kanban-board"
      ],
    },
    { title: "Fixed column width", controls: ["Width 280px Shared", "Columns 3 5"], registry: ["kanban-board"] },
    { title: "Status icons", controls: [], registry: ["kanban-board"] },
    { title: "Label icons and a leading icon", controls: [], registry: ["kanban-board"] }
  ],
  registry: [
    "kanban-board"
  ],
  props: [
    {
      rows: [
        {
          name: "columns",
          type: "KanbanColumn[]",
          description: "{ id, title, tone?, icon?, limit?, locked?, addLabel? }. Over the soft limit the count reads \"4/3\", says \"Over limit\" and the column is tinted; drops still work. Locked columns refuse drops. addLabel renames that column's \"Add card\" button."
        },
        {
          name: "KanbanColumn.icon",
          type: "ReactNode",
          description: "A small icon before the title, in place of the tone dot (a status ring, say). Decorative and hidden from screen readers; drawn in a 14px box in the muted text colour, so a currentColor SVG fits as it is."
        },
        {
          name: "people",
          type: "KanbanPerson[]",
          default: "[]",
          description: "{ id, name, kind?, model?, icon?, avatar? }. Agents show modelIcon(model); a person shows the avatar photo, initials without one. Enables the Status / Assignee switch."
        },
        {
          name: "cards / defaultCards / onCardsChange",
          type: "KanbanCard[]",
          default: "[]",
          description: "Order within a column is array order. Controlled or not."
        },
        {
          name: "onMove",
          type: "(move) => boolean | void",
          description: "{ card, from, to, index } after a drop or keyboard move (index within the target column). Return false to reject."
        },
        {
          name: "groupBy / defaultGroupBy / onGroupByChange",
          type: "\"status\" | \"assignee\"",
          default: "\"status\"",
          description: "Assignee shows one swimlane per person plus Unassigned; moving between lanes reassigns."
        },
        {
          name: "onAddCard",
          type: "(column, title) => void",
          description: "\"Add card\" under each unlocked column (status grouping) when set; columns can rename it with addLabel. Enter adds, Esc closes. Uncontrolled boards also add the card."
        },
        {
          name: "onCardOpen",
          type: "(card) => void",
          description: "Click, or Enter on a focused card. Locked cards still open."
        },
        {
          name: "renderCard",
          type: "(card, { dragging, person }) => ReactNode",
          default: "<KanbanCardView>",
          description: "Custom card body; the board keeps drag, focus and keyboard."
        },
        {
          name: "title / actions",
          type: "ReactNode",
          description: "Header left and right."
        },
        {
          name: "columnMinWidth",
          type: "number",
          default: "248",
          description: "Columns share the board width but never get narrower than this (px); past that the board scrolls sideways with faded edges."
        },
        {
          name: "columnWidth",
          type: "number | string",
          description: "Every column exactly this wide: px, or a CSS length such as \"18rem\". The board scrolls sideways when they don't fit and the space to their right stays empty. Overrides columnMinWidth."
        },
        {
          name: "KanbanCard.leading",
          type: "ReactNode",
          description: "A small icon at the start of the card's first row, before the key (a status icon). Decorative and hidden from screen readers, in a 14px box in the muted text colour."
        },
        {
          name: "KanbanCard.labels[].icon",
          type: "ReactNode",
          description: "A glyph before a label's text (priority bars), sized to the badge text and hidden from screen readers."
        },
        {
          name: "KanbanCard",
          type: "{ id, column, title, key?, labels?, assignee?, due?, points?, checklist?, progress?, state?, locked?, footer? }",
          description: "state: busy breathes (no progress = indeterminate bar), blocked = amber ring + Needs you, failed = red. Footer controls never drag or open the card."
        },
        {
          name: "Pointer",
          type: "-",
          description: "Drag after 4px (mouse) or a 200ms hold (touch, so swipes scroll). The card tilts with speed, neighbours glide, it settles into the slot. Edges auto-scroll. Esc cancels."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Space lifts. ↑ ↓ within the column, ← → across (skipping locked), Shift + ↑ ↓ changes swimlane; every card that moves glides into place. Space or Enter drops, Esc cancels. Every step is announced."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Task boards for people: WIP limits, drag and drop with touch and keyboard, swimlanes per assignee and quick add.",
    "Mixed boards where some cards are worked on by agents."
  ],
  whenNotToUse: [
    "Showing a single agent run as stages: use [Agent Board](/docs/agent-board).",
    "Long lists that need sorting and filtering: use [Data Table](/docs/data-table)."
  ]
};

export default meta;

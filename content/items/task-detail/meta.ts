import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "task-detail",
  title: "Task Detail",
  description: "A task's own page, built on Page header: breadcrumbs, status, owner and meta, progress, a milestone list, steps, activity and files - inline or in a side sheet, for people's cards and agents' tasks alike.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [],
  examples: [
    {
      title: "Task Detail",
      controls: [
        "Agent card",
        "Running Needs review Done",
        "Open in sheet Ask for approval"
      ],
      registry: [
        "task-detail"
      ],
    }
    ,{ title: "Reorder by drag or keyboard", controls: [], registry: ["task-detail"] }
  ],
  registry: [
    "task-detail"
  ],
  props: [
    {
      rows: [
        {
          name: "card / people / columns / boardTitle",
          type: "KanbanCard / KanbanPerson[] / KanbanColumn[] / string",
          description: "Breadcrumbs (board › column › key), the title, the status pill (a live card state, else the column), and meta: assignee, labels, due, points."
        },
        {
          name: "description / meta / owner / status",
          type: "ReactNode / PageHeaderMeta[] / person / { label, tone }",
          description: "Overrides and extra meta items."
        },
        {
          name: "checklist",
          type: "{ id, title, done, meta? }[]",
          description: "The Overview's milestone list and its progress (“3 of 5 done · 60%”). Without it, card.checklist counts give the progress."
        },
        {
          name: "steps",
          type: "DetailStep[]",
          description: "A Steps tab and the Overview list: { id, title, status: done | running | planned | failed, meta?, icon?, expand? }. Rows with expand open in place."
        },
        {
          name: "activity / files / comments",
          type: "DetailActivity[] / DetailFile[] / ReactNode",
          description: "Activity (newest first; Overview shows 3), Files (lost ones struck through) and a Comments slot (with commentsCount)."
        },
        {
          name: "onMove / onAssign / onDelete / link",
          type: "(column) => void / () => void / () => void / string",
          description: "Generic actions: primary “Move to ⟨next unlocked column⟩”, Assign, Copy link, and ⋯ with a Move to › submenu and Delete. Locked cards don't move."
        },
        {
          name: "primaryAction / actions / moreActions",
          type: "PageHeaderAction / …[] / …[]",
          default: "generic",
          description: "Replace the generic actions (agentDetailProps passes Approve / Deny / Retry / Follow)."
        },
        {
          name: "scrollContainer / trailing / now / defaultTab",
          type: "RefObject / ReactNode / number / string",
          default: "window / - / Date.now() / \"overview\"",
          description: "Where the header condenses, a node at the end of the action row (the sheet's close button), the clock, the first tab."
        },
        {
          name: "layout / drawer",
          type: "\"page\" | \"drawer\" / Partial<TaskDrawerProps>",
          default: "\"page\"",
          description: "\"drawer\" is the compact side-sheet body. TaskDrawer can also be used on its own: keyText, project, title (onTitleChange edits it), rows (status, priority, assignee, labels, due, blocks, blockedBy; a row without onChange is read only), description with an editor slot, subtasks with progress, one activity timeline (an entry with a comment shows a bubble), attachments, onCopyLink, onExpand."
        },
        {
          name: "rows.priority.options",
          type: "readonly DetailPriority[]",
          default: "all four",
          description: "The levels the priority menu offers, in order, for an app with its own set (say low, medium, high). The value still shows as priority bars."
        },
        {
          name: "rows.labels.freeform",
          type: "boolean",
          default: "false",
          description: "Type labels instead of picking from options: comma separated, edited in place. A label you keep keeps its tone; repeats are dropped, case aside."
        },
        {
          name: "onSubtasksReorder",
          type: "(items: DetailSubtask[]) => void",
          description: "Turns on reordering: a drag handle per row (pointer and touch, with auto-scroll near the drawer's edges), Space on the handle to lift, the arrows (Home, End) to move, Space to drop, Escape or Tab to cancel, each announced in a polite live region. Called once with the new list on the drop, never during the drag, and not when the row lands where it started. Move up and Move down stay as one-step buttons. Unset, the list has no handle and nothing moves."
        },
        {
          name: "descriptionText",
          type: "string",
          description: "The editable source of a rendered description (its Markdown, say). The description is never inside a button, so its links stay links; Edit sits under it."
        },
        {
          name: "subtaskNoun / countLabel",
          type: "{ plural, singular } / (done, total) => string",
          default: "Subtasks / subtask / \"2 of 5\"",
          description: "The list's wording, for tasks whose children are not subtasks (say { plural: \"Acceptance criteria\", singular: \"criterion\" }): the heading, Add, Delete and New item labels and their accessible names. countLabel changes the count after the title."
        },
        {
          name: "commentBox",
          type: "ReactNode",
          description: "Your own comment box (a Markdown editor, say) in place of the built-in one. Shown even without onComment."
        },
        {
          name: "files",
          type: "{ id, label: ReactNode }[]",
          description: "Attachments. A label can be any node: a link, or a file name with its size."
        },
        {
          name: "DetailSheet",
          type: "{ open, onOpenChange, label, width?, blur?, children: ({ scroller, close }) => ReactNode }",
          default: "width 720, blur off",
          description: "A right-side native dialog: focus trap, Escape, backdrop click; full screen under 640px. The page behind is dimmed, not blurred, so a list stays readable; blur turns the blur on."
        },
        {
          name: "agentDetailProps",
          type: "({ snap, task?, approval?, now, onApprove?, onDeny?, onRetry?, onOpenInRun?, following?, onFollow? })",
          description: "From kanban/agent-task-detail: steps from the agent's tool calls (each opens a ToolCallCard), an events timeline, hand-off files, agent meta and actions."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A task's own page or side sheet: status, owner, progress, milestones, steps, activity and files.",
    "A compact drawer (layout=\"drawer\"): properties as rows, subtasks with progress and one activity timeline.",
    "Opening a card from a board without losing the board behind it."
  ],
  whenNotToUse: [
    "A quick preview on hover: use [Popover](/docs/popover).",
    "The board itself: use [Kanban Board](/docs/kanban-board)."
  ]
};

export default meta;

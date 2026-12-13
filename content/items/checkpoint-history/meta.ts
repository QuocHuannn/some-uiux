import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "checkpoint-history",
  title: "Checkpoint History",
  description: "A compact rail of the restore points an agent saved, for a chat thread or side panel: where the run is now, the checkpoints before it to restore and the ones after it to redo, an inline question that says how many will be undone, and a pending and failed state.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Roll an agent's edits back to an earlier point from the thread", "Redo after a restore", "See how far the run has come"],
  examples: [
    { title: "Checkpoint History", controls: [], registry: ["checkpoint-history"] },
    { title: "Restored, read-only and empty", controls: [], registry: ["checkpoint-history"] },
  ],
  registry: ["checkpoint-history"],
  props: [
    {
      rows: [
        { name: "checkpoints", type: "HistoryCheckpoint[]", description: "Oldest first: { id, label, at, dateTime?, files? }. at is shown as given (\"14:32\", \"2 min ago\"); dateTime goes on the <time> element." },
        { name: "currentId / defaultCurrentId", type: "string", default: "the latest", description: "Where the run is now. Checkpoints after it are dimmed and marked undone." },
        { name: "onRestore", type: "(id) => void | Promise<void>", description: "Moves the run, after the inline question. A promise shows the button pending; a thrown error shows its message. Without it the rail only shows." },
        { name: "onCurrentChange", type: "(id) => void", description: "Called once a restore or redo went through." },
        { name: "title", type: "ReactNode", default: "\"Checkpoints\"", description: "Heading." },
      ],
    },
  ],
  handles: [
    "Draws a rail with a dot per checkpoint: filled up to the current one, ringed for the current, hollow for the undone ones after it.",
    "Offers Restore on earlier checkpoints and Redo on later ones; on a mouse they show on hover and focus, on touch always.",
    "Asks inline before moving, saying how many checkpoints it undoes or brings back; Escape or Cancel returns focus to the row.",
    "Shows the move pending, keeps the rail as it was and shows the message if it fails, and announces a restore that went through.",
  ],
  states: [
    { state: "Restore asked", moves: "The question opens under the row", timing: "instant" },
    { state: "Restore pending", moves: "The button spins; the other buttons wait", timing: "until the promise settles" },
  ],
  worksWith: [
    { slug: "agent-checkpoints", title: "Agent Checkpoints", note: "The full panel: files per checkpoint, compare two, undo a restore." },
    { slug: "todo-list", title: "Todo List", note: "The tasks that made each checkpoint." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The rail is an ordered list; the current checkpoint has aria-current=\"step\" and a visible Current label. Restore and Redo buttons are named after their checkpoint and stay in the Tab order even while hidden on a mouse (they show on focus). The question is a labelled group that takes focus on its confirm button; Escape cancels. A failed move is an alert; a successful one is announced politely.",
      ],
    },
  ],
  whenToUse: ["A small list of restore points inside a chat thread or narrow panel, where restore and redo are the only actions."],
  whenNotToUse: ["When the reader needs the files, diffs and costs of each checkpoint, or to compare two: use [Agent Checkpoints](/docs/agent-checkpoints).", "A git history with branches: use [Branch Graph](/docs/branch-graph)."],
};

export default meta;

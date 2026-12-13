import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-checkpoints",
  title: "Agent checkpoints",
  description: "The restore points an agent saved during a run. Each shows the step that made it, the files it changed, a short summary, and the cost and time so far. Pick two to compare them, restore to one after a question that shows what will be undone, and undo the restore. A live run adds checkpoints at the top without moving the reader.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Restoring an agent run",
    "Reviewing what a step changed",
    "Comparing two points",
    "Long coding runs",
    "Ops agents"
  ],
  examples: [
    {
      title: "Agent checkpoints",
      controls: [],
      registry: [
        "agent-checkpoints"
      ],
    },
    {
      title: "Restore and undo",
      controls: [],
      registry: [
        "agent-checkpoints"
      ],
    },
    {
      title: "Compare two checkpoints",
      controls: [],
      registry: [
        "agent-checkpoints"
      ],
    }
  ],
  registry: [
    "agent-checkpoints"
  ],
  props: [
    {
      rows: [
        {
          name: "checkpointsrequired",
          type: "Checkpoint[]",
          default: "required",
          description: "{ id, step, at (epoch ms), elapsedMs, cost, summary?, files: { path, status?, added?, removed?, before?, after? }[] }. `cost` and `elapsedMs` are the run's totals when the checkpoint was saved. Any order; the list shows the newest first. With before and after contents a comparison shows the real diff, otherwise the counts."
        },
        {
          name: "current / onCurrentChange",
          type: "string | null / (id) => void",
          default: "the latest",
          description: "The checkpoint the run is at. Rows after it read Undone. Pass it to control it, and update it when onRestore resolves."
        },
        {
          name: "onRestore",
          type: "(id, signal) => Promise<void>",
          description: "Restore the run to a checkpoint, after the question. The signal aborts on Cancel and on unmount; throw to show the message and keep the question open. Undo restore calls it again with the checkpoint the run was at. Without it there is no Restore."
        },
        {
          name: "compared / defaultCompared / onComparedChange",
          type: "string[] / string[] / (ids) => void",
          default: "[]",
          description: "The checkpoints picked to compare, at most two; a third pick drops the oldest pick."
        },
        {
          name: "open / defaultOpen / onOpenChange",
          type: "string | null / string | null / (id) => void",
          default: "null",
          description: "The checkpoint whose files and Restore button are open."
        },
        {
          name: "formatCost",
          type: "(n: number) => string",
          default: "$0.31",
          description: "How a cost is written."
        },
        {
          name: "height",
          type: "number",
          default: "440",
          description: "Height of the list before it scrolls."
        },
        {
          name: "live",
          type: "boolean",
          default: "true",
          description: "Announce each new checkpoint to screen readers through a polite status."
        },
        {
          name: "title / headingLevel",
          type: "ReactNode / 2 | 3 | 4",
          default: "Checkpoints / 2",
          description: "The heading and the name of the region."
        },
        {
          name: "Restore",
          type: "question",
          description: "Asks first, under the row: how many checkpoints and files it undoes (+/-), that the cost already spent stays spent, and the later checkpoints dim and read Will be undone. A target ahead of the run says Re-applies instead."
        },
        {
          name: "Compare",
          type: "net change",
          description: "Pick two with the Compare toggle or C. Files are netted across the checkpoints between them: a file added and then deleted is not listed, a file edited twice is one entry. Cost and time between the two are shown."
        },
        {
          name: "Live run",
          type: "append",
          description: "A new checkpoint appears at the top while the list is at the top. If the reader has scrolled, a N new checkpoints button waits instead, so the list never moves under them. Focus follows the checkpoint, not its position."
        },
        {
          name: "Keyboard",
          type: "list",
          description: "Up, Down, Home, End, Page Up and Page Down move between checkpoints (one tab stop), Enter opens, R restores after the question, C adds or removes it from the compare pick, Escape closes the question."
        },
        {
          name: "Motion",
          type: "rows and panels",
          description: "A new row slides in over 180 ms, the question and the comparison fold open in 180 ms, dimming is a 120 ms fade. Nothing plays on first render and reduced motion makes it instant."
        },
        {
          name: "a11y",
          type: "region",
          description: "A named region with a list, a polite status for new checkpoints and for a restore, aria-expanded on each row, aria-pressed on the compare toggle. State is words (Current, Undone, Will be undone), never colour alone."
        }
      ]
    }
  ],
  handles: [
    "Lists the restore points of one run, newest first, each with the step that saved it, a summary, the files it changed with +/- counts, and the cost and time so far.",
    "Compares any two checkpoints as one net change: files edited in between merge into one entry, a file added and then deleted is left out, and the cost and time between them are shown.",
    "Asks before restoring and says what it will do: how many checkpoints and files are undone, that the money already spent stays spent, with the later checkpoints dimmed.",
    "Lets a restore be undone: a banner after it brings the later checkpoints back with one press.",
    "Takes new checkpoints from a live run at the top without moving the reader: a scrolled list holds them behind a button, and focus stays on the checkpoint it was on.",
    "Works from the keyboard: arrows move, Enter opens, R restores after the question, C picks for comparing."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The list is as given",
      timing: "none"
    },
    {
      state: "New checkpoint, list at the top",
      moves: "The row slides in at the top",
      timing: "180ms, ease out"
    },
    {
      state: "New checkpoint, list scrolled",
      moves: "Nothing moves; a button counts what is waiting",
      timing: "none"
    },
    {
      state: "Restore question",
      moves: "Folds open under the row; later rows dim and say Will be undone",
      timing: "180ms fold, 120ms fade"
    },
    {
      state: "Restoring",
      moves: "The button spins and Cancel appears",
      timing: "none"
    },
    {
      state: "Restore fails",
      moves: "The message shows and the question stays",
      timing: "none"
    },
    {
      state: "Restored",
      moves: "Later rows read Undone and a banner offers Undo restore",
      timing: "180ms fold"
    },
    {
      state: "Compare",
      moves: "The comparison folds open above the list",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "trace-waterfall",
      title: "Trace Waterfall",
      note: "Where each step of the run spent its time; a checkpoint is the step you can go back to."
    },
    {
      slug: "run-budget-board",
      title: "Run Budget and Board",
      note: "The money side of the same run: the cost on each checkpoint adds up to its total."
    },
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "Asks before an agent acts; checkpoints let a person go back after it did."
    },
    {
      slug: "diff",
      title: "Inline Diff",
      note: "The diff that a comparison and each checkpoint's files are drawn with."
    }
  ],
  notes: [],
  whenToUse: [
    "Going back to a point in an agent run that was fine, after a later step went wrong, and being told what that will undo first.",
    "Reviewing what each step of a long coding or ops run changed, and comparing the state at two points in it."
  ],
  whenNotToUse: [
    "Versions of a document, written and published by people: use [Revision History](/docs/revision-history).",
    "The git branches an agent worked on and how they split and merge: use [Branch Graph](/docs/branch-graph).",
    "Where a run spent its time, step by step: use [Trace Waterfall](/docs/trace-waterfall)."
  ]
};

export default meta;

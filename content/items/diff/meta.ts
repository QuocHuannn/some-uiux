import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "diff",
  title: "Inline Diff & Change Summary",
  description: "Review what an agent changed: unified or split diffs with word-level marks, accept or reject each hunk, and a summary of every file it touched.",
  section: "Blocks",
  category: "Review",
  variants: [
    {
      title: "Change summary",
      description: "Every file an agent changed with status, +/− counts and an expandable diff per file."
    },
    {
      title: "Inline diff",
      description: "Unified or split diff with word-level changes, folded context and accept or reject per hunk."
    }
  ],
  usedFor: [],
  examples: [
    {
      title: "Inline Diff & Change Summary",
      controls: [],
      registry: [
        "inline-diff"
      ],
    },
    {
      title: "Prose mode",
      controls: [],
      registry: [
        "prose-diff"
      ],
    },
    {
      title: "Read only, collapsed",
      controls: [],
      registry: [
        "prose-diff"
      ],
    }
  ],
  registry: [
    "inline-diff",
    "prose-diff"
  ],
  props: [
    {
      rows: [
        {
          name: "InlineDiff · before / after",
          type: "string",
          description: "The file before and after; the line diff is computed here (Myers). Unchanged runs between hunks fold away and can be shown."
        },
        {
          name: "InlineDiff · patch / hunks",
          type: "string / Hunk[]",
          description: "Or a one-file unified diff (\"@@ -a,b +c,d @@\" blocks), or hunks you already have."
        },
        {
          name: "InlineDiff · view / defaultView / onViewChange",
          type: "\"unified\" | \"split\"",
          default: "\"unified\"",
          description: "Unified, or side by side with deletions paired to additions. Switch in the header."
        },
        {
          name: "InlineDiff · onHunk / decisions",
          type: "(index, decision | null, hunk) => void / Record<index, decision>",
          description: "Accept / Reject on each hunk (Undo after). Rejected hunks dim. Kept internally unless you pass decisions."
        },
        {
          name: "InlineDiff · context / wrap / path / header / actions",
          type: "number / boolean / ReactNode / boolean / ReactNode",
          default: "3 / split: true / - / true / -",
          description: "Lines kept around changes, wrapping long lines (else they scroll sideways), the file path and +/− counts in the header."
        },
        {
          name: "Highlighting",
          type: "-",
          description: "No syntax colours: changed lines are tinted, and the words that changed inside a line stand out (<ins> / <del>). Screen readers hear \"Added\" / \"Removed\"."
        },
        {
          name: "ChangeSummary · files",
          type: "{ path, oldPath?, status?, before?, after?, patch?, added?, removed? }[]",
          description: "Each file with its status (A / M / D / R), +/− counts and a five-block bar. Without contents, a file is listed with your counts only."
        },
        {
          name: "ChangeSummary · patch",
          type: "string",
          description: "Or a whole multi-file git patch; statuses come from its headers (new, deleted, renamed)."
        },
        {
          name: "ChangeSummary · onHunk / defaultExpanded / view",
          type: "(path, index, decision, hunk) => void / string[] / view",
          description: "Open a file to see its diff (one view switch for all, Expand all / Collapse all) and decide per hunk."
        }
      ]
    },
    {
      title: "Read only, collapsed",
      rows: [
        {
          name: "before / after",
          type: "string / string",
          description: "The text and the AI's rewrite. Suggestions are worked out word by word; neighbouring changes become one suggestion."
        },
        {
          name: "onChange",
          type: "(text, decisions) => void",
          description: "After every decision, with the resulting text. Undecided suggestions keep the old words."
        },
        {
          name: "onDone",
          type: "(text) => void",
          description: "Once every suggestion has a decision."
        },
        {
          name: "toolbar",
          type: "boolean",
          default: "true",
          description: "Counts, previous / next, Undo, Reject all and Accept all."
        },
        {
          name: "mode / readOnly",
          type: "\"review\" | \"read\" / boolean",
          default: "\"review\"",
          description: "\"read\" (or readOnly) renders the same inline word diff for a history view: no Accept / Reject, no toolbar, no focus targets, no pending state, no status line. onChange and onDone never fire."
        },
        {
          name: "collapseUnchanged / contextLines",
          type: "boolean / number",
          default: "false / 2",
          description: "Fold each long unchanged stretch into a \"… N unchanged lines\" button that opens with a short fold, keeping contextLines lines around every change."
        },
        {
          name: "author / onWritten",
          type: "{ name, speed? } / () => void",
          description: "A co-writer writing the suggestions live: they appear one after the other, the old words struck and the new ones typed in behind a cursor with this name. Nothing can be decided until the last is written, then onWritten fires."
        },
        {
          name: "toolbarStyle / lead",
          type: "\"full\" | \"slim\" / ReactNode",
          default: "\"full\"",
          description: "slim is one compact row docked above the text, starting with the lead (who is suggesting), with no status line."
        },
        {
          name: "decide / inherit",
          type: "\"labels\" | \"icons\" / boolean",
          default: "\"labels\" / false",
          description: "icons shows only a check and a cross in each suggestion's popover. inherit takes the text size and colour of the surroundings, so the diff can sit inside a document."
        },
        {
          name: "Keys",
          type: "-",
          description: "On a suggestion: Y or Enter accepts, N or Backspace rejects, arrows (or J / K) move, Ctrl/Cmd + Z undoes. A status line announces each decision."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Reviewing code or text an agent changed, with word-level marks and accept or reject per hunk.",
    "A change summary of every file a run touched, before the user commits to it."
  ],
  whenNotToUse: [
    "Showing raw tool input and output as JSON: use [Tool Call Card](/docs/tool-call-card).",
    "Very large generated files: a diff view of thousands of lines is slow to read; link to the file instead."
  ]
};

export default meta;

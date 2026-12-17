import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "code-suggestion",
  title: "Code Suggestion",
  description:
    "An AI's edit to one file, written into a small editor while you watch. Each change sits in place in the file with a short note, Reject and Accept above it: removed lines tinted with a minus, new lines with a plus, arriving one by one while the model writes. Accepting folds the old lines away and the new ones settle into the file; Cmd/Ctrl+Enter accepts everything still open. The final text comes back to you to save.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Inline AI edits in an editor or a code review", "Check an agent's edit before it lands on disk", "A config or query change preview", "Show an AI coding feature on a landing page"],
  examples: [{ title: "Code Suggestion", controls: ["Next answer", "Four changes Nothing to change Fails", "Ask again"], registry: ["code-suggestion", "segmented-control", "button"] }],
  registry: ["code-suggestion"],
  props: [
    {
      rows: [
        { name: "code", type: "string", description: "The file as it is now." },
        {
          name: "hunks",
          type: "CodeSuggestionHunk[]",
          description: "{ id, at, remove?, add?, note? }: replace `remove` lines from the 0-based line `at` with the `add` lines (remove 0 inserts, no add deletes). Sorted and clamped for you; a hunk overlapping an earlier one is left out. Grow the list and each add while streaming.",
        },
        { name: "status", type: '"reading" | "writing" | "review" | "error"', default: '"review"', description: "reading: the file with a shimmering Reading line. writing: changes appear as they grow, with a caret on the newest line. review: Reject / Accept per change and for all. error: the reason and Try again. Going back to reading or writing clears the decisions." },
        { name: "file / folder / language", type: "string", description: "The tab shows the file name and, on wide cards, its folder. The extension picks the colours (TypeScript, JavaScript, Python, JSON, YAML, CSS, HTML, shell); language overrides it." },
        { name: "instruction / model", type: "string", description: "What was asked (the card's title and accessible name) and the model's name under it." },
        { name: "onDecide", type: "(hunk, decision, code) => void", description: "Fires per decided change, with the text as it reads after that decision: accepted changes in, the others left as they were. Deciding everything at once fires it for each change." },
        { name: "onDone", type: "({ text, acceptedIds, rejectedIds }) => void", description: "Once every change is decided. Save the file here; the component writes nothing." },
        { name: "onStop / onRetry", type: "() => void", description: "Stop while reading or writing. Try again after an error, Ask again once everything is decided or nothing changed." },
        { name: "shortcuts", type: "boolean", default: "true", description: "Cmd/Ctrl+Enter accepts and Cmd/Ctrl+Backspace rejects every open change while focus is in the card; the keys are printed on Accept all." },
        { name: "announce", type: "boolean", default: "true", description: "Announce status changes (decisions are always announced). Turn it off while a demo plays by itself." },
        { name: "maxHeight", type: "number", description: "Caps the editor's height in px; taller files get their own scrollbar." },
        { name: "applySuggestion / usableHunks / suggestionRows", type: "functions", description: "The pure helpers: the text with some changes applied, the hunks that can apply, and the editor's rows." },
      ],
    },
  ],
  handles: [
    "Shows every change in place in the whole file, with numbered lines, a minus or plus on each changed line and a hidden Removed or Added for screen readers",
    "Lets new lines arrive one at a time while the model writes, with a caret on the newest one and a running +/− count in the tab",
    "Folds removed lines away on Accept and added ones on Reject, and settles the kept lines into the file",
    "Moves focus to the next open change after a decision, or to the editor when none is left",
    "Accepts or rejects every open change with Cmd/Ctrl+Enter or Cmd/Ctrl+Backspace, or the footer buttons",
    "Keeps long lines on one line: the editor scrolls sideways while the line numbers and each change's buttons stay in view",
    "Says what happened in the footer: reading, writing, how many changes wait, how many were applied, or why it failed",
  ],
  states: [
    { state: "Writing", moves: "Each new line fades in from 4px to the left; a caret blinks on the newest", timing: "180ms a line" },
    { state: "Accept / reject", moves: "The losing lines and the change bar fold away; kept lines lose their tint", timing: "180ms fold, 280ms tint" },
    { state: "Status", moves: "The footer line swaps with a short rise", timing: "160ms" },
    { state: "Reduced motion", moves: "No fades or folds; every state, decision and announcement stays", timing: "instant" },
  ],
  worksWith: [
    { slug: "diff", title: "Diff", note: "Unified or split diffs across several files, once the change is written." },
    { slug: "reviewable-diff", title: "Reviewable Diff", note: "A multi-file review with Accept file and Apply." },
    { slug: "suggestion-comment", title: "Suggestion Comment", note: "A suggested change to prose rather than code." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a group named after the request. The code area can take focus and is labelled with the file name, so the shortcuts work from it and long lines scroll with the arrow keys. Screen readers hear Removed or Added before every changed line while sighted readers see a minus or a plus, so the diff never depends on colour.",
        "Accept and Reject name their change (\"Accept Count working days only\"). A polite region says when the changes are ready, every decision with how many are left, and the result; the demo keeps it quiet while its first answer plays by itself.",
      ],
    },
  ],
  whenToUse: ["Reviewing a model's edit to a single file one change at a time.", "You want the person to see the whole file around each change, not only the hunks."],
  whenNotToUse: ["Several files at once: use [Reviewable Diff](/docs/reviewable-diff).", "A change that already happened and only needs reading: use [Diff](/docs/diff)."],
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "reviewable-diff",
  title: "Reviewable Diff",
  description: "An agent's edits as a review you finish: every change in every file accepted or rejected, how many are left, Next unreviewed, accept or reject a whole file or the rest, and Apply once everything is decided, with a pending, failed and applied state.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Accept or reject an agent's edits change by change before they land", "Apply only the accepted changes", "Track how much of a large edit is still unreviewed"],
  examples: [
    { title: "Reviewable Diff", controls: [], registry: ["reviewable-diff"] },
    { title: "From a patch, apply what is accepted", controls: [], registry: ["reviewable-diff"] },
  ],
  registry: ["reviewable-diff"],
  props: [
    {
      rows: [
        { name: "files", type: "ReviewFile[]", description: "{ path, before?, after?, patch?, note? }: contents (the diff is computed here) or a one-file unified diff." },
        { name: "decisions / defaultDecisions", type: "Record<path, Record<index, \"accept\" | \"reject\">>", description: "Decisions by file and change. Controlled when given." },
        { name: "onDecisionsChange", type: "(decisions) => void", description: "Every change of decision, including Accept file and Accept rest." },
        { name: "onApply", type: "(result) => void | Promise<void>", description: "result is { path, accepted: number[], rejected: number[] }[]. A promise shows Applying; a thrown error shows its message and keeps the review." },
        { name: "requireAll", type: "boolean", default: "true", description: "Apply waits until every change is decided. False applies the accepted changes and leaves the rest." },
        { name: "view / defaultView / onViewChange", type: "\"unified\" | \"split\"", default: "\"unified\"", description: "The diff layout for all files." },
        { name: "context", type: "number", default: "3", description: "Lines kept around each change; the rest fold behind Show N unchanged lines." },
        { name: "title", type: "ReactNode", default: "\"Review changes\"", description: "Heading." },
      ],
    },
  ],
  handles: [
    "Counts files, changes, accepted and rejected, with a progress bar that fills as you decide and turns green when done.",
    "Draws each file with the kit's Inline Diff: word-level marks, folded context, Accept, Reject and Undo on each change.",
    "Shows reviewed per file, with Accept file and Reject file for its undecided changes, and Accept rest and Reject rest for all of them.",
    "Next unreviewed opens the right file, scrolls to the first undecided change and focuses its Accept.",
    "Holds Apply until everything is decided (or not, with requireAll off), then locks the review while applying, and shows the result or the error.",
  ],
  states: [
    { state: "File opens or closes", moves: "Folds by height", timing: "base; instant with reduced motion" },
    { state: "Progress", moves: "The bar grows to the share decided", timing: "base" },
    { state: "Applying", moves: "Apply shows a spinner; the review dims and takes no input", timing: "until the promise settles" },
  ],
  worksWith: [
    { slug: "diff", title: "Inline Diff & Change Summary", note: "One file, or a read-only summary of many." },
    { slug: "pull-request-bar", title: "Pull Request Bar", note: "Where the applied changes go next." },
    { slug: "test-results", title: "Test Results", note: "Run the tests after applying." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The block is a section named by its title. Each file header is a button with aria-expanded; each change is a labelled region (\"Change 2 of 3, lines 5–9, accepted\") whose buttons name the change. Added and removed lines say so to screen readers. While applying the review is inert and aria-busy; a failure is an alert, and \"All changes reviewed\" and the applied result are announced politely.",
      ],
    },
  ],
  whenToUse: ["An agent proposes edits across several files and nothing lands until a person has decided on each change."],
  whenNotToUse: ["Showing what changed without a decision: use [Change Summary](/docs/diff).", "Edits to prose rather than code: use the Prose Diff on the [Inline Diff](/docs/diff) page."],
};

export default meta;

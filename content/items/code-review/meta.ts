import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "code-review",
  title: "Code Review",
  description:
    "The reviewer's side of a pull request, built for your own developer tool. Changed files are listed with their counts, open threads and a reviewed mark above one progress segment per file. Pick a file to read its diff, coloured by language; press the number beside any row to write a comment under it, with replacement code if you like. Threads offer Accept proposal, Reply and Close thread, and shrink to a summary row once closed, while accepted code is written straight into the diff. Request changes or Approve sends what you wrote.",
  section: "Blocks",
  category: "Review",
  usedFor: ["Pull request review inside your product", "Signing off generated code one file at a time", "Seeing at a glance what is left to read and what is still under discussion"],
  examples: [
    { title: "Code Review", controls: [], registry: ["code-review"] },
    { title: "Your git provider", controls: ["Submit", "Succeeds Fails", "Callbacks"], registry: ["code-review", "segmented-control"] },
  ],
  registry: ["code-review"],
  props: [
    {
      rows: [
        { name: "pullRequest", type: "{ title, number, author, head, base, commits, opened }", description: "Fills the header: title and number, who opened it and when (preformatted text), the branch merging into its base and the commit count." },
        { name: "files", type: "ReviewFile[]", default: "four files of a sample pull request", description: "{ id, path, status, language?, lines }. Each row is a DiffLine { id, kind: \"hunk\" | \"ctx\" | \"add\" | \"del\", text, oldStart?, newStart? }; hunk rows set the starting numbers and the card counts from there, so rows can be added or dropped without fixing numbers. language colours ts, js, css, json and md." },
        { name: "threads", type: "ReviewThread[]", description: "{ id, fileId, lineId, label, comments, resolved?, suggestion?, pending? }. lineId says which row the thread sits under; suggestion is { replaces: lineIds, lines } on the new side. Closed threads begin collapsed." },
        { name: "reviewer", type: "{ name, avatar? }", description: "Signs every comment and reply typed in the card. Left out beside your own data: You." },
        { name: "initialFileId", type: "string", description: "Which file opens first. Without it, the earliest file that still has an unresolved thread." },
        { name: "onCommentAdd / onReplyAdd", type: "(thread) => void / (id, reply) => void", description: "A fresh comment on a row (held back until you send the review) and an answer inside a thread." },
        { name: "onResolvedChange", type: "(id, isResolved) => void", description: "Close thread and Reopen thread. Accepting proposed code closes its thread as well." },
        { name: "onSuggestionApply", type: "(thread, nextLines) => void", description: "Runs once proposed code is in the file, with every row of the edited file. Save it on your side; the card shows it already." },
        { name: "onViewedChange", type: "(file, seen) => void", description: "The Reviewed checkbox above the diff." },
        { name: "onSubmit", type: "({ verdict, comments }, signal) => Promise<void> | void", description: "verdict is \"approve\" or \"request_changes\" and comments holds the threads you wrote. The button you pressed spins until it settles; a rejected Error puts its message under the header and the button reads Try again. Request changes is refused until there is at least one comment. Without a handler the send is simulated." },
        { name: "applySuggestion / numberLines", type: "functions", description: "The row math behind the card, exported so your server edits and numbers files exactly as the card does." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of pullRequest, files, threads or reviewer is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "A small plus appears beside a row's number when the pointer rests on it (after a short wait, so sweeping across the diff stays calm) or when the number has keyboard focus; a press on it toggles the box where you type",
    "Propose code adds an editable copy of the row to the comment; once posted, the thread shows the old and new rows with Accept proposal",
    "Accepting swaps the rows in the diff and flashes the new ones; the button reads Accepted for a moment before the thread shrinks to its summary",
    "Reviewed fills that file's progress segment and rolls the count; the file list marks reviewed files with a check and shows a bubble with the number of open threads",
    "Long rows wrap inside the card, so nothing scrolls sideways; narrower than 448px the old-number column is dropped",
    "Once sent, the two buttons give way to an Approved or Changes requested badge and commenting stops",
  ],
  states: [
    { state: "Reading", moves: "The diff slides in from the side of the file you moved to", timing: "220ms" },
    { state: "Commenting", moves: "The box opens under the row with focus inside", timing: "180ms fold" },
    { state: "Code accepted", moves: "New rows flash green, the button reads Accepted, then the thread shrinks", timing: "1.1s flash, 650ms hold" },
    { state: "Closed", moves: "Summary row with the first comment and a Closed badge; it opens again on press", timing: "180ms fold" },
    { state: "Sending", moves: "The pressed button spins; the other one waits", timing: "until onSubmit settles" },
    { state: "Sent / Failed", moves: "Badge plus a note under the header, or the error and Try again", timing: "240ms" },
    { state: "Reduced motion", moves: "No slide, flash, fold or roll; every change and focus move stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "reviewable-diff", title: "Reviewable Diff", note: "Accept or reject an agent's hunks before they are written." },
    { slug: "pull-request-bar", title: "Pull Request Bar", note: "The branch and its checks above the review." },
    { slug: "code-block", title: "Code Block", note: "One read-only snippet with the same token colours." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The pull request title names the card. Files form a vertical tablist that answers to the arrow keys, Home and End; every tab says its path, its status, whether you reviewed it and how many threads are still open, and the diff below is its tabpanel. Reviewed is a real checkbox.",
        "Row numbers are buttons with names like New comment at line 7 (added), and aria-expanded tells whether their box is open. All rows of a file share one tab stop, walked with Arrow Up and Down, Home and End. Screen readers hear Added or Removed before changed rows, so colour is never the only clue.",
        "Inside a comment or reply, Cmd or Ctrl + Enter posts; Escape shuts the box and puts focus back on the row number or on Reply. Propose code is a toggle with aria-pressed and the summary row of a closed thread carries aria-expanded. When a control disappears its focus is handed on: Close thread to the summary row, Reopen thread to Close thread, accepted code to the summary row, and a sent review to the note under the header.",
        "New comments, replies, accepted code, closing and reopening, reviewed files and the send result are read out politely.",
      ],
    },
    {
      title: "Wiring it",
      paragraphs: [
        "Turn your provider's hunks into DiffLine rows with ids that stay stable, and tie threads to those ids rather than to numbers. Props are read only when the card mounts; give it a new key after reloading the pull request.",
      ],
    },
  ],
  whenToUse: ["Someone reviews a pull request without leaving your product.", "Generated changes need comments and a clear yes or no before they merge."],
  whenNotToUse: [
    "Taking or refusing an agent's edits hunk by hunk: use [Reviewable Diff](/docs/reviewable-diff).",
    "A single read-only snippet: use [Code Block](/docs/code-block).",
    "Watching an agent while it writes: use [Agent Run](/docs/agent-run).",
  ],
};

export default meta;

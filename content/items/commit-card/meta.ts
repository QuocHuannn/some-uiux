import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "commit-card",
  title: "Commit Card",
  description: "A git commit an agent made: the subject and body, who wrote it and when, the branch, a short hash to copy, whether it is pushed, and the files it changed with their counts and diffs.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show the commit an agent just made", "Review the files in a commit", "Copy a commit hash", "Push or revert from the card"],
  examples: [
    { title: "Commit Card", controls: [], registry: ["commit-card"] },
    { title: "A branch's commits", controls: [], registry: ["commit-card"] },
  ],
  registry: ["commit-card"],
  props: [
    {
      rows: [
        { name: "commit", type: "Commit", description: "{ hash, message, author, coAuthors?, date, branch?, files? }. The message is split into subject and body; trailers such as Co-authored-by are left out of the body." },
        { name: "author / coAuthors", type: "{ name, email?, initials?, avatar? }", description: "Shown as stacked avatars and \"Mira Okafor and Build agent committed 14 minutes ago\"." },
        { name: "files", type: "CommitFile[]", description: "{ path, oldPath?, status: \"A\" | \"M\" | \"D\" | \"R\", added?, removed?, patch? }. A file with a patch opens to its diff." },
        { name: "pushed", type: "boolean", description: "false shows a Not pushed badge. Leave it out when you do not know." },
        { name: "href", type: "string", description: "Makes the short hash a link to the commit on your git host." },
        { name: "defaultOpen / defaultOpenFiles", type: "boolean / string[]", default: "false / []", description: "Whether the file list starts open, and which files start with their diff open." },
        { name: "onCopy", type: "(hash) => void", description: "The copy button copies the full hash, not the 7 characters shown." },
        { name: "actions", type: "ReactNode", description: "Buttons at the top right, such as Push or Revert." },
        { name: "now", type: "number", default: "the clock", description: "Fixes the time the relative date counts from (tests, screenshots). Without it the server prints the date and the browser switches to \"14 minutes ago\"." },
      ],
    },
  ],
  handles: [
    "Splits the message into a bold subject and a body that keeps its line breaks, and drops trailers from the body.",
    "Names the author and co-authors with stacked avatars and a relative time whose tooltip shows the full local date.",
    "Shows the branch, a Not pushed badge and the 7-character hash with a copy button that copies the full hash and announces it.",
    "Lists the changed files with their status letter, a dimmed folder, +/- counts and a five-block bar, keeping the file name visible when the path is cut.",
    "Opens a file to its diff with syntax colours, folded past 24 lines.",
  ],
  states: [
    { state: "Files or a diff open", moves: "Folds by height", timing: "base; instant with reduced motion" },
    { state: "Copied", moves: "The copy icon turns into a check", timing: "1.6 s" },
  ],
  worksWith: [
    { slug: "diff", title: "Diff", note: "Review and accept a change before it is committed." },
    { slug: "file-tree", title: "File Tree", note: "The same files grouped by folder." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is an article named \"Commit 9f3c2a7: subject\". Status letters, the branch and the hash have spoken names, and the counts are read as \"3 added and 1 removed lines\". The file list and each diff are buttons with aria-expanded.",
      ],
    },
  ],
  whenToUse: ["The commit an agent made, shown in its chat or run log, where the reader checks what went in.", "A short list of a branch's commits."],
  whenNotToUse: ["Changes not committed yet, with accept and reject per hunk: use [Diff](/docs/diff).", "A full history with branches and merges: use [Branch Graph](/docs/branch-graph)."],
};

export default meta;

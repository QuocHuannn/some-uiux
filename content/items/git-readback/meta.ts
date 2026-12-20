import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "git-readback",
  title: "Git Readback",
  description:
    "Reads back what a destructive git command will throw away, before it runs. ForcePushReadback lists the remote commits a force push drops, marks other people's work and protected branches, builds a --force-with-lease command pinned to the tip you saw, and asks for the branch name only when someone else's work is at stake. DiscardReadback reads git status for reset --hard, clean, checkout or restore of paths and stash drop: edited files with line counts, untracked and ignored files with keys first, commits the branch moves past, what stays, and Stash first.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "Coding agents asking before they run a command that cannot be undone",
    "Git clients and IDE panels: force push, reset, clean and stash drop",
    "Review steps that show a person exactly what an agent's command would delete",
  ],
  examples: [
    { title: "Git Readback", controls: ["Remote tip", "As you saw it A teammate pushed", "Protected", "Off feature/*", "Push", "Succeeds Fails"], registry: ["git-readback"] },
    { title: "Discard readback", controls: ["Command", "reset --hard clean -fdx checkout -- stash drop", "Line", "One command Then git clean -fd"], registry: ["git-readback"] },
  ],
  registry: ["git-readback"],
  props: [
    {
      title: "ForcePushReadback",
      rows: [
        { name: "branch / remote / remoteSha", type: "string", default: "required / \"origin\" / -", description: "The branch being overwritten and the tip it points at now. A full SHA pins the lease to it." },
        { name: "lost", type: "RemoteCommit[]", default: "required", description: "Commits the push drops, newest first (`git log HEAD..origin/<branch>`): sha, message, author, date." },
        { name: "me", type: "{ names?, emails? }", description: "Who you commit as; without it every lost commit counts as someone else's." },
        { name: "protectedBranches / otherBranches", type: "string[]", description: "Names or patterns (main, release/*) that ask for typing; other branches a typed name is checked against." },
        { name: "defaultLease", type: "boolean", default: "true", description: "Start with --force-with-lease on." },
        { name: "onConfirm / onCancel", type: "({ command, lease }) => unknown / () => void", description: "Runs the exact command shown; a promise shows Pushing…. Cancel shows when given." },
        { name: "maxCommits / locale / messages", type: "number / string / Partial<ForcePushMessages>", default: "6 / \"en-US\" / -", description: "Rows before Show more, the locale for ages and names, and every string." },
      ],
    },
    {
      title: "DiscardReadback",
      rows: [
        { name: "command", type: "string", default: "required", description: "The command about to run: reset --hard, clean, checkout or restore of paths, checkout -f, switch --discard-changes, stash drop or clear." },
        { name: "status / numstat", type: "string", default: "required / -", description: "`git status --porcelain=v2 --branch --ignored` (v1 and -z work) and `git diff HEAD --numstat` for line counts." },
        { name: "commits / unpushed", type: "string | Commit[] / string | string[]", description: "For reset to another commit: what the branch moves past, and the exact unpushed ones. Without `commits` the card says the branch moves past commits it cannot list." },
        { name: "stashes", type: "StashEntry[]", description: "For stash drop or clear: ref, sha (to recover it), message and files. Without it the card says the entry is deleted but cannot show it." },
        { name: "onStash / onConfirm / onCancel", type: "(command) => unknown", description: "Stash first gets the stash command that keeps everything at risk; Run gets the command. Promises show progress." },
        { name: "maxRows / messages", type: "number / Partial<DiscardMessages>", default: "6 / -", description: "Rows per section before Show more, and every string." },
      ],
    },
    {
      title: "Pure helpers",
      rows: [
        { name: "reviewForcePush / leaseCommand / matchBranch", type: "functions", description: "Whose commits are lost, the lease command, branch-rule pattern matching." },
        { name: "whatWillBeLost / parseGitCommand / parsePorcelain / parseNumstat / stashFirstCommand", type: "functions", description: "The full loss report for a command and a status, for agents to call without the UI." },
      ],
    },
  ],
  handles: [
    "States the consequence in one sentence first, with chips for how much and whose; then lists exactly what goes; then what stays.",
    "Force push: other people's commits (and co-authors) are listed first and highlighted; typing is required only for someone else's work or a protected branch, and typing a different known branch is called out.",
    "If the remote tip changes while open, the typed name is cleared and a notice says where it moved, because the yes was for a different list.",
    "Confirm stays focusable while locked; pressing it explains and moves focus to the branch field.",
    "Discard: keys, .env files and local databases come first among ignored files; dependency and build folders fold into one line; unpushed commits and a detached HEAD are marked; a dropped stash shows the id that brings it back.",
    "Stash first runs your stash and hands focus to Run, whose label then says what is still at risk.",
    "Never reads a line as safer than it is: a chain (`&&`, `;`, `|`, a new line) or `-C`/`--git-dir`/`--work-tree` gets a warning and no \"stays\" notes; pathspecs honour globs (`'*.ts'`), `:!` excludes and bare names found in the status (`git checkout src`); bundled `clean -fde .env` keeps .env; redirections and comments are ignored.",
    "Lists expand with one Show more / Show fewer toggle that never unmounts.",
  ],
  states: [
    { state: "First render", moves: "Nothing; ages fill in after mount", timing: "none" },
    { state: "Copy", moves: "The copy icon becomes a drawn check", timing: "180ms; back after 1.5s" },
    { state: "Working", moves: "The action button shows a spinner and a sweeping band", timing: "until the promise settles" },
    { state: "Reduced motion", moves: "No draw, no sweep", timing: "0ms" },
  ],
  worksWith: [
    { slug: "pull-request-bar", title: "Pull Request Bar", note: "The branch's pull request and checks beside the push." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "Put a readback in the preview of an agent's request to run a command." },
    { slug: "commit-card", title: "Commit Card", note: "One commit in detail, for the rows a person wants to inspect." },
  ],
  notes: [
    {
      title: "Where the data comes from",
      paragraphs: [
        "Nothing here runs git. Pass what your backend or agent already has: the lost commits for a force push (`git log HEAD..origin/<branch>`), or porcelain status and numstat for the discard commands. The parsers accept porcelain v1 and v2, with or without -z.",
      ],
    },
  ],
  whenToUse: [
    "Before any git command that destroys work, especially when an agent proposes it and a person approves.",
  ],
  whenNotToUse: [
    "Ordinary pushes and commits: show them with [Pull Request Bar](/docs/pull-request-bar) or [Commit Card](/docs/commit-card).",
  ],
};

export default meta;

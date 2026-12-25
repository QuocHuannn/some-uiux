import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-tasks",
  title: "Agent Tasks",
  description:
    "Where people hand coding jobs to background agents and come back for the results. Describe the job, choose where it runs and which model does it, and Start drops a card at the top of the list. The card works its way from queued through environment setup and a live step to waiting for review, where it shows lines added and removed, how many files changed and how the checks went, plus a button that opens a pull request. Filters split the list into active, to review and closed, each card expands to show its step log and the files it touched, and tasks can be cancelled, retried or archived with an undo.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Background coding agents in a product", "Dependency bumps, codemods and flaky-test fixes that end in a branch", "A queue of long agent jobs people check on later", "Opening pull requests from finished agent work"],
  examples: [
    { title: "Agent Tasks", controls: ["Demo", "Reset the list"], registry: ["agent-tasks", "button"] },
    { title: "Your task store", controls: ["Next start", "Fails once Works", "Last callback"], registry: ["agent-tasks", "segmented-control"] },
  ],
  registry: ["agent-tasks"],
  props: [
    {
      rows: [
        { name: "tasks", type: "AgentTask[]", description: "Ordered newest first. Once you pass it the card stops simulating: buttons only call back and your store changes the list. Leave it out for the self-running demo." },
        { name: "AgentTask", type: "{ id, title, repo, branch, baseBranch?, model, status, startedAt, finishedAt?, step?, steps?, files?, checks?, pullRequest?, error? }", description: "status is queued, setting-up, running, ready, merged, failed or cancelled. startedAt and finishedAt are epoch ms. step is the live line; steps feed the log. Line counts and the file count come from files; there is no totals field." },
        { name: "repositories", type: "{ name, branches, defaultBranch }[]", default: "four sample repositories", description: "Choices for the repository chip. Picking one resets the branch to its default." },
        { name: "models", type: "{ id, name, short? }[]", default: "Kestrel K2, Lumen 4 Pro, Nova 5, Corvid Mini", description: "Choices for the model chip; the first is the default. short is used on the chip when set." },
        { name: "onStart", type: "(request: { prompt, repo, branch, model }) => void | Promise<void>", description: "Start or ⌘/Ctrl+Enter in the field. A rejected promise keeps the prompt and shows its message under the composer. The demo calls it before its simulated run." },
        { name: "onCreatePullRequest", type: "(task) => PullRequestRef | Promise<PullRequestRef>", description: "For a task waiting for review; returns { number, url?, state? }. The button spins, then reads PR #n open; with a url it opens it on the next press. Throwing shows the message and Try again. A pullRequest on the task wins over the local result. Without it the button is left out; the demo counts up from #214." },
        { name: "onCancel / onRetry", type: "(task) => void", description: "Cancel shows on queued, setting-up and running tasks; Retry on failed and cancelled ones. In the demo the run stops, or starts over from queued in place." },
        { name: "onArchive", type: "(task) => void", description: "The card is hidden right away with a six-second Undo. Undo brings it back in this card only, so make archiving reversible in your backend too." },
        { name: "defaultFilter", type: '"all" | "active" | "review" | "closed"', default: '"all"', description: "Active holds queued, setting-up, running and failed tasks; review holds ready ones; closed holds merged and cancelled ones." },
        { name: "className", type: "string", description: "On the root section, up to 760px wide. Give it a max height and your own scrolling for long lists." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of tasks, repositories or models is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "A new task slides in as the first card and briefly flashes the accent colour so it is easy to spot",
    "The live step shimmers and crossfades to each new step; the elapsed time comes from one clock that ticks once a second and only while something runs",
    "Actions crossfade as a group when the status changes; Create PR holds its width while it spins and turns into PR #n open",
    "Filter counts roll like an odometer as tasks move between active, to review and closed",
    "An open card shows its step log next to its changed files once the panel is 600px wide; paths keep the file name and truncate the folder",
    "Archiving folds the card away and leaves an Undo line for six seconds",
    "The composer chips wrap under the field on narrow panels and the shortcut hint hides below 520px",
  ],
  states: [
    { state: "Queued", moves: "Card grows in with an accent flash", timing: "glide 410ms, 600ms flash" },
    { state: "Setting up / Running", moves: "Live step shimmers, crossfades on change; clock ticks", timing: "180ms swap, 1s tick" },
    { state: "Needs review", moves: "Diff stat, files and checks appear; actions crossfade", timing: "160ms" },
    { state: "Pull request", moves: "Spinner, then PR #n open in the same width", timing: "180ms swap" },
    { state: "Failed / Cancelled", moves: "Reason in text; Retry replaces Cancel", timing: "160ms" },
    { state: "Archived", moves: "Card folds away; Undo line for six seconds", timing: "120ms fold" },
    { state: "Start rejected", moves: "Prompt kept; alert under the composer", timing: "static" },
    { state: "Reduced motion", moves: "No shimmer, spinner rotation, flash, odometer or folds; states and focus moves stay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-run", title: "Agent Run", note: "One task followed live, step by step, with its diff." },
    { slug: "pull-request-bar", title: "Pull Request Bar", note: "The branch, its checks and merge readiness once the pull request exists." },
    { slug: "reviewable-diff", title: "Reviewable Diff", note: "Reading and deciding the change hunk by hunk." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The title row of every card toggles its details as a button (aria-expanded, aria-controls). Every state pairs an icon with words (Needs review, Failed with its reason, 3 checks passed), line counts are read as words, and the compact elapsed time is read as Running for 2 minutes 11 seconds.",
        "The filter is a tablist over one panel, and the chips are menus with radio rows, so screen readers hear which repository, branch and model is selected. Start stays focusable while the field is empty (aria-disabled), so focus never drops.",
        "When a pressed control is replaced, focus goes to its replacement: Cancel to Retry, Retry to Cancel, an archived card to its neighbour (or to the task field when the list empties) and Undo back to the restored card. If a running task finishes while its Cancel button has focus, focus moves to Create PR.",
        "A polite region speaks each start, cancel, retry, archive, restore and new pull request, including that the demo simulates runs and pull requests. Tasks the reader did not start finish quietly.",
      ],
    },
    {
      title: "Wiring a runner",
      paragraphs: [
        "Feed tasks from your store and patch them as your backend reports progress: queued, setting-up, running with step and a matching active entry in steps, then ready with files and checks. Write step as a few plain words, like the file being read or the command being run.",
      ],
    },
  ],
  whenToUse: ["Background agent jobs whose result is a branch and, later, a pull request.", "A queue of long agent jobs that people glance at for the live step, the time spent and whether it is done, rather than reading a transcript."],
  whenNotToUse: [
    "Following one live run with its tool calls and diff: use [Agent Run](/docs/agent-run).",
    "Moving work between columns by hand with agents on the same board: use [Agent Board](/docs/agent-board).",
    "Several agents splitting one job and merging the result: use [Agent Orchestrator](/docs/agent-orchestrator).",
  ],
};

export default meta;

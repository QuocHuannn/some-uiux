import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-run",
  title: "Agent Run",
  description:
    "One coding agent working through one task, in a single card. Each step lands in a list as it starts, the current one shimmers, and a tool step can be opened right there to read what went in and what came out. Before touching a file the agent halts on a small diff with a tab per file; you approve it, or reject it with a note and it tries once more. When it finishes, the steps shrink to a single line and a result takes their place: the closing message, the changed files with their line counts, the checks and a button that opens a pull request.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["An issue tracker or review tool that hands a ticket to an agent", "An editor side panel that shows a coding agent at work", "Onboarding that explains what an agent does before it writes", "A human approval gate in front of file edits"],
  examples: [
    { title: "Agent Run", controls: ["Starts", "When in view On the button", "Demo", "Reset the card"], registry: ["agent-run", "segmented-control", "button"] },
    { title: "From your runtime", controls: ["Pull request", "Fails once Opens", "Last callback"], registry: ["agent-run", "segmented-control"] },
  ],
  registry: ["agent-run"],
  props: [
    {
      rows: [
        { name: "task", type: "string", default: '"Show reading time on blog posts"', description: "The job the agent was given. It is the card heading and names the section." },
        { name: "model", type: "{ name: string; mark?: ReactNode }", default: '{ name: "Lumen 4 Pro" }', description: "Shown under the heading with a neutral spark unless you pass a mark. Only the name is read out." },
        { name: "run", type: "AgentRunState", description: "A live run: { status, elapsedMs, steps, result? }. With it the card draws exactly what you pass and every button only calls back; without it the card plays script." },
        { name: "script", type: "RunScript", default: "sampleScript", description: "The simulated run: steps with a duration, an optional counter total, input and output, and approval steps that carry a change plus an optional revised change. result and revisedResult are what the card reports at the end." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Starts the simulation when a third of the card first scrolls into view. Off shows a Start run button instead." },
        { name: "onApprove", type: "(change: ProposedChange) => void", description: "Approve was pressed on a waiting change; in the demo the agent goes on to write it." },
        { name: "onReject", type: "(change: ProposedChange, note: string) => void", description: "Reject was confirmed, with the note typed into the field (it may be empty). The simulation revises once and stops on a second rejection." },
        { name: "onOpenPullRequest", type: "() => Promise<PullRequest | void> | PullRequest | void", description: "Runs from the result's button and may return { number, url? }. A url turns the opened button into a link. Throwing shows the message and turns the button into Try again. Without it only the sample run has the button: it pretends to open #318 and says so." },
        { name: "onRestart", type: "() => void", description: "Called by the restart button in the header. A simulated run restarts by itself." },
        { name: "className", type: "string", description: "On the root section, which is at most 720px wide." },
        { name: "AgentRunStep", type: "{ id, kind, verb, target?, doneVerb, doneTarget?, status, ms?, progress?, io?, change?, note?, icon? }", description: "kind picks a glyph (think, read, search, edit, terminal, test, review). The label is derived: running shows verb and target, waiting shows Review and doneTarget, done shows doneVerb and doneTarget. status is running, waiting, done, rejected or stopped." },
        { name: "ProposedChange", type: "{ id, summary, files: { path, status?, lines: DiffLine[] }[] }", description: "DiffLine is { type: \"add\" | \"del\" | \"ctx\", old?, new?, text }. Line numbers come from old for removed lines and new for the rest." },
        { name: "useSimulatedRun", type: "(script, { running }) => { state, start, restart, approve, reject, skip, stop }", description: "The hook behind the simulation, for your own shell or tests. Pure steppers (startRun, advanceRun, approveRun, rejectRun, skipToGate, stopRun) are exported as well." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of task, script or run is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Steps open into the list on the glide curve; the current label shimmers, and on finishing it switches to the past tense with a check that draws itself",
    "Tool steps fold open to a mono block with the command and its output; a counter such as 7/11 ticks while tests run",
    "A step that needs approval shows its summary over a unified diff, one tab for each file; the panels share one grid cell, so switching files only crossfades and the card keeps its height",
    "Reject swaps the footer for a note field in place; Enter sends it, Escape puts the buttons back with focus on Reject",
    "Only working time counts on the timer, which holds still during a review, when the card scrolls away and in a background tab",
    "At the end the steps fold into one line you can reopen (unless the reader has one open), and the closing message fills in a few words at a time over text that is already laid out",
    "The pull request button holds all of its labels in one cell, so Opening… and the opened state never change its width",
  ],
  states: [
    { state: "Ready", moves: "Start run button (autoPlay off)", timing: "static" },
    { state: "Working", moves: "New step folds in; label shimmers; timer counts", timing: "glide 410ms" },
    { state: "Step done", moves: "Label crossfades to past tense; check draws", timing: "180ms" },
    { state: "Needs your review", moves: "Diff card rises in; clock pauses", timing: "180ms" },
    { state: "Sent back", moves: "Revise step, then a second review; a second Reject stops the run", timing: "1.5s revise" },
    { state: "Done", moves: "Steps fold to one line; result folds open; message fills in", timing: "260ms fold, 4 words / 34ms" },
    { state: "Pull request", moves: "Label crossfades Opening… → PR #318 is open, or Try again", timing: "100ms out, 160ms in" },
    { state: "Reduced motion", moves: "The run opens on its first review; no shimmer, fades or folds; Approve still plays the remaining steps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-plan", title: "Agent Plan", note: "The plan to agree on before the run starts." },
    { slug: "reviewable-diff", title: "Reviewable Diff", note: "When every hunk of a bigger change needs its own decision." },
    { slug: "pull-request-bar", title: "Pull Request Bar", note: "The branch and its checks after the pull request exists." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The task names the card's section, and the steps form an ordered list called Steps. Steps with details are buttons with aria-expanded and aria-controls, and every state is spoken as a word after the label (running, done, waiting for you), not only drawn as a check or a spinner.",
        "Screen readers hear Added or Removed before each changed line; the + and − signs are only drawn. Files switch as tabs (arrows, Home, End), and the hidden panel is inert. After Approve or Send back, focus lands on that step's own row; the note field takes focus when it opens; and a reader who has a step open or focused when the run ends keeps the whole list open, with focus untouched.",
        "Two polite regions announce progress (each step, the wait for review, the finish with its checks) and the pull request, including that the default one is simulated.",
      ],
    },
    {
      title: "Wiring a real agent",
      paragraphs: [
        "Map your runtime's events onto AgentRunState: push a step with status running when a tool starts, mark it done with ms when it returns, and add a step with status waiting and a change when the agent asks to write. Count elapsedMs only while the agent works. Set result once the status is done.",
      ],
    },
  ],
  whenToUse: ["One agent on one task, where a person approves the edit before anything is written.", "A product surface that turns a ticket into a pull request and wants to show the work on the way."],
  whenNotToUse: [
    "Several agents working on parts of one job: use [Agent Orchestrator](/docs/agent-orchestrator).",
    "A queue of background tasks you check on later: use [Agent Tasks](/docs/agent-tasks).",
    "Deciding every hunk of a large change: use [Reviewable Diff](/docs/reviewable-diff).",
    "Agreeing on the plan before anything runs: use [Agent Plan](/docs/agent-plan).",
  ],
};

export default meta;

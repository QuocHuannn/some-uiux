import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-review-a-finished-run",
  title: "Review a finished run flow",
  description: "Open a run that finished overnight, see what it cost and who did what, follow its calls to the one that failed, and grade what it told people. Steps: Overview, Trace, Review queue.",
  section: "Flows",
  category: "Agent flows",
  usedFor: ["Look back at an overnight run", "See spend against the budget", "Find the call that failed", "Grade what an agent told people", "Turn bad answers into eval cases"],
  examples: [
    { title: "Overview", controls: ["Restart"], registry: ["flow-review-a-finished-run"] },
    { title: "Trace", controls: ["Restart"], registry: ["flow-review-a-finished-run"] },
    { title: "Review queue", controls: ["Restart"], registry: ["flow-review-a-finished-run"] },
  ],
  registry: ["flow-review-a-finished-run", "run-overview", "run-trace", "run-review-queue"],
  props: [
    {
      title: "ReviewAFinishedRunFlow",
      rows: [
        { name: "run", type: "AgentRun", description: "The finished run: actors, calls, tasks and approvals. Overview and Trace read the same store." },
        { name: "title", type: "string", default: "\"Agent operations\"", description: "The run's name, over the overview." },
        { name: "breadcrumbs", type: "{ label, href? }[]", default: "Runs › Live", description: "The trail over the title." },
        { name: "budget", type: "number", default: "1", description: "USD the run was allowed to spend: the bar in the header and the budget card." },
        { name: "focusActor", type: "string", description: "The agent in the overview's side card. Default: whoever waits on you, else the busiest specialist, else the lead." },
        { name: "onShare", type: "() => void | string", description: "Share on the overview. Return a string to announce it." },
        { name: "agent / defaultAgent / onAgentChange", type: "string | null", default: "null", description: "The agent whose calls the trace shows; null shows every call. Kept across tabs when uncontrolled." },
        { name: "runs", type: "ReviewRun[]", description: "What the run told people, one review run each, in queue order." },
        { name: "labels", type: "ReviewLabel[]", default: "six common ones", description: "Error labels for a bad answer." },
        { name: "reviews / defaultReviews", type: "Reviews", description: "Reviews by run id, controlled or a starting point. Uncontrolled, the flow keeps them across tabs." },
        { name: "onReviewChange", type: "(runId, review) => void", description: "Every grade, label and ideal answer. Save it on your side." },
        { name: "onExport", type: "(cases) => Promise | void", description: "Adds Export to the queue: the graded answers as eval cases. A rejection shows its message." },
        { name: "empty", type: "ReactNode", description: "Replaces the queue's nothing-to-review state." },
        { name: "now", type: "number", description: "Fixes the trace and queue clocks, for tests and screenshots." },
        { name: "stage / defaultStage / onStageChange", type: "\"overview\" | \"trace\" | \"review\"", default: "\"overview\"", description: "Controlled or uncontrolled tab. Leave `stage` out and the flow keeps its own." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Overview", moves: "Status Done, elapsed time and spend against the budget over the call graph, the lead in the side card and the budget split by agent. The Trace tab follows the calls.", timing: "until a tab is picked" },
    { state: "Trace", moves: "Every call on one time axis, with the agents in a rail; the failed tag update is red with its error and the retry after it. Picking an agent filters the trace to its calls.", timing: "until a tab is picked" },
    { state: "Review queue", moves: "The replies the run sent, one per row. 1 grades good and opens the next, 2 grades bad; a bad one takes labels and the answer it should have given. Export sends the graded ones as eval cases.", timing: "until every reply is graded" },
    { state: "Empty", moves: "Nothing to grade: the queue shows its empty state, or yours.", timing: "stays" },
  ],
  worksWith: [
    { slug: "run-overview", title: "Run Overview", note: "Cost, elapsed time and the call graph: the first tab." },
    { slug: "run-trace", title: "Run Trace", note: "Every call in order, filtered by agent: the second tab." },
    { slug: "run-review-queue", title: "Run Review Queue", note: "Grade the answers and export eval cases: the third tab." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Feed `run` from your trace store: replay the run's events into `createAgentRun()` once and pass the same store to the flow; Overview and Trace read it together.",
        "Build `runs` from the messages the run sent, one review run per answer with its tool calls. Save `onReviewChange` to your eval store and send `onExport`'s cases to your eval suite; `onShare` copies a link to the run.",
      ],
    },
  ],
  whenToUse: ["A run finished without you and you want its cost, its calls and its answers in one place.", "Turning the bad answers of a run into eval cases while they are fresh."],
  whenNotToUse: ["The run is still going and may need you: use [Run Overview](/docs/run-overview) with Pause and Stop.", "Grading many runs that are not from one job: use [Run Review Queue](/docs/run-review-queue) on its own."],
};

export default meta;

export const flow: FlowSpec = {
  order: 9,
  domain: "agents",
  blocks: ["run-overview", "run-trace", "run-review-queue"],
  states: ["done", "error", "ready", "empty"],
  phone: false,
  steps: [
    {
      id: "overview",
      label: "Overview",
      hint: "Cost and call graph",
      caption: "The run's elapsed time and spend against the budget over its call graph, with one agent in the side card. The Trace tab follows its calls.",
      state: "done",
      data: ["run", "budget?", "breadcrumbs?"],
      callbacks: ["onShare()"],
    },
    {
      id: "trace",
      label: "Trace",
      hint: "Every call in order",
      caption: "Every call on one time axis with the agents beside it. The tag update that failed is red with its error, and the retry follows; pick an agent to see only its calls.",
      state: "error",
      data: ["run", "agent?"],
      callbacks: ["onAgentChange(id)"],
    },
    {
      id: "review-queue",
      label: "Review queue",
      hint: "Grade the answers",
      caption: "The replies the run sent, graded good or bad in one key; the refund reply is marked bad with the answer it should have given. Export turns the graded ones into eval cases.",
      state: "ready",
      data: ["runs", "labels?", "reviews?"],
      callbacks: ["onReviewChange(runId, review)", "onExport(cases)"],
    },
  ],
};

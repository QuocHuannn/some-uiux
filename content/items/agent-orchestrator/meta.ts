import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-orchestrator",
  title: "Agent Orchestrator",
  description:
    "A lead model breaks a goal into subtasks, sends each one to a worker lane and folds what comes back into a single summary. The plan is written line by line, a short packet runs down the connector when a lane is dispatched and back up when it returns, and each lane keeps its model, the tool it is using, one streaming line of output, tokens, cost and time in view. A limit on how many lanes run at once parks the rest in a visible queue, a failed call counts down to its retry, and the totals at the end set the wall time against running every subtask in turn.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: ["Showing a multi-agent run in a product", "Debug panels for parallel subagents", "Explaining what parallel agents save in time and cost", "Release, audit and research jobs split across models"],
  examples: [
    { title: "Agent Orchestrator", controls: ["Starts", "When in view On Run", "Demo", "Reset the card"], registry: ["agent-orchestrator", "segmented-control", "button"] },
    { title: "Your own run hook", controls: ["Reviews lane", "Gives up Returns", "Last callback"], registry: ["agent-orchestrator", "segmented-control"] },
  ],
  registry: ["agent-orchestrator"],
  props: [
    {
      rows: [
        { name: "goal", type: "string", default: '"Draft the release notes for version 3.2 of the field app"', description: "The job given to the lead. It heads the card and names the section, and the run hook receives it." },
        { name: "plan", type: "OrchestratorSubtask[]", default: "samplePlan", description: "{ id, title, instruction?, workerId? }. Lanes show their titles before a run and keep their places while the lead plans; the instruction is the plan line. A hook may plan different subtasks with its own plan events." },
        { name: "workers", type: "OrchestratorWorker[]", default: "Kestrel K2, Nova 5, Corvid Mini, Lumen 4 Pro", description: "{ id, name, mark? }. Each subtask goes to the worker its workerId names, or to whichever worker the dispatch event picks. The number of workers (at most 4) caps the limit control." },
        { name: "lead", type: "{ name: string; mark?: ReactNode }", default: '{ name: "Atlas Max 5" }', description: "Heads the flow and signs the summary." },
        { name: "run", type: "(context) => AsyncIterable<OrchestratorEvent>", default: "simulateOrchestration", description: "Gets { goal, plan, workers, concurrency(), signal } and yields OrchestratorEvent objects, described in the last row. Stop, Run again and unmounting all abort the signal. Left out, the sample plays a simulation and says so, and your own goal or plan has no Run button. Given alone, it waits for a goal, a plan or a press on Run." },
        { name: "concurrency / defaultConcurrency / onConcurrencyChange", type: "number", default: "3, or the number of workers when fewer", description: "How many lanes may run at once, from 1 to the number of workers (at most 4). context.concurrency() always returns the current limit, so a higher limit chosen mid-run lets waiting lanes start straight away." },
        { name: "autoStart", type: "boolean", default: "true", description: "Runs once when a third of the card first scrolls into view. Never with reduced motion; the Run button always works." },
        { name: "onComplete", type: "(result: OrchestratorResult) => void", description: "Fires after the summary lands, once per run, with the summary, total tokens and cost, wallMs, the one-at-a-time estimate (sequentialMs) and speedup, plus per-lane entries (the subtask and its worker, final status, text, ms, tokens and cost)." },
        { name: "className", type: "string", description: "On the root section, up to 880px wide." },
        { name: "OrchestratorEvent", type: "union", description: "usage carries increments, and without subtaskId it counts toward the lead. output appends to the lane's line; newLine starts a fresh one. error with retryInMs shows a countdown; retry puts the lane back to work. fail gives up on the lane." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of goal, plan, workers, lead or run is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Plan lines grow in one at a time, their words fading in a few at a time",
    "A dispatch sends a short coloured packet down to its lane and a result sends one back up to the summary; in the demo a lane only begins once its packet has arrived",
    "Branches and ports take the lane's colour once work reaches them; while every slot is taken, waiting lanes read Queued with their place in line and their branches turn dashed",
    "The tool label crossfades on every change and shimmers while it runs; the output line types out at a steady pace and drifts left beneath a faded edge once it outgrows the lane",
    "Elapsed times and the retry countdown come from one shared clock that writes text directly and stops when nothing runs, the card is off screen or the tab is hidden",
    "Lanes open to a transcript of tool calls, results and output; the totals fold open at the end with tokens and cost counting up",
    "From 720px of card width, as many as four lanes line up in one row; more lanes, or a narrower card, stack under one trunk",
  ],
  states: [
    { state: "Ready", moves: "Lanes show titles and Waiting for the plan", timing: "static" },
    { state: "Planning", moves: "Plan lines grow in, words fade in", timing: "260ms grow, 160ms words" },
    { state: "Dispatch", moves: "Packet down the connector; branch and port take the lane colour", timing: "460ms" },
    { state: "Queued", moves: "Dashed branch, hollow port, Queued, 2nd in line", timing: "300ms colour" },
    { state: "Retrying", moves: "Amber warning with a live countdown", timing: "ticks in seconds" },
    { state: "Returned", moves: "Packet back up; check and Returned after n tool calls", timing: "460ms" },
    { state: "Merging", moves: "Summary words fade in as they stream", timing: "160ms" },
    { state: "Done", moves: "Totals fold open; tokens and cost count up", timing: "320ms fold, 280ms count" },
    { state: "Reduced motion", moves: "No autostart, packets, shimmer, word fades or height travel; every label and announcement stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-run", title: "Agent Run", note: "One lane's worth of work, followed step by step." },
    { slug: "subagent-list", title: "Subagent List", note: "The same helpers as a compact list inside a chat thread." },
    { slug: "agent-lanes", title: "Agent Lanes", note: "The run laid out over time instead of as a flow." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card's heading is the goal; lead, lanes and summary follow in reading order as labelled parts. A lane toggles its transcript as a button (aria-expanded, aria-controls) whose name combines the subtask, the worker model and the current state, and every state pairs a glyph with words (Planned, Queued, 2nd in line, the running tool, a failure and its retry, Returned, Gave up, Stopped).",
        "For runs the reader starts, a polite region reports planning (noting the simulation), each return and retry, when merging begins, and the final totals. A run that started by itself on scroll stays quiet. Connectors, packets and plan dots are drawing only, so screen readers skip them.",
      ],
    },
    {
      title: "Writing a run hook",
      paragraphs: [
        "Order matters: plans come first; a lane's dispatch precedes its first tool call; each dispatched subtask ends with exactly one result or fail; summary text and done close the run. Read context.concurrency() before dispatching: a lane only reads Queued when every slot is busy, so if the hook dispatches past the limit, no queue appears.",
        "For the one-at-a-time figure the card takes the wall time, removes the span from the first dispatch to the last return, and adds back every lane's dispatch-to-return time; with a limit of 1 it comes out close to the wall time.",
      ],
    },
  ],
  whenToUse: ["A planner model hands work to several models at once, and readers want each one's progress, the failures and the time saved.", "Observability for a fan-out, fan-in agent job."],
  whenNotToUse: [
    "A single agent stepping through one task: use [Agent Run](/docs/agent-run).",
    "Helpers listed inside a chat message: use [Subagent List](/docs/subagent-list).",
    "Many independent background tasks that never merge: use [Agent Tasks](/docs/agent-tasks).",
    "Who started whom across a deep tree of agents: use [Agent Tree](/docs/agent-tree).",
  ],
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "subagent-list",
  title: "Subagent List",
  description: "The helpers an agent started, as one flat list in the thread: what each is doing right now, a progress bar, its clock, tokens and cost, Stop and Retry, and the lead agent underneath waiting to merge what they found.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: ["A research agent fanning out to parallel helpers", "Coding agents that split a change into subtasks", "Showing the cost of a fan-out as it happens", "Stopping one helper without stopping the run"],
  examples: [
    { title: "Subagent List", controls: ["Run", "Playing, Paused", "Interviews", "Works, Fails"], registry: ["subagent-list"] },
    { title: "Finished, with long names", controls: [], registry: ["subagent-list"] },
    { title: "Folded in a thread", controls: [], registry: ["subagent-list"] },
  ],
  registry: ["subagent-list"],
  props: [
    {
      rows: [
        { name: "agentsrequired", type: "Subagent[]", default: "required", description: "{ id, name, status, model?, progress?, activity?, task?, result?, elapsedMs?, tokens?, cost? }. status is \"queued\" | \"running\" | \"done\" | \"failed\" | \"stopped\". Without progress a running agent shows a moving bar." },
        { name: "lead", type: "{ name, model?, status: \"waiting\" | \"running\" | \"done\", note? }", description: "The agent that merges the results, under the list. Waiting, it says how many helpers are still busy." },
        { name: "onStop", type: "(id) => void", description: "Shows Stop on running and queued rows." },
        { name: "onRetry", type: "(id) => void", description: "Shows Retry on failed and stopped rows." },
        { name: "title", type: "ReactNode", default: "\"Subagents\"", description: "The heading. The line next to it counts done and failed helpers and adds up tokens and cost." },
        { name: "defaultOpen", type: "string[]", description: "Rows open at first. An open row shows the task, the result and the numbers." },
        { name: "collapsible", type: "boolean", default: "false", description: "Turns the heading into a button that folds the whole list away. Folded, the heading still counts the helpers that stopped (amber) and failed (red), so a problem is visible without opening it." },
        { name: "defaultCollapsed / collapsed / onCollapsedChange", type: "boolean / boolean / (collapsed) => void", default: "false", description: "Folded at first, or the fold as a controlled value." },
        { name: "helpers", type: "formatElapsed, formatTokens", description: "The same formatting the rows use: \"1m 04s\", \"12.4k\"." },
      ],
    },
  ],
  handles: [
    "Shows each helper's status as a glyph and a word for screen readers, so done, failed and stopped never rely on colour.",
    "Keeps one line per helper for what it is doing now, and the reason in red when it fails.",
    "Adds up tokens and cost across helpers in the header as they grow.",
    "Opens a row to read the task it was given and what it came back with.",
    "Says the done count politely as it changes; the bar is a real progressbar with its value.",
    "Moves focus to the heading button before folding a list that holds the focused control, so focus is never lost.",
  ],
  states: [
    { state: "Running", moves: "The ring spins; the bar fills", timing: "700ms per change" },
    { state: "Running, no progress", moves: "A short bar sweeps across", timing: "1.6s loop" },
    { state: "Open a row", moves: "The details fold open", timing: "200ms" },
    { state: "Fold the list", moves: "The chevron turns and the list folds under the heading", timing: "200ms" },
    { state: "Reduced motion", moves: "No spin or sweep; the bar jumps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-tree", title: "Agent Tree", note: "When helpers start helpers of their own and the nesting matters." },
    { slug: "agent-plan", title: "Agent Plan", note: "The steps of one agent, not several agents." },
    { slug: "flow-graph", title: "Flow Graph", note: "How the helpers' results feed into each other." },
  ],
  notes: [{ title: "Accessibility", paragraphs: ["Each row is a button with aria-expanded that opens the helper's details; Stop and Retry are separate buttons named for their helper. Status is a glyph plus a word read by screen readers.", "Every bar is a progressbar with a value, or \"In progress\" when there is none. The done and failed count is announced politely. Spin and sweep stop under reduced motion."] }, { title: "Numbers come from your run", paragraphs: ["Times, tokens and cost arrive from your run events; the list never runs a clock of its own."] }],
  whenToUse: ["An agent ran a handful of helpers in parallel and the person should see them in the thread."],
  whenNotToUse: [
    "Nested agents with approvals at every level: use [Agent Tree](/docs/agent-tree).",
    "Every agent in the workspace at once: use [Agent Fleet](/docs/agent-fleet).",
  ],
};

export default meta;

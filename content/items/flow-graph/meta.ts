import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "flow-graph",
  title: "Flow Graph",
  description: "An agent's steps as a small graph inside a reply: nodes on a grid with their state in a glyph and a word, arrows between them with optional labels, the running step pulsing, arrow keys to move between steps, and a full-size view to zoom and pan.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: ["Showing how an agent answered: which lookups ran in parallel and what fed the answer", "Pipelines with branches, retries and skipped steps", "A graph that grows step by step while the run goes", "Reading one step's result without leaving the thread"],
  examples: [
    { title: "Flow Graph", controls: ["Run", "Playing, Paused", "Past tickets", "Works, Times out", "Graph", "Whole plan, Grows"], registry: ["flow-graph"] },
    { title: "A finished pipeline with a skipped branch", controls: [], registry: ["flow-graph"] },
  ],
  registry: ["flow-graph"],
  props: [
    {
      rows: [
        { name: "nodesrequired", type: "FlowNode[]", default: "required", description: "{ id, label, column, row, state, meta?, detail? }. column is the order in time, row stacks parallel steps. state is \"done\" | \"active\" | \"pending\" | \"failed\" | \"skipped\"." },
        { name: "edgesrequired", type: "FlowEdge[]", default: "required", description: "{ from, to, label? }. Forward arrows curve right, arrows in the same column drop down, arrows back in time (a retry) loop underneath. An arrow into a step that has not started is dashed." },
        { name: "title", type: "ReactNode", default: "\"Run steps\"", description: "The heading, and the name of the graph for screen readers. Under it, a count per state." },
        { name: "visibleCount", type: "number", description: "Show only the first n nodes in the order given; new nodes fade in. Arrows to hidden nodes stay as faint guides." },
        { name: "selectedId / defaultSelectedId / onSelect", type: "string | null", description: "The selected step. Its label, state, meta and detail show in the panel under the graph and in the full-size view." },
        { name: "expandable", type: "boolean", default: "true", description: "Adds Expand: the same graph in a dialog with zoom (buttons, wheel, + and −, 0 to fit) and pan (drag, arrow keys)." },
        { name: "helpers", type: "edgePath, neighbour, FLOW_STATE_LABEL", description: "The edge geometry and the arrow-key rule, for drawing the same graph elsewhere." },
      ],
    },
  ],
  handles: [
    "Draws the arrows from the grid alone, with no measuring, so it renders the same on the server and the client.",
    "Makes every node a button: arrow keys move to the nearest step in that direction, Home and End jump to the ends, Enter selects; one Tab stop for the whole graph.",
    "Names each node with its state, its timing and the steps before it, so the shape of the run is readable without seeing it.",
    "Scrolls a wide graph inside its own frame at phone widths, and opens it full size to zoom and pan.",
    "Says the selected step's detail politely when it changes.",
  ],
  states: [
    { state: "Step appears", moves: "Fades and grows in from 96%", timing: "320ms" },
    { state: "Running step", moves: "A ring pulses out and fades", timing: "1.8s loop" },
    { state: "Select", moves: "A ring marks the node; the panel updates", timing: "Instant" },
    { state: "Reduced motion", moves: "No fade or pulse", timing: "0ms" },
  ],
  worksWith: [
    { slug: "subagent-list", title: "Subagent List", note: "The parallel steps as a list with progress." },
    { slug: "trace-waterfall", title: "Trace Waterfall", note: "The same run on a timeline, with durations." },
    { slug: "workflow-builder", title: "Workflow Builder", note: "When people edit the graph instead of reading it." },
  ],
  notes: [{ title: "Accessibility", paragraphs: ["The graph is a group named by its title; each node is a button named with its label, state, timing and the steps before it. One Tab stop: arrow keys move by position, Home and End jump to the ends, Enter or Space selects.", "The detail panel is a polite live region. The full-size view is a dialog (Escape closes, focus returns to Expand) whose viewport is focusable: arrow keys pan, + and − zoom, 0 fits."] }, { title: "Layout", paragraphs: ["Layout is yours: give each node a column and a row. A graph wider than five columns reads better in the full-size view."] }],
  whenToUse: ["An agent's run has branches or parallel steps and a list would hide how they connect."],
  whenNotToUse: [
    "Editing a workflow: use [Workflow Builder](/docs/workflow-builder).",
    "A straight list of steps: use [Agent Plan](/docs/agent-plan).",
  ],
};

export default meta;

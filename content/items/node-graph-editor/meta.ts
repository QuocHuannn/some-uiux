import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "node-graph-editor",
  title: "Node Graph Editor",
  description: "A node graph for wiring AI pipelines together, node by node. Nodes carry their own parameter widgets and typed ports, wires take the colour of their type and refuse the wrong ones, and Run shows each node working, cached, failed or skipped, with a preview inside it.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "Node Graph Editor",
      controls: [
        "`Press Run. Change the seed and run again: only what depends on it re-runs, the rest says cached. Set Upscale to 8x to see an error and the skipped node after it.`"
      ],
      registry: [
        "node-graph-editor"
      ],
    }
  ],
  registry: [
    "node-graph-editor"
  ],
  props: [
    {
      rows: [
        {
          name: "nodeTypesrequired",
          type: "NodeTypeDef[]",
          default: "required",
          description: "The registry: { type, title, inputs, outputs, widgets, preview, simulate }. A port is { id, label, type, required }, a type is any string (\"TEXT\", \"IMAGE\", \"MODEL\"; \"ANY\" fits everything). A widget is text, number (with a slider), select, seed (with Random) or toggle."
        },
        {
          name: "value / defaultValue / onChange",
          type: "Graph / Graph / (graph) => void",
          default: "empty",
          description: "{ nodes, edges }. A node is { id, type, x, y, title?, params }; an edge is { id, from, fromPort, to, toPort }. onChange runs after each edit: a drag reports once, when it ends; a widget reports as you change it."
        },
        {
          name: "run",
          type: "(job) => Promise<outputs | void>",
          default: "simulated",
          description: "Does the work of one node. The job has the node, its inputs by port, its params, progress(0..1) and an abort signal. Return { [port]: { value, preview? } }; throw to fail the node. Without it, each type's simulate runs with a short progress."
        },
        {
          name: "Run states",
          type: "idle, queued, running, done, cached, error, skipped",
          description: "Nodes run in topological order. The running node is lit and shows a progress bar. A node whose type, params and upstream values are unchanged since its last run is marked cached and does not call run. An error shows on the node and every node after it is skipped. Stop ends the run."
        },
        {
          name: "Preview",
          type: "{ kind: \"text\" | \"image\" | \"audio\" }",
          description: "What a node draws after a run: text, an image (a placeholder gradient from hue, or a src) or audio levels from 0 to 1."
        },
        {
          name: "portTypes / compatible",
          type: "Record<string, string> / (from, to) => boolean",
          default: "see text",
          description: "portTypes maps a type to a text colour class (the wire and the dots take currentColor, so light, dark and --su-accent apply). compatible decides which output type may feed which input type; the default is the same type or ANY."
        },
        {
          name: "readOnly",
          type: "boolean",
          default: "false",
          description: "View and run only: no moving, wiring, adding or deleting, and the widgets are locked."
        },
        {
          name: "mobileBelow",
          type: "number",
          default: "640",
          description: "Below this container width the canvas is view and run, with each node's parameters in a bottom sheet when you tap it."
        },
        {
          name: "onRunStateChange / label / className",
          type: "-",
          description: "Called as nodes change state. Give the root a height: the editor fills it."
        },
        {
          name: "Wires",
          type: "rules",
          description: "While you drag, inputs that do not fit dim and a hint says why. One input takes one wire: connecting to a wired input moves the wire. Nothing connects to itself, twice, across types or in a loop."
        },
        {
          name: "Pan and zoom",
          type: "pointer",
          description: "Drag the background to pan. Mouse: Ctrl + wheel zooms at the cursor. Trackpad: pinch zooms, two fingers pan. Touch: pinch and one-finger pan. A plain wheel only moves the canvas while it has focus, so the page still scrolls past it."
        },
        {
          name: "Keyboard",
          type: "canvas",
          description: "Tab walks every node's controls and ports. Enter on an output dot picks it, Tab to an input dot and Enter connects, Escape cancels. Click or focus the canvas, pick a wire or a node, Delete removes it. + - 0 zoom and fit."
        },
        {
          name: "a11y",
          type: "group",
          description: "Nodes are named groups with their state; ports say their type, whether they are required, and whether they are connected. Colour is never the only cue: the type is written next to each port. Changes and run results go to a polite status line. With reduced motion the wire flow, bar and fades stop."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Letting people wire an AI pipeline themselves: prompt, model, image, audio, each node with its own settings.",
    "Any flow where data has a type and a wrong connection should be refused before it runs, then shown running node by node."
  ],
  whenNotToUse: [
    "Agent workflows made of triggers, agents, tools and conditions: use [Workflow Builder](/docs/workflow-builder).",
    "Showing a running team of agents, view only: use [Agent Graph](/docs/agent-graph).",
    "Following when each step of a run happened: use [Trace Waterfall](/docs/trace-waterfall)."
  ]
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "trace-waterfall",
  title: "Trace Waterfall",
  description: "Every call of a run on one time axis: nested by who called whom, live bars, the input, output or error inline, filters and search, brush to zoom, and the critical path that set the total time.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Find the slow call",
    "Read a run's timeline",
    "Debug a failed span",
    "Compare agent calls",
    "Audit tool latency"
  ],
  examples: [
    {
      title: "Trace Waterfall",
      controls: [
        "Restart replay"
      ],
      registry: [
        "trace-waterfall"
      ],
    }
  ],
  registry: [
    "trace-waterfall"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "Read spans and actors live (useAgentSnapshot). Takes precedence over spans / actors."
        },
        {
          name: "spans / actors",
          type: "Span[] / Actor[]",
          default: "[]",
          description: "Plain data. Rows nest by caller: a call made by X sits under the call into X that was open when it started (lead → subagent → its tools)."
        },
        {
          name: "title",
          type: "ReactNode",
          default: "\"Trace\"",
          description: "Heading; names the region. Calls, failures and total time sit next to it."
        },
        {
          name: "defaultFilter",
          type: "\"all\" | \"errors\" | \"slow\"",
          default: "\"all\"",
          description: "Errors and Slow (> p90 of finished calls) keep each match's ancestors, dimmed, so the tree still reads. Search matches summary, tool, caller and error."
        },
        {
          name: "defaultCriticalPath",
          type: "boolean",
          default: "false",
          description: "Ring the chain that set the total time (the top call that ended last, then its child that ended last…); the rest dims."
        },
        {
          name: "maxHeight",
          type: "number",
          default: "460",
          description: "Body height before it scrolls."
        },
        {
          name: "virtualizeAbove",
          type: "number",
          default: "200",
          description: "Past this many visible rows only the rows in view are mounted; open rows are measured."
        },
        {
          name: "now",
          type: "number",
          description: "Clock override for tests and stills. Running bars otherwise grow on a 500ms tick with a linear transition."
        },
        {
          name: "toolbar",
          type: "boolean",
          default: "true",
          description: "The filter, search and critical-path controls. Set false for a small read-only view, such as a dashboard tile: the title and the count stay."
        },
        {
          name: "axisHint",
          type: "boolean",
          default: "true",
          description: "The \"Drag the axis to zoom\" hint over the labels. Set false for a still or a video, where it reads as chrome; brushing still zooms."
        },
        {
          name: "Mouse",
          type: "-",
          description: "Click a row: input / output / error inline. Chevron: collapse a subtree. Drag across the axis to zoom; double-click (or Reset zoom) to go back. A time cursor follows the pointer; bars show a tooltip."
        },
        {
          name: "Keyboard",
          type: "role=tree",
          description: "↑ ↓ Home End PageUp PageDown move, ← collapses (or goes to the parent), → expands (or goes to the first child), Enter / Space opens details. The axis takes Esc or 0 to reset zoom."
        }
      ]
    }
  ],
  handles: [
    "Nests rows by caller, lead agent then subagent then its tools, and colours each bar by agent with failures in red.",
    "Grows running bars live from one clock, writing the view and now into CSS variables so React renders only when the data changes.",
    "Opens a row inline into its input, output or error as highlighted JSON.",
    "Filters to All, Errors or Slow, where slow means above the p90 duration, and searches calls by text.",
    "Zooms by brushing the axis, and Escape or 0 resets it, and without a brush it shows the full run.",
    "Moves by keyboard: Up and Down between rows, Enter or Space to open, Left and Right to collapse or expand a subtree, and it virtualises past virtualizeAbove rows."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. Rows and bars paint as they are",
      timing: "none"
    },
    {
      state: "Rows reorder or collapse",
      moves: "Rows glide to their new place",
      timing: "280ms, ease in-out"
    },
    {
      state: "A new row arrives",
      moves: "It settles in from slightly above",
      timing: "280ms, ease out"
    },
    {
      state: "Row opens",
      moves: "The chevron turns and the detail shows",
      timing: "180ms, ease out"
    },
    {
      state: "Call finishes",
      moves: "Its duration label fades in",
      timing: "180ms, ease out"
    },
    {
      state: "Running bar",
      moves: "It grows with the clock on every frame",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Rows jump and labels appear at once",
      timing: "0ms"
    }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;

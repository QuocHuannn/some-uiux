import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-graph",
  title: "Agent Graph",
  description: "Agents and the tools they call as a live network. Each call travels as a light streak along the link, and the target lights up when it lands. Links stay hairline-thin; only the streak shows traffic.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Watch a run live",
    "See who called which tool",
    "Map a team of agents",
    "Spot a stuck agent",
    "Demo a multi-agent flow"
  ],
  examples: [
    {
      title: "Agent Graph",
      controls: [
        "Layout",
        "Tree Horizontal Center Radial",
        "Scenario",
        "10 nodes ~20 nodes ~45 nodes Grow from You",
        "Run the simulation Fixed frame",
        "Writer needs you Coder fails Replay intro"
      ],
      registry: [
        "agent-graph"
      ],
    }
  ],
  registry: [
    "agent-graph"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "Read actors, spans and links from a run. Takes precedence over the data props."
        },
        {
          name: "actors / spans / links",
          type: "Actor[] / Span[] / Link[]",
          default: "[]",
          description: "Plain data instead of a run."
        },
        {
          name: "layout",
          type: "\"tree\" | \"horizontal\" | \"center\" | \"radial\"",
          default: "\"tree\"",
          description: "How the graph is arranged. Radial: lead in the middle, You just above it, agents on an inner ring, tools packed just outside it beside their agent (elliptical rings shaped like a fixed frame); newcomers take the closest free spot."
        },
        {
          name: "intro / introSpeed",
          type: "\"grow\" | \"fade\" | false / number",
          default: "false / 180",
          description: "How the graph appears on first layout, after a reset or a new run. Grow reveals nodes from You outward: each link draws into its child, then the child pops in, siblings staggered, the whole reveal capped near 2.5s. Streaks wait for both ends. Off with reduced motion."
        },
        {
          name: "ref",
          type: "Ref<AgentGraphHandle>",
          description: "replayIntro() plays the intro again."
        },
        {
          name: "selectedId",
          type: "string | null",
          description: "Controlled selection. Leave undefined to let the graph manage it."
        },
        {
          name: "onActorSelect",
          type: "(actor | null) => void",
          description: "Fires when the detail popover opens or closes."
        },
        {
          name: "renderDetail",
          type: "(actor, spans) => ReactNode",
          description: "Replace the body of the detail popover."
        },
        {
          name: "header",
          type: "ReactNode | false",
          default: "\"Agent graph\"",
          description: "Title of the header bar, or false to hide it."
        },
        {
          name: "activityWindow",
          type: "number",
          default: "20000",
          description: "Window in ms of calls counted toward the calls/min readouts."
        },
        {
          name: "height / width",
          type: "number",
          default: "fits / container",
          description: "A fixed frame: the layout targets this box; if it still doesn't fit, the canvas scales down to fit (no scrollbars)."
        },
        {
          name: "fit",
          type: "\"contain\" | \"none\"",
          default: "\"contain\"",
          description: "With a fixed height: scale to fit, or the old sideways scroll."
        },
        {
          name: "zoomControls",
          type: "boolean | \"bottom-right\" | \"top-right\" | \"bottom-left\"",
          default: "true (\"bottom-right\") in a frame",
          description: "Zoom out / in / Fit in a corner; fitting keeps the graph clear of them, and they fade back while the pointer is on the canvas. ⌘/Ctrl + wheel or pinch zooms around the cursor, drag pans, double-click fits."
        },
        {
          name: "touch",
          type: "\"pan\" | \"scroll\"",
          default: "\"pan\"",
          description: "Touch in a frame. Pan: one finger pans, two pinch. Scroll: swipes scroll the page and the graph takes taps only. Use it in a long page, like a landing hero."
        },
        {
          name: "clock",
          type: "number",
          default: "Date.now()",
          description: "Clock for rates; without it the graph ticks every second."
        },
        {
          name: "formatSpend",
          type: "(n) => string",
          default: "$0.00",
          description: "How spend is shown."
        },
        {
          name: "mode",
          type: "\"agents\" | \"bipartite\"",
          default: "\"agents\"",
          description: "\"bipartite\" links people and agents only to the objects they touched (issues, docs, decisions), never to each other: a who-touched-what map."
        },
        {
          name: "objects",
          type: "GraphObject[]",
          description: "Bipartite mode: the issues, docs and decisions. Link them to actors with links or spans (actor \u2192 object)."
        },
        {
          name: "renderSubtitle",
          type: "(actor, spans) => ReactNode",
          description: "The line under a node's name. Default: an alert state, else actor.subtitle, else the model for agents and \"N calls/min\" for tools."
        },
        {
          name: "canvas",
          type: "\"grid\" | \"plain\"",
          default: "\"grid\"",
          description: "\"plain\" drops the dots and hairline grid, for a graph that sits on its page's own surface."
        },
        {
          name: "fitPad",
          type: "number",
          default: "0",
          description: "With fit \"contain\": px kept clear inside the frame's edges so badges on the outer nodes are not cut."
        }
      ]
    }
  ],
  handles: [
    "Lays agents and their tools out as a tree, horizontal, center or radial graph with the layout prop, and falls back to the tree below 520px.",
    "Sends a light streak along a link each time a new span starts, and the answer travels back once the span gets an outcome.",
    "Thickens a link by how many spans crossed it inside activityWindow, 20 seconds by default, so busy paths stand out.",
    "Opens a detail card on click or Enter with the agent's state, spend and last spans, closes it with Escape, and takes your own body through renderDetail.",
    "Pans by dragging empty canvas, zooms with ctrl or cmd plus wheel or a pinch, and fits the whole graph from the corner zoom buttons.",
    "Plays an optional intro that grows nodes outward from You, and replayIntro() on the ref runs it again."
  ],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every actor is a button labelled with its name, type, state, model, activity and call rate. Tab walks the tree in order and highlights the focused actor's neighbours; Enter opens the detail popover, Escape closes it and returns focus. A visually hidden list mirrors the graph, the needs-you / failed chips sit in a polite live region, and state is never shown by colour alone. Streaks and breathing stop under reduced motion."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;

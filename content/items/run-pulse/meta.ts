import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "run-pulse",
  title: "Run Pulse",
  description: "A small living agent graph for heroes and feature sections: the lead with a soft glow, agents around it, tools further out. Streaks run lead → agents → tools, arrivals glow, and a new tool grows in now and then.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "Agent product hero",
    "Multi-agent feature section",
    "Live run preview",
    "Tool ecosystem story"
  ],
  examples: [
    {
      title: "Run Pulse",
      controls: [
        "Speed",
        "1× 2×",
        "Pause"
      ],
      registry: [
        "run-pulse"
      ],
    }
  ],
  registry: [
    "run-pulse"
  ],
  props: [
    {
      rows: [
        {
          name: "lead",
          type: "{ name, model?, icon? }",
          default: "{ name: \"Lead\" }",
          description: "The centre tile, with a soft glow. model picks the logo (modelIcon); without one, initials."
        },
        {
          name: "agents",
          type: "{ name, model?, icon? }[]",
          default: "4 agents",
          description: "1–5 tiles around the lead, each in its AGENT_PALETTE colour."
        },
        {
          name: "tools",
          type: "{ name, icon?, agent? }[]",
          default: "6 tools",
          description: "Further out, up to 3 per agent. agent is an index or a name; otherwise round-robin. Logos via toolIcon."
        },
        {
          name: "grow",
          type: "{ name, icon? } | false",
          default: "{ name: \"Design\" }",
          description: "A tool that now and then grows in: the line draws from its agent, then the tile."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "1 = a 3.6s cycle."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Hold the scene."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\" | number",
          default: "\"md\"",
          description: "Max width: 320, 480, 640 or px. Tiles scale with the container."
        },
        {
          name: "run",
          type: "AgentRun",
          description: "Actors from the run become tiles (root agent in the middle); each new call fires one streak instead of the loop."
        },
        {
          name: "label",
          type: "string",
          default: "describes the team",
          description: "Accessible description (role=img)."
        },
        {
          name: "Motion",
          type: "-",
          description: "CSS only (transform, opacity, stroke-dashoffset). Pauses offscreen, in hidden tabs and on paused; prefers-reduced-motion shows a still, composed frame."
        }
      ]
    }
  ],
  handles: [
    "Draws a lead tile in the middle, one to five `agents` on an inner ellipse and up to three `tools` per agent on an outer one, all in a 480 x 300 box that scales with its container.",
    "Picks provider logos from each agent's `model` and from each tool's `name`, and falls back to initials when no logo is known.",
    "Attaches a tool to an agent by index or name through `agent`, and spreads the tools without one round-robin over agents that still have room.",
    "Runs light streaks from the lead to each agent and on to its tools, with an arrival glow where each one lands, and `speed` sets the cycle (1 is 3.6 seconds).",
    "Grows one extra node in now and then, its line drawing before its tile appears, and `grow` set to false removes it.",
    "Reads a real run when `run` is passed: the root agent becomes the lead, other agents and tools become tiles, and each new call fires one streak instead of the loop."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Idle loop",
      moves: "Streaks travel lead to agents to tools, and each tile glows on arrival, on a cycle set by `speed`",
      timing: "none"
    },
    {
      state: "New tool grows in",
      moves: "The line draws, the tile appears, then both fade, over four cycles",
      timing: "none"
    },
    {
      state: "Call in a live run",
      moves: "One streak and one arrival glow per new call, played once",
      timing: "none"
    },
    {
      state: "Offscreen, hidden tab or paused",
      moves: "Every loop stops where it is",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "All animation is removed and the composed frame stays",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "agent-graph",
      title: "Agent graph",
      note: "Pairs with it: the same run feeds both, one as a quiet hero scene and one as the working view."
    },
    {
      slug: "run",
      title: "Run",
      note: "Feeds it: the `run` prop reads its snapshot to place actors and fire a streak per span."
    },
    {
      slug: "hero",
      title: "Hero",
      note: "Pairs with it: it fits the visual slot beside a headline."
    }
  ],
  notes: [],
  whenToUse: [
    "A small living agent graph for a hero or feature section, with streaks from lead to agents to tools.",
    "Explaining your product's idea visually before the user has a real run."
  ],
  whenNotToUse: [
    "Showing a real run with clickable nodes: use [Agent Graph](/docs/agent-graph)."
  ]
};

export default meta;

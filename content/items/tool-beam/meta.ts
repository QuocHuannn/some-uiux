import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tool-beam",
  title: "Tool Beam",
  description: "Your product in the middle, the tools it connects to on both sides. Pulses flow in from the left and out to the right; hover a tool to focus its beam, click it to pause.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "Integrations section",
    "Connected tools hero",
    "Data flow story",
    "Connector overview"
  ],
  examples: [
    {
      title: "Tool Beam",
      controls: [],
      registry: [
        "tool-beam"
      ],
    },
    {
      title: "Records",
      controls: ["Speed", "Motion"],
      registry: [
        "tool-beam",
        "segmented-control"
      ],
    }
  ],
  registry: [
    "tool-beam"
  ],
  props: [
    {
      rows: [
        {
          name: "left",
          type: "{ name, icon? }[]",
          default: "Mail, Pagebook, Files",
          description: "Up to 4 tools feeding your product: pulses flow in."
        },
        {
          name: "right",
          type: "{ name, icon? }[]",
          default: "Huddle, Forge, Ticketry, Main DB",
          description: "Up to 4 tools your product acts on: pulses flow out."
        },
        {
          name: "hub",
          type: "ReactNode",
          default: "a layers glyph",
          description: "Your product's mark in the middle."
        },
        {
          name: "hubLabel",
          type: "string",
          default: "\"Your app\"",
          description: "Name used in the accessible label."
        },
        {
          name: "caption",
          type: "ReactNode",
          default: "\"N connected\"",
          description: "The pill under the hub."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "1 = one pulse every 2.4s per beam."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Hold every beam."
        },
        {
          name: "records",
          type: "boolean | { start?, label?, locale? }",
          default: "off",
          description: "Replaces the pulses with individual records: rings on the inbound beams, filled squares on the outbound ones, and a running total in the hub's pill. start is the first value of that total, label the noun after it (\"records\"), locale its digit grouping (\"en-US\")."
        },
        {
          name: "right[].share",
          type: "number",
          default: "1",
          description: "With records: the fraction of hub output a right tool gets, 0 to 1. At 0.25 it receives records 4, 8, 12 and so on, and its tile is tagged \"1 in 4\"."
        },
        {
          name: "Interaction",
          type: "-",
          description: "Hover or focus a tool to bring its beam forward; click it (aria-pressed) to pause that beam."
        },
        {
          name: "Motion",
          type: "-",
          description: "CSS only (transform, opacity, stroke-dashoffset); with records, one frame loop moves the records and writes the count. Pauses offscreen, in hidden tabs and on paused; prefers-reduced-motion shows a still, composed frame."
        }
      ]
    }
  ],
  handles: [
    "Places your product tile in the middle, up to four `left` tools that feed it and up to four `right` tools it acts on, joined by curved beams.",
    "Runs a bright pulse with a soft wide copy along every beam, staggered so no two start together, and `speed` sets the pulse period (1 is 2.4 seconds).",
    "Replaces the default stacked-layers mark with your own logo through `hub`, and names it with `hubLabel` for the accessible label.",
    "Shows a pill under the hub that reads \"N connected\" by default and takes any text through `caption`.",
    "Brings a beam forward on hover or focus of its tool and dims the others, and the beam pulses faster while it is focused.",
    "Turns each tool into a button with `aria-pressed`, so a click or Enter pauses that one beam and marks the tool with a small pause badge.",
    "With `records`, the left tools take turns emitting one record each; it rides its beam at constant speed, eased at both ends, and on reaching the hub raises the total and gives the hub a small bump. Each right tool then gets a copy unless its `share` skips this one, and a held tool is left out in both directions until resumed."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Beam pulses",
      moves: "Dashes run along each beam in a loop that runs on its own",
      timing: "none"
    },
    {
      state: "Hub halo and caption dot",
      moves: "The glow and the green dot breathe in a loop that runs on its own",
      timing: "none"
    },
    {
      state: "Tool hover or focus",
      moves: "The tile scales up and its shadow changes",
      timing: "280ms, ease out"
    },
    {
      state: "Beam focus",
      moves: "The other beams fade back, and the focused beam speeds up",
      timing: "none"
    },
    {
      state: "Beam held",
      moves: "Only that beam stops, and its tile gains a ring and a pause badge",
      timing: "none, at once"
    },
    {
      state: "Records (opt-in)",
      moves: "Hollow dots travel in, the hub bumps and the count rises, solid squares travel out and the receiving tool bumps",
      timing: "one record per beam each period, eased per leg"
    },
    {
      state: "Reduced motion",
      moves: "The loops are removed and the tile scale stops; with records the scene freezes with a ring part way along every live inbound beam and a square on every live outbound one",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "logo-cloud",
      title: "Logo cloud",
      note: "Pairs with it: a Logo cloud lists many names and Tool beam shows a few in motion."
    },
    {
      slug: "tool-call-card",
      title: "Tool call card",
      note: "Pairs with it: the tools drawn here are the ones whose calls the card then shows."
    },
    {
      slug: "run-pulse",
      title: "Run pulse",
      note: "Sibling illustration: it uses the same logo set and the same pause gate."
    }
  ],
  notes: [],
  whenToUse: [
    "Feature sections about integrations: your product in the middle, the tools it connects around it.",
    "Landing pages where hovering a tool should highlight its connection.",
    "With `records`, a routing or sync story: everything coming in is tallied in one place, and some outputs see every item while others see a fraction."
  ],
  whenNotToUse: [
    "A plain list of supported tools: a logo grid reads faster.",
    "Model providers drifting by: use [Model Reel](/docs/model-reel)."
  ]
};

export default meta;

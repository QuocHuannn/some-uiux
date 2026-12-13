import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cost-meter",
  title: "Cost Meter",
  description: "What a run costs while it streams. The dollars and the token count roll like an odometer, turning only the places that change; the rate comes from the last two seconds, the split shows input, cached and output, and a budget line warns at 80%. When the stream ends, the numbers stay.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "The bill of one run, live",
    "A per-run budget",
    "Model cost next to an answer",
    "Cached versus fresh input"
  ],
  examples: [
    {
      title: "Cost Meter",
      controls: [
        "Model",
        "Large Small",
        "Budget $0.12"
      ],
      registry: [
        "cost-meter"
      ],
    }
  ],
  registry: [
    "cost-meter"
  ],
  props: [
    {
      rows: [
        {
          name: "usagerequired",
          type: "{ input, output, cached? }",
          default: "required",
          description: "Tokens so far. Pass new counts as the run streams; the meter works out the rest."
        },
        {
          name: "pricerequired",
          type: "{ input, output, cached? }",
          default: "required",
          description: "US dollars per million tokens. Cached input is billed at the input price when it has none."
        },
        {
          name: "streaming",
          type: "boolean",
          default: "false",
          description: "The run is live: the dot is lit and the rate shows. Turning it off announces the total once."
        },
        {
          name: "budget",
          type: "number",
          description: "A cap for this run in dollars. Amber from 80%, red past it with the overspend named."
        },
        {
          name: "label",
          type: "string",
          default: "\"This run\"",
          description: "The run's name in the header and in the region's label."
        },
        {
          name: "Format",
          type: "-",
          description: "Four decimals under $1, three under $10, two above, so a streaming run always shows a digit turning."
        },
        {
          name: "Motion",
          type: "-",
          description: "Dollars and tokens on the motion lib's Odometer (MOTION.travel, carried from the right); the split and the budget bar resize on the slow token, ease in-out. Reduced motion: numbers change at once."
        }
      ]
    }
  ],
  handles: [
    "Prices input, cached input and output separately from per-million rates and adds them up as the counts come in.",
    "Rolls the dollars and the token count like an odometer, turning only the places that changed and carrying from the right.",
    "Shows four decimals under a dollar and three under ten, so a streaming run always has a digit moving.",
    "Reads tokens per second from the last two seconds of counts and drops the rate when the stream stops.",
    "Draws the input, cached and output split as one thin bar, with each share's tokens and dollars under it.",
    "Puts a budget line under the numbers: amber from 80%, red past it with the overspend in dollars."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing",
      timing: "none"
    },
    {
      state: "Streaming",
      moves: "Changed places roll up from below",
      timing: "420ms, ease out, roll"
    },
    {
      state: "Split or budget changes",
      moves: "The bars resize",
      timing: "280ms, ease in-out"
    },
    {
      state: "Finished",
      moves: "The rate becomes Done and the total is announced",
      timing: "none on the numbers: they stay"
    },
    {
      state: "Reduced motion",
      moves: "Numbers change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "usage-meter",
      title: "Usage Meter",
      note: "Spend across many runs or agents, with limits."
    },
    {
      slug: "context-window",
      title: "Context Window",
      note: "How full the context is, beside what the run costs."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing what one agent or chat run costs while it streams, next to the answer.",
    "A per-run budget where people should see the spend climb before it crosses the line."
  ],
  whenNotToUse: [
    "Spend across many runs, agents or a month: use [Usage Meter](/docs/usage-meter).",
    "How full the model's context is: use [Context Window](/docs/context-window)."
  ]
};

export default meta;

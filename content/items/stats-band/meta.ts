import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stats-band",
  title: "Stats Band",
  description: "Three or four headline numbers that count up as the band scrolls into view, with labels and a footnote for where the numbers come from.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Runs per day",
    "Uptime proof",
    "Usage milestones",
    "Headline numbers"
  ],
  examples: [
    {
      title: "Stats Band",
      controls: [
        "Tone",
        "Plain Card Divided",
        "Count",
        "3 stats 4 stats",
        "Visuals"
      ],
      registry: [
        "stats-band"
      ],
    }
  ],
  registry: [
    "stats-band"
  ],
  props: [
    {
      rows: [
        {
          name: "stats",
          type: "{ value, label, prefix?, suffix?, format?, detail?, visual?, context? }[]",
          description: "value is a number; format takes Intl.NumberFormat options (compact, decimals, currency). Labels key the list."
        },
        {
          name: "stats[].visual",
          type: "{ kind: \"trend\", values } | { kind: \"bars\", values } | { kind: \"distribution\", bins, marker? }",
          description: "A tiny proof chart under the number, in one ink colour. trend: a line over time. bars: one bar per period (scaled between the lowest and highest value, e.g. daily uptime). distribution: a histogram; marker (0 to 1) is where the number sits."
        },
        {
          name: "stats[].context",
          type: "ReactNode",
          description: "A line that fades in on hover or focus where a mouse is present, and is always shown on touch screens. Its space is reserved, so nothing moves. The cell takes focus when it has one."
        },
        {
          name: "footnote",
          type: "ReactNode",
          description: "Where the numbers come from, and when."
        },
        {
          name: "tone",
          type: "\"plain\" | \"card\" | \"divided\"",
          default: "\"plain\"",
          description: "Numbers on the page with a hairline on the left, a framed panel with dividers, or a hairline grid."
        },
        {
          name: "eyebrow / title / lead",
          type: "ReactNode",
          description: "An optional heading."
        }
      ]
    }
  ],
  handles: [
    "Shows 3 or 4 headline numbers, each with a value, a label, a prefix, a suffix and Intl.NumberFormat options such as compact notation.",
    "Rolls every number up from 0 with NumberTicker when the band scrolls into view; the server HTML already holds the final numbers, so they read right before JS runs.",
    "Draws a small proof visual under a number: a trend line, daily bars scaled between the lowest and highest value, or a distribution with a marker.",
    "Reveals a context line on hover or focus where a mouse is present, shows it always on touch screens, and reserves its space so nothing moves.",
    "Makes a cell with a context line focusable, so keyboard users reach the same line.",
    "Comes in plain, card and divided tones, and adds a footnote under the band for the source of the numbers."
  ],
  states: [
    {
      state: "Scrolls into view",
      moves: "Each number counts up from 0 to its value",
      timing: "none"
    },
    {
      state: "Context line, hover or focus",
      moves: "The line fades in where a mouse is present",
      timing: "180ms, ease out"
    },
    {
      state: "Touch screen",
      moves: "The context line is already visible",
      timing: "none"
    },
    {
      state: "Proof visual",
      moves: "The trend, bars or histogram paint as they are",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The final numbers show at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "number-ticker",
      title: "Number ticker",
      note: "Installed with it. Each value is a NumberTicker with its own format."
    },
    {
      slug: "chart",
      title: "Chart",
      note: "Installed with it. The trend visual is the Sparkline that ships in the chart item."
    },
    {
      slug: "logo-cloud",
      title: "Logo cloud",
      note: "Pairs with it: logos name who uses it and the band says how much."
    }
  ],
  notes: [],
  whenToUse: [
    "Three or four numbers that make a point, like usage, uptime or time saved, with a footnote for the source."
  ],
  whenNotToUse: [
    "Live metrics that change while someone reads: use a dashboard: use [Agent Ops Dashboard](/docs/dashboard-agent-ops).",
    "Numbers you cannot source."
  ]
};

export default meta;

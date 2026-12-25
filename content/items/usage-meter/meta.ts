import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "usage-meter",
  title: "Usage Meter",
  description: "Credits, tokens or spend against a plan: a stacked bar by category, agent or model, plan limits, a daily sparkline and when it resets. Point it at a run and it follows the spend live.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "Usage Meter",
      controls: [
        "Live meter",
        "Per agent Per model",
        "Run the simulation"
      ],
      registry: [
        "usage-meter"
      ],
    },
    {
      title: "Storage",
      controls: [],
      registry: [
        "usage-meter"
      ],
    }
  ],
  registry: [
    "usage-meter"
  ],
  props: [
    {
      rows: [
        {
          name: "title / plan",
          type: "ReactNode",
          default: "\"Usage\" / -",
          description: "Heading (names the region and the meter) and a plan badge next to it."
        },
        {
          name: "total",
          type: "number | null",
          description: "The cycle's budget. Leave out for unlimited: the bar shows the breakdown only and the status says Unlimited."
        },
        {
          name: "used",
          type: "number",
          default: "sum of segments",
          description: "Used so far, if it differs from the sum of the segments."
        },
        {
          name: "segments",
          type: "{ id, label, value, color?, icon? }[]",
          description: "The used amount split up. Colours default to the agent palette. Legend shows value and % of used; hover, focus or ← → highlight a segment (announced politely)."
        },
        {
          name: "run / groupBy",
          type: "AgentRun / \"agent\" | \"model\"",
          default: "- / \"agent\"",
          description: "Derive segments live from a run: Actor.spend per agent (same colours as every other component) or per model provider with its logo. The bar grows smoothly as spend ticks."
        },
        {
          name: "unit / formatValue",
          type: "\"credits\" | \"tokens\" | \"usd\" | string / (n) => string",
          default: "\"credits\"",
          description: "Any plural noun works (\"runs\", \"GB\"). usd uses formatUsd. formatValue formats the number; the unit word is still added."
        },
        {
          name: "warnAt",
          type: "number",
          default: "0.8",
          description: "Share that switches to warn; limit at 100%. States are spelled out: \"92% used · 800 tokens left\", \"Limit reached\". A hairline marks the threshold on the bar."
        },
        {
          name: "resetsAt / now",
          type: "Date | string | number",
          description: "\"Resets in 9 days\", exact date in a tooltip. now fixes the clock for tests."
        },
        {
          name: "limits",
          type: "{ id, label, used, total?, unit?, formatValue?, detail?, action? }[]",
          description: "Thin meters for other quotas. No total: \"Unlimited\" on a striped track. Almost full / Full in words. With a detail or an action the row opens in place (one at a time, 180ms fold): the detail, and one action { label, onAction, workingLabel?, doneLabel? } that runs in the row as an Action Button."
        },
        {
          name: "daily",
          type: "{ date, value, future? }[]",
          description: "Bar sparkline with a tooltip per day; days after today are flat stubs. A date of a day alone, \"2026-12-08\", is that day for everyone; a moment counts on the reader's calendar."
        },
        {
          name: "period / defaultPeriod / onPeriodChange",
          type: "\"7d\" | \"30d\" | \"cycle\"",
          default: "\"7d\"",
          description: "Sparkline range (SegmentedControl). 7d / 30d show the last days up to today; cycle shows the whole cycle."
        },
        {
          name: "onUpgrade / upgradeLabel / topUpLabel",
          type: "(state) => void / string",
          default: "- / \"Upgrade\" / \"Add credits\"",
          description: "Shows the call to action: quiet Upgrade while ok, a primary Add credits at warn or limit."
        },
        {
          name: "a11y",
          type: "role=meter",
          description: "aria-valuetext like \"7,420 of 10,000 credits\"; the card is a region labelled by its title."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Credits, tokens or spend against a plan limit, broken down by category, agent or model.",
    "Settings and billing pages, or following one run's spend live."
  ],
  whenNotToUse: [
    "How full a model's context window is: use [Context Window](/docs/context-window).",
    "A single live number such as cost so far: use [Number Ticker](/docs/number-ticker)."
  ]
};

export default meta;

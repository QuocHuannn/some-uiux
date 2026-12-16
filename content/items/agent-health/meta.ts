import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-health",
  title: "Agent Health",
  description: "One card that answers whether an agent is OK and what to do next. A 0-100 gauge with its change since the last period and a countdown to the next milestone, five signals with sparklines, a summary written from them by your model, and a single recommended action.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["An agent or deployment page: is it OK and what to do next", "A customer account or renewal page: health score, renewal countdown, the signals behind the score and one next step, such as fixing a broken integration"],
  examples: [
    {
      title: "Agent Health",
      controls: [],
      registry: [
        "agent-health"
      ],
    },
    {
      title: "Controlled period",
      controls: [],
      registry: [
        "agent-health"
      ],
    },
    {
      title: "Error states",
      controls: [],
      registry: [
        "agent-health"
      ],
    },
    {
      title: "Customer account",
      controls: [],
      registry: [
        "agent-health"
      ],
    }
  ],
  registry: [
    "agent-health"
  ],
  props: [
    {
      rows: [
        {
          name: "agentrequired",
          type: "{ name, environment?, owner?, mark? }",
          default: "required",
          description: "Who the card is about: the name, an environment badge such as production (or a plan), an owner line (shown as given when it contains a colon, such as \"Enterprise: $184,000 ARR\"), and an optional mark before the name, such as a customer's logo."
        },
        {
          name: "periodsrequired",
          type: "Record<string, HealthPeriod>",
          default: "required",
          description: "The data by period key, in the order of the switch. 24h, 7d, 30d and 90d get their own labels; any other key is shown as it is. A period is { score, previousScore?, signals, milestone?, summary?, action? }. With one period there is no switch."
        },
        {
          name: "signals",
          type: "HealthSignal[]",
          default: "per period",
          description: "Any count. { id, label, description, value, values, kind?, icon?, href? } plus a status: give `status`, or `current` with `thresholds: { good, risk }` and it is worked out (good above risk means higher is better, below means lower is better). Give every period the same number of points per sparkline so the lines can animate."
        },
        {
          name: "period / defaultPeriod / onPeriodChange",
          type: "string / string / (key) => void",
          default: "first key",
          description: "Controlled and uncontrolled. Changing the period stops a running summary or action and shows the new period's own summary text and next step."
        },
        {
          name: "summarize",
          type: "(input, signal) => Promise<string> | AsyncIterable<string>",
          description: "Your model call. The input is plain data: agent, period, score, band, each signal with its status and description, and the milestone. Return the text, or yield chunks to stream it. Honour `signal`: Stop aborts it. While it runs the card shows a thinking state, then the text as it arrives. Without it, only a summary you pass in the period is shown."
        },
        {
          name: "model",
          type: "string",
          description: "Neutral text under a summary: Written by <model> from the signals above."
        },
        {
          name: "onAction / onSecondary",
          type: "(action, input, signal) => Promise<string | void> / (action) => void",
          description: "Runs the recommended action. The button shows a pending state; resolve (optionally with the text for the done line) or throw to show the message and Try again. onSecondary is the quieter button, for example open the failing runs."
        },
        {
          name: "milestone",
          type: "{ label, date, startedAt? }",
          description: "The countdown reads label + in 12 days. With startedAt there is a progress bar for how far along the stretch is."
        },
        {
          name: "asOf",
          type: "Date | string | number",
          default: "now",
          description: "The moment the countdown counts from. Fix it for tests and demos."
        },
        {
          name: "cuts",
          type: "{ healthy, watch }",
          default: "80, 60",
          description: "Score at or above healthy is Healthy; at or above watch is Watch; below is Needs attention."
        },
        {
          name: "Motion",
          type: "period switch",
          description: "The gauge, the score and every sparkline move from the old values to the new in 280 ms. It plays only on a change, with reduced motion the new values appear at once, and a different number of points snaps instead of animating."
        },
        {
          name: "a11y",
          type: "section",
          description: "The gauge has a text equivalent (score, band and change). Colour is never the only cue: every signal states its status in words, and the change carries its sign. The summary and the action announce their state in a polite live region; errors use an alert."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A page for one agent or deployment where someone needs to know at a glance if it is fine and what to do about it.",
    "A review of an agent after a change, with the signals that moved and one recommended step such as a rollback.",
    "Preparing a renewal call for one customer account: what counts is the overall score, the days left on the contract and which signals pull it down, not a wall of numbers."
  ],
  whenNotToUse: [
    "Many agents over time in one view: use [Agent Fleet](/docs/agent-fleet).",
    "Spend and quota against a plan: use [Usage Meter](/docs/usage-meter).",
    "Pass and fail results for an eval run: use [Eval Suite](/docs/eval-suite).",
    "A portfolio of many accounts: use [Data Table](/docs/data-table) with a score column."
  ]
};

export default meta;

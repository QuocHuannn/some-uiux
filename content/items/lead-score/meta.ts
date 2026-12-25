import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "lead-score",
  title: "Lead Score",
  description: "A lead's score and the reasons behind it. A ring with the band, a trend and sparkline, the top reasons as signed bars with their source, and a Why did it change? button that asks a model through a callback you supply. The score and the signals come in as props.",
  section: "Blocks",
  category: "CRM",
  usedFor: [
    "Lead scoring",
    "Account health",
    "Renewal risk",
    "Sales handoff",
    "Intent signals"
  ],
  examples: [
    {
      title: "Lead Score",
      controls: [
        "Lead",
        "Rising Cooling New",
        "Why did it change? Fail the next answer"
      ],
      registry: [
        "lead-score"
      ],
    },
    {
      title: "Next to a record header",
      controls: [],
      registry: [
        "lead-score"
      ],
    }
  ],
  registry: [
    "lead-score"
  ],
  props: [
    {
      rows: [
        {
          name: "score",
          type: "number",
          description: "0 to 100. A value outside that range, or not a number, is clamped."
        },
        {
          name: "signals",
          type: "{ id, label, weight, source?, detail? }[]",
          description: "The reasons. weight is -100 to 100: positive adds to the score, negative takes away. Drawn largest effect first."
        },
        {
          name: "history",
          type: "{ at, score }[]",
          description: "Scores over time, oldest first. Two or more points draw the sparkline and set the trend. at is a moment, written as the reader's day (in UTC in server HTML); a day alone, \"2026-11-06\", is that day for everyone."
        },
        {
          name: "previousScore",
          type: "number",
          description: "The score before the last run, for a trend when there is no history."
        },
        {
          name: "maxSignals",
          type: "number",
          default: "5",
          description: "Reasons shown before Show all."
        },
        {
          name: "onExplain",
          type: "(ctx, signal) => Promise<{ summary, changes }>",
          description: "Draws Why did it change?. ctx has from, to and the signals as shown. changes is { label, delta, source? }[]. Cancel aborts the signal; a late or unreadable answer is dropped or shown as an error."
        },
        {
          name: "title / subject",
          type: "string",
          default: "\"Lead score\"",
          description: "The heading and the line under it."
        }
      ]
    }
  ],
  handles: [
    "Shows a score from 0 to 100 as a ring with its band (cold, warm or hot) and the number, and clamps a value that is out of range.",
    "Draws the trend as a signed change since the first point of the history, with a sparkline, or since the last run when there is no history.",
    "Lists the top reasons as bars from a centre line: points added to the right in green, points taken away to the left in red, each with its weight as text and its source.",
    "Shows five reasons and a Show all control for the rest, largest effect first.",
    "Asks an async callback why the score moved, with a loading line and Cancel, an error with Try again, and the answer with the points each reason moved it by.",
    "Drops a late or unreadable answer and never changes the score itself: the model output is a prop."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The ring, number and bars paint as they are",
      timing: "none"
    },
    {
      state: "Score changes",
      moves: "The ring and the number move to the new value, the bars follow",
      timing: "280ms, ease in-out"
    },
    {
      state: "Why did it change?",
      moves: "The panel folds open under the button, first as a loading line",
      timing: "180ms, ease out"
    },
    {
      state: "Cancel or Close",
      moves: "The panel folds shut",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "record-header",
      title: "Record Header",
      note: "The score sits beside the header of the same lead."
    },
    {
      slug: "deal-pipeline",
      title: "Deal Pipeline",
      note: "Show the score on a card, or sort a stage by it."
    },
    {
      slug: "record-timeline",
      title: "Record Timeline",
      note: "The events behind the signals."
    },
    {
      slug: "agent-loader",
      title: "Agent Loader",
      note: "The waiting line while the model compares signals."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing why a model rates a lead or an account the way it does, with the evidence and where it came from.",
    "Letting a rep ask for the reason a score moved before they call."
  ],
  whenNotToUse: [
    "A plain progress ring with no reasons: use [Goal Rings](/docs/goal-rings).",
    "The contact or company header of the record: use [Record Header](/docs/record-header).",
    "A change in the stage of a deal: use [Deal Pipeline](/docs/deal-pipeline)."
  ]
};

export default meta;

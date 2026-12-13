import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "eval-score",
  title: "Eval Score",
  description: "One 0 to 100 score for an AI eval, made of weighted sub-scores: a rounded gauge, a rating, a stepper between runs and a row for each sub-score. Point at a row or a segment to bring it forward.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "An eval report for a model or an agent",
    "A score made of weighted parts",
    "Comparing the last few runs of one eval"
  ],
  examples: [
    {
      title: "Eval Score",
      controls: [
        "Shape",
        "Arc Ring"
      ],
      registry: [
        "eval-score"
      ],
    }
  ],
  registry: [
    "eval-score"
  ],
  props: [
    {
      rows: [
        {
          name: "title / description",
          type: "ReactNode",
          description: "The card header."
        },
        {
          name: "runs",
          type: "{ label, date?, criteria }[]",
          description: "Runs, oldest first; the latest shows first. Each criterion is { label, note?, score, max, color? }. The segment's length is its max."
        },
        {
          name: "run / defaultRun / onRunChange",
          type: "number / number / (index) => void",
          default: "latest",
          description: "Control the shown run from outside, or just listen."
        },
        {
          name: "ratings",
          type: "{ min, label }[]",
          default: "90 Excellent, 75 Good, 50 Fair, 0 Needs work",
          description: "The label is the one with the highest min the score reaches."
        },
        {
          name: "shape",
          type: "\"arc\" | \"ring\"",
          default: "\"arc\"",
          description: "A half circle or a full ring."
        },
        {
          name: "rounded",
          type: "boolean",
          default: "true",
          description: "Round the ends of the segments."
        },
        {
          name: "size",
          type: "number",
          default: "320",
          description: "The gauge's width in px, at most; it shrinks with the card."
        },
        {
          name: "onSelect",
          type: "(index, criterion) => void",
          description: "Makes the segments and rows pressable."
        }
      ]
    }
  ],
  handles: [
    "Turns the sub-scores into one 0 to 100 score: points earned over points available. A segment's length is its max, so the weights are the maxes.",
    "Draws each segment with rounded ends and a faint track in its own colour, the earned part filling it, on a half arc or a full ring.",
    "Writes the rating from the thresholds you pass: the label with the highest minimum the score reaches.",
    "Steps between runs with previous and next buttons; the arcs, bars and numbers ease to the new run together.",
    "Pointing at or focusing a row or a segment dims the others, like Goal rings. Every row is a button that says its score, its max and its note to screen readers."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The gauge paints its final state",
      timing: "none"
    },
    {
      state: "Run changes",
      moves: "Segments, bars and the score ease to the new run",
      timing: "280ms, ease in-out"
    },
    {
      state: "Rating changes",
      moves: "The label settles in with a 4px rise",
      timing: "180ms, ease out"
    },
    {
      state: "Row or segment in focus",
      moves: "The others drop to low opacity",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Every change lands at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "chart",
      title: "Chart",
      note: "The donut's rounded ends and partial slices are the same drawing, usable alone."
    },
    {
      slug: "goal-rings",
      title: "Goal rings",
      note: "The same shared focus between a chart and its list."
    },
    {
      slug: "animated-number",
      title: "Animated number",
      note: "Installed with it: the score rolls."
    }
  ],
  notes: [],
  whenToUse: [
    "The result of an eval run: one score from weighted parts, with the parts under it.",
    "Showing whether the last run beat the one before."
  ],
  whenNotToUse: [
    "Goals in different units: rings read better: use [Goal Rings](/docs/goal-rings).",
    "A trend over many runs: use [Chart](/docs/chart).",
    "One value against one limit: use [Progress](/docs/progress)."
  ]
};

export default meta;

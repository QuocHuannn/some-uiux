import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-leaderboard",
  title: "Model Leaderboard",
  description: "Models ranked by score or Elo per task: rank with its movement, a confidence-interval bar on a shared axis, win rate, votes, cost and latency columns that sort, a task filter, your model marked with a tint and a badge, rows that glide to their new place, and a narrow card that scrolls the table under a sticky model column.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "An internal arena: Elo from blind pairwise votes, per task",
    "Eval pass rates of candidate models before a switch",
    "Your fine-tuned model against hosted ones on price and speed",
    "Any ranked list of models with an uncertainty per score",
  ],
  examples: [{ title: "Model Leaderboard", controls: ["Data"], registry: ["model-leaderboard"] }],
  registry: ["model-leaderboard"],
  props: [
    {
      rows: [
        { name: "models", type: "LeaderboardModel[]", default: "required", description: "{ id, name, provider?, icon?, scores, cost?, latency? }; scores maps a task id to { score, ci?, winRate?, votes?, previousRank? }." },
        { name: "label", type: "string", default: "required", description: "Names the table for assistive tech (its caption)." },
        { name: "tasks / task / defaultTask / onTaskChange", type: "{ id, label }[] / string", default: "[{ overall }]", description: "The task filter over the table, controlled or not; a model with no score for the task is listed last as not rated." },
        { name: "scoreLabel / formatScore", type: "string / (n) => string", default: "\"Score\" / integers", description: "The score column heading (\"Elo\", \"Pass rate\") and how a score is written." },
        { name: "columns", type: "(\"winRate\" | \"votes\" | \"cost\" | \"latency\")[]", default: "those any model has", description: "The columns after the score." },
        { name: "formatCost", type: "(n) => string", default: "USD, 2 decimals", description: "The price per million tokens as text." },
        { name: "defaultSort", type: "\"score\" | \"winRate\" | \"votes\" | \"cost\" | \"latency\"", default: "\"score\"", description: "The starting sort; a header press sorts best first, again to reverse." },
        { name: "highlight", type: "string", description: "The id of your model: a tinted row and a Yours badge." },
        { name: "onSelect", type: "(model) => void", description: "Makes each model name a button: open its eval history." },
        { name: "empty", type: "ReactNode", default: "\"No models rated yet\"", description: "Shown when no model has a score for the task." },
        { name: "Motion", type: "320 ms ease-out", description: "Rows glide to their new place after a sort or task change (transform only). Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Ranks by score with shared ranks for ties, whatever column the table is sorted by, and shows each model's movement since the previous period as a signed arrow (read out as up or down).",
    "Draws every confidence interval on one axis shared by the rows, so overlapping intervals (a statistical tie) are visible at a glance, and writes the interval as +n/−n under the score.",
    "Sorts any column best first (higher Elo and win rate, lower price and latency) with aria-sort on the header, marks the best value of a column in bold, and glides rows to their new place.",
    "Filters by task with a segmented control and lists models without a score for that task last as not rated.",
    "Keeps the rank and model column sticky while a narrow card scrolls the table sideways, hides the interval bars on a phone, and marks your model with a tint and a badge (it keeps its rank).",
  ],
  states: [
    { state: "Sort or task change", moves: "Rows glide from their old place to the new one", timing: "320ms, ease-out" },
    { state: "Narrow card", moves: "The table scrolls sideways under a sticky rank and model column; interval bars hide", timing: "none" },
    { state: "Empty", moves: "A dashed box with the empty text", timing: "none" },
    { state: "Reduced motion", moves: "Rows jump to their new place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "model-arena", title: "Model Arena", note: "Where the blind votes behind the Elo come from." },
    { slug: "radar-chart", title: "Radar Chart", note: "Two or three of the top models by capability." },
    { slug: "eval-suite", title: "Eval Suite", note: "The runs behind a pass-rate leaderboard." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The leaderboard is a real table: a caption with the task, the rank and model as row headers, sort buttons in the column headers with aria-sort, the interval written as text, the movement read as \"up 3\", and the best value of a column marked \"(best)\" for screen readers. The interval bars are decorative.",
      ],
    },
  ],
  whenToUse: ["A ranked list of models where the uncertainty of each score and the trade-off with price and speed matter."],
  whenNotToUse: [
    "Voting itself: use [Model Arena](/docs/model-arena).",
    "One measure per item without uncertainty: use [Bar List](/docs/bar-list).",
  ],
};

export default meta;

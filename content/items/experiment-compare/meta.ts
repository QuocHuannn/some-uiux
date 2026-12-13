import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "experiment-compare",
  title: "Experiment Compare",
  description: "Eval runs side by side against a baseline: the change in every metric with an arrow and a word, a chart across runs that can be grouped by a run tag such as model or prompt, and a per-case grid with every changed cell marked and a filter for regressions only.",
  section: "Blocks",
  category: "Evals & data",
  usedFor: ["A/B testing prompts", "Model upgrades", "Regression checks before a release", "Eval run history", "Choosing a cheaper model"],
  examples: [
    { title: "Experiment Compare", controls: [], registry: ["experiment-compare"] },
    { title: "Smaller model against the baseline", controls: [], registry: ["experiment-compare"] },
  ],
  registry: ["experiment-compare"],
  props: [
    {
      rows: [
        { name: "runs", type: "ExperimentRun[]", description: "id, name, createdAt (ISO, the chart's order) and tags (what the run varied: model, prompt, branch). The chart can group by any tag key." },
        { name: "cases", type: "ExperimentCase[]", description: "id, title, input, expected and results by run id: output, pass, scores by metric key, and error when the call failed." },
        { name: "metrics", type: "ExperimentMetric[]", description: "key, label, format (percent, score, ms, usd, number) and higherIsBetter (false for latency and cost). The pass rate is always added first." },
        { name: "baseline / defaultBaseline", type: "string", default: "the oldest run", description: "The run the others are measured against. Pass baseline to control it." },
        { name: "onBaselineChange", type: "(runId) => void", description: "The baseline changed." },
        { name: "compared / defaultCompared", type: "string[]", default: "the newest run", description: "Up to three runs compared with the baseline." },
        { name: "onComparedChange", type: "(runIds) => void", description: "Runs added or removed, from the Compare menu or a chart point." },
        { name: "caseMetric", type: "string", default: "the first metric", description: "The score a case's change is judged on, after pass and fail." },
        { name: "tolerance", type: "number", default: "0.05", description: "How far that score may move before a case counts as improved or regressed." },
        { name: "title", type: "string", default: "\"Experiment\"", description: "The heading." },
        { name: "caseChange / runSummary / progression", type: "helpers", description: "The same per-case judgement, means and chart series on your side." },
      ],
    },
  ],
  handles: [
    "Shows every metric for the baseline and each compared run, with the change as an arrow, a signed number in the metric's unit (points for rates) and better or worse for screen readers.",
    "Knows that lower is better for latency and cost, so a faster run reads green.",
    "Judges each case: a pass that now fails is Regressed, a fail that now passes is Improved, a score that moved past the tolerance counts too, and different wording is Changed.",
    "Marks changed cells with a tint and the word, and filters to regressed, improved or changed cases with their counts; search looks in inputs, expected answers and outputs.",
    "Charts any metric across runs in time order, or one line per tag value (by model, by prompt) so groups compare by how they improved; a point adds that run to the comparison.",
    "Keeps the case column in place while the runs scroll sideways inside the table, so a phone never scrolls the page.",
    "Expands a case to its full input, expected answer and every metric of every run.",
  ],
  states: [
    { state: "First render", moves: "Nothing. The cards, chart and grid are there as they are", timing: "none" },
    { state: "Change the baseline or the compared runs", moves: "Cards, marks and counts recompute", timing: "chart lines tween 280ms, none with reduced motion" },
    { state: "Filter", moves: "The grid shows only the matching cases", timing: "none" },
    { state: "Group the chart", moves: "One line per group replaces the single line", timing: "chart cross-fade" },
  ],
  worksWith: [
    { slug: "eval-suite", title: "Eval Suite", note: "One run in detail; this block compares several." },
    { slug: "prompt-registry", title: "Prompt Registry", note: "Promote the version that won." },
    { slug: "chart", title: "Chart", note: "Draws the progression." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every change is written as well as coloured: Regressed, Improved, Changed, Pass, Fail, and arrows with better or worse in screen-reader text. The chart has the kit's keyboard tooltip and data table.",
        "Each case title is a disclosure button (aria-expanded) that opens the full row.",
      ],
    },
  ],
  whenToUse: [
    "Answering \"is version B better than A?\" before a prompt or model change ships.",
    "Watching a metric over many eval runs, split by model or prompt.",
  ],
  whenNotToUse: [
    "Running one eval and reading its cases: use [Eval Suite](/docs/eval-suite).",
    "Comparing two live answers to one question: use [Model Arena](/docs/model-arena).",
  ],
};

export default meta;

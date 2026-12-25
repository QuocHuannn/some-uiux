import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "eval-run",
  title: "Eval Run",
  description:
    "Grade the next release of an LLM feature across its eval suite and compare it with the version before, in one card. Press Run and every case gets a small cell in its category row that fills as the judge grades it, while the pass rate counts up beside the baseline and each category bar fills toward a tick at the old value. Spend, duration and a history line of earlier runs sit beside the score. Below, the cases sort into newly failing, newly passing and still failing; each opens to the input, both outputs with a word diff, the judge's rubric scores against the old ones, and two triage buttons: accept it as intended, or open an issue.",
  section: "Blocks",
  category: "Evals & data",
  usedFor: ["Gating a prompt, model or agent change before release", "A CI-style eval page with the cases that broke", "Triage of judge-graded failures", "Explaining what changed between two versions"],
  examples: [
    { title: "Eval Run", controls: ["List opens on", "Newly failing All", "Demo", "Reset the card"], registry: ["eval-run", "segmented-control", "button"] },
    { title: "Your own runner", controls: ["Next run", "Fails once All at once", "Last callback"], registry: ["eval-run", "segmented-control"] },
  ],
  registry: ["eval-run"],
  props: [
    {
      rows: [
        { name: "suite", type: "EvalSuiteData", default: "sampleSuite", description: "{ name, candidate: { version, model }, baseline: { version, model }, judge, categories?, rubric?, cases, estimate? }. A model is { name, mark? }. Cases need an id, a category, a title and how the baseline did; give them input, expected, baselineOutput and baselineScores and they open to a side-by-side view." },
        { name: "runs", type: "{ id, label, score, date? }[]", default: "sampleRuns", description: "Earlier runs, oldest first, with the score as a percent. The history line shows the last six; the last one is ringed as the baseline, and the current run joins with a drawn segment when it lands." },
        { name: "onRun", type: "(suite, run: EvalRunContext) => AsyncIterable<EvalCaseResult> | Promise<EvalCaseResult[]>", description: "Yield one EvalCaseResult per graded case (caseId and outcome, plus output, scores, rationale, error and costUsd when you have them), in any order, or resolve them all at once. run.started(id) makes a cell breathe while its case is graded; pressing Stop aborts run.signal; throwing shows the message with Run again. Without it the sample runs a simulation on eight workers and says so, and your own suite has no Run button." },
        { name: "onTriage", type: "(id, decision: EvalTriage) => TriageReply | Promise<TriageReply>", description: "Accept as intended and File an issue. Return an issue key to show it in place of the buttons; reject to bring the buttons back. Without it only the sample suite can be triaged, simulated." },
        { name: "defaultFilter", type: '"broke" | "fixed" | "failing" | "all"', default: '"broke"', description: "The list the cases open on: newly failing, newly passing, still failing or all." },
        { name: "className", type: "string", description: "On the root section, up to 760px wide." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of suite or runs is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Cells tint over 240ms as results arrive and their glyph scales in; a case being graded pulses gently; a case that passed before and fails now is the only solid cell",
    "The pass rate, the spend and the category percentages count to each new value, so many results landing together still read as one steady count",
    "Category bars fill as cases land and only turn green or red when the run is done, when the deltas rise in",
    "The history line is a slider: arrows step through the runs and name each one, Escape returns to the latest, and the new run is drawn in at the end",
    "Newly failing and newly passing lists keep the order results arrived in while the run streams",
    "A case opens to the input, the expected behaviour and both outputs split down the middle with removed and added words marked; when the two share little wording both show in full",
    "Rubric rows reuse the category bar: the new score fills it and the old one is the tick",
  ],
  states: [
    { state: "Not run", moves: "Empty cells, estimate in place of spend and duration", timing: "static" },
    { state: "Running", moves: "Cells fill and breathe; numbers count; Stop replaces Run in place", timing: "240ms tint, 1s breath" },
    { state: "Done", moves: "Bars tint, deltas rise, history segment draws", timing: "300ms, 200ms, 360ms" },
    { state: "Stopped", moves: "What was scored stays; Run again", timing: "160ms" },
    { state: "Failed", moves: "Alert with the reason; Run again", timing: "static" },
    { state: "Case open", moves: "Drilldown folds open", timing: "260ms" },
    { state: "Triaged", moves: "Buttons swap for the confirmation and Undo; a tag joins the row", timing: "static" },
    { state: "Reduced motion", moves: "Cells, numbers and bars land at once; no breathing, rises or drawing", timing: "0ms" },
  ],
  worksWith: [
    { slug: "eval-suite", title: "Eval Suite", note: "Several models or prompt versions side by side on the same cases." },
    { slug: "eval-score", title: "Eval Score", note: "One weighted 0 to 100 score for the run." },
    { slug: "prompt-registry", title: "Prompt Registry", note: "Where the candidate version is labelled and promoted." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A category row is exposed as a single image whose label is a full sentence (passed, failed, errors, not yet scored, the percent and the baseline's percent), so dozens of cells never become dozens of announcements. Outcomes have their own glyphs, and hidden text in each list row says how both versions did.",
        "An expandable row is a disclosure button (aria-expanded, aria-controls) for a labelled drilldown region. The filter is a radio group with arrow keys; the history works as a slider, reading out each run with its score and date.",
        "Triage moves focus to Undo, and Undo moves it back to Accept as intended; Show more moves focus to the first row it added. A polite region announces the start (and that it is simulated), the finish with the delta and the counts, stops, failures and each triage.",
      ],
    },
    {
      title: "Scoring",
      paragraphs: [
        "The score is the pass rate over every case. The baseline pass rate comes from each case's baseline outcome. Newly failing means the baseline passed the case and the new version does not; newly passing is the reverse. Rubric scores run from 1 to 5, one per criterion, for both the baseline and the new result.",
      ],
    },
  ],
  whenToUse: ["Comparing one candidate version with its baseline on a fixed suite, when people need the cases that moved and not only the average.", "A pre-release check that someone triages."],
  whenNotToUse: [
    "Several models or prompt versions as columns over the same cases: use [Eval Suite](/docs/eval-suite).",
    "Editing a prompt and trying it on one case at a time: use [Prompt Studio](/docs/prompt-studio).",
    "One headline score made of weighted parts: use [Eval Score](/docs/eval-score).",
  ],
};

export default meta;

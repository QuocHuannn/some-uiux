import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "confusion-matrix",
  title: "Confusion Matrix",
  description: "A classifier's results as a grid of actual by predicted class: correct cells on the diagonal in the accent, confusions in red, counts or shares by row or column, per-class recall and precision margins, accuracy, macro and weighted F1 and Cohen's kappa, TP/FP/FN/TN tags for two classes, arrow keys between cells, and a tooltip that reads each cell in words.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A triage or routing classifier on a labelled eval set",
    "An LLM judge or guardrail against human verdicts (two classes)",
    "Which intents a model mixes up, and the tickets behind each mix-up",
    "Comparing recall per class after a prompt or model change",
  ],
  examples: [{ title: "Confusion Matrix", controls: ["Data", "Cells"], registry: ["confusion-matrix"] }],
  registry: ["confusion-matrix"],
  props: [
    {
      rows: [
        { name: "classes", type: "string[]", default: "required", description: "Class names in matrix order." },
        { name: "matrix", type: "number[][]", default: "required", description: "K x K counts, matrix[actual][predicted]. Missing or negative cells count as 0." },
        { name: "label", type: "string", default: "required", description: "Names the grid for assistive tech; a summary of the metrics is added." },
        { name: "normalize", type: "\"none\" | \"row\" | \"column\"", default: "\"none\"", description: "What the cells show: counts, the share of each actual class (reads recall) or of each predicted class (reads precision)." },
        { name: "unit", type: "string", default: "\"cases\"", description: "What is classified, in the summary, the tooltip and each cell's name." },
        { name: "metrics", type: "boolean", default: "true", description: "Per-class recall on the right, precision along the bottom, accuracy in the corner, each with a small bar." },
        { name: "summary", type: "boolean", default: "true", description: "Accuracy, macro F1, weighted F1, Cohen's kappa and the case count over the grid." },
        { name: "positiveClass", type: "string", default: "the second class", description: "With two classes, the positive one for the TP / FP / FN / TN tags." },
        { name: "onCellSelect", type: "(actual, predicted, count) => void", description: "Click, Enter or Space on a cell: open the cases behind it." },
        { name: "empty", type: "string", default: "\"No data\"", description: "The text of the dashed empty state." },
        { name: "Motion", type: "120 ms ease-out", description: "Hover and focus outline the cell and fade the cells outside its row and column (opacity only). Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Shades correct cells in the accent and confusions in red by the share they hold, stretches confusions so a 20% mix-up stands out, keeps every shade light enough for body text in both themes, and rings the diagonal so correct cells read without colour.",
    "Computes accuracy, per-class precision, recall and F1, macro and support-weighted F1 and Cohen's kappa (confusionStats is exported), shown as a summary strip and as margins with small bars.",
    "Switches the cells between counts, the share of each actual class and the share of each predicted class; on a wide card each cell also shows the share of all cases or the count.",
    "Tags the four cells TP, FP, FN and TN with two classes, around the positive class you choose.",
    "Is a real grid with one tab stop: arrow keys, Home and End, Ctrl+Home and Ctrl+End, Escape hides the tooltip, Enter or Space selects; each cell is read in words. A narrow card scrolls the grid inside its own box.",
  ],
  states: [
    { state: "Hover or focus a cell", moves: "The cell is outlined, its row and column headers darken, the other cells fade to 60%, the tooltip reads the cell", timing: "120ms, ease-out" },
    { state: "Cells", moves: "Counts, % of actual or % of predicted; the shading follows the shown share", timing: "instant" },
    { state: "Empty", moves: "A dashed box with the empty text", timing: "none" },
    { state: "Reduced motion", moves: "Every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "eval-suite", title: "Eval Suite", note: "The run whose predictions the matrix sums up." },
    { slug: "eval-score", title: "Eval Score", note: "One headline score beside the matrix." },
    { slug: "radar-chart", title: "Radar Chart", note: "Recall per class for two model versions as shapes." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The matrix is a grid with row and column headers and one tab stop. Each cell is read as \"46 actual Feature request tickets predicted as Bug report. 9.6% of actual Feature request, 8.6% of predicted Bug report.\", the grid's description carries accuracy, F1 and kappa, and the recall and precision cells have their own names. The tooltip only repeats it.",
      ],
    },
  ],
  whenToUse: ["A classifier, router or judge scored against labels, where you need to see which classes it mixes up."],
  whenNotToUse: [
    "A single pass rate: use [Eval Score](/docs/eval-score).",
    "A continuous value by two categories: use [Heatmap](/docs/heatmap).",
  ],
};

export default meta;

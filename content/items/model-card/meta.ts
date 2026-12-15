import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-card",
  title: "Model Card",
  description: "The detail card for one AI model: what it takes in, how much it holds, what it costs per million tokens and how it scores against close rivals. Switching models rolls every number in place, a monthly volume slider updates the cost estimate as you drag, and benchmark rows show the exact score, rank and gap on hover or focus. Compare flips it into a two-column table against a rival of your choice, putting a check on the stronger figure in each row, and the card keeps one size through every state.",
  section: "Components",
  category: "Gateway & models",
  usedFor: ["The detail pane next to a model picker", "Model pages in docs or a model marketplace", "Choosing a team default with a quick check against an alternative", "Estimating what a workload costs before switching models"],
  examples: [
    { title: "Model Card", controls: ["Details", "Reload", "Failure", "Fail the next load"], registry: ["model-card", "segmented-control", "switch", "button"] },
    { title: "Picker detail pane", controls: ["Highlighted", "Lumen 4 Pro Atlas Prime 3 Kestrel K2 Max Corvid R1"], registry: ["model-card", "segmented-control"] },
    { title: "Edge cases", controls: ["Case", "Gaps, long names No rivals Loading Error"], registry: ["model-card", "segmented-control"] },
  ],
  registry: ["model-card"],
  props: [
    {
      rows: [
        { name: "model", type: "ModelCardModel", description: "Required: id (the API id in the footer), name and provider. Optional: summary, mark, the modality list, token limits (contextWindow, maxOutput as plain counts), knowledgeCutoff (\"YYYY-MM\" or a free label), dollar prices for a million tokens under pricing (input, output and optionally cachedInput), and a scores record keyed by benchmark id. Empty fields read Not listed." },
        { name: "rivals", type: "ModelCardModel[]", default: "[]", description: "One shared pool of other models; the current model is filtered out. The bar list shows the first two beneath it, rank is computed over the whole pool, and Compare can pick any of them. Empty hides the Compare switch." },
        { name: "benchmarks", type: "{ id, name, shortName?, description?, max?, unit? }[]", default: "[]", description: "In order. The switcher lists just the ones this model is scored on, and the whole block disappears when that list is empty. A score equal to max (100 unless set) draws a full bar; unit is appended to every score (% unless set)." },
        { name: "view / defaultView / onViewChange", type: '"details" | "compare"', default: '"details"', description: "Which panel shows. Both stay mounted; the hidden one is inert." },
        { name: "compareWith / defaultCompareWith / onCompareWithChange", type: "string", default: "first rival", description: "The rival id in the compare table." },
        { name: "defaultBenchmark / onBenchmarkChange", type: "string", default: "first scored benchmark", description: "The benchmark shown first and the switch callback." },
        { name: "defaultMonthlyTokens / onMonthlyTokensChange", type: "number", default: "100_000_000", description: "The cost estimator's volume, snapped to the nearest of ten stops on a 1-2-5 ladder from 1M up to 1B." },
        { name: "inputShare", type: "number", default: "0.75", description: "What fraction of the tokens counts as prompt; the remainder is priced as completion." },
        { name: "currency", type: "string", default: '"USD"', description: "ISO 4217 currency for every price." },
        { name: "sample", type: "boolean", default: "true", description: "Labels prices and scores as samples in the captions. Turn it off once the figures are real." },
        { name: "loading / error / onRetry", type: "boolean / string / () => void", description: "A skeleton with aria-busy and Compare disabled, or an alert in place of the body with an optional Retry. The header keeps the model." },
        { name: "onCopyId", type: "(id) => void", description: "Runs once the id is on the clipboard." },
        { name: "onSelect / selected / selectLabel", type: "(model) => void / boolean / string", default: '— / false / "Use model"', description: "Adds a primary select button to the footer; selected shows Selected with a check and aria-pressed." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root article." },
      ],
    },
  ],
  handles: [
    "All four bodies overlap in a single CSS grid area, so the height comes from the biggest one and switching never resizes the card",
    "Room is kept for everything up front: a two-line summary, the full chip row, each spec and price, three bar rows and a two-line readout",
    "Prices, limits, page counts, scores and the monthly estimate roll with the kit Odometer; names and the cutoff settle with a 4px rise",
    "Bars and the context gauge move by scaleX on the glide curve, growing from zero the first time the card is in view, 40ms apart",
    "Pointing at or tabbing to a bar row highlights it, dims its neighbours to 50% and rewrites the readout with that model's score, place and distance from first",
    "Compare marks the better value with a check, the word better for screen readers and the margin (+2.3, −58%, 2x), and counts who is ahead",
    "Unsupported modalities are dashed as well as muted, so support never depends on colour",
  ],
  states: [
    { state: "Switch model", moves: "Numbers roll, text settles, bars slide", timing: "420ms roll; glide" },
    { state: "Drag volume", moves: "The estimate rolls with every stop", timing: "420ms" },
    { state: "Benchmark row", moves: "Tint, others to 50%, readout swaps", timing: "160ms" },
    { state: "Compare", moves: "Details fade out, the table fades in", timing: "100ms out; 160ms in" },
    { state: "Loading", moves: "Skeleton pulses; Compare disabled", timing: "CSS pulse" },
    { state: "Error", moves: "Alert with Retry replaces the body", timing: "160ms" },
    { state: "Reduced motion", moves: "Values, bars and panels change in place; the skeleton holds still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "model-picker", title: "Model Picker", note: "Choose between many models in a compact pill; show this card for the highlighted one." },
    { slug: "context-window", title: "Context Window", note: "How full a live conversation's context is; this card shows the model's limit." },
    { slug: "cost-meter", title: "Cost Meter", note: "What a running session has spent so far." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is an article whose heading is the model name, and every spec or price is a dt/dd pair; Compare renders a semantic table, one column per model and one th scope=row per spec. The bars themselves are aria-hidden; every bar row takes focus and its accessible name carries the whole readout.",
        "View, rival and benchmark changes are announced politely in one sentence; the copy confirmation has its own region. Hidden panels are inert and aria-hidden, so Tab never lands in them. Marks are decorative because the name is always written beside them.",
      ],
    },
    {
      title: "Figures",
      paragraphs: ["Key every model's scores with one set of benchmark ids. A missing score shows None in the bars and Not listed in the table, so rows never appear or disappear while values roll. Keep sample on until the numbers come from your catalog."],
    },
  ],
  whenToUse: ["Showing what one model can do and costs, with a quick read against two or three rivals."],
  whenNotToUse: [
    "Choosing from many models: use [Model Picker](/docs/model-picker) and show this card for the highlighted one.",
    "Leaderboards of many models: use a table.",
    "Plan pricing for your own product: use a pricing table.",
  ],
};

export default meta;

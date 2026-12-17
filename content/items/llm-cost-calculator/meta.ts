import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "llm-cost-calculator",
  title: "LLM Cost Calculator",
  description: "Price one workload on every model at once. Set the prompt and reply size, the calls a day and how much of the prompt comes from the cache, and the models line up by monthly cost, cheapest on top: rows glide to their new place, bars follow their share of the dearest model and the figures count to the new totals. Pick a row for its full split and price line.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Choosing a model for a feature by what it will cost", "A cost section on an AI pricing page", "Budget checks in a model settings screen", "Showing what prompt caching saves"],
  examples: [
    { title: "LLM Cost Calculator", controls: [], registry: ["llm-cost-calculator"] },
    { title: "Prices from your API", controls: ["Next fetch", "Succeeds Fails", "Prices", "Fetch again"], registry: ["llm-cost-calculator", "button", "segmented-control"] },
  ],
  registry: ["llm-cost-calculator"],
  props: [
    {
      rows: [
        { name: "models", type: "CostModel[]", default: "COST_SAMPLE_MODELS", description: "{ id, name, vendor?, mark?, input, output, cachedInput? } with prices in US dollars per million tokens. Leave cachedInput out and cached tokens cost the same as fresh ones. [] draws a short empty note." },
        { name: "workload / defaultWorkload / onWorkloadChange", type: "Workload / Workload / (w) => void", default: "the first preset", description: "{ promptTokens, replyTokens, callsPerDay, cacheHit } with cacheHit from 0 to 1. Called on every slider step and preset pick. Values between the slider stops price exactly; the slider sits on the nearest stop." },
        { name: "selected / defaultSelected / onSelectedChange", type: "string / string / (id, model) => void", default: "the cheapest", description: "The model whose total heads the card and whose split fills the footer. Ids missing from models select the cheapest." },
        { name: "presets", type: "WorkloadPreset[] | false", default: "COST_PRESETS", description: "{ id, label, workload } shortcuts in a segmented control. Your mix lights up once the sliders leave every preset. false hides the row." },
        { name: "daysPerMonth", type: "number", default: "30", description: "Billing days in a month." },
        { name: "status / error / onRetry", type: "\"ready\" | \"loading\" | \"error\" / string / () => void", default: "\"ready\"", description: "loading draws placeholder rows at the list's height while the sliders stay usable; error shows Couldn't load prices with your reason, and Try again when onRetry is set." },
        { name: "title / description / footnote", type: "string / string / ReactNode", description: "The heading, the line under it (name the source of the prices) and the fine print; footnote null hides it." },
        { name: "Helpers", type: "functions and constants", description: "monthlyCost(model, workload, days) returns { input, cached, output, total, perCall } in dollars; PROMPT_STOPS, REPLY_STOPS and CALL_STOPS are the slider ladders." },
      ],
    },
  ],
  handles: [
    "Prices every model for the month from one workload and ranks them cheapest first; ties sort by name.",
    "Four sliders: prompt and reply tokens per call and calls a day walk fixed ladders that span orders of magnitude, and the cache share moves in steps of 5% up to 95%.",
    "Re-ranks with a glide (FLIP on the rows' layout offsets), bars scale to their share of the most expensive model, and each monthly figure counts to its new value; the headline total rolls like an odometer.",
    "Totals of a million dollars or more shorten to $1.24M so the cost column keeps its width; per-call prices keep the decimals they need.",
    "The footer splits the selected model's month into fresh prompt, cache reads and replies, gives the price of one call and spells out its price line.",
    "Loading keeps the list's height with pulsing placeholder rows; errors and the empty list keep it too, so the card does not jump between states.",
  ],
  states: [
    { state: "First render", moves: "Rows in rank order, nothing plays", timing: "none" },
    { state: "Slider or preset change", moves: "Rows glide to their new rank, bars scale, figures count, the headline rolls", timing: "410ms glide, 280ms bars, 240ms count" },
    { state: "Selection", moves: "The row tints and gets an accent edge; the model name by the headline and the rates in the footer settle in", timing: "180ms" },
    { state: "Loading", moves: "Placeholder rows pulse one after another", timing: "1.4s loop" },
    { state: "Error", moves: "An alert icon, Couldn't load prices, the reason and Try again", timing: "none" },
    { state: "Reduced motion", moves: "Rows, bars and numbers jump to their end values; placeholders hold still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "model-pricing-table", title: "Model Pricing Table", note: "The rate card and credit packs; this calculator answers which model a given workload should run on." },
    { slug: "cost-meter", title: "Cost meter", note: "What one run actually cost, live, once a model is picked." },
    { slug: "slider", title: "Slider", note: "Installed with it: the four workload sliders." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A heading labels the whole card. The ranking is a radio group with one tab stop on the selected model: Up and Down (or Left and Right) select the next model by rank and move focus with it, Home and End jump to the cheapest and the dearest. Each row's name carries the model, the vendor, its monthly cost and its rank, and rows sit in the DOM in rank order.",
        "Sliders speak token and call counts, not stop numbers. One polite status line reads the selected model's cost and rank half a second after the last change, so a drag is not read out step by step. Screen readers skip the rolling figures; the row names and that line already say the same amounts.",
        "If a row or Try again disappears while it has focus (prices reload, a retry starts), focus moves to the list area instead of falling to the page. Selection is shown by tint, an accent edge, weight and aria-checked; errors pair an icon with words.",
      ],
    },
    {
      title: "Prices",
      paragraphs: [
        "The built-in models and prices are invented for the demo. Pass your own list with current prices, and use description to name their source and the date you last looked. Use monthlyCost on your server to store the same estimate the card shows.",
      ],
    },
  ],
  whenToUse: ["Helping someone pick the model a workload should run on, with the cost difference in plain dollars.", "Showing how prompt size, reply size, volume and caching move a monthly bill."],
  whenNotToUse: [
    "A full price list with context windows, filters and credit packs: use [Model Pricing Table](/docs/model-pricing-table).",
    "Seat-based plans: use [Pricing Calculator](/docs/pricing-calculator).",
    "The cost of a run as it streams: use [Cost meter](/docs/cost-meter).",
  ],
};

export default meta;

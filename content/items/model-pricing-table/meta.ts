import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-pricing-table",
  title: "Model Pricing Table",
  description: "A pricing section for usage-based AI: per-model input, cached-input and output rates per 1M or 1K tokens, standard or batch, sortable and filterable by capability; a monthly estimate from your own volume; and credit packs with bonus tiers that say how far each goes on the model you picked.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Pricing page of an AI API", "Model price list in a developer console", "Credit packs for a usage-based product", "Cost estimate before a launch"],
  examples: [
    {
      title: "Model pricing table",
      controls: [],
      registry: ["model-pricing-table"],
    },
  ],
  registry: ["model-pricing-table"],
  props: [
    {
      rows: [
        {
          name: "models",
          type: "PricedModel[]",
          description: "id, name, provider?, mark?, context (tokens), tags? (they become filters), input, cached? and output? in dollars per 1M tokens. A missing cached or output price shows a dash.",
        },
        { name: "packs", type: "PricePack[]", description: "id, price (dollars), bonus? (percent extra credits), popular?. Omit for rates only." },
        { name: "batchDiscount", type: "number", description: "Batch price off the standard one, e.g. 0.5. Omit to hide the Standard / Batch switch." },
        { name: "creditsPerDollar", type: "number", default: "100", description: "What one dollar of a pack buys." },
        { name: "defaultUnit", type: "\"1M\" | \"1K\"", default: "\"1M\"", description: "The unit the rates start in." },
        { name: "defaultEstimate", type: "{ modelId?; input?; output?; cachedShare? }", default: "first model, 40M, 8M, 0.3", description: "Millions of tokens a month and the cached share of input, 0–1." },
        { name: "title / description", type: "string", description: "The section heading and the line under it." },
        { name: "onBuyPack / packHref", type: "(pack) => void / (pack) => string", description: "What Buy does: a callback, or a link per pack." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "Price formatting. Small per-1K prices keep the decimals they need." },
        { name: "Helpers", type: "functions", description: "rate, price, estimate, packCredits, bestPack and contextLabel are exported for a pricing API or a server-rendered page." },
      ],
    },
  ],
  handles: [
    "Lists each model with a monogram, its provider, capability tags, context window and the input, cached-input and output rates.",
    "Switches every rate between per 1M and per 1K tokens, and between standard and batch prices.",
    "Sorts by model, context, input or output price (ascending, descending, off) and filters by capability with toggle chips.",
    "Estimates a month from the model, input and output tokens and the cached share, with the split by input, cache and output and the credits it takes; models without a cache or output disable those inputs.",
    "Points to the smallest pack that covers the estimate, or says how many of the largest it takes.",
    "Shows the packs with their bonus, a most-picked pack, how many output tokens each buys on the chosen model, and a Buy action.",
  ],
  states: [
    { state: "Batch", moves: "Every rate, the estimate and the tokens per pack halve; a note says batch requests finish within 24 hours", timing: "none" },
    { state: "Filtered", moves: "Only the models with that tag; the caption says which", timing: "none" },
    { state: "No cache or output", moves: "The slider or the output field is disabled with a note; the estimate drops that line", timing: "none" },
    { state: "Beyond the packs", moves: "The estimate suggests several of the largest pack or a commitment", timing: "none" },
  ],
  worksWith: [
    { slug: "credits-wallet", title: "Credits Wallet", note: "Where the packs are bought and the balance lives." },
    { slug: "pricing-plans", title: "Pricing Plans", note: "Seat-based plans, for products that sell both." },
    { slug: "checkout", title: "Checkout", note: "Buy can open a checkout for the pack." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The rates are a table with a caption that names the unit, the mode and the filter; model names are row headers and the first column stays put while the table scrolls sideways on a phone. Sortable headers are buttons inside headers with aria-sort. The filter chips are toggle buttons, and a short polite live line reads only the estimated total, once the inputs settle.",
      ],
    },
  ],
  whenToUse: [
    "A public pricing page or console page for a product billed by tokens, where buyers compare models and want to know their bill.",
    "Selling prepaid credits with volume bonuses next to the rates they are spent at.",
  ],
  whenNotToUse: [
    "Seat-based plans with features: use [Pricing Plans](/docs/pricing-plans).",
    "A single model's cost inside a run: use [Cost meter](/docs/cost-meter).",
  ],
};

export default meta;

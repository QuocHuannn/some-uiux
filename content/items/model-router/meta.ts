import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-router",
  title: "Model Router",
  description: "Routing rules for model calls: routes matched in order, each an ordered fallback chain (on errors, timeouts or rate limits) or a weighted load balance, with retries, timeouts and a response cache; yesterday's traffic split per route, and a test request that shows which model answered and what failed on the way.",
  section: "Blocks",
  category: "Gateway & models",
  usedFor: ["Gateway routing settings", "Fallbacks when a provider is down or rate limited", "Split traffic between a model and a cheaper one", "Check a route with a test request before saving"],
  examples: [{ title: "Model Router", controls: ["Test request", "All answer Primary rate limited All down", "Save", "Succeeds Fails"], registry: ["model-router"] }],
  registry: ["model-router"],
  props: [
    {
      rows: [
        { name: "models", type: "RouterModel[]", description: "{ id, model, provider, monogram? }: every model the gateway can call. Marks are neutral monograms of the provider." },
        {
          name: "defaultRoutes",
          type: "ModelRoute[]",
          description:
            "{ id, name, match, catchAll?, strategy: \"fallback\" | \"balance\", targets: [{ modelId, weight, timeoutSec }], fallbackOn: (\"error\" | \"timeout\" | \"rate-limit\")[], retries, cache: { enabled, ttlSec }, traffic?: [{ modelId, requests, fallbacks? }] }. Checked in order; the catchAll route stays last.",
        },
        { name: "defaultSelected", type: "string", default: "the first route", description: "The route open in the editor at first." },
        { name: "onSave", type: "(routes) => Promise<void>", description: "Save routes pressed with valid drafts, in the order they are checked. Throw to keep the draft and show the message." },
        { name: "onTest", type: "(route) => Promise<TestHop[]>", description: "Send test request on the current draft. Return { modelId, outcome: \"ok\" | \"cached\" | \"error\" | \"timeout\" | \"rate-limit\" | \"skipped\", ms?, status?, attempts? } per model. `simulate(route, behaviour)` is exported for demos and previews: it follows the chain or the weights (weight 0 gets no traffic) and moves on only on the checked triggers." },
        { name: "title / description", type: "ReactNode", default: "\"Model routing\"", description: "Header text." },
      ],
    },
  ],
  handles: [
    "Lists routes in the order they are checked, numbered, with the catch-all last: name, match, the models as marks, the strategy, and yesterday's split of traffic between the models as a bar with names and percents.",
    "Edits a route: its name and match, Fallback chain or Load balance, the models (add from a menu, remove, a timeout each), what triggers a fallback (errors, timeouts, rate limits), retries per model, and a response cache with how long answers are kept.",
    "In a chain, models are numbered with what moves a request on between them; Move up and Move down (or Alt+Up and Alt+Down on a row) reorder them and keep focus on the moved row.",
    "In a load balance, weights become whole percents that add up to 100 and show as a split bar.",
    "Sends a test request on the draft and reveals each model tried in turn: answered, from cache, rate limited, error or timed out, with its time and tries, then which model answered and after how many fallbacks.",
    "Keeps every change as a draft: edited routes are marked, Save checks every route (names unique, a match, at least one model, a weight above zero) and opens the first that needs a fix; the editor is locked while the save is in flight.",
    "Sets the list and the editor side by side from 60rem and stacks them below.",
  ],
  states: [
    { state: "Test trace", moves: "Each model's line fades in from 2px below, one after another", timing: "240 ms each, 380 ms apart; all at once with reduced motion" },
    { state: "Split bar", moves: "Segments resize to the new weights", timing: "300 ms; instant with reduced motion" },
    { state: "Draft", moves: "Edited on the route, Unsaved changes with Discard and Save in a sticky bar", timing: "instant" },
  ],
  worksWith: [
    { slug: "provider-keys", title: "Provider Keys", note: "The keys each model runs on." },
    { slug: "model-picker", title: "Model Picker", note: "When a person picks the model instead of a route." },
    { slug: "rate-limit-rules", title: "Rate Limit Rules", note: "Limits before a request reaches a route." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Routes are one tab stop with Up, Down, Home and End, each a button that opens its editor. The traffic bar and model marks are decorative: the split is also written in words. Reorder buttons are named after their model and announce their Alt+arrow shortcut. The test result and saves are announced.",
      ],
    },
  ],
  whenToUse: ["Settings of an AI gateway or a product that calls several models and needs fallbacks or traffic splits."],
  whenNotToUse: ["Letting a person choose a model for one run: use [Model Picker](/docs/model-picker).", "Comparing model answers side by side: use [Model Arena](/docs/model-arena)."],
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "spend-limits",
  title: "Spend Limits",
  description: "Budget guardrails for AI spend: a monthly limit that stops new requests or only notifies, alert thresholds sent to email or a webhook, per-project limits, and the screen you see once the limit is hit, with a way to raise or remove it and decide what happens to the requests that queued.",
  section: "Blocks",
  category: "Gateway & models",
  usedFor: ["Cap a workspace's monthly model spend", "Alert finance before a budget runs out", "Limit one project or agent", "Recover after a hard limit stopped traffic"],
  examples: [{ title: "Spend Limits", controls: ["State", "Under limit Limit reached No limit", "Save", "Succeeds Fails"], registry: ["spend-limits"] }],
  registry: ["spend-limits"],
  props: [
    {
      rows: [
        { name: "spend", type: "number", description: "Spend so far this period, in the currency's units." },
        {
          name: "defaultConfig",
          type: "SpendLimitConfig",
          description: "The saved settings at first: { mode: \"hard\" | \"notify\" | \"none\", amount, cancelInFlight, alerts, emails, webhook }. alerts are percents of the limit (1 to 100), or amounts of money when mode is \"none\".",
        },
        { name: "forecast", type: "number", description: "Spend expected by the end of the period. Drawn as a hatched band after the spend, with a warning when it passes the limit." },
        { name: "periodLabel / resetsOn", type: "string", description: "\"December 2026\" in the header, \"Jan 1\" after the readout." },
        { name: "projects", type: "ProjectSpend[]", description: "{ id, name, spend, limit } per project. limit null is none. Leave out to hide the section." },
        { name: "queued / reachedAt", type: "number / string", description: "With a hard limit reached: requests waiting, and when the limit was hit (as text)." },
        { name: "onSave", type: "(config, projects) => void | Promise<void>", description: "Save pressed with a valid draft. Throw or reject with an Error to keep the draft and show its message." },
        { name: "onResolve", type: "({ action: \"raise\" | \"remove\", amount?, queued: \"run\" | \"drop\" }) => void | Promise<void>", description: "Resolve pressed in the limit-reached panel. Throw to show the message; on success the saved settings follow the choice." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "How money reads. The fixed locale keeps the server and the browser in agreement." },
        { name: "title / description", type: "ReactNode", default: "\"Spend limits\"", description: "Header text." },
      ],
    },
  ],
  handles: [
    "Shows the spend with its share of the limit, a bar with the limit marker, a tick per alert threshold and the forecast as a hatched band; amber from 80%, red at the limit.",
    "Three limit modes as cards: stop at the limit (with an option to cancel runs in progress), notify only, or no limit with a warning.",
    "Alert thresholds as percents of the limit with their amount beside them, or as amounts with no limit; switching modes converts them instead of throwing them away. Up to 5, no duplicates.",
    "Sends alerts to emails (typed as chips, checked as addresses) and an optional https webhook; asks for one of them when there are alerts.",
    "Per-project limits with their own bars, editable in place; a project over its limit reads Stopped.",
    "Once a hard limit is reached, a panel to raise the limit (suggested at spend + 25%, rounded up to 50) or remove it, and to run or drop the requests that queued.",
    "Keeps edits as a draft with Discard and Save in a sticky bar; errors show after the first save attempt and a failed save keeps the draft.",
  ],
  states: [
    { state: "Draft", moves: "The bar at the bottom shows Unsaved changes with Discard and Save", timing: "instant" },
    { state: "Saving / resolving", moves: "The button shows its spinner; the result is announced", timing: "until the promise settles" },
    { state: "Limit reached", moves: "Red bar and the resolve panel above the settings", timing: "instant" },
  ],
  worksWith: [
    { slug: "usage-meter", title: "Usage Meter", note: "Spend by model or agent against the plan." },
    { slug: "cost-meter", title: "Cost Meter", note: "What one run costs while it streams." },
    { slug: "llm-alerts", title: "LLM Alerts", note: "Alerts on cost per hour, errors and latency." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The bar is decorative: the readout above it says the spend, the limit and the share in words. Modes and resolve choices are radio groups (arrow keys), alerts are labelled number fields, and the save and resolve results are announced in a polite live region.",
      ],
    },
  ],
  whenToUse: ["A settings page where an owner caps model spend for a workspace or its projects.", "The page people land on when a hard limit has stopped traffic."],
  whenNotToUse: ["Showing spend without changing limits: use [Usage Meter](/docs/usage-meter).", "Request or token rate limits per key: use [Rate Limit Rules](/docs/rate-limit-rules)."],
};

export default meta;

import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "rate-limit-rules",
  title: "Rate Limit Rules",
  description: "Request, token and spend limits per user, per API key, per request property or for everyone: rules in the order they are checked, how close the busiest caller is to each limit, an editor with a plain-language preview, and a log of throttled requests with an hourly chart.",
  section: "Blocks",
  category: "Gateway & models",
  usedFor: ["Rate limits of an AI gateway or API platform", "Fair use between users or customers", "Find out who is being throttled and by which rule", "Turn a limit off for a while without deleting it"],
  examples: [{ title: "Rate Limit Rules", controls: ["Data", "Rules Empty"], registry: ["rate-limit-rules"] }],
  registry: ["rate-limit-rules"],
  props: [
    {
      rows: [
        {
          name: "defaultRules",
          type: "RateLimitRule[]",
          description: "{ id, name, scope: \"global\" | \"user\" | \"key\" | \"property\", property?, quota, unit: \"requests\" | \"tokens\" | \"cost\", windowSeconds, enabled, usage?: { subject, used } }. usage is the busiest caller in the current window. Any order; the block lists them in the order they are checked.",
        },
        { name: "throttled", type: "ThrottledRequest[]", description: "{ id, at, ruleId, subject, model, retryAfter } per refused request. The Throttled tab keeps the last 24 hours before now." },
        { name: "now", type: "number", description: "The clock the chart and the times count from. Pass a fixed value so the server and the browser agree." },
        { name: "timeZone", type: "string", default: "\"UTC\"", description: "Zone of the hours on the chart and the times in the log." },
        { name: "pageSize", type: "number", default: "12", description: "Throttled rows shown at first; Show more adds as many again." },
        { name: "onSaveRule", type: "(draft) => Promise<Partial<RateLimitRule> | void>", description: "Create or edit saved: { id?, name, scope, property?, quota, unit, windowSeconds }. Return the stored rule's fields to use its id. Throw to keep the dialog open with the message." },
        { name: "onToggleRule", type: "(rule, enabled) => Promise<void>", description: "The switch flips at once and flips back if this throws." },
        { name: "onDeleteRule", type: "(rule) => Promise<void>", description: "After the confirmation." },
        { name: "title / description", type: "ReactNode", default: "\"Rate limits\"", description: "Header text." },
      ],
    },
  ],
  handles: [
    "Lists rules in the order a gateway checks them: property rules, then per user and per key, then global; inside a level the tightest (lowest amount per second) first, numbered.",
    "Shows each rule's scope, its limit in words (600 requests per minute, $5 per day, 1,000 requests every 10 minutes) and a bar for the busiest caller this window, amber from 80% and red at the limit.",
    "Turns a rule off with its switch (an Off tag and a grey bar, kept in place) and back on; a failed toggle flips back and says why.",
    "Edits a rule in a dialog: name (unique), who it counts (everyone, each user, each API key, each value of a property), amount and unit, and a window in seconds, minutes, hours or days, with the rule read back as a sentence.",
    "Counts throttled requests per rule over the last 24 hours; the count opens the Throttled tab filtered to that rule.",
    "Charts throttled requests per hour for 24 hours and lists them newest first (time, caller, rule, model, retry after), with a rule filter and Show more. The table scrolls inside the card on a phone.",
  ],
  states: [
    { state: "Rule off", moves: "Off tag next to the name; its bar turns grey", timing: "instant" },
    { state: "Dialog", moves: "Fades in from 4px below", timing: "180 ms" },
    { state: "Tab change", moves: "The underline slides to the tab", timing: "120 ms" },
  ],
  worksWith: [
    { slug: "provider-keys", title: "Provider Keys", note: "Proxy keys with their own limits." },
    { slug: "spend-limits", title: "Spend Limits", note: "A monthly cap on the whole workspace." },
    { slug: "llm-alerts", title: "LLM Alerts", note: "Alert when throttling climbs." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Rules are an ordered list, so their position is read out. Bars are decorative next to the percentage, which carries the same value for screen readers. The chart has its own data table and keyboard cursor; the log is a real table with a caption.",
      ],
    },
  ],
  whenToUse: ["A gateway or API settings page where admins set fair-use limits and check who hits them."],
  whenNotToUse: ["A monthly money cap: use [Spend Limits](/docs/spend-limits).", "Limits on one proxy key only: set them in [Provider Keys](/docs/provider-keys)."],
};

export default meta;

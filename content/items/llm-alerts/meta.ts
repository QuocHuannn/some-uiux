import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "llm-alerts",
  title: "LLM Alerts",
  description: "Alert rules on AI metrics (error rate, p95 latency, cost per hour, eval score, throttled requests): each with its condition, state and a sparkline against its threshold; the selected one opens to a 24-hour chart, where it is sent, its firing history, and mute, resolve, edit and delete.",
  section: "Blocks",
  category: "Gateway & models",
  usedFor: ["Alerting for an AI product or gateway", "Page someone when a model starts failing", "Watch spend per hour and eval scores", "Mute a noisy alert during an incident"],
  examples: [{ title: "LLM Alerts", controls: ["Data", "Alerts Empty", "Actions", "Succeed Fail"], registry: ["llm-alerts"] }],
  registry: ["llm-alerts"],
  props: [
    {
      rows: [
        {
          name: "defaultRules",
          type: "AlertRule[]",
          description:
            "{ id, name, metric: \"error-rate\" | \"latency-p95\" | \"cost-hour\" | \"eval-score\" | \"throttled\", comparator: \"above\" | \"below\", threshold, windowMinutes, minRequests?, filter?, severity, channels: [{ kind: \"email\" | \"webhook\" | \"chat\", target }], state: \"firing\" | \"ok\" | \"muted\", mutedUntil?, series (24 hourly values, oldest first), history: [{ id, firedAt, resolvedAt, peak }] }.",
        },
        { name: "now", type: "number", description: "The clock the chart hours, mutes and durations count from. Pass a fixed value so the server and the browser agree." },
        { name: "timeZone", type: "string", default: "\"UTC\"", description: "Zone of every time shown." },
        { name: "defaultSelected", type: "string", default: "first firing rule", description: "The rule open at first." },
        { name: "onMute", type: "(rule, until: string | null) => Promise<void>", description: "Mute for 1, 4 or 24 hours (an ISO end time) or until it resolves (null). Throw to keep the rule as it was and show the message." },
        { name: "onUnmute / onResolve", type: "(rule) => Promise<void>", description: "Unmute goes back to Firing or OK; Resolve closes the open firing and sets OK." },
        { name: "onSaveRule", type: "(draft) => Promise<Partial<AlertRule> | void>", description: "Create or edit saved: { id?, name, metric, comparator, threshold, windowMinutes, minRequests?, filter?, severity, channels }. Throw to keep the dialog open with the message." },
        { name: "onDeleteRule", type: "(rule) => Promise<void>", description: "After the confirmation." },
        { name: "title / description", type: "ReactNode", default: "\"Alerts\"", description: "Header text." },
      ],
    },
  ],
  handles: [
    "A row per rule: a state dot and word (Firing, OK, Muted), the condition in words, the latest value (red when it breaks the threshold) and a sparkline against a dashed threshold line.",
    "Filters to firing or muted rules; Up, Down, Home and End move through the list and open each rule.",
    "The open rule shows its 24-hour chart with the threshold and a marker for each firing, where it is sent (email, webhook, chat) and its last 5 firings with how long each lasted and its peak.",
    "Resolve a firing rule, mute it for 1, 4 or 24 hours or until it resolves, unmute it, or edit and delete it from its menu.",
    "Creates and edits rules: metric, above or below a threshold in the metric's unit, a window from 5 minutes to a day, a minimum number of requests, an optional filter, severity, and up to 5 channels checked as addresses, https URLs or #channels; the condition is read back as a sentence.",
    "Stacks the list and the detail on narrow cards and sets them side by side from 56rem.",
  ],
  states: [
    { state: "Firing", moves: "Red dot, red value, red sparkline", timing: "instant" },
    { state: "Action pending", moves: "Spinner in the button; result announced", timing: "until the promise settles" },
    { state: "Dialog", moves: "Fades in; a bottom sheet on phones", timing: "180 ms" },
  ],
  worksWith: [
    { slug: "spend-limits", title: "Spend Limits", note: "Caps behind the cost alerts." },
    { slug: "queue-monitor", title: "Queue Monitor", note: "Where a backed-up queue shows." },
    { slug: "ai-service-status", title: "AI Service Status", note: "What users see when an alert becomes an incident." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "State is a word next to every dot. The list is one tab stop with arrow keys; each row is a button that names the rule and its condition. Sparklines in rows are decorative (the value is written beside them); the detail chart has its own keyboard cursor and data table. Results of mute, resolve and edits are announced.",
      ],
    },
  ],
  whenToUse: ["An operations page where a team defines alerts on model quality, speed and cost and handles them when they fire."],
  whenNotToUse: ["A public status page: use [AI Service Status](/docs/ai-service-status).", "Only a monthly spend cap: use [Spend Limits](/docs/spend-limits)."],
};

export default meta;

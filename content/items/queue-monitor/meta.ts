import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "queue-monitor",
  title: "Queue Monitor",
  description: "The job queues behind an agent fleet: four metric cards (backlog, running against the concurrency limit, throughput, oldest wait), then one row per queue with its status, a concurrency bar, backlog, a throughput sparkline and head-of-line wait, and pause, resume and limit override with confirmation.",
  section: "Blocks",
  category: "Gateway & models",
  usedFor: ["Run monitor for an agent fleet", "Spot a queue that is stuck or at its limit", "Pause a queue during an incident", "Raise or lower concurrency for a while"],
  examples: [{ title: "Queue Monitor", controls: ["Data", "Queues Empty", "Live"], registry: ["queue-monitor"] }],
  registry: ["queue-monitor"],
  props: [
    {
      rows: [
        {
          name: "queues",
          type: "AgentQueue[]",
          description: "{ id, name, running, limit, baseLimit?, queued, oldestWaitMs, throughput, paused }. limit null is no limit; baseLimit is the declared limit while an override is active. throughput is jobs finished per minute, oldest first. Pass new arrays to update it live.",
        },
        { name: "trend", type: "{ queued: number[]; running: number[] }", description: "Totals over the same minutes as throughput, for the Backlog and Running sparklines. Leave out to hide them." },
        { name: "onPauseChange", type: "(queue, paused) => Promise<void>", description: "Pause or Resume confirmed. Update queues with the new state; throw to keep the dialog open with the message." },
        { name: "onOverride", type: "(queue, limit | null) => Promise<void>", description: "A new concurrency limit, or null to go back to the declared one (Reset)." },
        { name: "minuteLabel", type: "(index, count) => string", default: "\"−29 min\" … \"now\"", description: "Names each sparkline point in its tooltip." },
        { name: "title / description", type: "ReactNode", default: "\"Queues\"", description: "Header text." },
      ],
    },
  ],
  handles: [
    "Totals on four cards: jobs waiting, jobs running against all slots, jobs finished per minute and the longest head-of-line wait (amber from 5 minutes), each with a sparkline.",
    "A status per queue: At capacity (running at its limit with a backlog), Backed up (oldest job waiting 5 minutes or more), Paused, Idle or Running. Paused is a choice, so it never counts as needing a look.",
    "A concurrency bar (amber at capacity, grey while paused), the backlog, a throughput sparkline with the last minute and the oldest wait per row.",
    "Filters to queues that need a look or are paused, searches by name and sorts by backlog, wait or name.",
    "Pause and Resume behind a confirmation that says what happens to running and waiting jobs.",
    "Overrides the concurrency limit as a number or a percent of the declared one, marks overridden rows and resets them.",
    "Updates in place as you pass new data; bars glide to their new width (no motion with reduced motion).",
  ],
  states: [
    { state: "Live update", moves: "Bars glide to the new width; numbers and sparklines change in place", timing: "300 ms" },
    { state: "Dialog", moves: "Fades in from 4px below", timing: "180 ms" },
  ],
  worksWith: [
    { slug: "rate-limit-rules", title: "Rate Limit Rules", note: "Why requests are refused before they queue." },
    { slug: "agent-board", title: "Agent Board", note: "The jobs themselves." },
    { slug: "llm-alerts", title: "LLM Alerts", note: "Alert when a queue backs up." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every value on a bar or sparkline is also written as text next to it. Sparklines are one tab stop each with arrow keys and a hidden data table. Status is a word, not only a colour. Pause, resume and override results are announced.",
      ],
    },
  ],
  whenToUse: ["An operations page for queues that agent jobs or model calls wait in."],
  whenNotToUse: ["One run's steps: use a run or trace view.", "Messages a user queues for an agent in a chat: use [Message Queue](/docs/message-queue)."],
};

export default meta;

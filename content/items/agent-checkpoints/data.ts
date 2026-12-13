import type { Checkpoint } from "@/components/ui/some-uiux/agent-checkpoints/checkpoint-utils";

const T0 = Date.UTC(2026, 10, 24, 9, 0, 0);
const MIN = 60_000;

const CONSUMER_BEFORE = `import { handle } from "./handle";
export async function consume(event) {
  await handle(event);
  ack(event);
}`;
const CONSUMER_AFTER = `import { handle } from "./handle";
import { seen, markSeen } from "./seen";
export async function consume(event: Event) {
  if (await seen(event.id)) return ack(event);
  await handle(event);
  await markSeen(event.id);
  ack(event);
}`;

/** The billing queue migration: six checkpoints, oldest first. */
export const CHECKPOINTS: Checkpoint[] = [
  {
    id: "cp1",
    step: "Read the webhook handler",
    at: T0 + 2 * MIN,
    elapsedMs: 2 * MIN,
    cost: 0.04,
    summary: "Mapped where billing events are processed and what depends on the 200 reply.",
    files: [],
  },
  {
    id: "cp2",
    step: "Add the outbox table",
    at: T0 + 5 * MIN,
    elapsedMs: 5 * MIN,
    cost: 0.11,
    summary: "Migration 0042 creates billing_outbox with an index on created_at.",
    files: [{ path: "migrations/0042_billing_outbox.sql", status: "added", added: 18, removed: 0 }],
  },
  {
    id: "cp3",
    step: "Make the consumer idempotent",
    at: T0 + 9 * MIN,
    elapsedMs: 9 * MIN,
    cost: 0.26,
    summary: "Events are skipped when their id was already handled.",
    files: [
      { path: "src/queue/consumer.ts", status: "modified", added: 40, removed: 0, before: CONSUMER_BEFORE },
      { path: "tests/consumer.test.ts", status: "added", added: 4, removed: 0 },
    ],
  },
  {
    id: "cp4",
    step: "Send events to the queue",
    at: T0 + 14 * MIN,
    elapsedMs: 14 * MIN,
    cost: 0.42,
    summary: "The route now enqueues and answers 202 instead of processing inline.",
    files: [
      {
        path: "src/billing/webhook.ts",
        status: "modified",
        added: 2,
        removed: 2,
        before: "export async function POST(req) {\n  await processInline(await req.json());\n  return new Response(null, { status: 200 });\n}",
        after: "export async function POST(req) {\n  await queue.send(await req.json());\n  return new Response(null, { status: 202 });\n}",
      },
      { path: "README.md", status: "modified", added: 6, removed: 2 },
    ],
  },
  {
    id: "cp5",
    step: "Retry with backoff",
    at: T0 + 19 * MIN,
    elapsedMs: 19 * MIN,
    cost: 0.58,
    summary: "Up to five attempts, 400 ms apart, before an event goes to the dead letter queue.",
    files: [
      { path: "src/queue/consumer.ts", status: "modified", added: 1, removed: 1, after: CONSUMER_AFTER },
      { path: "tests/consumer.test.ts", status: "modified", added: 22, removed: 3, after: `it("skips events it has handled", () => {});` },
    ],
  },
  {
    id: "cp6",
    step: "Remove the old inline path",
    at: T0 + 24 * MIN,
    elapsedMs: 24 * MIN,
    cost: 0.71,
    summary: "Deleted process-inline.ts and the flag that switched to it.",
    files: [
      { path: "src/billing/process-inline.ts", status: "deleted", added: 0, removed: 64 },
      { path: "src/config/flags.ts", status: "modified", added: 0, removed: 4 },
    ],
  },
];

export const NEXT_STEPS: Omit<Checkpoint, "at" | "elapsedMs">[] = [
  { id: "cp7", step: "Run the migration tests", cost: 0.79, summary: "All 41 tests pass against the new queue.", files: [{ path: "tests/queue.test.ts", status: "added", added: 36, removed: 0 }] },
  { id: "cp8", step: "Add a dead letter alert", cost: 0.86, summary: "A message in the dead letter queue now pages the billing channel.", files: [{ path: "src/queue/alerts.ts", status: "added", added: 21, removed: 0 }] },
  { id: "cp9", step: "Update the runbook", cost: 0.9, summary: "Replays and the dead letter queue are described in docs/billing.md.", files: [{ path: "docs/billing.md", status: "modified", added: 28, removed: 6 }] },
];

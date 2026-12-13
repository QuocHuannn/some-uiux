import type { InboxItem } from "@/components/ui/some-uiux/agent-inbox/agent-inbox";

const MIN = 60_000;

/** The queue every preview starts from. Ages are relative to `now`. */
export function seedItems(now: number): InboxItem[] {
  return [
    { id: "migrate", kind: "approval", agent: "Release agent", title: "Run migration 0042 on production", detail: "ALTER TABLE orders ADD COLUMN refunded_at timestamptz;\nCREATE INDEX CONCURRENTLY orders_refunded_at_idx ON orders (refunded_at);", urgency: "high", createdAt: now - 2 * MIN },
    {
      id: "plan",
      kind: "question",
      agent: "Billing agent",
      title: "Which plan should this invoice use?",
      summary: "Customer asked for the team plan",
      prompt: "Northwind asked for the team plan but did not say monthly or yearly. Which one should I put on the invoice?",
      choices: ["Team, monthly", "Team, yearly", "Ask the customer"],
      unread: true,
      createdAt: now - 6 * MIN,
    },
    {
      id: "rename",
      kind: "diff",
      agent: "Docs agent",
      title: "Rename retryLimit to maxRetries",
      summary: "src/queue/worker.ts",
      path: "src/queue/worker.ts",
      before: "export function run(job: Job) {\n  let attempt = 0;\n  while (attempt < config.retryLimit) {\n    attempt += 1;\n    if (job.run()) return true;\n  }\n  return false;\n}",
      after: "export function run(job: Job) {\n  let attempt = 0;\n  while (attempt < config.maxRetries) {\n    attempt += 1;\n    if (job.run()) return true;\n  }\n  return false;\n}",
      unread: true,
      createdAt: now - 11 * MIN,
    },
    { id: "digest", kind: "custom", agent: "Support agent", title: "Send the weekly digest", summary: "1,240 recipients", createdAt: now - 14 * MIN, data: { to: "Customers on the Team plan (1,240 people)", from: "some-uiux Updates", sends: "Today at 16:00", subject: "What shipped this week" } },
    { id: "fetch", kind: "failure", agent: "Research agent", title: "Could not read the pricing page", summary: "fetch_page timed out", tool: "fetch_page", error: "Request timed out after 30s", input: { url: "https://example.com/pricing", timeoutMs: 30000 }, createdAt: now - 18 * MIN },
    { id: "refund", kind: "approval", agent: "Support agent", title: "Refund EUR 39 on order 4821", detail: "Customer was charged twice for the same plan. Refund the second charge.", createdAt: now - 24 * MIN },
    {
      id: "tone",
      kind: "question",
      agent: "Docs agent",
      title: "What tone should the release notes use?",
      prompt: "Last month's notes were formal. Keep that, or write this one in a plainer voice?",
      createdAt: now - 40 * MIN,
    },
    { id: "branches", kind: "approval", agent: "Release agent", title: "Delete 3 stale preview branches", detail: "preview/refunds-ui\npreview/checkout-copy\npreview/old-nav", createdAt: now - 60 * MIN },
  ];
}

/** Items the "An agent asks something" button adds, one after the other. */
export function incoming(now: number, n: number): InboxItem {
  const all: InboxItem[] = [
    { id: `in-${n}`, kind: "approval", agent: "Billing agent", title: "Apply a 20% discount to Northwind", detail: "Coupon NORTHWIND20, valid for 3 months.", urgency: "high", unread: true, createdAt: now },
    { id: `in-${n}`, kind: "question", agent: "Research agent", title: "Which competitor list should I use?", prompt: "I found two lists. Use the one from the sales team, or the one from last quarter's report?", choices: ["Sales team list", "Last quarter's report"], unread: true, createdAt: now },
    { id: `in-${n}`, kind: "failure", agent: "Release agent", title: "Deploy preview failed", summary: "deploy_preview", tool: "deploy_preview", error: "Build exited with code 1: missing environment variable API_BASE", input: { branch: "preview/refunds-ui" }, unread: true, createdAt: now },
  ];
  return all[n % all.length]!;
}

export const DIGEST_LINES = ["Refund tracking is live on every order", "Exports run twice as fast", "Two small fixes to the sign-in page"];

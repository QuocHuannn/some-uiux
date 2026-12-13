import { sequence, type ScriptStep, type SequenceItem } from "@/components/ui/some-uiux/agent-cli/agent-cli";

/** Two made-up sessions for the examples: a page count that is one too high, and a build that broke overnight. */

export interface ScriptOptions {
  agent?: string;
  model?: string;
  mode?: string;
  /** "scripted": the last permission prompt answers itself; "you": the replay waits for you there. */
  lastPrompt?: "scripted" | "you";
}

const PAGINATE_BEFORE = `export function pageCount(total: number, size: number): number {
  if (size <= 0) throw new RangeError("size must be positive");
  return Math.floor(total / size) + 1;
}

export function pageOf(index: number, size: number): number {
  return Math.floor(index / size) + 1;
}
`;

const PAGINATE_AFTER = `export function pageCount(total: number, size: number): number {
  if (size <= 0) throw new RangeError("size must be positive");
  // A full last page needs no page after it; an empty list still shows one.
  return Math.max(1, Math.ceil(total / size));
}

export function pageOf(index: number, size: number): number {
  return Math.floor(index / size) + 1;
}
`;

const PAGINATE_TEST = `import assert from "node:assert/strict";
import { test } from "node:test";
import { pageCount } from "../../src/orders/paginate";

test("60 orders at 20 a page is 3 pages", () => assert.equal(pageCount(60, 20), 3));
test("61 orders at 20 a page is 4 pages", () => assert.equal(pageCount(61, 20), 4));
test("no orders is still one page", () => assert.equal(pageCount(0, 20), 1));
`;

/** The plan of the page-count session, for a checklist or an AgentPlan beside the terminal. */
export const PAGE_COUNT_PLAN = [
  { id: "find", title: "Find where pages are counted" },
  { id: "fix", title: "Count a full last page once" },
  { id: "test", title: "Add tests for the edge cases" },
  { id: "run", title: "Run the order tests" },
];

/** "The order list says Page 1 of 4 for 60 orders": search, read, a fix behind a prompt, tests behind another, a test run. */
export function pageCountScript({ agent = "Agent", model = "Atlas 5", mode = "ask before edits", lastPrompt = "scripted" }: ScriptOptions = {}): ScriptStep[] {
  const items: SequenceItem[] = [
    { type: "session", agent, model, cwd: "~/code/kestrel-shop", mode },
    { type: "status", tokens: 0, cost: 0 },
    { gap: 400, event: { type: "prompt", id: "p1", text: "The order list says “Page 1 of 4” for exactly 60 orders at 20 a page. Find out why, fix it, and add a test.", typeFor: 2600 } },
    { gap: 300, event: { type: "think", id: "t1", for: 1800, text: "Probably one page too many when the last page is full." } },
    { type: "todos", items: PAGE_COUNT_PLAN },
    { type: "task.start", id: "find", actor: "agent", title: PAGE_COUNT_PLAN[0].title },
    { type: "span.start", id: "s1", from: "agent", to: "Search", summary: "pageCount in src" },
    {
      gap: 200,
      event: {
        type: "output",
        id: "s1",
        text: "src/orders/paginate.ts:3   return Math.floor(total / size) + 1;\nsrc/orders/list.tsx:41     const pages = pageCount(orders.length, PAGE_SIZE);\n",
        streamFor: 500,
      },
    },
    { type: "span.end", id: "s1", summary: "2 matches in 2 files" },
    { type: "status", tokens: 1840, cost: 0.006 },
    { type: "span.start", id: "s2", from: "agent", to: "Read", summary: "src/orders/paginate.ts" },
    { gap: 500, event: { type: "span.end", id: "s2", summary: "Read 8 lines" } },
    { type: "task.end", id: "find" },
    {
      type: "say",
      id: "a1",
      text: "`pageCount` divides with `Math.floor` and then adds one, so a full last page gets an empty page after it: 60 orders at 20 a page come out as 4 pages instead of 3.",
      streamFor: 2200,
    },
    { type: "task.start", id: "fix", actor: "agent", title: PAGE_COUNT_PLAN[1].title },
    { type: "span.start", id: "s3", from: "agent", to: "Edit", summary: "src/orders/paginate.ts" },
    { type: "approval.request", id: "s3", actor: "agent", title: "Edit src/orders/paginate.ts", detail: "Count pages with Math.ceil, and keep one page for an empty list." },
    { gap: 1400, event: { type: "approval.pick", id: "s3", choice: "once", holdFor: 500 } },
    { type: "diff", id: "s3", path: "src/orders/paginate.ts", before: PAGINATE_BEFORE, after: PAGINATE_AFTER, revealFor: 900 },
    { type: "span.end", id: "s3" },
    { type: "task.end", id: "fix" },
    { type: "status", tokens: 3920, cost: 0.013 },
    { type: "task.start", id: "test", actor: "agent", title: PAGE_COUNT_PLAN[2].title },
    { type: "span.start", id: "s4", from: "agent", to: "Write", summary: "tests/orders/paginate.test.ts" },
    { type: "approval.request", id: "s4", actor: "agent", title: "Create tests/orders/paginate.test.ts", detail: "Three cases: 60 orders, 61 orders and none." },
    ...(lastPrompt === "scripted" ? [{ gap: 1400, event: { type: "approval.pick", id: "s4", choice: "once", holdFor: 500 } } as SequenceItem] : []),
    { type: "diff", id: "s4", path: "tests/orders/paginate.test.ts", before: "", after: PAGINATE_TEST, revealFor: 700 },
    { type: "span.end", id: "s4" },
    { type: "task.end", id: "test" },
    { type: "task.start", id: "run", actor: "agent", title: PAGE_COUNT_PLAN[3].title },
    { type: "span.start", id: "s5", from: "agent", to: "Shell", summary: "node --test tests/orders" },
    {
      gap: 300,
      event: {
        type: "output",
        id: "s5",
        text: "✔ 60 orders at 20 a page is 3 pages (0.4ms)\n✔ 61 orders at 20 a page is 4 pages (0.1ms)\n✔ no orders is still one page (0.1ms)\nℹ tests 3\nℹ pass 3\nℹ fail 0\n",
        streamFor: 1200,
      },
    },
    { type: "span.end", id: "s5", summary: "3 passed" },
    { type: "task.end", id: "run" },
    { type: "status", tokens: 6140, cost: 0.021 },
    {
      type: "say",
      id: "a2",
      text: "Fixed. `pageCount` now rounds up once, so 60 orders show 3 pages and 61 show 4. The new tests cover a full last page, one order over and an empty list.",
      streamFor: 2000,
    },
  ];
  return sequence(items);
}

const TOTAL_BEFORE = `export function total(cart: Cart): number {
  const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  return subtotal - cart.discount.amount;
}
`;

const TOTAL_AFTER = `export function total(cart: Cart): number {
  const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  return subtotal - (cart.discount?.amount ?? 0);
}
`;

/** "The build broke overnight": a failing build, a read, a one-line fix allowed for the session, a green rebuild. */
export function brokenBuildScript({ agent = "Agent", model = "Nova 5", mode = "auto edits" }: ScriptOptions = {}): ScriptStep[] {
  return sequence([
    { type: "session", agent, model, cwd: "~/code/kestrel-shop", mode },
    { type: "status", tokens: 0, cost: 0 },
    { gap: 400, event: { type: "prompt", id: "p1", text: "The build fails on main since this morning. Get it green again.", typeFor: 1800 } },
    { gap: 300, event: { type: "think", id: "t1", for: 1200 } },
    { type: "span.start", id: "b1", from: "agent", to: "Shell", summary: "node scripts/build.mjs" },
    {
      gap: 200,
      event: {
        type: "output",
        id: "b1",
        text: "building 48 files…\nsrc/cart/total.ts:3:22 - error TS18048: 'cart.discount' is possibly 'undefined'.\n\n3   return subtotal - cart.discount.amount;\n                       ~~~~~~~~~~~~~\n\nFound 1 error in src/cart/total.ts:3\n",
        streamFor: 1100,
      },
    },
    { type: "span.end", id: "b1", outcome: "failure", error: "exit 1" },
    { type: "status", tokens: 1210, cost: 0.004 },
    { type: "say", id: "a1", text: "The build stops on a type error in `src/cart/total.ts`: since yesterday's coupon change `discount` can be missing.", streamFor: 1600 },
    { type: "span.start", id: "b2", from: "agent", to: "Read", summary: "src/cart/total.ts" },
    { gap: 400, event: { type: "span.end", id: "b2", summary: "Read 4 lines" } },
    { type: "span.start", id: "b3", from: "agent", to: "Edit", summary: "src/cart/total.ts" },
    { type: "approval.request", id: "b3", actor: "agent", title: "Edit src/cart/total.ts", detail: "Treat a missing discount as zero." },
    { gap: 1300, event: { type: "approval.pick", id: "b3", choice: "session", holdFor: 500 } },
    { type: "diff", id: "b3", path: "src/cart/total.ts", before: TOTAL_BEFORE, after: TOTAL_AFTER, revealFor: 600 },
    { type: "span.end", id: "b3" },
    { type: "span.start", id: "b4", from: "agent", to: "Shell", summary: "node scripts/build.mjs" },
    { gap: 200, event: { type: "output", id: "b4", text: "building 48 files…\nbuilt 48 files in 2.1s\n", streamFor: 700 } },
    { type: "span.end", id: "b4", summary: "exit 0" },
    { type: "status", tokens: 2980, cost: 0.01 },
    {
      type: "say",
      id: "a2",
      text: "Green again. `total` now counts a missing discount as zero, which is what the coupon code meant to send. Worth a test next time you are in there.",
      streamFor: 1800,
    },
  ]);
}

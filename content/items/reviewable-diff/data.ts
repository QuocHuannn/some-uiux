import type { ReviewFile } from "@/components/ui/some-uiux/reviewable-diff/reviewable-diff";

const INVOICE_BEFORE = `import { roundCents } from "./money";
import type { Plan, Line } from "./types";

export function invoiceLines(plan: Plan, days: number): Line[] {
  const lines: Line[] = [];
  lines.push({ label: plan.name, amount: plan.price });
  for (const addon of plan.addons) {
    lines.push({ label: addon.name, amount: roundCents(addon.price) });
  }
  return lines;
}

export function invoiceTotal(lines: Line[]): number {
  return lines.reduce((sum, l) => sum + roundCents(l.amount), 0);
}
`;

const INVOICE_AFTER = `import { roundCents } from "./money";
import { prorateByDay } from "./proration";
import type { Plan, Line } from "./types";

export function invoiceLines(plan: Plan, days: number, cycleDays = 30): Line[] {
  const lines: Line[] = [];
  lines.push({ label: plan.name, amount: prorateByDay(plan.price, days, cycleDays) });
  for (const addon of plan.addons) {
    lines.push({ label: addon.name, amount: prorateByDay(addon.price, days, cycleDays) });
  }
  return lines;
}

export function invoiceTotal(lines: Line[]): number {
  // Round once on the total, not on every line.
  return roundCents(lines.reduce((sum, l) => sum + l.amount, 0));
}
`;

const PRORATION_AFTER = `/** The share of a price for the days used in a cycle. Not rounded: round once on the total. */
export function prorateByDay(price: number, days: number, cycleDays: number): number {
  if (cycleDays <= 0) throw new RangeError("cycleDays must be positive");
  return (price * Math.min(days, cycleDays)) / cycleDays;
}
`;

const TEST_BEFORE = `import { invoiceTotal } from "../src/invoice";

test("sums the lines", () => {
  expect(invoiceTotal([{ label: "Pro", amount: 20 }])).toBe(20);
});
`;

const TEST_AFTER = `import { invoiceLines, invoiceTotal } from "../src/invoice";

test("sums the lines", () => {
  expect(invoiceTotal([{ label: "Pro", amount: 20 }])).toBe(20);
});

test("prorates a half cycle", () => {
  const plan = { name: "Pro", price: 20, addons: [] };
  expect(invoiceTotal(invoiceLines(plan, 15))).toBe(10);
});
`;

export const FILES: ReviewFile[] = [
  { path: "src/billing/invoice.ts", before: INVOICE_BEFORE, after: INVOICE_AFTER, note: "Prorate every line, round once on the total" },
  { path: "src/billing/proration.ts", before: "", after: PRORATION_AFTER, note: "New helper" },
  { path: "tests/billing/invoice.test.ts", before: TEST_BEFORE, after: TEST_AFTER },
];

export const PATCH_FILES: ReviewFile[] = [
  {
    path: "config/gateway.yaml",
    patch: `@@ -4,7 +4,7 @@ routes:
   - name: chat
     model: provider-a/large
-    timeout_ms: 30000
+    timeout_ms: 45000
     retries: 2
@@ -18,6 +18,9 @@ limits:
   per_team_rpm: 600
   per_key_rpm: 120
+  burst:
+    size: 40
+    refill_per_s: 10
   monthly_budget_usd: 2500`,
  },
  {
    path: "docs/gateway/limits.md",
    patch: `@@ -12,4 +12,6 @@ Each team gets 600 requests a minute.
 Each key gets 120.
+
+Short bursts of up to 40 requests go through, refilled at 10 a second.
 Budgets reset on the first of the month (UTC).`,
  },
];

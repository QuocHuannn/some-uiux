"use client";

import { useState } from "react";
import { CommitCard, type Commit } from "@/components/ui/some-uiux/commit-card/commit-card";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Commit Card";

/** A fixed clock, so the demo reads the same on the server, in the browser and in screenshots. */
const NOW = Date.UTC(2026, 11, 4, 10, 0);

const PATCH_PRORATION = `@@ -38,9 +38,12 @@ export function prorate(plan: Plan, change: PlanChange) {
   const days = daysBetween(change.at, plan.periodEnd);
   const daily = plan.amount / plan.periodDays;
-  return lines.map((l) => Math.floor(l.amount * days) / 100);
+  // Round once, on the total, so the cents add up to the invoice.
+  const exact = lines.reduce((sum, l) => sum + l.amount * days, 0);
+  return roundHalfEven(exact) / 100;
 }`;

const PATCH_ROUND = `@@ -0,0 +1,8 @@
+/** Banker's rounding: halves go to the even neighbour. */
+export function roundHalfEven(n: number): number {
+  const floor = Math.floor(n);
+  const diff = n - floor;
+  if (diff > 0.5) return floor + 1;
+  if (diff < 0.5) return floor;
+  return floor % 2 === 0 ? floor : floor + 1;
+}`;

const COMMIT: Commit = {
  hash: "9f3c2a71be04d6e58a1c0f72d94b3e6a5c8d1f20",
  message: `fix(billing): round prorated invoices once, on the total

Rounding each line down lost a cent on 3-line invoices. The total is now
rounded half-to-even, and the line amounts are shown as computed.

Co-authored-by: Build agent <agent@example.com>`,
  author: { name: "Mira Okafor" },
  coAuthors: [{ name: "Build agent", initials: "BA" }],
  date: NOW - 1000 * 60 * 14,
  branch: "fix/proration-rounding",
  files: [
    { path: "src/billing/proration.ts", status: "M", added: 3, removed: 1, patch: PATCH_PRORATION },
    { path: "src/billing/round.ts", status: "A", added: 8, removed: 0, patch: PATCH_ROUND },
    { path: "tests/billing/proration.test.ts", status: "M", added: 24, removed: 2 },
    { path: "src/billing/legacy-tax.ts", status: "D", added: 0, removed: 41 },
  ],
};

export default function CommitCardExample() {
  const [pushed, setPushed] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[640px] py-4">
      <CommitCard
        commit={COMMIT}
        pushed={pushed}
        now={NOW}
        defaultOpen
        defaultOpenFiles={["src/billing/proration.ts"]}
        actions={
          <Button size="sm" variant={pushed ? "secondary" : "primary"} disabled={pushed} onClick={() => setPushed(true)}>
            {pushed ? "Pushed" : "Push"}
          </Button>
        }
      />
    </div>
  );
}

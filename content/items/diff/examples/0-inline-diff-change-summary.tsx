"use client";

import { ChangeSummary } from "@/components/ui/some-uiux/diff/change-summary";
import { InlineDiff } from "@/components/ui/some-uiux/diff/inline-diff";

export const title = "Inline Diff & Change Summary";

const BEFORE = [
  'import { plans } from "./plans";',
  "",
  "/** Monthly price for a plan and seat count. */",
  "export function price(planId: string, seats: number) {",
  "  const plan = plans.find((p) => p.id === planId);",
  "  if (!plan) return 0;",
  "  return plan.base + plan.perSeat * seats;",
  "}",
  "",
  "export function format(amount: number) {",
  "  return `$${(amount / 100).toFixed(2)}`;",
  "}",
  "",
  "export function yearly(planId: string, seats: number) {",
  "  return price(planId, seats) * 12;",
  "}",
  "",
  'export const CURRENCY = "USD";',
].join("\n");

const AFTER = [
  'import { plans } from "./plans";',
  "",
  "/** Monthly price for a plan and seat count, in cents. */",
  "export function price(planId: string, seats: number) {",
  "  const plan = plans.find((p) => p.id === planId);",
  "  if (!plan) throw new Error(`Unknown plan: ${planId}`);",
  "  return plan.base + plan.perSeat * Math.max(1, seats);",
  "}",
  "",
  "export function format(amount: number) {",
  "  return `$${(amount / 100).toFixed(2)}`;",
  "}",
  "",
  "export function yearly(planId: string, seats: number) {",
  "  // Two months free on yearly billing.",
  "  return price(planId, seats) * 10;",
  "}",
  "",
  'export const CURRENCY = "USD";',
].join("\n");

const PATCH = `diff --git a/src/chart/bar.tsx b/src/chart/bar.tsx
index 3f2a1c9..8b7d4e0 100644
--- a/src/chart/bar.tsx
+++ b/src/chart/bar.tsx
@@ -8,9 +8,11 @@ export function Bar({ value, max }: BarProps) {
   const width = (value / max) * 100;
   return (
-    <div className="bar">
-      <span style={{ width: width + "%" }} />
+    <div className="bar" role="meter" aria-valuenow={value} aria-valuemax={max}>
+      <span style={{ width: \`\${Math.min(100, width)}%\` }} />
+      <em>{value}</em>
     </div>
   );
 }
diff --git a/src/chart/legend.tsx b/src/chart/legend.tsx
new file mode 100644
index 0000000..5c1d2aa
--- /dev/null
+++ b/src/chart/legend.tsx
@@ -0,0 +1,7 @@
+export function Legend({ items }: { items: string[] }) {
+  return (
+    <ul className="legend">
+      {items.map((item) => <li key={item}>{item}</li>)}
+    </ul>
+  );
+}
diff --git a/src/chart/old-colors.ts b/src/chart/old-colors.ts
deleted file mode 100644
index 9d0e7b1..0000000
--- a/src/chart/old-colors.ts
+++ /dev/null
@@ -1,3 +0,0 @@
-export const GREEN = "#22c55e";
-export const RED = "#ef4444";
-export const GREY = "#9ca3af";
`;

export default function InlineDiffExample() {
  return (
    <div className="flex flex-col gap-6 py-2">
      <InlineDiff path="src/pricing/price.ts" before={BEFORE} after={AFTER} />
      <ChangeSummary
        title="Coder's changes"
        defaultExpanded={["src/pricing/price.ts"]}
        files={[
          { path: "src/pricing/price.ts", status: "M", before: BEFORE, after: AFTER, note: "Unknown plans now throw, and yearly billing gives two months free." },
          { path: "src/pricing/plans.ts", status: "M", added: 6, removed: 2, note: "Adds the Team plan and moves prices to cents." },
          { path: "tests/price.test.ts", status: "A", added: 24, removed: 0, note: "Covers the throw, the one-seat minimum and the yearly discount." },
        ]}
      />
      <ChangeSummary title="From a git patch" patch={PATCH} defaultExpanded={["src/chart/bar.tsx"]} />
    </div>
  );
}

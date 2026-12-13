"use client";

import { TestResults, type TestSuite } from "@/components/ui/some-uiux/test-results/test-results";
import { StackTrace } from "@/components/ui/some-uiux/stack-trace/stack-trace";

export const title = "Errors as stack traces";

const SUITES: TestSuite[] = [
  {
    name: "tests/api/orders.test.ts",
    tests: [
      { name: "lists a customer's orders", status: "passed", durationMs: 31 },
      {
        name: "totals an order with a refunded line",
        status: "failed",
        durationMs: 22,
        error: `TypeError: Cannot read properties of undefined (reading 'amount')
    at lineTotal (src/orders/total.ts:14:22)
    at Array.reduce (<anonymous>)
    at orderTotal (src/orders/total.ts:9:23)
    at Object.<anonymous> (tests/api/orders.test.ts:40:18)
    at Promise.then.completed (node_modules/jest-circus/build/utils.js:298:28)`,
      },
      { name: "pages past 100 orders", status: "passed", durationMs: 2210 },
    ],
  },
];

export default function WithStackTraceExample() {
  return (
    <div className="mx-auto w-full max-w-[680px] py-4">
      <TestResults suites={SUITES} command="pnpm vitest run tests/api" renderError={(t) => <StackTrace trace={t.error} defaultOpen={false} />} />
    </div>
  );
}

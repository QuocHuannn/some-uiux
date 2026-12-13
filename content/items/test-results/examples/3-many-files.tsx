"use client";

import { TestResults, type TestSuite } from "@/components/ui/some-uiux/test-results/test-results";

export const title = "Many files, long names";

const SUITES: TestSuite[] = Array.from({ length: 12 }, (_, i) => ({
  name: `packages/web/src/features/checkout/steps/step-${i + 1}/a-long-descriptive-test-file-name.test.tsx`,
  tests: Array.from({ length: 4 + (i % 3) }, (_, k) => ({
    name: k === 1 && i === 4 ? "keeps the shipping address when the customer goes back two steps and changes the delivery method to collection" : `case ${k + 1}`,
    status: i === 4 && k === 2 ? ("failed" as const) : k === 3 && i % 5 === 0 ? ("skipped" as const) : ("passed" as const),
    durationMs: 3 + ((i * 7 + k * 13) % 40),
    error: i === 4 && k === 2 ? "AssertionError: expected 'Collection' to equal 'Delivery'" : undefined,
  })),
}));

export default function ManyFilesExample() {
  return (
    <div className="mx-auto w-full max-w-[680px] py-4">
      <TestResults suites={SUITES} defaultFilter="failed" />
    </div>
  );
}

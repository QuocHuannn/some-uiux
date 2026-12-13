"use client";

import { TestResults, type TestSuite } from "@/components/ui/some-uiux/test-results/test-results";

export const title = "All passing";

const SUITES: TestSuite[] = [
  { name: "src/lib/format-money.test.ts", tests: [{ name: "formats cents", status: "passed", durationMs: 2 }, { name: "keeps negative amounts", status: "passed", durationMs: 1 }] },
  { name: "src/lib/round.test.ts", tests: [{ name: "rounds half to even", status: "passed", durationMs: 3 }, { name: "rounds a list once", status: "passed", durationMs: 2 }, { name: "handles empty input", status: "skipped" }] },
];

export default function AllPassingExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <TestResults title="Unit tests" suites={SUITES} durationMs={182} />
    </div>
  );
}

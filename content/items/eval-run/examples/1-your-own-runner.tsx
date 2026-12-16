"use client";

import { useEffect, useRef, useState } from "react";
import { EvalRun, type EvalCaseResult, type EvalSuiteData } from "@/components/ui/some-uiux/eval-run/eval-run";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own runner";

const SUITE: EvalSuiteData = {
  name: "Spreadsheet formula helper",
  candidate: { version: "2024.12", model: { name: "Kestrel K2" } },
  baseline: { version: "2024.11", model: { name: "Kestrel K2" } },
  judge: { name: "Nova 5" },
  rubric: ["Correct", "Readable"],
  estimate: { costUsd: 0.03, seconds: 4 },
  cases: [
    { id: "f1", category: "Lookups", title: "Price for a product code in another sheet", baseline: "pass" },
    { id: "f2", category: "Lookups", title: "Nearest earlier date in a sorted column", baseline: "fail", input: "Find the exchange rate on or before the invoice date in B2.", expected: "A lookup that falls back to the previous date when there is no exact match.", baselineOutput: "=VLOOKUP(B2, Rates!A:B, 2, FALSE)", baselineScores: [2, 4] },
    { id: "f3", category: "Lookups", title: "Two-key match on region and month", baseline: "pass" },
    { id: "f4", category: "Dates", title: "Working days left in the quarter", baseline: "pass", input: "How many working days are left in this quarter, counting today?", expected: "NETWORKDAYS from today to the quarter's last day.", baselineOutput: "=NETWORKDAYS(TODAY(), EOMONTH(TODAY(), MOD(3-MONTH(TODAY()), 3)))", baselineScores: [5, 3] },
    { id: "f5", category: "Dates", title: "Age in whole years on a given date", baseline: "pass" },
    { id: "f6", category: "Text", title: "Initials from a full name with a middle name", baseline: "fail" },
    { id: "f7", category: "Text", title: "Strip a currency sign and thousands separators", baseline: "pass" },
  ],
};

const RESULTS: EvalCaseResult[] = [
  { caseId: "f1", outcome: "pass", costUsd: 0.002 },
  { caseId: "f2", outcome: "pass", output: "=XLOOKUP(B2, Rates!A:A, Rates!B:B, , -1)", scores: [5, 5], rationale: "Uses match mode -1, so a missing date falls back to the previous rate.", costUsd: 0.004 },
  { caseId: "f3", outcome: "pass", costUsd: 0.003 },
  { caseId: "f4", outcome: "fail", output: "=NETWORKDAYS(TODAY(), EOMONTH(TODAY(), 2))", scores: [2, 5], rationale: "Always counts to the end of the month two months out, which is only right in the first month of a quarter.", costUsd: 0.004 },
  { caseId: "f5", outcome: "pass", costUsd: 0.002 },
  { caseId: "f6", outcome: "fail", costUsd: 0.003 },
  { caseId: "f7", outcome: "error", error: "The judge returned no score.", costUsd: 0.001 },
];

export default function EvalRunOwnRunner() {
  const [next, setNext] = useState("fail");
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  }, [next]);
  const [log, setLog] = useState("Nothing yet.");
  return (
    <>
      <EvalRun
        className="mx-auto"
        suite={SUITE}
        runs={[
          { id: "a", label: "2024.09", score: 42.9, date: "Sep 30" },
          { id: "b", label: "2024.10", score: 57.1, date: "Oct 28" },
          { id: "c", label: "2024.11", score: 71.4, date: "Nov 25" },
        ]}
        defaultFilter="all"
        onRun={async (_suite, { signal }) => {
          const { promise, resolve, reject } = Promise.withResolvers<void>();
          const t = setTimeout(resolve, 1200);
          signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
          await promise;
          if (nextRef.current === "fail") {
            setNext("batch");
            throw new Error("The runner lost its worker pool. Try again.");
          }
          setLog("onRun: resolved 7 results at once");
          return RESULTS;
        }}
        onTriage={async (caseId, action) => {
          setLog(`onTriage: ${caseId}, ${action}`);
          return action === "issue" ? "FORM-77" : undefined;
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next run">
            <SegmentedControl
              aria-label="Next run"
              size="sm"
              value={next}
              onValueChange={setNext}
              options={[
                { value: "fail", label: "Fails once" },
                { value: "batch", label: "All at once" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last callback">
            <span className="text-[12.5px] text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

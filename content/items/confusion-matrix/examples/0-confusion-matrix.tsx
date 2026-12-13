"use client";

import { useState } from "react";
import { ConfusionMatrix } from "@/components/ui/some-uiux/confusion-matrix/confusion-matrix";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Confusion Matrix";

const INTENTS = ["Billing", "Bug report", "Feature request", "Account access", "Other"];
/** Rows: the label a reviewer gave; columns: what the triage model predicted. 2,400 tickets. */
const INTENT_MATRIX = [
  [530, 9, 4, 21, 14],
  [11, 438, 37, 6, 18],
  [3, 46, 391, 2, 28],
  [26, 5, 1, 344, 9],
  [19, 22, 31, 12, 373],
];

const GROUNDING = ["Grounded", "Hallucinated"];
/** A hallucination detector on 1,000 answers with a human verdict. Positive: hallucinated. */
const GROUNDING_MATRIX = [
  [812, 34],
  [21, 133],
];

export default function ConfusionMatrixExample() {
  const [set, setSet] = useState("intents");
  const [cells, setCells] = useState<"none" | "row" | "column">("none");
  const [picked, setPicked] = useState<string | null>(null);

  const binary = set === "binary";
  return (
    <>
      <div className="w-full max-w-[760px]">
        <Card>
          <CardHeader>
            <CardTitle>{binary ? "Hallucination detector" : "Ticket triage classifier"}</CardTitle>
            <CardDescription>{binary ? "1,000 answers with a human verdict, eval run 14" : "Eval set of 2,400 labelled tickets, model v7"}</CardDescription>
          </CardHeader>
          <CardContent>
            <ConfusionMatrix
              key={set}
              label={binary ? "Hallucination detector confusion matrix, 1,000 answers" : "Ticket triage confusion matrix, 2,400 tickets"}
              classes={set === "empty" ? [] : binary ? GROUNDING : INTENTS}
              matrix={binary ? GROUNDING_MATRIX : INTENT_MATRIX}
              normalize={cells}
              unit={binary ? "answers" : "tickets"}
              positiveClass={binary ? "Hallucinated" : undefined}
              onCellSelect={(a, p, n) => setPicked(`${n} ${binary ? "answers" : "tickets"}: actual ${a}, predicted ${p}`)}
              empty="No evaluated tickets yet"
            />
            <p className="mt-3 min-h-5 text-[12.5px] text-muted-foreground" role="status">
              {picked ? `Opened ${picked}` : "Click a cell to open the cases behind it."}
            </p>
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={set} onValueChange={(v) => { setSet(v); setPicked(null); }} options={[{ value: "intents", label: "5 classes" }, { value: "binary", label: "2 classes" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
          <PanelRow label="Cells">
            <SegmentedControl aria-label="Cells" size="sm" value={cells} onValueChange={(v) => setCells(v as typeof cells)} options={[{ value: "none", label: "Counts" }, { value: "row", label: "% of actual" }, { value: "column", label: "% of predicted" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

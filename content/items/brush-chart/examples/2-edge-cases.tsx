"use client";

import { useMemo, useState } from "react";
import { BrushChart, type BrushChartAnnotation, type BrushChartDatum } from "@/components/ui/some-uiux/brush-chart/brush-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { DAY, END, RELEASE_NOTES, USERS } from "./data";

export const title = "Edge cases";

const CASES = [
  { value: "typical", label: "Typical" },
  { value: "two", label: "Two points" },
  { value: "huge", label: "Huge values" },
  { value: "long", label: "Long labels" },
  { value: "empty", label: "Empty" },
];
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const LONG: BrushChartAnnotation[] = RELEASE_NOTES.map((n) => ({ ...n, label: `${n.label} rolled out to every workspace in every region` }));

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("typical");
  const recent = useMemo(() => USERS.slice(-120), []);
  const { data, notes } = useMemo((): { data: BrushChartDatum[]; notes: BrushChartAnnotation[] } => {
    if (kind === "two") return { data: [{ date: END - DAY, value: 14_200 }, { date: END, value: 15_100 }], notes: [] };
    if (kind === "empty") return { data: [], notes: [] };
    if (kind === "huge") return { data: recent.map((d) => ({ ...d, value: d.value * 410_000 })), notes: RELEASE_NOTES };
    if (kind === "long") return { data: recent, notes: LONG };
    return { data: recent, notes: RELEASE_NOTES };
  }, [kind, recent]);
  return (
    <>
      <BrushChart data={data} label="Daily active users" annotations={notes} format={kind === "huge" ? (v) => compact.format(v) : undefined} height={200} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={kind} onValueChange={setKind} options={CASES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

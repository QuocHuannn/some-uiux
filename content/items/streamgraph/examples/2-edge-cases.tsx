"use client";

import { useMemo, useState } from "react";
import { Streamgraph, type StreamgraphDatum, type StreamgraphSeries } from "@/components/ui/some-uiux/streamgraph/streamgraph";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { TOPICS, weeksOf } from "./data";

export const title = "Edge cases";

const CASES = [
  { value: "typical", label: "Typical" },
  { value: "one", label: "One point" },
  { value: "huge", label: "Huge values" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];
const LONG: StreamgraphSeries[] = TOPICS.map((t) => ({ ...t, label: `${t.label} requests escalated by the enterprise support desk` }));
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("typical");
  const base = useMemo(() => weeksOf(16), []);
  const { data, series } = useMemo((): { data: StreamgraphDatum[]; series: StreamgraphSeries[] } => {
    if (kind === "one") return { data: base.slice(-1), series: TOPICS };
    if (kind === "empty") return { data: [], series: TOPICS };
    if (kind === "long") return { data: base, series: LONG };
    if (kind === "huge") return { data: base.map((d) => ({ ...d, values: Object.fromEntries(Object.entries(d.values).map(([k, v]) => [k, (v ?? 0) * 48_000_000])) })), series: TOPICS };
    return { data: base, series: TOPICS };
  }, [kind, base]);
  return (
    <>
      <Streamgraph data={data} series={series} label="Support tickets by topic" categoryLabel="Week" format={kind === "huge" ? (v) => compact.format(v) : undefined} height={220} />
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

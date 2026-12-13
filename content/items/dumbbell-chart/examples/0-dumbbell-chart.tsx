"use client";

import { useState } from "react";
import { DumbbellChart, type DumbbellDatum } from "@/components/ui/some-uiux/dumbbell-chart/dumbbell-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Dumbbell Chart";

const ENDPOINTS: DumbbellDatum[] = [
  { label: "GET /v1/search", before: 612, after: 468 },
  { label: "POST /v1/runs", before: 418, after: 396 },
  { label: "GET /v1/runs/:id", before: 296, after: 288 },
  { label: "POST /v1/embeddings", before: 340, after: 351 },
  { label: "GET /v1/documents", before: 388, after: 321 },
  { label: "POST /v1/files", before: 530, after: 602 },
];

const MORE: DumbbellDatum[] = [
  ...ENDPOINTS,
  { label: "GET /v1/workspaces/:workspace_id/members?include=roles,invitations", before: 344, after: 339 },
  { label: "DELETE /v1/sessions", before: 264, after: 264 },
  { label: "POST /v1/evals/batch", before: 690, after: 455 },
  { label: "GET /v1/usage", before: 410, after: 372 },
  { label: "PATCH /v1/agents/:id", before: 358, after: 366 },
  { label: "GET /v1/health", before: 218, after: 221 },
];

const ms = (n: number) => `${Math.round(n)} ms`;

export default function DumbbellExample() {
  const [sort, setSort] = useState<"none" | "change" | "after">("none");
  const [axis, setAxis] = useState("fit");
  const [rows, setRows] = useState("6");

  const data = rows === "0" ? [] : rows === "6" ? ENDPOINTS : MORE;
  return (
    <>
      <div className="w-full max-w-[720px]">
        <Card>
          <CardHeader>
            <CardTitle>p95 latency by endpoint</CardTitle>
            <CardDescription>The week before and after the 2.14 release</CardDescription>
          </CardHeader>
          <CardContent>
            <DumbbellChart
              label="p95 latency per endpoint, the week before and after the 2.14 release"
              data={data}
              beforeLabel="Before"
              afterLabel="After 2.14"
              format={ms}
              goodWhen="down"
              sort={sort}
              zero={axis === "zero"}
              empty="No requests in this window"
            />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Sort">
            <SegmentedControl
              aria-label="Sort"
              size="sm"
              value={sort}
              onValueChange={(v) => setSort(v as typeof sort)}
              options={[
                { value: "none", label: "As given" },
                { value: "change", label: "Best change" },
                { value: "after", label: "Slowest" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Axis">
            <SegmentedControl aria-label="Axis" size="sm" value={axis} onValueChange={setAxis} options={[{ value: "fit", label: "Fit" }, { value: "zero", label: "From zero" }]} />
          </PanelRow>
          <PanelRow label="Rows">
            <SegmentedControl aria-label="Rows" size="sm" value={rows} onValueChange={setRows} options={[{ value: "6", label: "6" }, { value: "12", label: "12" }, { value: "0", label: "Empty" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

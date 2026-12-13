"use client";

import { useState } from "react";
import { FlameGraph, type FlameNode } from "@/components/ui/some-uiux/flame-graph/flame-graph";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Flame Graph";

/** CPU samples (1 ms each) of the agent worker over one minute of traffic. */
const WORKER: FlameNode = {
  name: "worker.main",
  module: "runtime",
  self: 120,
  children: [
    {
      name: "agent.run_step",
      module: "agent",
      self: 340,
      children: [
        {
          name: "planner.plan",
          module: "agent",
          self: 610,
          children: [
            { name: "prompt.render_template", module: "prompt", self: 1480, children: [{ name: "jinja.render", module: "prompt", self: 920 }] },
            { name: "tokenizer.count_tokens", module: "tokenizer", self: 2760 },
            { name: "json_schema.validate", module: "json", self: 540 },
          ],
        },
        {
          name: "tools.execute",
          module: "tools",
          self: 280,
          children: [
            {
              name: "tools.web_search",
              module: "tools",
              self: 190,
              children: [
                { name: "http.request", module: "http", self: 420, children: [{ name: "tls.handshake", module: "http", self: 860 }] },
                { name: "html.extract_text", module: "parse", self: 3120 },
              ],
            },
            { name: "tools.sql_query", module: "tools", self: 160, children: [{ name: "db.execute", module: "db", self: 1340 }, { name: "rows.to_markdown", module: "parse", self: 610 }] },
            { name: "tools.read_file", module: "tools", self: 90, children: [{ name: "pdf.extract_pages", module: "parse", self: 1870 }] },
          ],
        },
        {
          name: "retrieval.query",
          module: "retrieval",
          self: 220,
          children: [
            { name: "embed.encode_batch", module: "retrieval", self: 2240 },
            { name: "vector.search", module: "db", self: 1180 },
            { name: "rerank.score_pairs", module: "retrieval", self: 1960 },
          ],
        },
        {
          name: "llm.stream_response",
          module: "llm",
          self: 390,
          children: [
            { name: "http.read_chunks", module: "http", self: 1260 },
            { name: "sse.parse_event", module: "json", self: 830, children: [{ name: "json.loads", module: "json", self: 1150 }] },
            { name: "tokenizer.count_tokens", module: "tokenizer", self: 640 },
          ],
        },
        { name: "memory.write_summary", module: "agent", self: 410, children: [{ name: "db.execute", module: "db", self: 520 }] },
      ],
    },
    { name: "telemetry.flush_spans", module: "runtime", self: 380, children: [{ name: "json.dumps", module: "json", self: 460 }] },
    { name: "gc.collect", module: "runtime", self: 690 },
  ],
};

const ms = (n: number) => (n >= 1000 ? `${Number((n / 1000).toFixed(2))} s` : `${Math.round(n)} ms`);
const msTick = (n: number) => (n >= 1000 ? `${Number((n / 1000).toFixed(1))}s` : `${Math.round(n)}ms`);

export default function FlameGraphExample() {
  const [orientation, setOrientation] = useState<"icicle" | "flame">("icicle");
  const [set, setSet] = useState("worker");

  return (
    <>
      <div className="w-full max-w-[900px]">
        <Card>
          <CardHeader>
            <CardTitle>Agent worker CPU profile</CardTitle>
            <CardDescription>One minute of production traffic, 1 ms samples</CardDescription>
          </CardHeader>
          <CardContent>
            <FlameGraph
              label="CPU profile of the agent worker over one minute"
              root={set === "empty" ? { name: "worker.main" } : WORKER}
              orientation={orientation}
              format={ms}
              ruler={msTick}
              empty="No samples in this window"
            />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Orientation">
            <SegmentedControl aria-label="Orientation" size="sm" value={orientation} onValueChange={(v) => setOrientation(v as "icicle" | "flame")} options={[{ value: "icicle", label: "Root on top" }, { value: "flame", label: "Root at bottom" }]} />
          </PanelRow>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={set} onValueChange={setSet} options={[{ value: "worker", label: "Profile" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

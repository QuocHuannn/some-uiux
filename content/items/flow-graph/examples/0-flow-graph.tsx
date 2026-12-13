"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FlowGraph, type FlowEdge, type FlowNode, type FlowNodeState } from "@/components/ui/some-uiux/flow-graph/flow-graph";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Flow Graph";

interface Step extends Omit<FlowNode, "state" | "meta"> {
  /** Ticks after which it starts and ends. */
  start: number;
  end: number;
  took: string;
}

const STEPS: Step[] = [
  { id: "plan", label: "Plan", column: 0, row: 1, start: 0, end: 2, took: "0.8s", detail: "Split the refund question into three lookups." },
  { id: "orders", label: "Query orders", column: 1, row: 0, start: 2, end: 5, took: "1.9s", detail: "Order 48213: annual Team plan, paid 3 Nov, 12 seats." },
  { id: "policy", label: "Read policy", column: 1, row: 1, start: 2, end: 4, took: "1.2s", detail: "Refunds within 30 days of payment, prorated after that." },
  { id: "tickets", label: "Past tickets", column: 1, row: 2, start: 2, end: 6, took: "2.6s", detail: "Two similar requests last month, both refunded in full." },
  { id: "draft", label: "Draft reply", column: 2, row: 1, start: 6, end: 9, took: "3.1s", detail: "Model S wrote 142 words offering a full refund." },
  { id: "check", label: "Tone check", column: 3, row: 1, start: 9, end: 10, took: "0.4s", detail: "Passed: friendly, no promises beyond the policy." },
  { id: "send", label: "Send to customer", column: 4, row: 1, start: 10, end: 11, took: "0.2s", detail: "Sent through the help desk as an internal draft for review." },
];

const EDGES: FlowEdge[] = [
  { from: "plan", to: "orders" },
  { from: "plan", to: "policy" },
  { from: "plan", to: "tickets" },
  { from: "orders", to: "draft" },
  { from: "policy", to: "draft" },
  { from: "tickets", to: "draft" },
  { from: "draft", to: "check" },
  { from: "check", to: "draft", label: "too long" },
  { from: "check", to: "send" },
];

const LAST = 12;

function nodesAt(t: number, fail: boolean): FlowNode[] {
  return STEPS.map((s) => {
    let state: FlowNodeState = t >= s.end ? "done" : t >= s.start ? "active" : "pending";
    let meta = state === "done" ? s.took : state === "active" ? "Running" : undefined;
    let detail = state === "done" ? s.detail : state === "active" ? "Working on it." : "Waiting for the steps before it.";
    if (fail && s.id === "tickets" && t >= 4) {
      state = "failed";
      meta = "Timed out";
      detail = "The ticket search timed out after 30s. The reply was drafted without it.";
    }
    return { ...s, state, meta, detail };
  });
}

export default function FlowGraphExample() {
  const [t, setT] = useState(9);
  const [playing, setPlaying] = useState(false);
  const [fail, setFail] = useState(false);
  const [grow, setGrow] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setT((x) => {
        if (x >= LAST) {
          setPlaying(false);
          return x;
        }
        return x + 1;
      });
    }, 900);
    return () => clearInterval(id);
  }, [playing]);

  const nodes = nodesAt(t, fail);
  const visible = grow ? nodes.filter((n) => n.state !== "pending").length + 1 : undefined;

  return (
    <>
      <div className="mx-auto flex w-full max-w-[600px] flex-col gap-3 py-4">
        <p className="text-[13.5px] leading-relaxed text-foreground/90">Here is how I handled the refund request. Select a step to see what it found.</p>
        <FlowGraph title="Refund request, order 48213" nodes={nodes} edges={EDGES} visibleCount={visible} defaultSelectedId="draft" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Run">
            <SegmentedControl
              aria-label="Run"
              size="sm"
              value={playing ? "play" : "pause"}
              onValueChange={(v) => {
                if (v === "play" && t >= LAST) setT(0);
                setPlaying(v === "play");
              }}
              options={[
                { value: "play", label: "Playing" },
                { value: "pause", label: "Paused" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Past tickets">
            <SegmentedControl
              aria-label="Past tickets"
              size="sm"
              value={fail ? "fails" : "works"}
              onValueChange={(v) => setFail(v === "fails")}
              options={[
                { value: "works", label: "Works" },
                { value: "fails", label: "Times out" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Graph">
            <SegmentedControl
              aria-label="Graph"
              size="sm"
              value={grow ? "grow" : "all"}
              onValueChange={(v) => setGrow(v === "grow")}
              options={[
                { value: "all", label: "Whole plan" },
                { value: "grow", label: "Grows" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setT(0);
              setPlaying(true);
            }}
          >
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

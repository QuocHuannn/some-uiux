"use client";

import { FlowGraph, type FlowEdge, type FlowNode } from "@/components/ui/some-uiux/flow-graph/flow-graph";

export const title = "A finished pipeline with a skipped branch";

const NODES: FlowNode[] = [
  { id: "in", label: "Upload", column: 0, row: 0, state: "done", meta: "3 PDFs" },
  { id: "ocr", label: "Extract text", column: 1, row: 0, state: "done", meta: "4.2s" },
  { id: "lang", label: "Detect language", column: 2, row: 0, state: "done", meta: "English" },
  { id: "tr", label: "Translate", column: 2, row: 1, state: "skipped", meta: "Not needed" },
  { id: "sum", label: "Summarise", column: 3, row: 0, state: "done", meta: "6.8s" },
  { id: "rev", label: "Legal review", column: 4, row: 0, state: "done", meta: "Approved by Dana" },
];
const EDGES: FlowEdge[] = [
  { from: "in", to: "ocr" },
  { from: "ocr", to: "lang" },
  { from: "lang", to: "tr", label: "other" },
  { from: "lang", to: "sum", label: "English" },
  { from: "tr", to: "sum" },
  { from: "sum", to: "rev" },
];

export default function PipelineExample() {
  return (
    <div className="mx-auto w-full max-w-[600px] py-4">
      <FlowGraph title="Contract intake" nodes={NODES} edges={EDGES} />
    </div>
  );
}

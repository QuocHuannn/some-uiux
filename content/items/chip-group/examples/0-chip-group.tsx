"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ChipGroup, type ChipOption } from "@/components/ui/some-uiux/chip-group/chip-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Chip Group";

const TOPICS: ChipOption[] = [
  { value: "evals", label: "Evals" },
  { value: "prompts", label: "Prompts" },
  { value: "agents", label: "Agents" },
  { value: "retrieval", label: "Retrieval" },
  { value: "safety", label: "Safety" },
  { value: "cost", label: "Cost" },
  { value: "latency", label: "Latency" },
  { value: "tooling", label: "Tool calling" },
  { value: "voice", label: "Voice" },
  { value: "vision", label: "Vision" },
  { value: "fine-tuning", label: "Fine-tuning" },
];

const POSTS = [
  { title: "Scoring long answers without a judge model", by: "Priya Raman", kind: "Guide", topics: ["evals", "cost"] },
  { title: "When a tool call should ask first", by: "Tomas Ortega", kind: "Pattern", topics: ["agents", "tooling", "safety"] },
  { title: "Chunk sizes that kept recall above 90%", by: "Lena Fischer", kind: "Notes", topics: ["retrieval"] },
  { title: "Cutting first-token time in half", by: "Theo Park", kind: "Guide", topics: ["latency", "cost"] },
  { title: "A prompt library your team will actually reuse", by: "Olivia Bennett", kind: "Template", topics: ["prompts"] },
  { title: "Red-teaming a support agent in an afternoon", by: "Priya Raman", kind: "Checklist", topics: ["safety", "evals", "agents"] },
];

const MODES = [
  { value: "multiple", label: "Any topic" },
  { value: "single", label: "One topic" },
];
const SIZES = [
  { value: "md", label: "Medium" },
  { value: "sm", label: "Small" },
];

export default function ChipGroupExample() {
  const [mode, setMode] = useState("multiple");
  const [size, setSize] = useState<"sm" | "md">("md");
  const [topics, setTopics] = useState<string[]>(["agents"]);
  const shown = topics.length ? POSTS.filter((p) => p.topics.some((t) => topics.includes(t))) : POSTS;
  return (
    <>
      <div className="mx-auto grid w-full max-w-lg gap-4 py-4">
        <ChipGroup label="Topics" options={TOPICS} value={topics} onValueChange={setTopics} multiple={mode === "multiple"} maxVisible={6} size={size} />
        <div className="rounded-xl border bg-card">
          <ul className="divide-y">
            {shown.slice(0, 4).map((p) => (
              <li key={p.title} className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <span className="min-w-0 text-[13px] font-medium">{p.title}</span>
                <span className="flex-none text-[12px] text-muted-foreground">
                  {p.by} · {p.kind}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex min-h-9 items-center justify-between gap-3 border-t py-1 pr-2 pl-4">
            <p role="status" className="m-0 text-[12px] text-muted-foreground">
              {shown.length > 4 ? `+${shown.length - 4} more` : `${shown.length} ${shown.length === 1 ? "post" : "posts"}`}
              {topics.length ? "" : " · no filter"}
            </p>
            <Button variant="ghost" size="xs" disabled={!topics.length} onClick={() => setTopics([])}>
              Clear filters
            </Button>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mode">
            <SegmentedControl
              aria-label="Mode"
              size="sm"
              value={mode}
              onValueChange={(v) => {
                setMode(v);
                if (v === "single") setTopics((t) => t.slice(0, 1));
              }}
              options={MODES}
            />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={SIZES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

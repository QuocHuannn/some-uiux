"use client";

import { useState } from "react";
import { SubagentList, type Subagent } from "@/components/ui/some-uiux/subagent-list/subagent-list";

export const title = "Folded in a thread";

const SURVEY: Subagent[] = [
  { id: "s1", name: "Transcribe the 9 shop visits", model: "Model S", status: "done", elapsedMs: 196_000, progress: 1, tokens: 88_400, cost: 1.06, task: "Turn each recording into a clean transcript with speaker turns.", result: "9 transcripts, 2 with a second voice separated out." },
  { id: "s2", name: "Pull the till exports", model: "Model F", status: "stopped", elapsedMs: 21_000, progress: 0.35, tokens: 5_600, cost: 0.07, result: "Stopped by you: the exports are already in the shared drive" },
  { id: "s3", name: "Match products to the catalogue", model: "Model F", status: "failed", elapsedMs: 42_000, progress: 0.6, tokens: 14_200, cost: 0.17, result: "The catalogue API returned 403 for 2 of the shops. Ask for a read key, then retry." },
  { id: "s4", name: "Draft the shop-by-shop summary", model: "Model S", status: "done", elapsedMs: 77_000, progress: 1, tokens: 31_500, cost: 0.38, result: "One page per shop, with the three most repeated complaints." },
];

const COPY: Subagent[] = [
  { id: "c1", name: "Rewrite the shelf labels", model: "Model F", status: "done", elapsedMs: 38_000, progress: 1, tokens: 7_900, cost: 0.09, result: "42 labels, all under 28 characters." },
  { id: "c2", name: "Check the allergen wording", model: "Model F", status: "done", elapsedMs: 24_000, progress: 1, tokens: 4_300, cost: 0.05, result: "Three labels needed the full allergen list; fixed." },
];

export default function FoldedExample() {
  const [agents, setAgents] = useState(SURVEY);

  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-3 py-4">
      <p className="m-0 text-[13px] text-muted-foreground">Two fan-outs from the same thread. The header keeps the counts while the list is folded away.</p>
      <SubagentList
        collapsible
        title="Shop survey helpers"
        agents={agents}
        onRetry={(id) => setAgents((list) => list.map((a) => (a.id === id ? { ...a, status: "running", progress: 0.1, activity: "Asking for a catalogue key", result: undefined } : a)))}
        lead={{ name: "Survey lead", model: "Model L", status: "waiting", note: "Waiting on the product match" }}
      />
      <SubagentList collapsible defaultCollapsed title="Label copy helpers" agents={COPY} lead={{ name: "Copy lead", model: "Model L", status: "done", note: "Handed back to the shelf plan" }} />
    </div>
  );
}

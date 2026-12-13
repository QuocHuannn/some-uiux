"use client";

import { useState } from "react";
import { Sortable, SortableHandle } from "@/components/ui/some-uiux/sortable/sortable";

export const title = "Sortable";
export const flush = true;

interface Step {
  id: string;
  title: string;
  tag: string;
}

const STEPS: Step[] = [
  { id: "classify", title: "Classify the ticket", tag: "Atlas Mini 5" },
  { id: "retrieve", title: "Retrieve matching docs", tag: "Embeddings" },
  { id: "draft", title: "Draft a reply", tag: "Atlas 5" },
  { id: "tone", title: "Check tone and policy", tag: "Atlas Max 5" },
  { id: "send", title: "Send for approval", tag: "Tool" },
];

export default function SortableExample() {
  const [steps, setSteps] = useState(STEPS);
  return (
    <div className="flex justify-center px-4 py-10">
      <div className="w-full max-w-[400px]">
        <Sortable value={steps} onValueChange={setSteps} getItemValue={(s) => s.id} getItemLabel={(s) => s.title} handle aria-label="Prompt chain steps">
          {(step, i) => (
            <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2.5 text-[14px]">
              <SortableHandle aria-label={`Move ${step.title}`} />
              <span className="w-5 text-center text-[13px] tabular-nums text-muted-foreground">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate pl-1">{step.title}</span>
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[12.5px] text-muted-foreground">{step.tag}</span>
            </div>
          )}
        </Sortable>
      </div>
    </div>
  );
}

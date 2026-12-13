"use client";

import { useMemo } from "react";
import { AgentRunPivot } from "@/components/ui/some-uiux/agent-run-pivot/agent-run-pivot";
import { DEMO_FIELDS, DEMO_SUGGESTIONS, makeRuns } from "../demo-data";
import { interpretKeywords } from "@/components/ui/some-uiux/agent-run-pivot/interpret-keywords";

export const title = "Ask to pivot";

/** Stands in for a model: waits a moment (and honours Stop), then reads the question with the keyword reader. */
function interpret(text: string, fields: Parameters<typeof interpretKeywords>[1], signal: AbortSignal) {
  return new Promise<ReturnType<typeof interpretKeywords>>((resolve, reject) => {
    const timer = setTimeout(() => resolve(interpretKeywords(text, fields)), 900);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

export default function AskToPivotExample() {
  const records = useMemo(() => makeRuns(), []);
  return (
    <AgentRunPivot
      title="Ask your runs"
      description="Type a question and press Ask. It only runs when you do."
      records={records}
      fields={DEMO_FIELDS}
      interpret={interpret}
      suggestions={DEMO_SUGGESTIONS}
    />
  );
}

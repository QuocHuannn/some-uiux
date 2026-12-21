"use client";

import { AgentPlayground, type PlaygroundResult } from "@/components/ui/some-uiux/blocks/agents/agent-playground";
import { MODELS, MODEL_DETAILS, SAMPLES, simulateRun } from "./0-agent-playground";

export const title = "Compare two runs";

const PROMPT = SAMPLES[2]!;

/** Two finished runs from earlier, so Compare has something to show before anyone presses Run. */
const LATEST: PlaygroundResult = {
  input: { model: "north-1", temperature: 0.8, prompt: PROMPT },
  output: "Most of the migration is through: 70% of tables are copied. The rest is parked behind a schema fix, and a new date follows as soon as that lands.",
  steps: [
    { label: "Reading the prompt", detail: "27 words", phase: "think" },
    { label: "Checking the team handbook", detail: "2 matching sections", phase: "read" },
    { label: "Writing the answer", phase: "write" },
  ],
  elapsedMs: 2340,
};

const EARLIER: PlaygroundResult = {
  input: { model: "north-1 mini", temperature: 0.2, prompt: PROMPT },
  output: "The data migration is 70% done; the remaining tables wait on a schema fix. We will share a new finish date once the fix is reviewed.",
  steps: LATEST.steps,
  elapsedMs: 1910,
};

export default function CompareTwoRunsExample() {
  return (
    <div className="mx-auto w-full max-w-[880px]">
      <AgentPlayground
        name="Status writer"
        note="Two runs so far"
        models={MODELS}
        modelDetails={MODEL_DETAILS}
        initialResult={LATEST}
        previousResult={EARLIER}
        onRun={simulateRun}
        announce={false}
      />
    </div>
  );
}

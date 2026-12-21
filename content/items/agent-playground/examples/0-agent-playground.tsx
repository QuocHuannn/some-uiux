"use client";

import { useState } from "react";
import { AgentPlayground, type PlaygroundInput, type PlaygroundStep } from "@/components/ui/some-uiux/blocks/agents/agent-playground";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Agent Playground";

export const MODELS = ["north-1 mini", "north-1", "north-1 long"] as const;

export const MODEL_DETAILS = {
  "north-1 mini": { description: "Fast and cheap, for short replies" },
  "north-1": { description: "The default for most tasks" },
  "north-1 long": { description: "Reads long threads and files" },
};

export const SAMPLES = [
  "Sort these support tickets by urgency and give one line of reasoning each: a refund still missing after 12 days, the app closing whenever someone exports a PDF, a question about student pricing.",
  "Turn these meeting notes into action items with owners: Lan checks the invoice export, we still need a beta date, Minh drafts the welcome email.",
  "Write a two-sentence status update for a delayed data migration: 70% of tables are copied, the rest waits on a schema fix.",
];

/** Canned answers per sample, a calmer and a looser one, so a temperature change shows in the output. */
const ANSWERS: [string, string][] = [
  [
    "1. App closes on PDF export: blocks paid work for everyone who exports, so it goes first.\n2. Refund missing after 12 days: one customer, but money is involved and the promised window has passed.\n3. Student pricing question: no harm in waiting, reply within the day.",
    "1. The export crash, clearly. Anyone who needs a PDF is stuck right now.\n2. The late refund. Twelve days is past what we promise; a quick personal reply will calm it down.\n3. Student pricing can wait until the afternoon, maybe with a link to the discount page.",
  ],
  [
    "- Lan: check the invoice export.\n- Minh: draft the welcome email.\n- Open: pick a beta date (no owner yet).",
    "- Lan looks into the invoice export.\n- Minh writes a first pass of the welcome email.\n- Someone needs to own the beta date; suggest raising it at Thursday's sync.",
  ],
  [
    "The data migration is 70% done; the remaining tables wait on a schema fix. We will share a new finish date once the fix is reviewed.",
    "Most of the migration is through: 70% of tables are copied. The rest is parked behind a schema fix, and a new date follows as soon as that lands.",
  ],
];

function pause(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = window.setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    window.clearTimeout(t);
    reject(new DOMException("Stopped", "AbortError"));
  }, { once: true });
  return promise;
}

/** Stands in for your agent backend: reports a few steps, honours Stop, and answers from the canned set. */
export async function simulateRun(input: PlaygroundInput, signal: AbortSignal, report: (step: PlaygroundStep) => void, fail = false) {
  const long = input.model === "north-1 long";
  report({ label: "Reading the prompt", detail: `${input.prompt.trim().split(/\s+/).length} words`, phase: "think" });
  await pause(long ? 900 : 650, signal);
  report({ label: "Checking the team handbook", detail: "2 matching sections", phase: "read" });
  await pause(long ? 1100 : 750, signal);
  if (fail) {
    report({ label: "Calling the ticket tool", phase: "tool" });
    await pause(600, signal);
    throw new Error("The ticket tool timed out.");
  }
  report({ label: "Writing the answer", phase: "write" });
  await pause(input.model === "north-1 mini" ? 500 : 800, signal);
  const at = SAMPLES.indexOf(input.prompt);
  if (at < 0) return `Here is a first draft for:\n"${input.prompt.trim()}"\n\nAdd a sample of the result you expect and the answer will follow its shape.`;
  return ANSWERS[at]![input.temperature > 0.6 ? 1 : 0];
}

export default function AgentPlaygroundExample() {
  const [failNext, setFailNext] = useState(false);

  return (
    <>
      <div className="mx-auto w-full max-w-[880px]">
        <AgentPlayground
          name="Support triage agent"
          note="Sandbox workspace"
          models={MODELS}
          modelDetails={MODEL_DETAILS}
          samples={SAMPLES}
          defaultValue={{ model: "north-1", temperature: 0.3, prompt: SAMPLES[0]! }}
          onRun={(input, signal, report) => {
            if (failNext) setFailNext(false);
            return simulateRun(input, signal, report, failNext);
          }}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={failNext} className={failNext ? PRESSED : UNPRESSED} onClick={() => setFailNext((v) => !v)}>
            Fail next run
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

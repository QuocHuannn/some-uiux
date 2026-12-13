"use client";

import { useEffect, useRef, useState } from "react";
import { AssistantEdgeGlow, type EdgeGlowState } from "@/components/ui/some-uiux/assistant-edge-glow/assistant-edge-glow";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Prompt box";
export const flush = true;

const STEPS: [EdgeGlowState, number][] = [
  ["thinking", 2600],
  ["speaking", 3400],
  ["done", 0],
];

const STATUS: Record<EdgeGlowState, string> = {
  idle: "Send a message to see the glow.",
  thinking: "Thinking about your question…",
  speaking: "Writing the answer…",
  done: "Answer ready.",
};

/** Clears `timers`, then schedules a scripted reply: thinking, then speaking, then done. */
function play(timers: number[], set: (s: EdgeGlowState) => void) {
  timers.splice(0).forEach((id) => window.clearTimeout(id));
  let at = 0;
  for (const [s, ms] of STEPS) {
    timers.push(window.setTimeout(() => set(s), at));
    at += ms;
  }
}

export default function PromptBoxExample() {
  // Opens with one scripted reply already under way, so the light shows at once; send a message to replay it.
  const [state, setState] = useState<EdgeGlowState>("thinking");
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    play(list, setState);
    return () => list.splice(0).forEach((id) => window.clearTimeout(id));
  }, []);

  const run = () => play(timers.current, setState);
  const clear = () => timers.current.splice(0).forEach((id) => window.clearTimeout(id));
  const stop = () => {
    clear();
    setState("idle");
  };

  return (
    <>
      <div className="grid min-h-[22rem] place-items-center gap-4 px-6 py-14 sm:px-10">
        <AssistantEdgeGlow state={state} className="w-full max-w-[640px]">
          <ChatComposer
            placeholder="Ask about last week's failed runs…"
            onSubmit={run}
            busy={state === "thinking" || state === "speaking"}
            onStop={stop}
            footer={false}
          />
        </AssistantEdgeGlow>
        <p className="text-[13px] text-muted-foreground" aria-hidden="true">
          {STATUS[state]}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={(v) => {
                clear();
                setState(v as EdgeGlowState);
              }}
              options={[
                { value: "idle", label: "Idle" },
                { value: "thinking", label: "Thinking" },
                { value: "speaking", label: "Speaking" },
                { value: "done", label: "Done" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

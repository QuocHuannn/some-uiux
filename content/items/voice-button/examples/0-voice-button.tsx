"use client";

import { useEffect, useRef, useState } from "react";
import { VoiceButton, type VoiceButtonState } from "@/components/ui/some-uiux/voice-button/voice-button";
import { useMicrophone } from "@/components/ui/some-uiux/live-waveform/live-waveform";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Voice Button";
export const flush = true;

/** A pretend round trip: record, then 1.2 s of work, then the outcome you picked, then back to idle. */
function useVoiceFlow(outcome: "success" | "error") {
  const [state, setState] = useState<VoiceButtonState>("idle");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const press = () => {
    if (state === "idle" || state === "success" || state === "error") {
      timers.current.forEach((t) => window.clearTimeout(t));
      setState("recording");
    } else if (state === "recording") {
      setState("processing");
      timers.current = [
        window.setTimeout(() => setState(outcome), 1200),
        window.setTimeout(() => setState("idle"), 1200 + 1600),
      ];
    }
  };
  return { state, press };
}

export default function VoiceButtonExample() {
  const [outcome, setOutcome] = useState<"success" | "error">("success");
  const [size, setSize] = useState<"sm" | "md" | "lg">("md");
  const labelled = useVoiceFlow(outcome);
  const square = useVoiceFlow(outcome);
  const mic = useMicrophone();
  const live = mic.status === "live";
  const pressRef = useRef(labelled.press);
  useEffect(() => {
    pressRef.current = labelled.press;
  });

  // The shortcut the first button shows: Alt (Option) + Space, anywhere on the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.code !== "Space" || e.repeat) return;
      e.preventDefault();
      pressRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div className="flex flex-col items-center gap-6 px-4 py-14">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <VoiceButton label="Dictate" shortcut="⌥Space" size={size} state={labelled.state} onPress={labelled.press} stream={live ? mic.stream : undefined} />
          <VoiceButton aria-label="Dictate" size={size} state={square.state} onPress={square.press} stream={live ? mic.stream : undefined} />
          <VoiceButton label="Disabled" size={size} disabled />
        </div>
        <p className="max-w-sm text-center text-[12.5px] text-muted-foreground">
          {mic.error ?? (live ? "The bars follow your microphone. Nothing is recorded." : "Press to record, press again to stop. The bars are simulated until you use your microphone.")}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Outcome">
            <SegmentedControl
              aria-label="Outcome"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as "success" | "error")}
              options={[
                { value: "success", label: "Success" },
                { value: "error", label: "Error" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as "sm" | "md" | "lg")}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
                { value: "lg", label: "Large" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" loading={mic.status === "requesting"} onClick={() => (live ? mic.stop() : void mic.start())}>
            {live ? "Stop my microphone" : "Use my microphone"}
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

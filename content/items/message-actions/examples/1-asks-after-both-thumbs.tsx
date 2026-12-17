"use client";

import { useRef, useState } from "react";
import { MessageActions, type FeedbackContext } from "@/components/ui/some-uiux/message-actions/message-actions";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Asks after both thumbs";

const ANSWER =
  "Yes, on weekends and public holidays bikes ride free on every regional line, as long as there is room in the marked carriage. Board at the front of the train, keep the bike with you, and skip the 7:00 to 9:00 departures into the city: those are often full.";

const REASONS = ["Wrong rule", "Missed my route", "Too vague", "Outdated"];
const PRAISE = ["Clear answer", "Right detail", "Exact times"];

// Stand-in for a POST to your feedback endpoint: waits like a round trip and honours the abort signal.
const save = (fail: boolean, { signal }: FeedbackContext) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => (fail ? reject(new Error("The rating service took too long.")) : resolve()), 700);
    signal.addEventListener("abort", () => clearTimeout(t));
  });

export default function AsksAfterBothThumbsExample() {
  const [mode, setMode] = useState("ok");
  // Read when a send starts, so the first send in "once" mode fails and the retry goes through.
  const failNext = useRef(false);
  const pick = (v: string) => {
    failNext.current = v === "once";
    setMode(v);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[546px] rounded-2xl border bg-card px-4 pt-4 pb-3">
        <p className="text-[15px] leading-6 text-foreground">{ANSWER}</p>
        <MessageActions
          text={ANSWER}
          reasons={REASONS}
          praise={PRAISE}
          thanks
          onFeedback={(_value, reason, context) => {
            if (!reason || !context) return;
            const fail = failNext.current;
            if (fail) {
              // The failure is used up by this send; the control now says the next one goes through.
              failNext.current = false;
              setMode("ok");
            }
            return save(fail, context);
          }}
          className="mt-4 -ml-1"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Saving">
            <SegmentedControl
              aria-label="How saving behaves"
              size="sm"
              value={mode}
              onValueChange={pick}
              options={[
                { value: "ok", label: "Goes through" },
                { value: "once", label: "Fails once" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

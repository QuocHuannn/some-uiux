"use client";

import { useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { GhostPrompt, type GhostPromptSuggestion } from "@/components/ui/some-uiux/ghost-text/ghost-prompt";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Follow-up prompts";
export const flush = true;

const PROMPTS: GhostPromptSuggestion[] = [
  { label: "Breakdown", text: "Break the signups down by country and device" },
  { label: "Compare", text: "Compare this week with the same week last year" },
  { label: "Chart", text: "Turn the daily signups into a line chart" },
  { label: "Next steps", text: "Suggest two experiments for the pricing page" },
];

type Rail = "pills" | "counter" | "off";

export default function FollowUpPromptsExample() {
  const [value, setValue] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [rail, setRail] = useState<Rail>("pills");
  const [fail, setFail] = useState("no");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const send = (text: string) => {
    setError(undefined);
    setLoading(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setLoading(false);
      if (fail === "yes") {
        setError("The prompt did not go through. Your text is still in the box.");
        return;
      }
      setSent((s) => [...s, text].slice(-3));
      setValue("");
    }, 700);
  };

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 py-10">
      <div className="flex flex-col gap-2 text-[13.5px] leading-relaxed">
        <p className="max-w-[85%] self-start rounded-[14px] rounded-bl-[6px] bg-muted px-3.5 py-2.5 text-foreground">
          Signups rose 18% week over week. Most of the new accounts came through the pricing page after Tuesday&apos;s update.
        </p>
        {sent.map((s, i) => (
          <p key={`${i}-${s}`} className="max-w-[85%] self-end rounded-[14px] rounded-br-[6px] bg-foreground px-3.5 py-2.5 text-background">
            {s}
          </p>
        ))}
      </div>
      <GhostPrompt
        value={value}
        onValueChange={(v) => {
          setValue(v);
          if (error) setError(undefined);
        }}
        suggestions={rail === "pills" ? PROMPTS : PROMPTS.map((p) => p.text)}
        showCycleControls={rail !== "off"}
        onSubmit={send}
        loading={loading}
        error={error}
        onRetry={() => send(value.trim())}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rail">
            <SegmentedControl
              size="sm"
              aria-label="Rail"
              value={rail}
              onValueChange={(v) => setRail(v as Rail)}
              options={[
                { value: "pills", label: "Pills" },
                { value: "counter", label: "Counter" },
                { value: "off", label: "Accept only" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Send fails">
            <SegmentedControl
              size="sm"
              aria-label="Send fails"
              value={fail}
              onValueChange={setFail}
              options={[
                { value: "no", label: "No" },
                { value: "yes", label: "Yes" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

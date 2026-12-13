"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";
import { PromptEditor } from "@/components/ui/some-uiux/prompt-editor/prompt-editor";

export const title = "Prompt Editor";

const VARIABLES = ["product", "customer", "ticket_id", "tone"];
const PROMPT = "You are a support agent for {{product}}.\n\nReply to {{customer}} about ticket {{ticket_id}} in a {{tone}} tone.\n\n- Say what happened\n- Say what you did";
const LINE = "Say what happens next, in one sentence.";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function Example() {
  const [limit, setLimit] = useState<"large" | "small">("large");
  const [readOnly, setReadOnly] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const suggest = () => {
    setLoading(true);
    timer.current = setTimeout(() => {
      setLoading(false);
      setSuggestion(LINE);
    }, 700);
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 py-2">
        <PromptEditor
          label="System prompt"
          defaultValue={PROMPT}
          variables={VARIABLES}
          contextLimit={limit === "large" ? 8000 : 80}
          readOnly={readOnly}
          suggestion={suggestion}
          loading={loading}
          onAccept={(_t, kind) => kind === "all" && setSuggestion(null)}
          onDismiss={() => setSuggestion(null)}
        />
        <div>
          <Button variant="secondary" size="sm" disabled={readOnly || loading || !!suggestion} onClick={suggest}>
            Suggest a line
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Context limit">
            <SegmentedControl
              aria-label="Context limit"
              size="sm"
              value={limit}
              onValueChange={(v) => setLimit(v as "large" | "small")}
              options={[
                { value: "large", label: "8,000" },
                { value: "small", label: "80" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={readOnly ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={readOnly}
              icon={readOnly ? <Check /> : undefined}
              className={readOnly ? PRESSED : "px-2.5 " + "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]"}
              onClick={() => setReadOnly((v) => !v)}
            >
              Read only
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { AiInsightCard } from "@/components/ui/some-uiux/ai-insight-card/ai-insight-card";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { SIGNUPS, SIGNUPS_ALT, SIGNUPS_INSIGHT, wait } from "./demo-data";

export const title = "AI Insight Card";

export default function AiInsightCardExample() {
  const [failNext, setFailNext] = useState(false);
  const [slow, setSlow] = useState(false);
  const fail = useRef(failNext);
  useEffect(() => {
    fail.current = failNext;
  }, [failNext]);

  return (
    <>
      <div className="mx-auto w-full max-w-[600px] p-4 sm:p-6">
        <AiInsightCard
          {...SIGNUPS}
          source="Based on 14 days of sign-up events"
          explain={async ({ signal, attempt }) => {
            await wait(slow ? 3200 : 1100, signal);
            if (fail.current) {
              setFailNext(false);
              throw new Error("The analytics service took too long to answer.");
            }
            return attempt % 2 ? SIGNUPS_INSIGHT : SIGNUPS_ALT;
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Failure">
            <Switch checked={failNext} onCheckedChange={setFailNext} label="Fail the next answer" />
          </PanelRow>
          <PanelRow label="Speed">
            <Switch checked={slow} onCheckedChange={setSlow} label="Slow analysis" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Typewriter, type TypeStep } from "@/components/ui/some-uiux/text-animation/typewriter";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Typewriter";

const HEADLINE: TypeStep[] = ["Ship agents that revi", { pause: 300 }, { back: 4 }, "review their own work."];
const PROMPTS = ["Summarise this PR", "Draft the release notes", "Find flaky tests in CI"];

export default function TypewriterExample() {
  const [run, setRun] = useState(0);
  return (
    <div className="flex flex-col gap-5 py-6">
      <h3 className="text-[22px] font-semibold tracking-tight">
        <Typewriter key={`h-${run}`} script={HEADLINE} />
      </h3>
      <div className="-mx-0.5 -mt-[3px] rounded-[12px] border bg-card px-3.5 py-3 text-[14px] text-muted-foreground">
        <Typewriter key={`p-${run}`} phrases={PROMPTS} label="Prompt ideas" />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

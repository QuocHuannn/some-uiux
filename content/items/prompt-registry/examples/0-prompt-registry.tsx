"use client";

import { useEffect, useRef, useState } from "react";
import { PromptRegistry } from "@/components/ui/some-uiux/prompt-registry/prompt-registry";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";
import { PROMPT } from "../demo";

export const title = "Prompt Registry";

export default function PromptRegistryExample() {
  const [run, setRun] = useState(0);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  const onLabelChange = async () => {
    await new Promise((r) => setTimeout(r, 700));
    if (failRef.current) {
      setFail(false);
      throw new Error("The prompt store did not answer. The label stays where it was; try again.");
    }
  };

  return (
    <>
      <PromptRegistry key={run} prompt={PROMPT} onLabelChange={onLabelChange} defaultVersion={7} />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
            Fail the next label change
          </Toggle>
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

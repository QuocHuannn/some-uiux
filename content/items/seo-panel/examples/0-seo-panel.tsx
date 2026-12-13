"use client";

import { useRef, useState, useEffect } from "react";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";
import { SeoPanel, type SeoField, type SeoInput } from "@/components/ui/some-uiux/blocks/content/seo-panel";
import { STRONG_POST, WEAK_POST, demoSuggest } from "../demo";

export const title = "SEO Panel";

export default function SeoPanelExample() {
  const [input, setInput] = useState<SeoInput>(WEAK_POST);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);
  return (
    <>
      <div className="mx-auto w-full max-w-[26rem]">
        <SeoPanel
          input={input}
          onSuggest={(check, inp, signal) => demoSuggest(check, inp, signal, failRef.current)}
          onApply={(field: SeoField, value: string) => setInput((p) => ({ ...p, [field]: value }))}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
              Fail the next suggestion
            </Toggle>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setInput(STRONG_POST)}>
              Use a strong post
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setInput(WEAK_POST)}>
              Use a weak post
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

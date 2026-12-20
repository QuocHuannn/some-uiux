"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Handwriting, type HandwritingWord } from "@/components/ui/some-uiux/handwriting/handwriting";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Handwriting";
export const flush = true;

export default function HandwritingExample() {
  const [word, setWord] = useState<HandwritingWord>("welcome");
  const [take, setTake] = useState(0);
  return (
    <div className="grid place-items-center gap-6 px-4 py-12 sm:py-16">
      <Handwriting word={word} playKey={take} className="h-20 sm:h-28" />
      <Button variant="secondary" size="sm" icon={<RotateCcw className="size-3.5" />} onClick={() => setTake((t) => t + 1)}>
        Write it again
      </Button>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Word">
            <SegmentedControl
              aria-label="Word"
              size="sm"
              value={word}
              onValueChange={(v) => setWord(v as HandwritingWord)}
              options={[
                { value: "welcome", label: "welcome" },
                { value: "hi", label: "hi" },
                { value: "thanks", label: "thanks" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

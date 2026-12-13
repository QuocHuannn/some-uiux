"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Uploader } from "@/components/ui/some-uiux/uploader/uploader";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Uploader";
export const flush = true;

const MB = 1024 * 1024;

export default function UploaderExample() {
  const [limits, setLimits] = useState<"size" | "types">("size");
  const [concurrency, setConcurrency] = useState("3");
  const [autoplay, setAutoplay] = useState(true);
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[520px] px-4 py-10">
        <h3 className="text-[15px] font-semibold text-foreground">Autumn menu photos</h3>
        <p className="mt-1 mb-4 text-[13px] text-muted-foreground">Copperleaf Bistro, job 22. Send the signed quote, the mood photos and the dish list by 9 Dec.</p>
        <Uploader
          key={`${limits}-${concurrency}-${autoplay}-${run}`}
          maxSize={25 * MB}
          accept={limits === "types" ? ".pdf,.docx,.xlsx,image/*" : undefined}
          hint={limits === "size" ? "Any file up to 25 MB" : undefined}
          concurrency={Number(concurrency)}
          autoplay={autoplay}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Limits">
            <SegmentedControl
              aria-label="Limits"
              size="sm"
              value={limits}
              onValueChange={(v) => setLimits(v as "size" | "types")}
              options={[
                { value: "size", label: "25 MB" },
                { value: "types", label: "Docs and images" },
              ]}
            />
          </PanelRow>
          <PanelRow label="At once">
            <SegmentedControl
              aria-label="Uploads at once"
              size="sm"
              value={concurrency}
              onValueChange={setConcurrency}
              options={[
                { value: "1", label: "1" },
                { value: "3", label: "3" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Demo">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" aria-pressed={autoplay} icon={autoplay ? <Check className="-ml-0.5" /> : undefined} className={autoplay ? PRESSED : UNPRESSED} onClick={() => setAutoplay((v) => !v)}>
                Autoplay
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setRun((r) => r + 1)}>
                Play again
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

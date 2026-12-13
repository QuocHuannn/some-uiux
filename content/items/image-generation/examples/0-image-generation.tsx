"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ImageGeneration, type GeneratedImage, type ImageGenerationStatus } from "@/components/ui/some-uiux/image-generation/image-generation";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Image Generation";

const IMAGES: GeneratedImage[] = [
  { id: "a", src: "/demo/workspace/window-light.webp", alt: "A wooden desk by a tall window, plants on the sill" },
  { id: "b", src: "/demo/workspace/kitchen-table.webp", alt: "A kitchen table with a bowl of fruit in morning light" },
  { id: "c", src: "/demo/workspace/notebook-flatlay.webp", alt: "An open notebook and a pen on linen, seen from above" },
  { id: "d", src: "/demo/workspace/harbour-morning.webp", alt: "Boats moored along a harbour wall at sunrise" },
];

export default function ImageGenerationExample() {
  const [count, setCount] = useState("4");
  const [outcome, setOutcome] = useState<"finish" | "fail">("finish");
  const [failing, setFailing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const status: ImageGenerationStatus = progress >= 1 ? "done" : failing && progress > 0.6 ? "error" : "generating";

  const tick = useCallback(() => {
    clearInterval(timer.current);
    timer.current = setInterval(() => setProgress((p) => Math.min(1, p + 0.07)), 160);
  }, []);
  // The job ends on its own: stop the clock.
  useEffect(() => {
    if (status !== "generating") clearInterval(timer.current);
  }, [status]);
  useEffect(() => {
    tick();
    return () => clearInterval(timer.current);
  }, [tick]);

  const start = (fail: boolean) => {
    setFailing(fail);
    setProgress(0);
    tick();
  };
  const again = () => {
    setRun((r) => r + 1);
    setLog("");
    start(outcome === "fail");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Make a cover for the remote work guide</p>
        <ImageGeneration
          key={run}
          prompt="Calm places to work from, soft morning light, natural colours, photographic"
          status={status}
          progress={progress}
          images={IMAGES.slice(0, Number(count))}
          count={Number(count)}
          aspectRatio="3 / 2"
          meta="1536 × 1024"
          download
          error="The image service is busy. Nothing was charged."
          onRegenerate={() => {
            setLog("onRegenerate()");
            setRun((r) => r + 1);
            start(outcome === "fail");
          }}
          onSubmit={async (id) => {
            setLog(`onSubmit("${id}")`);
            await new Promise((r) => setTimeout(r, 900));
          }}
        />
        <p className="min-h-5 font-mono text-[12px] text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Images">
            <SegmentedControl aria-label="Images" size="sm" value={count} onValueChange={setCount} options={["1", "2", "4"].map((v) => ({ value: v, label: v }))} />
          </PanelRow>
          <PanelRow label="Outcome">
            <SegmentedControl
              aria-label="Outcome"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as "finish" | "fail")}
              options={[
                { value: "finish", label: "Finishes" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={again}>
            Generate again
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

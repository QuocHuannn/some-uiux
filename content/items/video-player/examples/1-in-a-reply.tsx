"use client";

import { useState } from "react";
import { VideoPlayer } from "@/components/ui/some-uiux/video-player/video-player";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "In a reply";

const SOURCES = {
  ready: [
    { src: "/demo/media/lanterns.webm", type: "video/webm; codecs=vp9" },
    { src: "/demo/illustrations/lanterns.mp4", type: "video/mp4" },
  ],
  // A file that cannot be decoded, inline so the demo issues no failing request.
  missing: "data:video/webm;base64,AAAAAAAA",
} as const;

export default function VideoPlayerReplyExample() {
  const [source, setSource] = useState<keyof typeof SOURCES>("ready");
  return (
    <>
      <div className="mx-auto w-full max-w-[440px] px-4 py-8">
        <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="min-w-0">
              <div className="truncate text-[13.5px] font-medium">Night market, take 2</div>
              <div className="text-[12px] text-muted-foreground">Video model 3 · 8s · 640×360</div>
            </div>
            <span className="flex-none rounded-md bg-muted px-1.5 py-0.5 text-[11.5px] font-medium text-muted-foreground">0.42 credits</span>
          </div>
          <VideoPlayer src={SOURCES[source]} label="Night market, take 2" rates={[1, 2]} className="rounded-lg" />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Source">
            <SegmentedControl
              aria-label="Source"
              size="sm"
              value={source}
              onValueChange={(v) => setSource(v as keyof typeof SOURCES)}
              options={[
                { value: "ready", label: "Ready" },
                { value: "missing", label: "Missing file" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

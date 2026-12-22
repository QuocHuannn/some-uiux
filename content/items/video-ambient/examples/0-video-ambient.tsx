"use client";

import { useState } from "react";
import { VideoAmbient } from "@/components/ui/some-uiux/video-ambient/video-ambient";
import { VideoPlayer } from "@/components/ui/some-uiux/video-player/video-player";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Video Ambient";

export default function VideoAmbientExample() {
  const [light, setLight] = useState("on");
  return (
    <div className="mx-auto w-full max-w-[720px]">
      <VideoAmbient on={light === "on"}>
        <VideoPlayer
          label="A day in the harbour town"
          poster="/demo/media/town-reel-poster.webp"
          muted
          loop
          src={[
            { src: "/demo/media/town-reel.webm", type: "video/webm; codecs=vp9" },
            { src: "/demo/media/town-reel.mp4", type: "video/mp4" },
          ]}
        />
      </VideoAmbient>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Light">
            <SegmentedControl aria-label="Light" size="sm" value={light} onValueChange={setLight} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

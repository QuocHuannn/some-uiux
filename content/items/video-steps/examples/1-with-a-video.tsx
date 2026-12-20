"use client";

import { VideoSteps } from "@/components/ui/some-uiux/video-steps/video-steps";

export const title = "With a video file";

const STEPS = [
  { start: 0, title: "Open the shutter", description: "Eight seconds on a tripod, lens wide open." },
  { start: 2.5, title: "Sweep the warm lamp", description: "Slow arcs; the light smears into soft orbs." },
  { start: 5.5, title: "Cross with the cold lamp", description: "Where the two meet, the colours mix to violet." },
];

export default function WithAVideoExample() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h3 className="mb-4 text-[15px] font-semibold">Light painting, the short version</h3>
      <VideoSteps layout="stack" src="/demo/media/lanterns.webm" steps={STEPS} labels={{ play: "Play the clip", pause: "Pause the clip" }} />
    </div>
  );
}

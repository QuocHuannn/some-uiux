"use client";

import { VideoPlayer } from "@/components/ui/some-uiux/video-player/video-player";

export const title = "Video Player";

// Captions inline as WebVTT, so the demo needs no extra file.
const CAPTIONS = `data:text/vtt;charset=utf-8,${encodeURIComponent(`WEBVTT

00:00.300 --> 00:03.200
Lanterns over the night market, generated from one prompt.

00:03.400 --> 00:07.800
Eight seconds at 30 frames per second, rendered in 41 seconds.
`)}`;

export default function VideoPlayerExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] px-4 py-8">
      <VideoPlayer
        src={[
          { src: "/demo/media/lanterns.webm", type: "video/webm; codecs=vp9" },
          { src: "/demo/illustrations/lanterns.mp4", type: "video/mp4" },
        ]}
        label="Lanterns, generated clip"
        tracks={[{ src: CAPTIONS, srcLang: "en", label: "English", default: true }]}
      />
    </div>
  );
}

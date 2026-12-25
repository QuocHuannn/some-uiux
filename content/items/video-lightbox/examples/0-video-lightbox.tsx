"use client";

import { VideoLightbox } from "@/components/ui/some-uiux/video-lightbox/video-lightbox";

export const title = "Video Lightbox";

export default function VideoLightboxExample() {
  return (
    <article className="mx-auto grid w-full max-w-[640px] gap-4 py-2 text-[15px] leading-relaxed">
      <p>We walked round the town once, from the quay to the old bridge, and filmed what we passed. It takes a day if you stop for lunch and four minutes if you do not.</p>
      <VideoLightbox
        title="A day in the harbour town"
        length="0:13"
        poster="/demo/media/town-reel-poster.webp"
        src={[
          { src: "/demo/media/town-reel.webm", type: "video/webm; codecs=vp9" },
          { src: "/demo/media/town-reel.mp4", type: "video/mp4" },
        ]}
        tracks={[{ src: "/demo/media/town-reel.vtt", srcLang: "en", label: "English", default: true }]}
        description="Filmed on a Saturday in October. There is no sound; the captions say where we are."
      />
      <p>The market is gone by one o&apos;clock, so start at the quay and not at the bridge.</p>
    </article>
  );
}

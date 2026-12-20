"use client";

import { MediaBetweenText } from "@/components/ui/some-uiux/media-between-text/media-between-text";

export const title = "Video in a headline";

export default function MediaBetweenTextVideoExample() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-3 px-6 py-12">
      <MediaBetweenText
        as="h3"
        before="Evenings"
        after="by the river"
        src="/demo/illustrations/lanterns.mp4"
        alt="Paper lanterns drifting on dark water"
        trigger="view"
        duration={800}
        mediaClassName="h-[0.86em] w-[2.2em] rounded-[0.22em]"
        className="text-[32px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[40px]"
      />
      <p className="text-pretty text-[14.5px] leading-relaxed text-muted-foreground">
        The lantern walk starts at the old ferry steps at seven. Bring a coat; the boats leave once the light is gone.
      </p>
    </div>
  );
}

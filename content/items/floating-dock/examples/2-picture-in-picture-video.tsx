"use client";

import { useState } from "react";
import { MediaDock } from "@/components/ui/some-uiux/media-dock";
import { PipVideoCard } from "@/components/ui/some-uiux/pip-video-card";
import { UNPRESSED } from "@/components/docs/example-kit";

export const title = "Picture-in-picture video";

export default function PictureInPictureVideoExample() {
  const [closed, setClosed] = useState(false);
  return (
    <div className="relative h-80 w-full overflow-hidden rounded-xl border bg-muted/30 [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:16px_16px]">
      {closed ? (
        <button type="button" className={`absolute right-4 bottom-4 ${UNPRESSED}`} onClick={() => setClosed(false)}>
          Show video
        </button>
      ) : (
        <MediaDock position="absolute" title="Standup recording" label="Standup recording">
          <PipVideoCard title="Weekly standup" duration={90} onExpand={() => {}} onClose={() => setClosed(true)} />
        </MediaDock>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { VideoLightbox } from "@/components/ui/some-uiux/video-lightbox/video-lightbox";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "A film that is missing";

/** The listing keeps its cover and its words; only the player says that the film is not there. */
export default function AFilmThatIsMissingExample() {
  const [file, setFile] = useState("there");
  return (
    <div className="mx-auto grid w-full max-w-[760px] items-center gap-4 py-2 sm:grid-cols-2 sm:gap-6">
      <VideoLightbox
        title="Walk through the house"
        length="0:12"
        poster="/demo/media/house-tour-poster.webp"
        src={
          file === "there"
            ? [
                { src: "/demo/media/house-tour.webm", type: "video/webm; codecs=vp9" },
                { src: "/demo/media/house-tour.mp4", type: "video/mp4" },
              ]
            : "data:video/mp4;base64,AAAA"
        }
        description="Three rooms and the bathroom, filmed in April."
      />
      <div className="grid gap-1 text-[14px]">
        <h3 className="text-[17px] font-semibold">Quay House, whole house</h3>
        <p className="text-muted-foreground">Sleeps five in three rooms, two flights of stairs, one bathroom.</p>
        <p className="mt-2 tabular-nums">£288 a night, three nights or more</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="File">
            <SegmentedControl aria-label="File" size="sm" value={file} onValueChange={setFile} options={[{ value: "there", label: "There" }, { value: "missing", label: "Missing" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

"use client";

import { PhotoDetails } from "@/components/ui/some-uiux/photo-details/photo-details";

export const title = "Photo Details";

export default function PhotoDetailsExample() {
  return (
    <div className="mx-auto w-full max-w-[460px] py-4">
      <PhotoDetails
        src="/demo/workspace/harbour-morning.webp"
        alt="Wooden boats moored along a stone quay at first light"
        width={1200}
        height={800}
        fileName="harbour-0610-07.jpg"
        note="Third of nine from the quay wall. The haze had lifted ten minutes later."
        photoClassName="aspect-[5/6] sm:aspect-[4/3]"
        details={[
          { label: "Taken", value: "4 October 2026, 06:10" },
          { label: "Camera", value: "35 mm lens, f/5.6, 1/60 s, ISO 400" },
          { label: "Size", value: "6240 × 4160, 11.8 MB" },
          { label: "Photographer", value: "Ines Duarte" },
          { label: "Licence", value: "Editorial use, credit required" },
        ]}
        actions={
          <a
            href="/demo/workspace/harbour-morning.webp"
            download="harbour-0610-07.webp"
            className="inline-flex h-7 items-center rounded-[8px] px-2.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid pointer-coarse:h-9"
          >
            Download
          </a>
        }
      />
    </div>
  );
}

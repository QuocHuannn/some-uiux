"use client";

import { CompareSlider } from "@/components/ui/some-uiux/compare-slider/compare-slider";

export const title = "Vertical";

const PHOTO = "/demo/workspace/bridge-dusk.webp";

export default function VerticalExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] py-2">
      <CompareSlider
        orientation="vertical"
        interaction="handle"
        defaultValue={42}
        beforeLabel="Original"
        afterLabel="Brightened"
        aria-label="Exposure comparison"
        className="aspect-[4/3]"
        before={
          // eslint-disable-next-line @next/next/no-img-element
          <img src={PHOTO} alt="Stone bridge at dusk, as shot" width={1200} height={800} className="size-full object-cover" />
        }
        after={
          // eslint-disable-next-line @next/next/no-img-element
          <img src={PHOTO} alt="Stone bridge at dusk, shadows lifted" width={1200} height={800} className="size-full object-cover [filter:brightness(1.55)_contrast(0.94)_saturate(1.08)]" />
        }
      />
      <p className="mt-3 text-center text-[12.5px] text-muted-foreground">Only the line and its knob start a drag, so a finger can still scroll the page over the photo.</p>
    </div>
  );
}

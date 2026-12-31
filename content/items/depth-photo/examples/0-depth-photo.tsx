"use client";

import { DepthPhoto } from "@/components/ui/some-uiux/depth-photo/depth-photo";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Depth Photo";
export const flush = true;

/** A page header: the headline and its shade sit between the room and the fruit bowl, so the fruit passes in front. */
export default function DepthPhotoExample() {
  return (
    <DepthPhoto
      src="/demo/workspace/kitchen-table.webp"
      depthSrc="/demo/workspace/kitchen-table-depth.webp"
      alt="A bowl of pears, apples and plums on a wooden kitchen table by the window"
      loading="eager"
      strength={0.6}
      pivot={0.42}
      betweenDepth={0.4}
      focalPoint={[0.6, 0.62]}
      className="aspect-auto h-[30rem] rounded-none sm:h-[34rem]"
      between={
        <div className="grid size-full place-items-start justify-center px-5 pt-22 text-center text-white lg:pt-12">
          {/* Wider than the photo: it moves with the headline. */}
          <div aria-hidden="true" className="absolute -inset-8 bg-[linear-gradient(rgb(18_14_8/0.72),rgb(18_14_8/0.5)_52%,rgb(18_14_8/0)_72%)]" />
          <div className="relative">
            <p className="text-[13px] font-medium text-white/85">Autumn table, 12 October</p>
            <h3 className="mt-2 text-balance text-[4.5rem] leading-[0.88] sm:text-[clamp(5rem,13vw,7.25rem)] font-semibold tracking-[-0.045em]">Eat what fell</h3>
          </div>
        </div>
      }
    >
      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 bg-[linear-gradient(transparent,rgb(18_14_8/0.78)_45%)] px-5 pt-16 pb-5 text-white sm:px-8 sm:pb-7">
        <p className="max-w-[38ch] text-pretty text-[14.5px] leading-relaxed">One long table, twenty seats and four courses made from windfall fruit.</p>
        <Button className="bg-white text-black hover:bg-white/90">Book a seat</Button>
      </div>
    </DepthPhoto>
  );
}

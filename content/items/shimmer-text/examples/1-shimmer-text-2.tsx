"use client";

import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";

export const title = "Shimmer Text 2";
export const flush = true;

export default function ShimmerTextAnnouncement() {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <a href="#" onClick={(e) => e.preventDefault()} className="rounded-full text-[13px] text-muted-foreground no-underline">
        <ShimmerText pill text="New: Agent Avatar is here →" />
      </a>
      <h3 className="text-[21px] font-semibold leading-tight tracking-tight">
        Give every agent a face
        <br />
        your team recognises
      </h3>
      <p className="text-[13.5px] text-muted-foreground">Six states, four shapes, one accent.</p>
    </div>
  );
}

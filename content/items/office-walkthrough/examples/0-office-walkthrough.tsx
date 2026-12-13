"use client";

import { useRef } from "react";
import { OfficeWalkthrough } from "@/components/ui/some-uiux/office-walkthrough/office-walkthrough";
import { AGENTS, ROOMS, STOPS } from "../data";

export const title = "Office Walkthrough";
export const flush = true;

export default function OfficeWalkthroughExample() {
  const frame = useRef<HTMLDivElement>(null);
  return (
    <div ref={frame} tabIndex={0} aria-label="Office walkthrough demo, scrolls inside" className="h-[720px] w-full overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
      <OfficeWalkthrough
        root={frame}
        viewHeight="720px"
        title="A morning on the floor"
        description="Scroll inside this frame to walk from room to room, and make the call each room asks for."
        rooms={ROOMS}
        agents={AGENTS}
        stops={STOPS}
        className="px-6 pt-24"
      />
    </div>
  );
}

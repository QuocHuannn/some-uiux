"use client";

import { NowPlaying } from "@/components/ui/some-uiux/now-playing/now-playing";
import { TRACK_SHORT, useSim } from "./sim";

export const title = "Compact pill";

export default function CompactPillExample() {
  const sim = useSim(85);
  return (
    <div className="flex justify-center py-4">
      <NowPlaying track={TRACK_SHORT} {...sim} compact />
    </div>
  );
}

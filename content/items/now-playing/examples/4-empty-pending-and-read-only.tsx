"use client";

import { NowPlaying } from "@/components/ui/some-uiux/now-playing/now-playing";
import { TRACK_SHORT } from "./sim";

export const title = "Empty, pending and read-only";

export default function StatesExample() {
  return (
    <div className="flex w-[480px] max-w-full flex-col gap-4 px-4 pt-4 pb-[15px]">
      <NowPlaying size="medium" track={null} position={0} playing={false} />
      <NowPlaying size="medium" track={TRACK_SHORT} position={83} playing pending onPlayPause={() => {}} onNext={() => {}} onPrev={() => {}} />
      <NowPlaying size="medium" track={TRACK_SHORT} position={83} playing onPlayPause={() => {}} onNext={() => {}} onPrev={() => {}} />
    </div>
  );
}

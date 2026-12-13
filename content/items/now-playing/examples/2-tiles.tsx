"use client";

import { NowPlaying } from "@/components/ui/some-uiux/now-playing/now-playing";
import { TRACK, useSim } from "./sim";

export const title = "Tiles";

export default function TilesExample() {
  const sim = useSim(83);
  return (
    <div className="flex flex-col items-start gap-4 px-4 pt-4 pb-[15px]">
      <div className="w-[527px] max-w-full">
        <NowPlaying size="large" source="Music" track={TRACK} {...sim} />
      </div>
      <div className="w-[380px] max-w-full">
        <NowPlaying size="medium" track={{ ...TRACK, album: undefined }} {...sim} />
      </div>
      <div className="w-[300px] max-w-full">
        <NowPlaying size="compact" track={{ ...TRACK, album: undefined }} {...sim} />
      </div>
    </div>
  );
}

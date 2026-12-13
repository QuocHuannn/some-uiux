"use client";

import { useState } from "react";
import { NowPlayingMix, IDLE_MIX } from "@/components/ui/some-uiux/blocks/now-playing-mix/now-playing-mix";
import { CURRENT, QUEUE } from "./data";
import { useSim } from "./sim";

export const title = "Now Playing Mix";

export default function NowPlayingMixExample() {
  const sim = useSim({ start: 85, duration: 225, loopTo: 0 });
  const [smooth, setSmooth] = useState(true);
  return (
    <div className="px-4 pb-4 pt-4">
      <div className="w-[351px] max-w-full">
        <NowPlayingMix track={CURRENT} {...sim} defaultExpanded queue={QUEUE} currentId={CURRENT.id} smooth={smooth} onSmoothChange={setSmooth} mix={{ ...IDLE_MIX, start: 219 }} />
      </div>
    </div>
  );
}

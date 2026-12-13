"use client";

import { useState } from "react";
import { NowPlayingMix } from "@/components/ui/some-uiux/blocks/now-playing-mix/now-playing-mix";
import { CURRENT, QUEUE } from "./data";
import { useSim } from "./sim";

export const title = "Mid-transition";

const DURATION = 6;
const START = 225 - DURATION;

/** The last seconds of Slow Harbor with the mix running: both covers cross, the card says what it mixes into. */
export default function MidTransitionExample() {
  const sim = useSim({ start: START, duration: 225, loopTo: START });
  const [smooth, setSmooth] = useState(true);
  const elapsed = Math.max(0, Math.min(DURATION, sim.position - START));
  const mix = { active: smooth && sim.position >= START, progress: elapsed / DURATION, elapsed, duration: DURATION, curve: "equal-power" as const, start: START };
  return (
    <div className="px-4 pb-4 pt-4">
      <div className="w-[351px] max-w-full">
        <NowPlayingMix track={CURRENT} {...sim} defaultExpanded queue={QUEUE} currentId={CURRENT.id} smooth={smooth} onSmoothChange={setSmooth} mix={mix} nextTrack={QUEUE[1]} />
      </div>
    </div>
  );
}

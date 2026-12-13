"use client";

import { useEffect, useState } from "react";
import { TranscriptViewer } from "@/components/ui/some-uiux/transcript-viewer/transcript-viewer";
import { Button } from "@/components/ui/some-uiux/button";
import { NARRATION } from "./demo-transcript";

export const title = "From character timings, with your own player";
export const flush = true;

const LENGTH = (NARRATION.ends[NARRATION.ends.length - 1] ?? 0) + 0.4;

/** Stands in for a player you already have (a call recording, a media element elsewhere): it owns the time. */
function useOwnPlayer() {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTime((t) => {
        const next = Math.min(LENGTH, t + dt);
        if (next >= LENGTH) setPlaying(false);
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  return { time, playing, setTime, setPlaying };
}

export default function CharacterTimingsExample() {
  const p = useOwnPlayer();
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-3 px-4 py-10 sm:px-8">
      <TranscriptViewer
        alignment={NARRATION}
        duration={LENGTH}
        currentTime={p.time}
        playing={p.playing}
        onPlayingChange={(next) => {
          if (next && p.time >= LENGTH - 0.01) p.setTime(0);
          p.setPlaying(next);
        }}
        onSeek={p.setTime}
        maxHeight={120}
      />
      <div className="flex items-center justify-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => p.setTime(0)}>
          Restart
        </Button>
        <span className="text-[12.5px] text-muted-foreground">The &quot;[laughs]&quot; tag in the timings is hidden.</span>
      </div>
    </div>
  );
}

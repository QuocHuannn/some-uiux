"use client";

import { useState } from "react";
import { SpeechPlayer, type SpeechEvent, type SpeechSpeed } from "@/components/ui/some-uiux/speech-player/speech-player";

export const title = "In a chat column";

const REPLY = "Three of your five plants want water today: the fern, the basil and the lemon tree. The cactus can wait until next weekend.";

const VOICES = [
  { id: "wren", name: "Wren", description: "Light, a little fast" },
  { id: "basil", name: "Basil", description: "Warm baritone" },
];

export default function InAChatColumnExample() {
  const [speed, setSpeed] = useState<SpeechSpeed>(1.25);
  const [last, setLast] = useState("Nothing played yet.");
  const log = (what: string) => (e: SpeechEvent) => setLast(`${what} at ${(e.time / 1000).toFixed(1)}s, word ${e.wordIndex + 1}, ${e.voice.name}, ${e.speed}×`);

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4">
      <div className="ml-auto max-w-[80%] rounded-[14px] bg-muted px-3.5 py-2 text-[15px] leading-6">Which plants need water?</div>
      <SpeechPlayer
        variant="plain"
        text={REPLY}
        voices={VOICES}
        simulated
        speed={speed}
        onSpeedChange={setSpeed}
        author={null}
        actions={null}
        onPlay={log("Played")}
        onPause={log("Paused")}
        onSeek={log("Moved")}
        onEnd={log("Finished")}
      />
      <p className="text-[12px] text-muted-foreground" aria-live="off">
        Last event: {last}
      </p>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Handwriting, type HandwritingWord } from "@/components/ui/some-uiux/handwriting/handwriting";
import { Button } from "@/components/ui/some-uiux/button";
import { usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export const title = "Words in turn";
export const flush = true;

const WORDS: HandwritingWord[] = ["hi", "welcome", "thanks"];
const REST = 1400;

export default function WordsInTurnExample() {
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(-1);
  const timer = useRef(0);
  const playing = running && !reduced;

  // The next word waits for the last one to finish, for Play, and for the tab to be visible; each word waits to be on screen before it writes.
  useEffect(() => {
    if (!playing || !visible || finished !== at) return;
    timer.current = window.setTimeout(() => setAt((i) => (i + 1) % WORDS.length), REST);
    return () => clearTimeout(timer.current);
  }, [playing, visible, finished, at]);

  return (
    <div className="grid place-items-center gap-5 px-4 py-12 sm:py-16">
      <div className="grid h-24 place-items-center sm:h-28">
        <Handwriting key={WORDS[at]} word={WORDS[at]} onComplete={() => setFinished(at)} className="h-16 sm:h-20" />
      </div>
      {!reduced && (
        <Button variant="secondary" size="sm" icon={running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />} onClick={() => setRunning((r) => !r)}>
          {running ? "Pause" : "Play"}
        </Button>
      )}
    </div>
  );
}

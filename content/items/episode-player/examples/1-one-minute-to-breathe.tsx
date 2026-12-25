"use client";

import type { CSSProperties } from "react";
import { EpisodePlayer, useEpisode, type EpisodeChapter, type EpisodeLine } from "@/components/ui/some-uiux/episode-player/episode-player";
import { renderTone } from "./demo-sound";

export const title = "One minute to breathe";
export const flush = true;

const SETTLE = 8;
const IN = 4;
const OUT = 6;
const ROUNDS = 5;
const END = SETTLE + ROUNDS * (IN + OUT);
const DURATION = END + 8;

/** How full the lungs are, 0 to 1, and what to do now. The tone, the circle and the words all read it. */
function breathAt(t: number): { full: number; word: string; left?: number } {
  if (t < SETTLE) return { full: 0, word: "Sit back" };
  if (t >= END) return { full: 0, word: "Breathe as you like" };
  const s = (t - SETTLE) % (IN + OUT);
  const p = s < IN ? s / IN : 1 - (s - IN) / OUT;
  return { full: (1 - Math.cos(Math.PI * p)) / 2, word: s < IN ? "Breathe in" : "Breathe out", left: Math.ceil(s < IN ? IN - s : IN + OUT - s) };
}

const loud = (t: number) => (0.35 + 0.65 * breathAt(t).full) * Math.min(1, t / 2, (DURATION - t) / 4);
const loadTone = () => renderTone((t) => 147 * 2 ** ((7 / 12) * breathAt(t).full), loud, DURATION);
const PEAKS = Array.from({ length: 160 }, (_, i) => loud((i / 160) * DURATION));

const CHAPTERS: EpisodeChapter[] = [
  { title: "Settle", start: 0 },
  { title: "Five slow breaths", start: SETTLE },
  { title: "On your own", start: END },
];
const TRANSCRIPT: EpisodeLine[] = [
  { start: 0, text: "Sit back. Let your shoulders drop." },
  ...Array.from({ length: ROUNDS }, (_, k) => [
    { start: SETTLE + k * (IN + OUT), text: "Breathe in while the tone rises." },
    { start: SETTLE + k * (IN + OUT) + IN, text: k === ROUNDS - 1 ? "And out one last time, as it sinks." : "Breathe out as it sinks." },
  ]).flat(),
  { start: END, text: "Keep breathing at your own pace until the tone is gone." },
];

export default function BreatheExample() {
  const player = useEpisode({ src: loadTone, duration: DURATION });
  const { full, word, left } = breathAt(player.time);
  return (
    <div className="mx-auto grid w-full max-w-4xl items-center gap-4 p-3 sm:py-8 md:grid-cols-2 md:gap-8" style={{ "--su-accent": "color-mix(in oklab, var(--chart-3) 82%, black)" } as CSSProperties}>
      <div className="grid aspect-square w-full max-w-72 place-items-center justify-self-center">
        <div className="col-start-1 row-start-1 size-full rounded-full border border-dashed" />
        <div className="col-start-1 row-start-1 size-full rounded-full bg-[color:var(--su-accent)]/25 transition-transform duration-150 ease-linear motion-reduce:!scale-100 motion-reduce:transition-none" style={{ transform: `scale(${0.5 + 0.5 * full})` }} />
        <p className="z-10 col-start-1 row-start-1 text-center">
          <span className="block text-[15px] font-medium">{word}</span>
          {left && <span className="block text-[20px] text-muted-foreground tabular-nums">{left}</span>}
        </p>
      </div>
      <EpisodePlayer player={player} title="One minute to breathe" show="Between Meetings" meta="4 in, 6 out" peaks={PEAKS} chapters={CHAPTERS} transcript={TRANSCRIPT} bookmarkable={false} speeds={[]} skip={[10, 10]} defaultPanel="transcript" panelHeight={200} />
    </div>
  );
}

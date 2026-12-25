"use client";

import { EpisodePlayer } from "@/components/ui/some-uiux/episode-player/episode-player";
import { CHAPTERS, DURATION, loadLesson, PEAKS, TRANSCRIPT } from "./demo-episode";

export const title = "Episode Player";
export const flush = true;

/** Drawn, so the example needs no picture: three piano keys and the note between them. */
const Cover = () => (
  <svg viewBox="0 0 72 72" aria-hidden="true" className="size-full">
    <rect width="72" height="72" fill="var(--chart-1)" />
    <path d="M12 30h15v30H12zM28.5 30h15v30h-15zM45 30h15v30H45z" className="fill-white" />
    <path d="M22.5 30h9v17h-9zM39 30h9v17h-9z" className="fill-black" />
    <circle cx="36" cy="18" r="5" className="fill-white" />
  </svg>
);

export default function EpisodePlayerExample() {
  return (
    <div className="mx-auto w-full max-w-xl p-3 sm:py-8">
      <EpisodePlayer
        title="Why one note turns a chord sad"
        show="Small Hours at the Piano"
        meta="Episode 14, played, not spoken"
        cover={<Cover />}
        src={loadLesson}
        duration={DURATION}
        peaks={PEAKS}
        chapters={CHAPTERS}
        transcript={TRANSCRIPT}
        defaultBookmarks={[22, 58]}
      />
    </div>
  );
}

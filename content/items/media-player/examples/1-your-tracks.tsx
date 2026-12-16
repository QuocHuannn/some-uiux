"use client";

import { useState } from "react";
import { MediaPlayer, SAMPLE_TRACKS, type MediaTrack } from "@/components/ui/some-uiux/media-player/media-player";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your tracks";

const [drone, click, fifths] = SAMPLE_TRACKS;

/** Your own list: titles and colours of your choosing, and one file that fails to load to show the error line. */
const LESSONS: MediaTrack[] = [
  { id: "l1", title: "Lesson 1: Breathing with a steady pitch", byline: "Mira Oyelaran-Castellanos, voice studio", duration: drone?.duration, src: drone!.src, hue: "var(--chart-3)" },
  { id: "l2", title: "Lesson 2: Keeping time without rushing the last beat", byline: "Mira Oyelaran-Castellanos", duration: click?.duration, src: click!.src, hue: "var(--chart-1)" },
  { id: "l3", title: "Lesson 3: Bonus recording", byline: "Removed by the uploader", duration: 41, src: () => Promise.reject(new Error("The file was removed")) },
  { id: "l4", title: "Lesson 4: Intervals", byline: "Mira Oyelaran-Castellanos", duration: fifths?.duration, src: fifths!.src, hue: "var(--chart-5)" },
];

export default function YourTracksExample() {
  const [log, setLog] = useState("Nothing played yet");
  return (
    <>
      <MediaPlayer
        className="mx-auto"
        tracks={LESSONS}
        collection="Singing basics"
        defaultTrackId="l2"
        defaultVolume={0.5}
        speeds={[0.5, 0.75, 1]}
        autoAdvance={false}
        onTrackChange={(t) => setLog(`onTrackChange: ${t.id}`)}
        onPlayingChange={(p) => setLog(`onPlayingChange: ${p}`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Callbacks">
            <span className="truncate font-mono text-xs text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

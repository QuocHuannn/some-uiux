"use client";

import { useRef, useState } from "react";
import { EpisodePlayer, clock, type EpisodeChapter } from "@/components/ui/some-uiux/episode-player/episode-player";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { renderRain, type Weather } from "./demo-sound";

export const title = "Pick up where you left off";

const NIGHT: (Weather & { title: string })[] = [
  { title: "First drops on the sill", seconds: 8 * 60, rain: 0.18 },
  { title: "Steady rain", seconds: 21 * 60, rain: 0.6 },
  { title: "Thunder over the hills", seconds: 14 * 60, rain: 0.85, thunder: 1 },
  { title: "Easing off", seconds: 29 * 60, rain: 0.3 },
];
const DURATION = NIGHT.reduce((n, p) => n + p.seconds, 0);
const CHAPTERS: EpisodeChapter[] = NIGHT.map((p, i) => ({ title: p.title, start: NIGHT.slice(0, i).reduce((n, x) => n + x.seconds, 0) }));
const PEAKS = Array.from({ length: 220 }, (_, i) => {
  const t = (i / 220) * DURATION;
  const part = NIGHT[CHAPTERS.findLastIndex((c) => c.start <= t)]!;
  return part.rain * (0.8 + 0.2 * Math.sin(i * 1.7)) + (part.thunder && i % 9 < 2 ? 0.15 : 0);
});

export default function ResumeExample() {
  const [link, setLink] = useState("works");
  const works = useRef(true);
  const [saved, setSaved] = useState(38 * 60 + 20);
  // Stands in for asking your server for a signed link.
  const load = async () => {
    await new Promise((r) => setTimeout(r, 700));
    if (!works.current) throw new Error("offline");
    return renderRain(NIGHT);
  };
  return (
    <>
      <EpisodePlayer
        className="mx-auto"
        title="Rain on a tin roof"
        show="Slow Weather"
        meta="A night in the shed, 1 hr 12 min"
        src={load}
        duration={DURATION}
        defaultTime={saved}
        onTimeChange={(t) => setSaved(Math.floor(t))}
        peaks={PEAKS}
        chapters={CHAPTERS}
        defaultBookmarks={[29 * 60]}
        speeds={[]}
        skip={[30, 30]}
        panelHeight={176}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Connection">
            <SegmentedControl
              size="sm"
              aria-label="Connection"
              value={link}
              onValueChange={(v) => {
                setLink(v);
                works.current = v === "works";
              }}
              options={[
                { value: "works", label: "Works" },
                { value: "down", label: "Down" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Saved place">
            <span className="text-xs text-muted-foreground tabular-nums">{clock(saved)}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

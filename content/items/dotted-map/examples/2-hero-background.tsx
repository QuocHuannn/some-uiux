"use client";

import { Button } from "@/components/ui/some-uiux/button";
import { DottedMap } from "@/components/ui/some-uiux/dotted-map/dotted-map";

export const title = "Hero background";

const POINTS = [
  { id: "nyc", lat: 40.7, lng: -74, live: true },
  { id: "lon", lat: 51.5, lng: -0.1, live: true },
  { id: "tyo", lat: 35.7, lng: 139.7, live: true },
  { id: "sao", lat: -23.5, lng: -46.6 },
  { id: "sin", lat: 1.35, lng: 103.8 },
];

export default function HeroBackground() {
  return (
    <div className="relative flex min-h-[420px] w-full items-center justify-center overflow-hidden px-6 py-16 sm:min-h-[26rem]">
      <DottedMap
        columns={96}
        dotOpacity={0.35}
        markers={POINTS}
        arcs={[
          { from: "nyc", to: "lon" },
          { from: "lon", to: "tyo" },
          { from: "nyc", to: "sao" },
        ]}
        className="pointer-events-none absolute top-1/2 left-1/2 w-[max(100%,720px)] -translate-x-1/2 -translate-y-1/2 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_72%)]"
      />
      <div className="relative flex max-w-[40ch] flex-col items-center gap-4 rounded-2xl bg-background/70 px-6 py-6 text-center backdrop-blur-[2px]">
        <h3 className="text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Agents, wherever your users are</h3>
        <p className="text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Ten regions, one control plane. Runs start next to the data and hand off across the map when they need to.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button>Start a run</Button>
          <Button variant="secondary">See regions</Button>
        </div>
      </div>
    </div>
  );
}

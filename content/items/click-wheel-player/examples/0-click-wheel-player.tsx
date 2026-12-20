"use client";

import { useState } from "react";
import { ClickWheelPlayer, type WheelPlaylist, type WheelTint, type WheelTrack } from "@/components/ui/some-uiux/click-wheel-player/click-wheel-player";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Click Wheel Player";
export const flush = true;

/* Invented songs and artists; no audio files, so each track runs a silent clock for its length. */
const TRACKS: WheelTrack[] = [
  { id: "t1", title: "Paper Lanterns", artist: "The Tidewater Choir", album: "Low Season", duration: 214 },
  { id: "t2", title: "Ferry at Six", artist: "The Tidewater Choir", album: "Low Season", duration: 187 },
  { id: "t3", title: "Glass Orchard", artist: "Mina Okoro", album: "Greenhouse Hours", duration: 242 },
  { id: "t4", title: "Saltwater Radio", artist: "Mina Okoro", album: "Greenhouse Hours", duration: 199 },
  { id: "t5", title: "Night Bus to Nowhere Special", artist: "Kestrel Park", album: "Late Lines", duration: 263 },
  { id: "t6", title: "Copper Kettle", artist: "Kestrel Park", album: "Late Lines", duration: 158 },
  { id: "t7", title: "Small Hours Waltz", artist: "Ilse Marchetti", album: "Rooms", duration: 176 },
  { id: "t8", title: "Antenna Weather", artist: "Ilse Marchetti", album: "Rooms", duration: 205 },
  { id: "t9", title: "Lemon Light", artist: "Duna & the Quiet", album: "Porchlight", duration: 191 },
  { id: "t10", title: "Overpass", artist: "Duna & the Quiet", album: "Porchlight", duration: 228 },
  { id: "t11", title: "Wool and Rain", artist: "Ansel Brook", duration: 167 },
  { id: "t12", title: "Last Tram Home", artist: "Ansel Brook", duration: 251 },
];

const PLAYLISTS: WheelPlaylist[] = [
  { id: "morning", name: "Slow morning", trackIds: ["t7", "t9", "t3", "t11"] },
  { id: "commute", name: "Commute", trackIds: ["t5", "t12", "t2", "t10", "t6"] },
  { id: "rainy", name: "Rainy Sunday", trackIds: ["t11", "t8", "t1"] },
];

export default function ClickWheelPlayerExample() {
  const [tint, setTint] = useState<WheelTint>("sage");
  return (
    <div className="grid place-items-center gap-4 px-4 py-10 sm:py-14">
      <ClickWheelPlayer tracks={TRACKS} playlists={PLAYLISTS} tint={tint} />
      <p className="max-w-[420px] text-center text-[13px] text-pretty text-muted-foreground">Circle the ring to move, press the centre to choose. On Now playing the wheel sets the volume.</p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Body">
            <SegmentedControl
              aria-label="Body"
              size="sm"
              value={tint}
              onValueChange={(v) => setTint(v as WheelTint)}
              options={[
                { value: "sage", label: "Sage" },
                { value: "chalk", label: "Chalk" },
                { value: "graphite", label: "Graphite" },
                { value: "coral", label: "Coral" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

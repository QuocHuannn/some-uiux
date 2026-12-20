"use client";

import { useState } from "react";
import { ClickWheelPlayer, type WheelTrack } from "@/components/ui/some-uiux/click-wheel-player/click-wheel-player";

export const title = "Shop playlist";
export const flush = true;

/* A shop's in-store playlist, shuffled and on repeat; the card beside it follows the track. */
const TRACKS: WheelTrack[] = [
  { id: "a", title: "Morning Shift", artist: "House Band", album: "Shop Floor", duration: 132 },
  { id: "b", title: "Till Roll", artist: "House Band", album: "Shop Floor", duration: 118 },
  { id: "c", title: "Window Display", artist: "Fern Halloway", album: "Sundries", duration: 147 },
  { id: "d", title: "Closing Time Rehearsal", artist: "Fern Halloway", album: "Sundries", duration: 163 },
  { id: "e", title: "Brown Paper", artist: "The Counter Staff", duration: 125 },
];

export default function StudioPlaylistExample() {
  const [track, setTrack] = useState<WheelTrack | null>(null);
  return (
    <div className="mx-auto grid w-full max-w-[680px] items-center gap-6 px-4 py-10 sm:grid-cols-[minmax(0,1fr)_200px]">
      <ClickWheelPlayer title="In store" tint="graphite" tracks={TRACKS} defaultSettings={{ shuffle: true, repeat: "all", clicks: false }} defaultVolume={35} onTrackChange={setTrack} label="In-store music player" />
      <div className="rounded-xl border border-border bg-card p-4 text-[13px] shadow-xs">
        <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Playing in the shop</p>
        {track ? (
          <>
            <p className="mt-1.5 font-medium">{track.title}</p>
            <p className="text-muted-foreground">{track.artist}</p>
          </>
        ) : (
          <p className="mt-1.5 text-muted-foreground">Nothing yet. Press play at the bottom of the wheel.</p>
        )}
      </div>
    </div>
  );
}

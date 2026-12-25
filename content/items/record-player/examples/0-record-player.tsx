"use client";

import { RecordPlayer } from "@/components/ui/some-uiux/record-player/record-player";
import { loadSide, SIDE, TRACKS } from "./demo-side";

export const title = "Record Player";

export default function RecordPlayerExample() {
  return (
    <div className="mx-auto w-full max-w-[780px] py-2">
      <RecordPlayer src={loadSide} duration={SIDE} title="Low Season, side A" artist="The Tidewater Choir" cover="/demo/records/low-season.webp" tracks={TRACKS} />
    </div>
  );
}

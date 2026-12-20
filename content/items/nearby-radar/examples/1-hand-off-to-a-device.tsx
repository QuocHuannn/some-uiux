"use client";

import { useState } from "react";
import { NearbyRadar, type NearbyPerson } from "@/components/ui/some-uiux/nearby-radar/nearby-radar";

export const title = "Hand off to a device";
export const flush = true;

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const DEVICES: NearbyPerson[] = [
  { id: "studio", name: "Studio display", angle: -40, distance: 0.7, tone: "bg-muted text-foreground ring-1 ring-border", avatar: <Glyph d="M3 5h18v11H3zM9 20h6M12 16v4" /> },
  { id: "tablet", name: "Sketch tablet", angle: 90, distance: 0.64, tone: "bg-muted text-foreground ring-1 ring-border", avatar: <Glyph d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM11 18h2" /> },
  { id: "speaker", name: "Kitchen speaker", angle: -150, distance: 0.66, tone: "bg-muted text-foreground ring-1 ring-border", avatar: <Glyph d="M7 3h10v18H7zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM12 6.5h.01" /> },
];

export default function HandOffExample() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-8">
      <NearbyRadar
        title="Continue on…"
        people={DEVICES}
        what="this session"
        you={
          <svg viewBox="0 0 24 24" role="img" aria-label="This laptop" className="size-[55%]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 6h14v9H5zM3 18h18" />
          </svg>
        }
        idleText={(n) => `${n} ${n === 1 ? "device" : "devices"} nearby. Choose where to carry on.`}
        duration={1400}
        hold={1600}
        onSent={(d) => setLast(d.name)}
        className="max-w-[360px]"
      />
      <p className="text-xs text-muted-foreground" aria-hidden="true">
        {last ? `Last handed to ${last}.` : "Pick a device to carry on there."}
      </p>
    </div>
  );
}

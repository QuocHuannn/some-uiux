"use client";

import { DiagramViewer } from "@/components/ui/some-uiux/diagram-viewer/diagram-viewer";

export const title = "Any element, filling a panel";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Deploys per hour: busy afternoons on weekdays, quiet weekends. Deterministic, so the server and the client agree. */
function level(d: number, h: number) {
  const day = d < 5 ? 1 : 0.45;
  const curve = Math.exp(-Math.pow((h - 17.5) / 4.2, 2)) * 0.85 + (h < 2 ? 0.35 - h * 0.1 : 0) + 0.12;
  return Math.min(1, curve * day + ((d * 7 + h * 3) % 5) * 0.015);
}

function Heatmap() {
  return (
    <div className="w-max p-2">
      <div className="grid grid-cols-[36px_repeat(24,22px)] gap-[3px] text-[10px] text-muted-foreground">
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="text-center tabular-nums">
            {h}
          </span>
        ))}
        {DAYS.map((day, d) => (
          <div key={day} className="contents">
            <span className="self-center">{day}</span>
            {Array.from({ length: 24 }, (_, h) => (
              <span key={h} className="size-[22px] rounded-[5px]" style={{ background: `color-mix(in srgb, #0ea5e9 ${Math.round(18 + level(d, h) * 82)}%, var(--card))` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FillExample() {
  return (
    <div className="mx-auto h-[300px] w-full max-w-[680px] py-2">
      <DiagramViewer mode="fill" label="Deploys by hour" copy={false}>
        <Heatmap />
      </DiagramViewer>
    </div>
  );
}

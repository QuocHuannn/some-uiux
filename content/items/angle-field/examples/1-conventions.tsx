"use client";

import { useState } from "react";
import { AngleField } from "@/components/ui/some-uiux/angle-field/angle-field";

export const title = "Compass and maths conventions";

const HEADINGS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
const heading = (n: number) => `${n}°, ${HEADINGS[Math.round(n / 45) % 8]}`;

export default function AngleFieldConventions() {
  const [wind, setWind] = useState(300);
  const [tilt, setTilt] = useState(30);
  return (
    <div className="mx-auto flex w-full max-w-[360px] flex-col gap-4 px-4 py-8">
      <AngleField label="Wind from" convention="compass" step={5} largeStep={45} value={wind} onValueChange={setWind} formatValue={heading} />
      <p className="-mt-2 text-[12px] text-muted-foreground">Compass: 0° up, clockwise. Read as {heading(wind)}.</p>
      <div className="flex items-center gap-3">
        <AngleField label="Label tilt" convention="math" value={tilt} onValueChange={setTilt} className="flex-1" />
        <span aria-hidden="true" className="inline-block w-16 flex-none text-center text-[12px] font-medium text-foreground" style={{ transform: `rotate(${-tilt}deg)` }}>
          Sample
        </span>
      </div>
      <p className="-mt-2 text-[12px] text-muted-foreground">Maths: 0° right, counter-clockwise.</p>
      <AngleField label="Sun azimuth (from the scene file)" disabled defaultValue={140} />
      <div className="flex items-center gap-3">
        <AngleField aria-label="Hue rotation" input={false} size="sm" defaultValue={60} />
        <p className="text-[12px] text-muted-foreground">Dial only, for a tight row: named by its aria-label, hue rotation.</p>
      </div>
    </div>
  );
}

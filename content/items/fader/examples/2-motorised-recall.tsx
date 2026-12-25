"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Fader } from "@/components/ui/some-uiux/fader/fader";

export const title = "Motorised recall";

const CHANNELS = ["Host", "Guest", "Music", "Room"];
const SCENES = [
  { name: "Opening", levels: [-60, -60, -4, -30] },
  { name: "Interview", levels: [0, -2, -40, -24] },
  { name: "Applause", levels: [-12, -12, -18, 2] },
];
const MARKS = [{ value: 6 }, { value: 0, label: "0" }, { value: -12, label: "−12" }, { value: -24, label: "−24" }, { value: -40, label: "−40" }, { value: -60, label: "−∞" }];
const db = (v: number) => (v <= -60 ? "−∞" : v === 0 ? "0" : `${v > 0 ? "+" : "−"}${Math.abs(v)}`);

export default function MotorisedRecallExample() {
  const [levels, setLevels] = useState(SCENES[1]!.levels);
  const [last, setLast] = useState("Interview");
  const matches = SCENES.find((s) => s.levels.every((v, i) => v === levels[i]))?.name;

  return (
    <div className="grid justify-items-center gap-4 px-4 py-10">
      <div role="group" aria-label="Scenes" className="flex flex-wrap justify-center gap-2">
        {SCENES.map((s) => (
          <Button
            key={s.name}
            size="sm"
            variant={matches === s.name ? "primary" : "secondary"}
            aria-pressed={matches === s.name}
            onClick={() => {
              setLevels(s.levels);
              setLast(s.name);
            }}
          >
            {s.name}
          </Button>
        ))}
      </div>
      <div className="flex items-start gap-5 rounded-2xl border bg-card px-4 pt-4 pb-3 sm:gap-8 sm:px-6">
        {CHANNELS.map((name, i) => (
          <Fader
            key={name}
            motor
            label={name}
            min={-60}
            max={6}
            value={levels[i]}
            onValueChange={(v) => setLevels((all) => all.map((x, j) => (j === i ? v : x)))}
            formatValue={(v) => `${db(v)} dB`}
            marks={i === 0 ? MARKS : MARKS.map((m) => m.value)}
            valueLabel="always"
          />
        ))}
      </div>
      <p aria-live="polite" className="text-center text-[12.5px] text-muted-foreground">
        {matches ? `${matches} is on the desk.` : `${last}, changed by hand.`} Grab a cap on its way to stop it there.
      </p>
    </div>
  );
}

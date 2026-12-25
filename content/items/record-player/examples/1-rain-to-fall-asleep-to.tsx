"use client";

import { useRef, useState } from "react";
import { RecordPlayer, useRecord } from "@/components/ui/some-uiux/record-player/record-player";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { renderRain } from "../../episode-player/examples/demo-sound";

export const title = "Rain to fall asleep to";

const TRACKS = [
  { title: "Drizzle on the porch", start: 0 },
  { title: "Steady, all night", start: 240 },
  { title: "A storm going past", start: 840 },
];
const LENGTH = 1080;
/** The storm moves off over its last two minutes, so nobody is woken by the end. */
const rain = () =>
  renderRain([
    { seconds: 220, rain: 0.35 },
    { seconds: 20, rain: 0.55 },
    { seconds: 600, rain: 0.75 },
    { seconds: 120, rain: 1, thunder: 0.8 },
    { seconds: 20, rain: 0.85, thunder: 0.5 },
    { seconds: 20, rain: 0.65, thunder: 0.25 },
    { seconds: 20, rain: 0.45, thunder: 0.1 },
    { seconds: 20, rain: 0.3 },
    { seconds: 20, rain: 0.18 },
    { seconds: 20, rain: 0.08 },
  ]);

/** The night table: how long to go is said next to the player, from the same sound. */
export default function RainExample() {
  const [net, setNet] = useState("fine");
  const offline = useRef(false);
  const sound = useRecord({ src: () => (offline.current ? Promise.reject(new Error("offline")) : rain()), duration: LENGTH });
  const left = Math.max(0, Math.ceil((LENGTH - sound.time) / 60));
  return (
    <div className="mx-auto w-full max-w-[780px] py-2">
      <RecordPlayer player={sound} duration={LENGTH} title="Night Rain" artist={sound.playing ? `Quiet again in ${left} ${left === 1 ? "minute" : "minutes"}` : "Eighteen minutes, then the arm goes back by itself"} cover="/demo/records/night-rain.webp" tracks={TRACKS} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Connection">
            <SegmentedControl
              aria-label="Connection"
              size="sm"
              value={net}
              onValueChange={(v) => {
                offline.current = v === "off";
                setNet(v);
              }}
              options={[{ value: "fine", label: "Fine" }, { value: "off", label: "Offline" }]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

"use client";

import { useState } from "react";
import { OrbitLogos, type OrbitApp } from "@/components/ui/some-uiux/orbit-logos/orbit-logos";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";
import { MARKS } from "./marks";

export const title = "Edge cases";

const KEYS = Object.keys(MARKS) as (keyof typeof MARKS)[];
const SIXTEEN: OrbitApp[] = KEYS.map((k, i) => ({
  id: k,
  name: `Service ${String.fromCharCode(65 + i)}`,
  mark: MARKS[k],
  tint: `var(--chart-${(i % 5) + 1})`,
  group: ["Data", "Alerts", "Files", "People"][i % 4],
  summary: "A short line about what this connection does.",
  connected: i % 5 === 0,
}));
const LONG: OrbitApp[] = [
  { name: "An integration with a remarkably long product name", mark: MARKS.leaf, tint: "var(--chart-3)", group: "Long", summary: "This summary runs on for a while to check the panel wraps cleanly: it syncs every record, keeps a history of changes for ninety days and sends a digest each Monday morning.", docsHref: "https://example.com/docs" },
  { name: "Tiny", mark: MARKS.star, tint: "var(--chart-4)", group: "Short" },
  { name: "Ünïcødé Kit", mark: MARKS.bolt, group: "Short", summary: "Accents and symbols: café, naïve, 東京." },
];

export default function OrbitLogosEdgeCases() {
  const [kind, setKind] = useState("many");
  const [paused, setPaused] = useState(false);
  return (
    <>
      <div className="mx-auto w-full max-w-[760px] py-6">
        {kind === "many" ? (
          <OrbitLogos key="many" title="Sixteen services" apps={SIXTEEN} paused={paused} />
        ) : kind === "long" ? (
          <OrbitLogos key="long" title="Long names and text" apps={LONG} paused={paused} defaultValue="An integration with a remarkably long product name" />
        ) : (
          <OrbitLogos key="still" title="Held still" apps={SIXTEEN.slice(0, 7)} period={0} />
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Edge case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "many", label: "Sixteen" },
                { value: "long", label: "Long text" },
                { value: "still", label: "Period 0" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Motion">
            <Button size="sm" variant="secondary" aria-pressed={paused} className={paused ? PRESSED : undefined} onClick={() => setPaused((p) => !p)}>
              Pause the orbit
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

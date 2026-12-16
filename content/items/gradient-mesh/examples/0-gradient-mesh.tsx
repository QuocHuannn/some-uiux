"use client";

import { useState } from "react";
import { GradientMesh, type GradientMeshValue } from "@/components/ui/some-uiux/gradient-mesh/gradient-mesh";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Gradient Mesh";
export const flush = true;

export default function GradientMeshExample() {
  const [value, setValue] = useState<GradientMeshValue | null>(null);
  const [exported, setExported] = useState("Nothing yet");
  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <GradientMesh
          label="Podcast cover background"
          base="#17352b"
          grain={0.3}
          points={[
            { color: "#c4e05a", x: 0.18, y: 0.3, spread: 0.7 },
            { color: "#6b3a5e", x: 0.78, y: 0.78, spread: 0.6 },
            { color: "#9fe3c8", x: 0.62, y: 0.2, spread: 0.45 },
          ]}
          onChange={setValue}
          onExport={(format) => setExported(format === "css" ? "CSS copied" : "PNG saved")}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Saved">
            <span className="text-[13px] text-muted-foreground">{value ? `${value.points.length} points, grain ${Math.round(value.grain * 100)}%` : "Unchanged"}</span>
          </PanelRow>
          <PanelRow label="Export">
            <span className="text-[13px] text-muted-foreground">{exported}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

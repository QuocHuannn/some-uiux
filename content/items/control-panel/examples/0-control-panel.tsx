"use client";

import { useRef, useState } from "react";
import { ControlPanel, defaultValues, type ControlSettings } from "@/components/ui/some-uiux/control-panel/control-panel";

export const title = "Control Panel";

/** Frame time for the demo: around 7ms, with an occasional slow frame. */
function useFrameTime() {
  const last = useRef(7);
  return () => {
    const spike = Math.random() < 0.05 ? 6 + Math.random() * 6 : 0;
    last.current = last.current * 0.7 + (6 + Math.random() * 2.5 + spike) * 0.3;
    return last.current;
  };
}

export default function ControlPanelExample() {
  const frame = useFrameTime();
  const [settings] = useState(
    () =>
      ({
        label: { type: "text", defaultValue: "Release notes", placeholder: "Card title" },
        shape: {
          type: "choice",
          defaultValue: "soft",
          options: [
            { value: "sharp", label: "Sharp" },
            { value: "soft", label: "Soft" },
            { value: "round", label: "Round" },
          ],
        },
        badge: {
          type: "select",
          defaultValue: "new",
          options: [
            { value: "none", label: "No badge" },
            { value: "new", label: "New" },
            { value: "beta", label: "Beta" },
          ],
        },
        light: {
          type: "folder",
          label: "Light",
          settings: {
            lightAt: { type: "xy", label: "Position", minX: -1, maxX: 1, minY: -1, maxY: 1, stepX: 0.05, stepY: 0.05, defaultValue: { x: -0.4, y: 0.5 }, axisLabels: ["Across", "Height"] },
            sheen: { type: "angle", label: "Sheen angle", defaultValue: 135, step: 5 },
            tint: { type: "color", defaultValue: "#6d5bd0" },
          },
        },
        shadow: {
          type: "folder",
          settings: {
            blur: { type: "number", min: 0, max: 64, step: 1, defaultValue: 24, unit: "px", hint: "How soft the shadow's edge is." },
            offset: { type: "vector", axes: ["X", "Y"], min: -40, max: 40, defaultValue: [0, 12], unit: "px" },
            layered: { type: "switch", label: "Two layers", defaultValue: true },
          },
        },
        rule: { type: "separator" },
        frameTime: { type: "monitor", label: "Frame time", read: frame, min: 0, max: 20, format: (n: number) => `${n.toFixed(1)} ms` },
      }) satisfies ControlSettings,
  );
  const [v, setV] = useState(() => defaultValues(settings) as Record<string, unknown>);
  const [last, setLast] = useState("Nothing changed yet");

  const light = v.lightAt as { x: number; y: number };
  const offset = v.offset as number[];
  const tint = v.tint as string;
  const radius = v.shape === "sharp" ? 4 : v.shape === "round" ? 28 : 14;
  const shadow = [`${offset[0] - light.x * 8}px ${offset[1] - light.y * 8}px ${v.blur as number}px color-mix(in srgb, ${tint} 38%, transparent)`];
  if (v.layered) shadow.push(`${(offset[0] - light.x * 8) / 3}px ${(offset[1] - light.y * 8) / 3}px ${(v.blur as number) / 4}px color-mix(in srgb, ${tint} 24%, transparent)`);

  return (
    <div className="grid w-full items-start gap-6 px-4 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
      <div className="flex min-h-64 flex-col items-center justify-center gap-6 rounded-[14px] md:sticky md:top-4 bg-[color-mix(in_srgb,var(--muted)_45%,var(--background))] p-6">
        <div
          className="w-full max-w-[240px] border border-border bg-card p-5"
          style={{
            borderRadius: radius,
            boxShadow: shadow.join(", "),
            backgroundImage: `linear-gradient(${v.sheen as number}deg, color-mix(in srgb, ${tint} 14%, transparent), transparent 60%)`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Card preview</p>
            {v.badge !== "none" ? (
              <span className="rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold" style={{ background: `color-mix(in srgb, ${tint} 16%, transparent)`, color: `color-mix(in srgb, ${tint} 70%, var(--foreground))` }}>
                {v.badge === "beta" ? "Beta" : "New"}
              </span>
            ) : null}
          </div>
          <p className="mt-1 truncate text-[15px] font-semibold text-foreground">{(v.label as string) || "Untitled"}</p>
          <p className="mt-2 text-[12.5px] text-muted-foreground">Tune the light and the shadow in the panel.</p>
        </div>
        <p className="text-[12px] text-muted-foreground" aria-live="off">
          Last commit: <span className="font-mono text-foreground">{last}</span>
        </p>
      </div>
      <ControlPanel
        title="Card styles"
        settings={settings}
        values={v}
        onValueChange={(_, __, all) => setV(all as Record<string, unknown>)}
        onValueCommit={(key, value) => setLast(`${String(key)} = ${JSON.stringify(value)}`)}
      />
    </div>
  );
}

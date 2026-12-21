"use client";

import { useState } from "react";
import { XYPad, type XYPoint } from "@/components/ui/some-uiux/xy-pad/xy-pad";

export const title = "Ranges and disabled";

const deg = (n: number) => `${n > 0 ? "+" : ""}${n}°`;

export default function XYPadRanges() {
  const [light, setLight] = useState<XYPoint>({ x: -20, y: 35 });
  return (
    <div className="grid gap-6 px-4 py-8 sm:grid-cols-2 sm:gap-8">
      <div className="space-y-3">
        <XYPad
          label="Key light"
          axisLabels={["Pan", "Tilt"]}
          size="sm"
          minX={-90}
          maxX={90}
          minY={-10}
          maxY={80}
          stepX={1}
          stepY={1}
          value={light}
          defaultValue={{ x: -20, y: 35 }}
          onValueChange={setLight}
          formatX={deg}
          formatY={deg}
          formatValue={(p) => `pan ${deg(p.x)} · tilt ${deg(p.y)}`}
        />
        <div className="relative h-16 overflow-hidden rounded-[10px] border border-border bg-[color-mix(in_srgb,var(--muted)_50%,var(--card))]">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at ${50 + (light.x / 90) * 45}% ${100 - ((light.y + 10) / 90) * 100}%, color-mix(in srgb, var(--color-amber-400) 55%, transparent), transparent 55%)`,
            }}
          />
          <span className="absolute bottom-2 left-3 text-[11.5px] text-muted-foreground">Preview of the light on the set</span>
        </div>
      </div>
      <XYPad label="Fill light (locked by the scene)" axisLabels={["Pan", "Tilt"]} size="sm" disabled defaultValue={{ x: 0.7, y: 0.4 }} />
    </div>
  );
}

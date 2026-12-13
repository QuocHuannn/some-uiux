"use client";

import { useState } from "react";
import { ScrubSlider } from "@/components/ui/some-uiux/scrub-slider/scrub-slider";
import { Button } from "@/components/ui/some-uiux/button";
import { Select } from "@/components/ui/some-uiux/select";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Scrub slider";

type Shape = "half" | "arc" | "wave";
const SHAPES: { value: Shape; label: string }[] = [
  { value: "half", label: "Half circle" },
  { value: "arc", label: "Arc" },
  { value: "wave", label: "Wave" },
];
const COLORS = [
  { value: "coral", label: "Coral", swatch: "bg-[#e5603b]", ink: "#e5603b" },
  { value: "amber", label: "Amber", swatch: "bg-[#d97706]", ink: "#d97706" },
  { value: "sky", label: "Sky", swatch: "bg-[#0284c7]", ink: "#0284c7" },
  { value: "emerald", label: "Emerald", swatch: "bg-[#10b981]", ink: "#10b981" },
  { value: "foreground", label: "Foreground", swatch: "bg-foreground", ink: "var(--foreground)" },
];
const START = { shape: "half" as Shape, width: 4, color: "coral", radius: 260, inverted: false };
const W = 440;
const H = 300;

/** The path the words ride on, centred in the stage. Inverted runs it the other way, so the words sit on its far side. */
function pathFor(shape: Shape, radius: number, inverted: boolean) {
  const cx = W / 2;
  const r = radius * 0.36;
  let d: string;
  if (shape === "half") d = `M ${cx - r} ${H / 2 + r * 0.45} A ${r} ${r} 0 0 1 ${cx + r} ${H / 2 + r * 0.45}`;
  else if (shape === "arc") {
    const a = (100 * Math.PI) / 180;
    const R = r * 1.35;
    const cy = H / 2 + R * 0.75;
    d = `M ${cx - R * Math.sin(a / 2)} ${cy - R * Math.cos(a / 2)} A ${R} ${R} 0 0 1 ${cx + R * Math.sin(a / 2)} ${cy - R * Math.cos(a / 2)}`;
  } else {
    const amp = r * 0.32;
    const x0 = cx - r * 1.55;
    const len = r * 3.1;
    const pts = Array.from({ length: 41 }, (_, i) => `${(x0 + (len * i) / 40).toFixed(1)} ${(H / 2 - amp * Math.sin((i / 40) * Math.PI * 2)).toFixed(1)}`);
    d = `M ${pts.join(" L ")}`;
  }
  if (!inverted) return d;
  // Reverse: draw the same curve from its far end.
  const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  if (shape === "wave") {
    const pairs: string[] = [];
    for (let i = nums.length - 2; i >= 0; i -= 2) pairs.push(`${nums[i]} ${nums[i + 1]}`);
    return `M ${pairs.join(" L ")}`;
  }
  const [mx, my, ar, , , , , ex, ey] = nums;
  return `M ${ex} ${ey} A ${ar} ${ar} 0 0 0 ${mx} ${my}`;
}

export default function ScrubSliderExample() {
  const [s, setS] = useState(START);
  const [size, setSize] = useState<"sm" | "md">("md");
  const [stepDots, setStepDots] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const color = COLORS.find((c) => c.value === s.color)!;
  const d = pathFor(s.shape, s.radius, s.inverted);
  const row = cn("flex w-full items-center justify-between gap-3 rounded-[10px] bg-[color-mix(in_srgb,var(--foreground)_4.5%,var(--card))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_9%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--card))] dark:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_13%,transparent)]", size === "sm" ? "h-8 px-2.5 text-[12.5px]" : "h-9 px-3 text-[13px]");

  return (
    <>
      <div className="w-full py-2">
        <div className="mx-auto grid w-full max-w-[700px] overflow-hidden rounded-2xl border bg-card shadow-xs md:grid-cols-[276px_1fr]">
          <div className="flex flex-col gap-2 border-b p-4 md:border-r md:border-b-0">
            <div className="mb-1 text-[12px] font-medium text-muted-foreground">Path</div>
            <div className={row}>
              <label htmlFor="scrub-shape" className="shrink-0 font-medium text-muted-foreground">
                Shape
              </label>
              <Select id="scrub-shape" size="sm" className="w-[122px] border-0! bg-transparent! text-right font-medium shadow-none! dark:bg-transparent!" value={s.shape} disabled={disabled} onChange={(e) => setS((p) => ({ ...p, shape: e.target.value as Shape }))} options={SHAPES} />
            </div>
            <ScrubSlider label="Width" size={size} min={1} max={10} step={1} dots={stepDots} disabled={disabled} value={s.width} onValueChange={(v) => setS((p) => ({ ...p, width: v }))} />
            <div className={row} role="radiogroup" aria-label="Color">
              <span className="shrink-0 font-medium text-muted-foreground">Color</span>
              <span className="flex items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    role="radio"
                    aria-checked={s.color === c.value}
                    aria-label={c.label}
                    disabled={disabled}
                    onClick={() => setS((p) => ({ ...p, color: c.value }))}
                    className={cn("size-5 rounded-full transition-shadow duration-(--su-dur-fast) disabled:opacity-55", c.swatch, s.color === c.value ? "shadow-[0_0_0_2px_var(--card),0_0_0_3.5px_var(--foreground)]" : "shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]", focusRing)}
                  />
                ))}
              </span>
            </div>
            <ScrubSlider label="Radius" size={size} min={120} max={400} step={1} disabled={disabled} value={s.radius} onValueChange={(v) => setS((p) => ({ ...p, radius: v }))} />
            <div className={row}>
              <span aria-hidden className="shrink-0 font-medium text-muted-foreground">
                Inverted
              </span>
              <Switch aria-label="Inverted" tone="emerald" disabled={disabled} checked={s.inverted} onCheckedChange={(v) => setS((p) => ({ ...p, inverted: v }))} />
            </div>
          </div>
          <div className="relative min-h-[300px] bg-[radial-gradient(color-mix(in_srgb,var(--foreground)_16%,transparent)_1px,transparent_1px)] [background-size:18px_18px]">
            <div className="absolute inset-x-4 top-3.5 flex justify-between text-[12.5px] text-muted-foreground">
              <span>
                {SHAPES.find((x) => x.value === s.shape)!.label} · W {s.width} · R {s.radius}
              </span>
              <span>{s.inverted ? "Inverted" : "Upright"}</span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" role="img" aria-label={`Fieldnotes · Studio set on a ${SHAPES.find((x) => x.value === s.shape)!.label.toLowerCase()}`}>
              <path id="scrub-path" d={d} fill="none" stroke={color.ink} strokeOpacity={0.22} strokeWidth={s.width * 0.75} strokeLinecap="round" />
              <text fill={color.ink} fontSize="21" fontWeight={500} letterSpacing="2.2" dy={s.inverted ? 18 : -(4 + s.width * 0.4)}>
                <textPath href="#scrub-path" startOffset="50%" textAnchor="middle">
                  Fieldnotes · Studio
                </textPath>
              </text>
            </svg>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as "sm" | "md")}
              options={[
                { value: "sm", label: "Sm" },
                { value: "md", label: "Md" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={stepDots} onPressedChange={setStepDots}>
              Step dots on Width
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={disabled} onPressedChange={setDisabled}>
              Disabled
            </Toggle>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setS(START)}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

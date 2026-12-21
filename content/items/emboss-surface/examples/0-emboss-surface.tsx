"use client";

import { useState } from "react";
import { EmbossSurface, type EmbossVariant } from "@/components/ui/some-uiux/emboss-surface/emboss-surface";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Emboss Surface";
export const flush = true;

/** Surface colours per material, all mixed from theme tokens so a theme change carries through. */
const MATERIAL: Record<EmbossVariant, string> = {
  emboss: "var(--muted)",
  deboss: "var(--muted)",
  plaster: "color-mix(in oklab, var(--muted) 60%, var(--card))",
  metal: "color-mix(in oklab, var(--muted-foreground) 42%, var(--card))",
};

const VARIANTS = [
  { value: "emboss", label: "Emboss" },
  { value: "deboss", label: "Deboss" },
  { value: "plaster", label: "Plaster" },
  { value: "metal", label: "Metal" },
];
const DEPTHS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "4", label: "4" },
];
const LIGHT = [
  { value: "fixed", label: "Fixed" },
  { value: "pointer", label: "Pointer" },
];

/** A member card for a community print workshop. Names and numbers are our own. */
export default function EmbossSurfaceExample() {
  const [variant, setVariant] = useState<EmbossVariant>("emboss");
  const [depth, setDepth] = useState("2");
  const [light, setLight] = useState("fixed");
  const d = Number(depth);
  const color = MATERIAL[variant];
  const tracks = light === "pointer";

  return (
    <div className="mx-auto grid w-full max-w-[460px] gap-6 px-4 py-10">
      <EmbossSurface
        as="section"
        aria-label="Member card"
        variant={variant}
        color={color}
        depth={d}
        interactive={tracks}
        className="grid aspect-[1.6] w-full content-between rounded-[22px] p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] font-medium uppercase tracking-[0.14em]">Harbour Lane Press</p>
            <p className="text-[12px]">Community print workshop</p>
          </div>
          <svg aria-hidden="true" viewBox="0 0 40 40" className="size-10 flex-none">
            <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M12 26 20 12l8 14Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M15 22h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <p className="text-[clamp(26px,8vw,36px)] font-semibold leading-none tracking-tight">Oda Renwick</p>
        <div className="flex items-end justify-between gap-4 text-[12px]">
          <span>Member since 2019</span>
          <span className="font-mono tabular-nums">No. 0417</span>
        </div>
      </EmbossSurface>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Material">
            <SegmentedControl aria-label="Material" size="sm" options={VARIANTS} value={variant} onValueChange={(v) => setVariant(v as EmbossVariant)} />
          </PanelRow>
          <PanelRow label="Depth">
            <SegmentedControl aria-label="Depth" size="sm" options={DEPTHS} value={depth} onValueChange={setDepth} />
          </PanelRow>
          <PanelRow label="Light">
            <SegmentedControl aria-label="Light" size="sm" options={LIGHT} value={light} onValueChange={setLight} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

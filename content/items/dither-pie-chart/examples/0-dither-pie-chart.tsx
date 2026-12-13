"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DitherPieChart, type DitherPiePalette } from "@/components/ui/some-uiux/dither-pie-chart/dither-pie-chart";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Dither Pie Chart";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const SETS = {
  installs: {
    label: "Kestrel Registry installs and pulls",
    eyebrow: "Install milestone",
    big: "48K+",
    sub: "registry installs & pulls",
    data: [
      { key: "cli", label: "CLI installs", value: 28140 },
      { key: "mcp", label: "MCP fetches", value: 11645 },
      { key: "tar", label: "Tarball pulls", value: 8735 },
    ],
  },
  tokens: {
    label: "Agent tokens by model",
    eyebrow: "Token share",
    big: "1.2M",
    sub: "agent tokens this week",
    data: [
      { key: "atlas", label: "Atlas 5", value: 612400 },
      { key: "nova", label: "Nova 5", value: 371900 },
      { key: "lumen", label: "Lumen 2 Flash", value: 228700 },
    ],
  },
};

const Mark = () => (
  <span aria-hidden="true" className="grid size-[18px] place-items-center rounded-[5px] bg-[oklch(0.62_0.19_42)] text-white">
    <svg viewBox="0 0 12 12" className="size-2.5" fill="currentColor">
      <path d="M6 0l1.3 4.7L12 6l-4.7 1.3L6 12 4.7 7.3 0 6l4.7-1.3z" />
    </svg>
  </span>
);

export default function Example() {
  const [set, setSet] = useState<keyof typeof SETS>("installs");
  const [variant, setVariant] = useState<"pie" | "donut">("pie");
  const [palette, setPalette] = useState<DitherPiePalette>("editorial");
  const [dial, setDial] = useState(true);
  const s = SETS[set];
  const link = palette === "cobalt" ? "text-[oklch(0.5_0.19_262)] dark:text-[oklch(0.72_0.14_262)]" : palette === "auto" ? "text-primary" : "text-[oklch(0.55_0.18_40)] dark:text-[oklch(0.72_0.15_45)]";
  return (
    <>
      <div className="mx-auto flex w-full max-w-[620px] flex-col gap-5">
        <SegmentedControl
          aria-label="Data"
          size="sm"
          className="self-start"
          value={set}
          onValueChange={(v) => setSet(v as keyof typeof SETS)}
          options={[
            { value: "installs", label: "Registry installs" },
            { value: "tokens", label: "Agent tokens" },
          ]}
        />
        <DitherPieChart
          data={s.data}
          variant={variant}
          palette={palette}
          dial={dial}
          label={s.label}
          header={
            <>
              <Mark />
              Kestrel Registry
            </>
          }
          eyebrow={s.eyebrow}
          headline={
            <>
              <p className="text-[52px] font-bold leading-none tracking-[-0.03em] text-foreground">{s.big}</p>
              <p className="mt-2.5 text-[17px] text-muted-foreground">{s.sub}</p>
            </>
          }
          totalLabel="total"
          footer={
            <a href="#registry" className={`rounded-sm font-medium underline-offset-4 hover:underline ${link}`}>
              kestrel.dev
            </a>
          }
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl aria-label="Variant" size="sm" value={variant} onValueChange={(v) => setVariant(v as "pie" | "donut")} options={[{ value: "pie", label: "Pie" }, { value: "donut", label: "Donut" }]} />
          </PanelRow>
          <PanelRow label="Palette">
            <SegmentedControl
              aria-label="Palette"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as DitherPiePalette)}
              options={[
                { value: "editorial", label: "Editorial" },
                { value: "cobalt", label: "Cobalt" },
                { value: "auto", label: "Auto" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={dial ? <Check /> : undefined} className={dial ? PRESSED : UNPRESSED} aria-pressed={dial} onClick={() => setDial(!dial)}>
            Dial
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

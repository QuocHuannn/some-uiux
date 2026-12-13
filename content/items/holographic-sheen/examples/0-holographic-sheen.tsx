"use client";

import { useEffect, useRef, useState } from "react";
import { HOLO_COLORS, HolographicSheen, type HolographicTrigger } from "@/components/ui/some-uiux/holographic-sheen/holographic-sheen";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Holographic Sheen";
export const flush = true;

const PALETTES = {
  theme: HOLO_COLORS,
  pastel: ["#7dd3fc", "#c4b5fd", "#f9a8d4", "#fde68a"],
  cool: ["chart-1", "#22d3ee", "chart-3"],
} as const;
const INTENSITY = { subtle: 0.6, default: 1, vivid: 1.4 } as const;
const PASS_ID = "EA-0428-MLND";

export default function HolographicSheenExample() {
  const [trigger, setTrigger] = useState<HolographicTrigger>("always");
  const [intensity, setIntensity] = useState<keyof typeof INTENSITY>("default");
  const [palette, setPalette] = useState<keyof typeof PALETTES>("theme");
  const [glare, setGlare] = useState(true);
  const [texture, setTexture] = useState(true);
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = () => {
    void navigator.clipboard?.writeText(PASS_ID).catch(() => {});
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <>
      <div className="grid place-items-center px-4 py-12 sm:py-16">
        <HolographicSheen
          trigger={trigger}
          intensity={INTENSITY[intensity]}
          colors={[...PALETTES[palette]]}
          glare={glare}
          texture={texture}
          className="flex aspect-[1.586] w-full max-w-[23rem] flex-col justify-between rounded-[20px] p-5 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_40px_-18px_rgb(0_0_0/0.35)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-[9px] border bg-background/70 text-foreground">
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                  <path d="M8 1.75 9.6 6.4 14.25 8 9.6 9.6 8 14.25 6.4 9.6 1.75 8 6.4 6.4Z" />
                </svg>
              </span>
              <div>
                <p className="text-[13px] font-semibold tracking-tight">Early access</p>
                <p className="text-[12px] text-muted-foreground">Agent Studio</p>
              </div>
            </div>
            <span className="rounded-full border bg-background/70 px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide">TEAM</span>
          </div>

          <div>
            <p className="text-[20px] leading-tight font-semibold tracking-[-0.01em] sm:text-[22px]">Mara Lind</p>
            <p className="mt-1 text-[13px] text-muted-foreground">12 seats · 40M tokens a month</p>
          </div>

          <div className="flex items-end justify-between gap-3">
            <dl className="flex gap-5 text-[12px]">
              <div>
                <dt className="text-muted-foreground">Issued</dt>
                <dd className="mt-0.5 font-mono tabular-nums">2026-11-04</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Pass</dt>
                <dd className="mt-0.5 font-mono tabular-nums">{PASS_ID}</dd>
              </div>
            </dl>
            <Button variant="secondary" size="xs" onClick={copy} className="bg-background/80">
              {copied ? "Copied" : "Copy ID"}
            </Button>
          </div>
          <span role="status" className="sr-only">
            {copied ? "Pass ID copied" : ""}
          </span>
        </HolographicSheen>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Trigger">
            <SegmentedControl
              aria-label="Trigger"
              size="sm"
              value={trigger}
              onValueChange={(v) => setTrigger(v as HolographicTrigger)}
              options={[
                { value: "always", label: "Always" },
                { value: "hover", label: "Hover" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Intensity">
            <SegmentedControl
              aria-label="Intensity"
              size="sm"
              value={intensity}
              onValueChange={(v) => setIntensity(v as keyof typeof INTENSITY)}
              options={[
                { value: "subtle", label: "Subtle" },
                { value: "default", label: "Default" },
                { value: "vivid", label: "Vivid" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Colours">
            <SegmentedControl
              aria-label="Colours"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as keyof typeof PALETTES)}
              options={[
                { value: "theme", label: "Theme" },
                { value: "pastel", label: "Pastel" },
                { value: "cool", label: "Cool" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={glare} className={glare ? PRESSED : UNPRESSED} onClick={() => setGlare((g) => !g)}>
            Glare
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={texture} className={texture ? PRESSED : UNPRESSED} onClick={() => setTexture((t) => !t)}>
            Texture
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

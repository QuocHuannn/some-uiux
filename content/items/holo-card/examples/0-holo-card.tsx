"use client";

import { useState } from "react";
import { HoloCard } from "@/components/ui/some-uiux/holo-card/holo-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Holo Card";
export const flush = true;

const LEAN = { gentle: 7, default: 12, steep: 20 } as const;
const FOIL = { soft: 0.5, full: 1 } as const;
const MEMBER_NO = "0418 2266 9031";
const STOCK = "oklch(0.24 0.045 262)";

/** Bar widths for the desk scanner strip, made from the member number so they never change between renders. */
const BARS = MEMBER_NO.replace(/\s/g, "")
  .split("")
  .flatMap((d, i) => [1 + (Number(d) % 3), 1 + ((Number(d) + i) % 2)]);
const BAR_AT = BARS.map((_, i) => BARS.slice(0, i).reduce((a, b) => a + b, 0));
const BARS_W = BARS.reduce((a, b) => a + b, 0);

function Contours() {
  return (
    <svg viewBox="0 0 250 200" aria-hidden="true" className="absolute inset-x-0 top-0 h-[64%] w-full" preserveAspectRatio="xMidYMid slice" fill="none">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path
          key={i}
          d={`M-10 ${150 - i * 17} C 40 ${120 - i * 20}, 70 ${170 - i * 14}, 125 ${118 - i * 18} S 210 ${70 - i * 6}, 262 ${96 - i * 15}`}
          stroke={`color-mix(in oklab, var(--chart-${(i % 5) + 1}) 70%, white)`}
          strokeOpacity={0.22 + i * 0.06}
          strokeWidth="1.2"
        />
      ))}
      <path d="M150 64l9-15 7 9 6-6 12 20" stroke="white" strokeOpacity="0.55" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function Front() {
  return (
    <div className="relative flex size-full flex-col justify-between p-5 text-white" style={{ background: `linear-gradient(170deg, color-mix(in oklab, var(--chart-2) 26%, ${STOCK}), ${STOCK} 55%)` }}>
      <Contours />
      <div className="relative flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[13px] font-semibold tracking-tight">
          <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
            <path d="M2.5 16.5 8 6l3.2 5 2.3-3 4 8.5Z" />
          </svg>
          Ledgeline
        </span>
        <span className="rounded-md bg-white/14 px-2 py-0.5 text-[11px] font-medium tracking-wide text-white/90 uppercase">Annual</span>
      </div>
      <div className="relative">
        <p className="text-[22px] leading-tight font-semibold tracking-[-0.01em]">Ines Okafor</p>
        <p className="mt-1 text-[13px] text-white/70">Route setter, north wall</p>
        <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-white/8 px-3 py-2.5 text-[11px]">
          <div>
            <dt className="text-white/60">Top grade</dt>
            <dd className="mt-0.5 text-[14px] font-semibold tabular-nums">7A</dd>
          </div>
          <div>
            <dt className="text-white/60">Visits</dt>
            <dd className="mt-0.5 text-[14px] font-semibold tabular-nums">184</dd>
          </div>
          <div>
            <dt className="text-white/60">Climbing</dt>
            <dd className="mt-0.5 text-[14px] font-semibold tabular-nums">4 yrs</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

function Back() {
  return (
    <div className="flex size-full flex-col p-5 text-white" style={{ background: `linear-gradient(10deg, color-mix(in oklab, var(--chart-4) 22%, ${STOCK}), ${STOCK} 60%)` }}>
      <p className="text-[11px] font-medium tracking-wide text-white/60 uppercase">Member number</p>
      <p className="mt-1 font-mono text-[17px] tracking-wider tabular-nums">{MEMBER_NO}</p>
      <div className="mt-5 rounded-xl bg-white p-3">
        <svg viewBox={`0 0 ${BARS_W} 30`} preserveAspectRatio="none" aria-hidden="true" className="h-14 w-full">
          {BARS.map((w, i) => (i % 2 === 0 ? <rect key={i} x={BAR_AT[i]} width={w} height="30" fill="black" /> : null))}
        </svg>
      </div>
      <p className="mt-3 text-[13px] text-white/75">Scan this side at the front desk.</p>
      <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-white/12 pt-3 text-[11px]">
        <div>
          <dt className="text-white/60">Valid until</dt>
          <dd className="mt-0.5 text-[13px] font-medium">30 Sep 2027</dd>
        </div>
        <div>
          <dt className="text-white/60">Guest passes</dt>
          <dd className="mt-0.5 text-[13px] font-medium">3 left</dd>
        </div>
      </dl>
    </div>
  );
}

export default function HoloCardExample() {
  const [lean, setLean] = useState<keyof typeof LEAN>("default");
  const [foil, setFoil] = useState<keyof typeof FOIL>("full");
  const [side, setSide] = useState<"front" | "back">("front");

  return (
    <>
      <div className="grid place-items-center px-4 py-12 sm:py-16">
        <HoloCard
          label="Ines Okafor, Ledgeline member card"
          front={<Front />}
          back={<Back />}
          flipped={side === "back"}
          onFlippedChange={(f) => setSide(f ? "back" : "front")}
          maxTilt={LEAN[lean]}
          intensity={FOIL[foil]}
          className="w-[min(100%,280px)] [--su-holo-card-r:20px]"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Side">
            <SegmentedControl
              aria-label="Side"
              size="sm"
              value={side}
              onValueChange={(v) => setSide(v as "front" | "back")}
              options={[
                { value: "front", label: "Front" },
                { value: "back", label: "Back" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Lean">
            <SegmentedControl
              aria-label="Lean"
              size="sm"
              value={lean}
              onValueChange={(v) => setLean(v as keyof typeof LEAN)}
              options={[
                { value: "gentle", label: "Gentle" },
                { value: "default", label: "Default" },
                { value: "steep", label: "Steep" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Foil">
            <SegmentedControl
              aria-label="Foil"
              size="sm"
              value={foil}
              onValueChange={(v) => setFoil(v as keyof typeof FOIL)}
              options={[
                { value: "soft", label: "Soft" },
                { value: "full", label: "Full" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

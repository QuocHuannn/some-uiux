"use client";

import { useId, useState } from "react";
import { CaptureFlash } from "@/components/ui/some-uiux/capture-flash/capture-flash";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Capture Flash";
export const flush = true;

/** A poster for a night ferry: dusk sky, a low moon, layered islands and a lit boat on the water. Our own drawing. */
function FerryPoster() {
  // Drawn twice (the page and the thumbnail), so the gradient id is per copy.
  const sky = useId();
  return (
    <div className="absolute inset-0 bg-[#1d2a4a] text-[#fbe7c6]">
      <svg viewBox="0 0 360 520" aria-hidden="true" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1d2a4a" />
            <stop offset="0.55" stopColor="#6b4a7a" />
            <stop offset="0.8" stopColor="#e58d6a" />
          </linearGradient>
        </defs>
        <rect width="360" height="520" fill={`url(#${sky})`} />
        <circle cx="96" cy="232" r="34" fill="#fbe7c6" opacity="0.92" />
        <path d="M0 300c40-26 70-30 104-18s60 4 92-14 70-22 104 0 46 20 60 18V520H0Z" fill="#3c2f57" />
        <path d="M0 330c50-12 90-10 130 2s84 10 120-6 80-12 110 6V520H0Z" fill="#2a2446" />
        <rect y="350" width="360" height="170" fill="#16203a" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={40 + i * 34} y={372 + (i % 3) * 22} width={18 + (i % 4) * 6} height="2" rx="1" fill="#fbe7c6" opacity={0.18 + (i % 3) * 0.08} />
        ))}
        <g transform="translate(206 336)">
          <path d="M0 14h86l-10 12H8Z" fill="#f2efe6" />
          <rect x="18" y="2" width="44" height="12" rx="2" fill="#f2efe6" />
          <rect x="34" y="-10" width="8" height="12" fill="#d9573f" />
          {[24, 34, 44, 54].map((x) => (
            <rect key={x} x={x} y="6" width="5" height="4" rx="1" fill="#ffd27a" />
          ))}
        </g>
        <path d="M206 364h86" stroke="#ffd27a" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="6 8" />
      </svg>
      <div className="absolute inset-x-5 top-8 text-center">
        <p className="text-[11px] font-semibold tracking-[0.32em] uppercase opacity-80">Last sailing 23:40</p>
        <p className="mt-1 text-[52px] leading-none font-black tracking-[-0.05em]">Night Ferry</p>
        <p className="mt-2 text-[13px] opacity-80">Harbour Quay → Saltmarsh Point</p>
      </div>
    </div>
  );
}

export default function CaptureFlashExample() {
  const [corner, setCorner] = useState<"start" | "end">("start");
  const [flash, setFlash] = useState(true);
  const [count, setCount] = useState(0);
  return (
    <>
      <div className="flex flex-col items-center gap-3 px-4 py-8">
        <CaptureFlash corner={corner} flash={flash} onCapture={() => setCount((n) => n + 1)} className="aspect-[9/13] w-full max-w-[340px] shadow-lg">
          <FerryPoster />
        </CaptureFlash>
        <p className="text-xs text-muted-foreground tabular-nums" aria-hidden="true">
          {count === 0 ? "No shots yet" : `${count} ${count === 1 ? "shot" : "shots"} taken`}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Corner">
            <SegmentedControl aria-label="Corner" size="sm" value={corner} onValueChange={(v) => setCorner(v as "start" | "end")} options={[{ value: "start", label: "Start" }, { value: "end", label: "End" }]} />
          </PanelRow>
          <PanelRow label="Flash">
            <Switch checked={flash} onCheckedChange={setFlash} label="White flash" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

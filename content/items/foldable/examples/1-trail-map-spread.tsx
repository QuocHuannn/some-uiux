"use client";

import { useId, useState, type ReactNode } from "react";
import { Foldable } from "@/components/ui/some-uiux/foldable/foldable";

export const title = "Trail map spread";
export const flush = true;

/* One drawing across both inside pages: each page shows its half of a double-width map. */
function Map() {
  const id = useId();
  return (
    <svg viewBox="0 0 400 280" className="size-full" aria-hidden>
      <defs>
        <pattern id={`${id}-sea`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 6 q2.5 -3 5 0 t5 0" fill="none" stroke="oklch(0.7 0.05 230)" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect width="400" height="280" fill="oklch(0.93 0.03 230)" />
      <rect width="400" height="280" fill={`url(#${id}-sea)`} />
      <path d="M0 60 C 60 40 90 90 150 70 S 240 30 290 60 S 360 110 400 90 V280 H0Z" fill="oklch(0.92 0.04 110)" stroke="oklch(0.6 0.05 110)" strokeWidth="1.2" />
      <path d="M40 200 C 80 170 120 190 150 160 S 220 120 260 150 S 330 200 370 170" fill="none" stroke="oklch(0.55 0.15 30)" strokeWidth="2.4" strokeDasharray="6 5" strokeLinecap="round" />
      {[
        [40, 200, "Harbour"],
        [150, 160, "Gull Point"],
        [260, 150, "Old Signal Station"],
        [370, 170, "Sandy Cove"],
      ].map(([x, y, name], i, all) => (
        <g key={name as string}>
          <circle cx={x as number} cy={y as number} r="5" fill="oklch(0.98 0.01 95)" stroke="oklch(0.4 0.1 30)" strokeWidth="2" />
          <text x={i === 0 ? (x as number) - 14 : i === all.length - 1 ? (x as number) + 14 : (x as number)} y={(y as number) + 20} textAnchor={i === 0 ? "start" : i === all.length - 1 ? "end" : "middle"} fontSize="11" fontWeight="600" fill="oklch(0.3 0.04 60)">
            {name}
          </text>
        </g>
      ))}
      <text x="200" y="40" textAnchor="middle" fontSize="10" letterSpacing="2" fill="oklch(0.45 0.05 230)">
        THE NARROWS
      </text>
    </svg>
  );
}

const Half = ({ side, children }: { side: "left" | "right"; children: ReactNode }) => (
  <div className={`absolute inset-y-0 w-[200%] ${side === "left" ? "left-0" : "right-0"}`}>{children}</div>
);

export default function TrailMapSpreadExample() {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid place-items-center gap-2 px-4 py-10 sm:py-12">
      <Foldable
        label="Coast path map, section 3"
        open={open}
        onOpenChange={setOpen}
        cover={
          <div className="flex size-full flex-col justify-between bg-[oklch(0.45_0.08_230)] p-5 text-[oklch(0.97_0.02_230)]">
            <p className="text-[10.5px] font-semibold tracking-[0.2em] uppercase opacity-80">Coast path</p>
            <div>
              <p className="text-[40px] leading-none font-semibold tabular-nums">3</p>
              <p className="mt-2 text-[15px] font-medium">Harbour to Sandy Cove</p>
              <p className="mt-1 text-[12px] opacity-80">11 km · about 4 hours</p>
            </div>
          </div>
        }
        insideLeft={
          <Half side="left">
            <Map />
          </Half>
        }
        insideRight={
          <Half side="right">
            <Map />
          </Half>
        }
      />
      <p aria-live="polite" className="text-[13px] text-muted-foreground">
        {open ? "Map open. Keep to the dashed line on the cliff path." : "Drag the card to the left or press Open."}
      </p>
    </div>
  );
}

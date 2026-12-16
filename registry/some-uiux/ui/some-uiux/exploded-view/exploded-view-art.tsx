"use client";
/** Sample art for the Exploded View: a courier-tracking phone screen split into four layers drawn at 300 × 600 with theme tokens. */

import type { ReactNode } from "react";

export const SAMPLE_SIZE: [number, number] = [300, 600];

/** Street grid, park and canal of the map layer, in design px. */
const STREETS = ["M-10 128 L310 92", "M-10 232 L310 214", "M-10 352 L310 330", "M-10 470 L310 452", "M58 60 L82 620", "M156 60 L176 620", "M246 60 L262 620", "M-10 300 L120 250 L310 268"];
const ROUTE = "M74 430 L80 352 L168 338 L172 232 L250 222";

function Device({ children }: { children?: ReactNode }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[38px] border border-border bg-card shadow-[0_1px_2px_color-mix(in_srgb,var(--foreground)_8%,transparent)]">
      {children}
    </div>
  );
}

/** Layer 1: the device and the map under everything. */
export function MapArt() {
  return (
    <Device>
      <svg viewBox="0 0 300 600" className="absolute inset-0 size-full" aria-hidden="true">
        <rect width="300" height="600" fill="color-mix(in srgb, var(--foreground) 3.5%, var(--card))" />
        <path d="M188 60 C200 160 214 250 300 286 L300 360 C196 330 176 230 160 60 Z" fill="color-mix(in srgb, var(--chart-3, oklch(0.66 0.14 160)) 16%, transparent)" />
        <path d="M-10 520 C80 500 150 560 310 520 L310 548 C150 588 80 528 -10 548 Z" fill="color-mix(in srgb, oklch(0.7 0.12 230) 22%, transparent)" />
        {STREETS.map((d) => (
          <path key={d} d={d} stroke="var(--card)" strokeWidth="9" fill="none" strokeLinecap="round" />
        ))}
        {STREETS.map((d) => (
          <path key={`e${d}`} d={d} stroke="color-mix(in srgb, var(--foreground) 9%, transparent)" strokeWidth="1" fill="none" />
        ))}
      </svg>
      <div className="absolute inset-x-0 top-0 flex h-11 items-center justify-between px-7 text-[12px] font-semibold tabular-nums text-foreground">
        <span>08:12</span>
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="h-2 w-3 rounded-[2px] bg-foreground/80" />
          <span className="h-2.5 w-5 rounded-[3px] border border-foreground/70" />
        </span>
      </div>
    </Device>
  );
}

/** Layer 2: the route, the two stops and the courier. */
export function RouteArt() {
  return (
    <svg viewBox="0 0 300 600" className="absolute inset-0 size-full" aria-hidden="true">
      <path d={ROUTE} stroke="var(--chart-1)" strokeOpacity="0.22" strokeWidth="12" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <path d={ROUTE} stroke="var(--chart-1)" strokeWidth="4" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="74" cy="430" r="8" fill="var(--card)" stroke="var(--chart-1)" strokeWidth="3" />
      <g transform="translate(250 222)">
        <path d="M0 0 C-10 -12 -12 -18 -12 -24 A12 12 0 0 1 12 -24 C12 -18 10 -12 0 0 Z" fill="var(--foreground)" />
        <circle cy="-24" r="4.5" fill="var(--card)" />
      </g>
      <circle cx="170" cy="300" r="15" fill="var(--chart-1)" fillOpacity="0.18" />
      <circle cx="170" cy="300" r="7" fill="var(--chart-1)" stroke="var(--card)" strokeWidth="2.5" />
    </svg>
  );
}

/** Layer 3: the bottom sheet with the arrival time and the courier. */
export function SheetArt() {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[236px] rounded-t-[26px] rounded-b-[38px] border-t border-border bg-card px-5 pt-2.5 text-foreground">
      <div className="mx-auto h-1 w-9 rounded-full bg-[color-mix(in_srgb,var(--foreground)_16%,transparent)]" />
      <p className="mt-3 text-[11px] font-medium text-muted-foreground">Order #2087 · 3 items</p>
      <p className="mt-0.5 text-[22px] font-semibold tracking-tight">At your door 08:26</p>
      <div className="mt-3 grid grid-cols-3 gap-1">
        {[1, 1, 0].map((on, i) => (
          <span key={i} className={on ? "h-1 rounded-full bg-primary" : "h-1 rounded-full bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)]"} />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10.5px] text-muted-foreground">
        <span>Packed</span>
        <span>Riding</span>
        <span>Handed over</span>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-[color-mix(in_srgb,var(--chart-4)_30%,var(--card))] text-[13px] font-semibold">IO</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-medium">Ines Okafor</span>
          <span className="block truncate text-[11.5px] text-muted-foreground">Cargo bike, 1.4 km out</span>
        </span>
        <span className="grid size-9 place-items-center rounded-full border border-border">
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3 3.5h10v7H7l-3 2.5v-2.5H3z" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </div>
  );
}

/** Layer 4: the notice that slides over the map. */
export function NoticeArt() {
  return (
    <div className="absolute inset-x-4 top-14 flex items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 text-foreground shadow-[0_10px_28px_-10px_color-mix(in_srgb,var(--foreground)_32%,transparent)]">
      <span className="grid size-8 flex-none place-items-center rounded-full bg-primary text-primary-foreground">
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="4" cy="11" r="2.5" />
          <circle cx="12" cy="11" r="2.5" />
          <path d="M4 11l3-6h3l2 6M7 5h-1.5" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[12.5px] font-semibold">Ines has your order</span>
        <span className="block truncate text-[11px] text-muted-foreground">Collected from Fern Street Bakery</span>
      </span>
    </div>
  );
}

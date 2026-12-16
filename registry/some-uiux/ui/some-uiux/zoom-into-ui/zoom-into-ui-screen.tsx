"use client";

import { useId } from "react";
import { cn } from "@/lib/some-uiux/utils";

/** Design size of the sample screen, in px. The camera scales it to fit, so it never reflows. */
export const SCREEN_SIZE: [number, number] = [960, 600];

const NAV = ["Fleet", "Arrays", "Crews", "Forecast", "Reports"];
const KPIS: [string, string, string][] = [
  ["Output now", "41.8 MW", "+2.1 vs 9:00"],
  ["Sites online", "38 / 40", "2 in maintenance"],
  ["Yield vs forecast", "97%", "−3 pt at Vale Farm"],
];
// Hourly output, 6:00 to 18:00, in MW. The dip at 11:00 is the story.
const CURVE = [2, 7, 15, 24, 33, 30, 41, 43, 40, 33, 23, 12, 4];
const WORK: [string, string, string][] = [
  ["Inverter firmware, Moss Lane", "Remote", "Done"],
  ["Vegetation, Hollin Ridge", "Crew 1", "Wed"],
  ["Soiling check, Brookend", "Crew 4", "Fri"],
];
const ROWS = "ABCDEF";
const COLS = 10;
const SLOW = { row: 2, col: 3 };

/**
 * A small solar fleet console drawn in kit tokens: sidebar, three KPIs, the day's output curve with a dip, one array's
 * panels with a slow one, and open work with a booked fix. Zones the camera can frame carry data-zone.
 */
export function SampleScreen({ level }: { level: string }) {
  const gid = useId();
  const w = 400;
  const h = 128;
  const pts = CURVE.map((v, i) => [(i / (CURVE.length - 1)) * w, h - (v / 46) * h] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const deep = level === "panel" || level === "ticket";
  return (
    <div className="relative flex size-full overflow-hidden rounded-xl border bg-background text-[12px] text-foreground shadow-xl">
      <aside className="flex w-[168px] flex-none flex-col gap-1 border-r bg-muted/40 p-3">
        <div className="mb-3 flex items-center gap-2 px-1.5 pt-1 text-[13px] font-semibold">
          <span className="grid size-5 place-items-center rounded-md bg-primary text-primary-foreground">
            <svg viewBox="0 0 16 16" className="size-3" fill="currentColor">
              <circle cx="8" cy="8" r="3.2" />
            </svg>
          </span>
          Sollen
        </div>
        {NAV.map((n, i) => (
          <span key={n} className={cn("rounded-md px-2 py-1.5", i === 0 ? "bg-background font-medium shadow-xs" : "text-muted-foreground")}>
            {n}
          </span>
        ))}
        <span className="mt-auto flex items-center gap-2 px-1.5 text-muted-foreground">
          <span className="grid size-5 place-items-center rounded-full bg-muted text-[9px] font-semibold text-foreground">RK</span>
          Rhea Kim
        </span>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[15px] font-semibold">Fleet</p>
            <p className="text-[11px] text-muted-foreground">Tuesday, 40 sites</p>
          </div>
          <div className="flex gap-1 rounded-lg border p-0.5 text-[11px]">
            <span className="rounded-md bg-muted px-2 py-0.5 font-medium">Today</span>
            <span className="px-2 py-0.5 text-muted-foreground">Week</span>
            <span className="px-2 py-0.5 text-muted-foreground">Season</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {KPIS.map(([k, v, d]) => (
            <div key={k} className="rounded-lg border p-3">
              <p className="text-[11px] text-muted-foreground">{k}</p>
              <p className="mt-1 text-[18px] font-semibold tabular-nums">{v}</p>
              <p className="text-[10.5px] text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>

        <div className="grid flex-1 grid-cols-[1fr_300px] gap-3">
          <div data-zone="curve" className="flex flex-col rounded-lg border p-3">
            <div className="flex items-baseline justify-between">
              <p className="font-medium">Output today</p>
              <p className="text-[11px] text-muted-foreground">MW, all sites</p>
            </div>
            <svg viewBox={`0 0 ${w} ${h + 18}`} className="mt-2 w-full flex-1" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id={`${gid}-fill`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="var(--chart-1)" stopOpacity="0.28" />
                  <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75].map((f) => (
                <line key={f} x1="0" x2={w} y1={h * f} y2={h * f} stroke="var(--border)" strokeDasharray="3 4" />
              ))}
              <path d={`${line} L${w} ${h} L0 ${h} Z`} fill={`url(#${gid}-fill)`} />
              <path d={line} fill="none" stroke="var(--chart-1)" strokeWidth="2" strokeLinejoin="round" />
              <circle cx={pts[5][0]} cy={pts[5][1]} r="4.5" fill="var(--background)" stroke="var(--chart-4)" strokeWidth="2" />
              {["6:00", "9:00", "12:00", "15:00", "18:00"].map((t, i) => (
                <text key={t} x={(i / 4) * w} y={h + 15} fontSize="10" fill="var(--muted-foreground)" textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"}>
                  {t}
                </text>
              ))}
            </svg>
          </div>

          <div data-zone="array" className="relative rounded-lg border p-3">
            <div className="flex items-baseline justify-between">
              <p className="font-medium">Vale Farm, array B</p>
              <p className="text-[11px] text-muted-foreground">60 panels</p>
            </div>
            <div className="mt-2.5 grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
              {Array.from({ length: ROWS.length * COLS }, (_, i) => {
                const slow = Math.floor(i / COLS) === SLOW.row && i % COLS === SLOW.col;
                return (
                  <span
                    key={i}
                    className={cn(
                      "h-[18px] rounded-[3px] transition-opacity duration-(--su-dur-slow)",
                      slow ? "bg-[color-mix(in_oklab,var(--chart-4)_75%,transparent)]" : "bg-[color-mix(in_oklab,var(--chart-1)_30%,transparent)]",
                      deep && !slow && "opacity-40",
                    )}
                  />
                );
              })}
            </div>
            <div data-zone="panel" className="absolute top-[78px] left-[60px] w-[214px] pt-[2px]">
              <div className="ml-[28px] h-[8px] w-px bg-[var(--chart-4)]" />
              <div className="rounded-md border bg-popover px-2.5 py-2 text-popover-foreground shadow-md">
                <p className="font-medium">
                  Row {ROWS[SLOW.row]}, panel {SLOW.row * COLS + SLOW.col + 1}
                </p>
                <p className="text-[11px] text-muted-foreground">61% of its neighbours since 10:40</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Likely: optimiser fault</p>
              </div>
            </div>
            <div className="absolute inset-x-3 bottom-3 flex justify-between text-[10.5px] text-muted-foreground">
              <span>Healthy 59</span>
              <span>Slow 1</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[1fr_300px] gap-3">
          <div className="rounded-lg border p-3">
            <p className="mb-1.5 font-medium">Open work</p>
            {WORK.map(([t, who, when]) => (
              <div key={t} className="flex items-center justify-between border-t py-1.5 first:border-t-0">
                <span className="truncate">{t}</span>
                <span className="flex gap-3 text-muted-foreground">
                  <span>{who}</span>
                  <span className="w-8 text-right">{when}</span>
                </span>
              </div>
            ))}
          </div>
          <div data-zone="ticket" className="rounded-lg border bg-muted/40 p-3">
            <div className="flex items-center justify-between">
              <p className="font-medium">Replace optimiser C{SLOW.row * COLS + SLOW.col + 1}</p>
              <span className="rounded-full bg-[color-mix(in_oklab,var(--chart-3)_22%,transparent)] px-2 py-0.5 text-[10.5px] font-medium">Booked</span>
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">Crew 3, Thursday 08:00 to 09:30</p>
            <div className="mt-2 flex items-center gap-1.5">
              {["AO", "JL"].map((p) => (
                <span key={p} className="grid size-5 place-items-center rounded-full border bg-background text-[9px] font-semibold">
                  {p}
                </span>
              ))}
              <span className="ml-1 text-[11px] text-muted-foreground">Part loaded in van 2</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

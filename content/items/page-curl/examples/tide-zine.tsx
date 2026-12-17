// Pages of the demo zine: drawn with kit tokens, no photos.
import type { ReactNode } from "react";

const Folio = ({ n }: { n: number }) => <span className="absolute right-3 bottom-2.5 text-[10px] text-muted-foreground tabular-nums">{n}</span>;

function Text({ n, kicker, title, children }: { n: number; kicker: string; title: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col gap-2 p-[9%] text-[clamp(9px,2.6cqw,13px)] leading-snug">
      <span className="text-[0.85em] tracking-wide text-muted-foreground uppercase">{kicker}</span>
      <h3 className="text-[1.45em] leading-tight font-semibold tracking-tight text-balance">{title}</h3>
      <div className="flex flex-col gap-1.5 text-muted-foreground">{children}</div>
      <Folio n={n} />
    </div>
  );
}

export const TIDE_PAGES: ReactNode[] = [
  // 1: cover
  <div key="cover" className="relative flex h-full flex-col justify-end overflow-hidden bg-primary p-[9%] text-primary-foreground [container-type:inline-size]">
    <svg viewBox="0 0 100 140" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M0 ${40 + i * 14} C 20 ${32 + i * 14}, 35 ${50 + i * 14}, 55 ${42 + i * 14} S 85 ${34 + i * 14}, 100 ${44 + i * 14} V140 H0Z`} className="fill-primary-foreground" opacity={0.06 + i * 0.05} />
      ))}
      <circle cx="74" cy="24" r="9" className="fill-primary-foreground" opacity="0.85" />
    </svg>
    <span className="relative text-[clamp(9px,3.4cqw,13px)] opacity-80">Field guide · Spring</span>
    <span className="relative text-[clamp(16px,9cqw,30px)] leading-[1.05] font-semibold tracking-tight">Low Tide Walks</span>
  </div>,
  // 2
  <div key="p2" className="h-full [container-type:inline-size]">
    <Text n={2} kicker="Before you go" title="Read the water first">
      <p>Every walk here starts two hours before low water and turns back an hour after it.</p>
      <ul className="flex flex-col gap-1">
        {["Tide times for the day", "Boots that grip wet rock", "A bag for what you find"].map((t) => (
          <li key={t} className="flex items-center gap-1.5">
            <span className="size-1.5 shrink-0 rounded-full bg-chart-3" />
            {t}
          </li>
        ))}
      </ul>
    </Text>
  </div>,
  // 3: map
  <div key="p3" className="relative flex h-full flex-col p-[9%] [container-type:inline-size]">
    <span className="text-[clamp(9px,2.6cqw,12px)] tracking-wide text-muted-foreground uppercase">The route</span>
    <svg viewBox="0 0 100 120" className="mt-2 min-h-0 w-full flex-1" aria-hidden>
      <path d="M0 18 C 30 30, 22 60, 48 70 S 80 100, 100 104 V120 H0Z" className="fill-chart-1/15" />
      <path d="M0 18 C 30 30, 22 60, 48 70 S 80 100, 100 104" className="stroke-chart-1" strokeWidth="1.2" fill="none" />
      <path d="M16 12 C 30 22, 36 40, 56 50 S 78 70, 86 84" className="stroke-foreground" strokeWidth="1.4" strokeDasharray="2.5 2.5" fill="none" />
      {[
        [16, 12, "1"],
        [56, 50, "2"],
        [86, 84, "3"],
      ].map(([x, y, t]) => (
        <g key={t as string}>
          <circle cx={x as number} cy={y as number} r="5" className="fill-background stroke-foreground" strokeWidth="1.2" />
          <text x={x as number} y={(y as number) + 2.2} textAnchor="middle" className="fill-foreground text-[6px] font-semibold">
            {t}
          </text>
        </g>
      ))}
    </svg>
    <p className="mt-1 text-[clamp(9px,2.4cqw,12px)] text-muted-foreground">Car park, the long reef, the sea cave. About 3 km there and back.</p>
    <Folio n={3} />
  </div>,
  // 4: tide chart
  <div key="p4" className="relative h-full p-[9%] [container-type:inline-size]">
    <span className="text-[clamp(9px,2.6cqw,12px)] tracking-wide text-muted-foreground uppercase">Saturday</span>
    <p className="mt-1 text-[clamp(11px,4cqw,16px)] font-semibold">Low water at 10:40</p>
    <div className="mt-3 flex h-[45%] items-end gap-[6%]">
      {[82, 58, 34, 14, 30, 61].map((v, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1">
          <div className={i === 3 ? "w-full rounded-t-sm bg-chart-3" : "w-full rounded-t-sm bg-muted-foreground/25"} style={{ height: `${v}%` }} />
          <span className="text-[clamp(7px,2cqw,10px)] text-muted-foreground tabular-nums">{7 + i}h</span>
        </div>
      ))}
    </div>
    <p className="mt-3 text-[clamp(9px,2.4cqw,12px)] text-muted-foreground">Height of water above the reef, metres scaled.</p>
    <Folio n={4} />
  </div>,
  // 5
  <div key="p5" className="h-full [container-type:inline-size]">
    <Text n={5} kicker="In the pools" title="Three to look for">
      {[
        ["bg-chart-5", "Shore crab", "under loose stones"],
        ["bg-chart-4", "Beadlet anemone", "closed like a jelly sweet"],
        ["bg-chart-1", "Blue-rayed limpet", "on the kelp stems"],
      ].map(([c, name, where]) => (
        <div key={name} className="flex items-start gap-2">
          <span className={`mt-0.5 size-3 shrink-0 rounded-full ${c}`} />
          <span>
            <span className="font-medium text-foreground">{name}</span>, {where}
          </span>
        </div>
      ))}
    </Text>
  </div>,
  // 6: pull quote
  <div key="p6" className="relative flex h-full flex-col justify-center gap-2 p-[11%] [container-type:inline-size]">
    <p className="text-[clamp(13px,6cqw,22px)] leading-tight font-medium tracking-tight text-balance">Go out with the ebb, come home before the flood.</p>
    <span className="text-[clamp(9px,2.4cqw,12px)] text-muted-foreground">Harbour master&apos;s rule</span>
    <Folio n={6} />
  </div>,
  // 7
  <div key="p7" className="h-full [container-type:inline-size]">
    <Text n={7} kicker="Notes" title="If the fog comes in">
      <p>Stop, face the cliffs and walk back along your own footprints. The reef floods from the seaward side first.</p>
      <p className="text-[0.9em]">Printed for the Saltmarsh Walking Club.</p>
    </Text>
  </div>,
];

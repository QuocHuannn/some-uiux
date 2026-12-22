"use client";
/** @registry part-of="template-property-listings" */

/**
 * FloorPlan: one storey drawn from its rooms, doors and windows in metres, with the furniture that proves a room works.
 * Pointing at a room in the drawing or in the list lights both; the list carries the names and sizes for everyone.
 */
import { useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { Floor, Opening, Room, Side } from "./property-listings-data";

type Box = [x: number, y: number, w: number, h: number];

/** A box `along` the wall and `deep` into the room, standing against `side`, shifted along it by `shift` (-1 to 1). */
function stand(room: Room, side: Side, along: number, deep: number, shift = 0): Box {
  const [x, y, w, d] = room.at;
  const gap = 0.12;
  const flat = side === "n" || side === "s";
  const run = flat ? w : d;
  const a = Math.min(along, run - gap * 2);
  const off = (run - a) / 2 + shift * ((run - a) / 2 - gap);
  if (flat) return [x + off, side === "n" ? y + gap : y + d - gap - deep, a, deep];
  return [side === "w" ? x + gap : x + w - gap - deep, y + off, deep, a];
}
const Rect = ({ b, r = 0.06 }: { b: Box; r?: number }) => <rect x={b[0]} y={b[1]} width={b[2]} height={b[3]} rx={r} />;

function Furniture({ room }: { room: Room }) {
  const side = room.against ?? "n";
  const [x, y, w, d] = room.at;
  const flat = side === "n" || side === "s";
  if (room.kind === "bedroom" || room.kind === "studio") {
    const wide = Math.min(w, d) > 2.7 ? 1.6 : 0.95;
    const bed = stand(room, side, wide, 2.02, room.kind === "studio" ? 0.7 : 0);
    const pillow = 0.42;
    const p: Box = flat ? [bed[0] + 0.08, side === "n" ? bed[1] + 0.08 : bed[1] + bed[3] - pillow - 0.08, bed[2] - 0.16, pillow] : [side === "w" ? bed[0] + 0.08 : bed[0] + bed[2] - pillow - 0.08, bed[1] + 0.08, pillow, bed[3] - 0.16];
    return (
      <>
        <Rect b={bed} />
        <Rect b={p} r={0.12} />
        {room.kind === "studio" && <Rect b={[x + w * 0.62, y + d * 0.42, 1.1, 0.75]} />}
      </>
    );
  }
  if (room.kind === "living") {
    const sofa = stand(room, side, 2.1, 0.85);
    const back: Box = flat ? [sofa[0], side === "n" ? sofa[1] : sofa[1] + sofa[3] - 0.22, sofa[2], 0.22] : [side === "w" ? sofa[0] : sofa[0] + sofa[2] - 0.22, sofa[1], 0.22, sofa[3]];
    const tx = x + w * (side === "e" ? 0.22 : 0.78);
    return (
      <>
        <Rect b={sofa} r={0.14} />
        <Rect b={back} r={0.1} />
        <Rect b={flat ? [sofa[0] + 0.55, side === "n" ? sofa[1] + 1.2 : sofa[1] - 0.8, 1, 0.5] : [side === "w" ? sofa[0] + 1.2 : sofa[0] - 0.85, sofa[1] + 0.55, 0.5, 1]} />
        {w > 4.4 && <circle cx={tx} cy={y + d * 0.42} r="0.55" />}
        {w > 4.4 && [0, 90, 180, 270].map((t) => <rect key={t} x={tx - 0.2} y={y + d * 0.42 - 1} width="0.4" height="0.36" rx="0.08" transform={`rotate(${t + 45} ${tx} ${y + d * 0.42})`} />)}
      </>
    );
  }
  if (room.kind === "kitchen") {
    const c = stand(room, side, 99, 0.62);
    const hob = flat ? [c[0] + c[2] * 0.68, c[1] + 0.31] : [c[0] + 0.31, c[1] + c[3] * 0.68];
    const sink: Box = flat ? [c[0] + c[2] * 0.2, c[1] + 0.12, 0.55, 0.38] : [c[0] + 0.12, c[1] + c[3] * 0.2, 0.38, 0.55];
    return (
      <>
        <Rect b={c} r={0} />
        <Rect b={sink} />
        <circle cx={hob[0]! - (flat ? 0.16 : 0)} cy={hob[1]! - (flat ? 0 : 0.16)} r="0.11" />
        <circle cx={hob[0]! + (flat ? 0.16 : 0)} cy={hob[1]! + (flat ? 0 : 0.16)} r="0.11" />
        {w * d > 11 && <Rect b={[x + (side === "w" ? w * 0.52 : w * 0.18), y + d * 0.4, 0.8, 1.3]} />}
      </>
    );
  }
  if (room.kind === "bath") {
    const across: Side = side === "e" ? "w" : side === "w" ? "e" : side === "n" ? "s" : "n";
    const tub = stand(room, side, 1.6, 0.7, 0);
    const basin = stand(room, across, 0.5, 0.4, flat ? 0.6 : 0.8);
    return (
      <>
        <Rect b={tub} />
        <rect x={tub[0] + 0.08} y={tub[1] + 0.08} width={tub[2] - 0.16} height={tub[3] - 0.16} rx="0.22" />
        <Rect b={basin} r={0.14} />
      </>
    );
  }
  if (room.kind === "study") {
    const t: Box = w * d > 12 ? [x + w / 2 - 0.5, y + d / 2 - 1, 1, 2] : [x + w - 1.6, y + 0.12, 1.4, 0.65];
    return <Rect b={t} />;
  }
  return null;
}

function Doors({ list, bounds }: { list: Opening[]; bounds: [number, number] }) {
  return list.map((o) => {
    const [x, y] = o.at;
    const outer = o.run === "h" ? Math.abs(y - bounds[1]) < 0.02 || y < 0.02 : Math.abs(x - bounds[0]) < 0.02 || x < 0.02;
    const t = outer ? 0.32 : 0.09;
    const gap = o.run === "h" ? <rect x={x} y={y - t} width={o.w} height={t * 2} fill="var(--plan-floor)" stroke="none" /> : <rect x={x - t} y={y} width={t * 2} height={o.w} fill="var(--plan-floor)" stroke="none" />;
    const s = o.swing;
    return (
      <g key={`${o.run}${x}-${y}`}>
        {gap}
        {s && o.run === "h" && <path d={`M${x + 0.02} ${y}V${y + s * o.w}A${o.w} ${o.w} 0 0 ${s > 0 ? 0 : 1} ${x + o.w} ${y}`} />}
        {s && o.run === "v" && <path d={`M${x} ${y + 0.02}H${x + s * o.w}A${o.w} ${o.w} 0 0 ${s > 0 ? 1 : 0} ${x} ${y + o.w}`} />}
      </g>
    );
  });
}

function Windows({ list }: { list: Opening[] }) {
  return list.map((o) => {
    const [x, y] = o.at;
    // The outer wall sits outside the room line, so the glass does too.
    const out = o.run === "h" ? (y < 0.02 ? -0.13 : 0.13) : x < 0.02 ? -0.13 : 0.13;
    return o.run === "h" ? (
      <g key={`w${x}-${y}`}>
        <rect x={x} y={y + out - 0.17} width={o.w} height="0.34" fill="var(--plan-floor)" />
        <path d={`M${x} ${y + out - 0.13}h${o.w}m0 .26h${-o.w}M${x} ${y + out}h${o.w}`} />
      </g>
    ) : (
      <g key={`w${x}-${y}`}>
        <rect x={x + out - 0.17} y={y} width="0.34" height={o.w} fill="var(--plan-floor)" />
        <path d={`M${x + out - 0.13} ${y}v${o.w}m.26 0v${-o.w}M${x + out} ${y}v${o.w}`} />
      </g>
    );
  });
}

const m2 = (r: Room) => `${(r.at[2] * r.at[3]).toFixed(1)} m²`;

export function FloorPlan({ floors, label }: { floors: Floor[]; label: string }) {
  const [level, setLevel] = useState("0");
  const [lit, setLit] = useState<number | null>(null);
  const floor = floors[Number(level)] ?? floors[0]!;
  const inside = floor.rooms.filter((r) => r.kind !== "outside");
  // Every storey of a home is framed alike, so switching between them does not make the walls jump.
  const all = floors.flatMap((f) => f.rooms);
  const left = Math.min(...all.map((r) => r.at[0])) - 0.5;
  const top = Math.min(...all.map((r) => r.at[1])) - 0.5;
  const right = Math.max(...all.map((r) => r.at[0] + r.at[2])) + 0.5;
  const bottom = Math.max(...all.map((r) => r.at[1] + r.at[3])) + 0.5;
  const bounds: [number, number] = [Math.max(...inside.map((r) => r.at[0] + r.at[2])), Math.max(...inside.map((r) => r.at[1] + r.at[3]))];

  return (
    <div className="grid items-start gap-x-10 gap-y-6 @min-[40rem]/pl:grid-cols-[minmax(0,1fr)_15rem] @min-[64rem]/pl:@max-[78rem]/pl:grid-cols-[minmax(0,1fr)_11.5rem] @min-[64rem]/pl:@max-[78rem]/pl:gap-x-6">
      <div className="min-w-0">
        {floors.length > 1 && (
          <SegmentedControl
            aria-label="Floor"
            value={level}
            onValueChange={(v) => {
              setLevel(v);
              setLit(null);
            }}
            options={floors.map((f, i) => ({ value: String(i), label: f.name ?? `Floor ${i}` }))}
            className="mb-4"
          />
        )}
        <svg viewBox={`${left} ${top} ${right - left} ${bottom - top}`} role="img" aria-label={`${label}${floor.name ? `, ${floor.name.toLowerCase()}` : ""}. The rooms are listed beside it.`} className="block max-h-[34rem] w-full">
          <g fill="var(--plan-wall)" stroke="var(--plan-wall)" strokeWidth="0.56" strokeLinejoin="miter">
            {inside.map((r, i) => (
              <rect key={i} x={r.at[0]} y={r.at[1]} width={r.at[2]} height={r.at[3]} />
            ))}
          </g>
          {floor.rooms.map((r, i) => (
            <rect
              key={i}
              x={r.at[0]}
              y={r.at[1]}
              width={r.at[2]}
              height={r.at[3]}
              onPointerEnter={() => setLit(i)}
              onPointerLeave={() => setLit(null)}
              fill={lit === i ? "var(--sun-soft)" : r.kind === "outside" ? "var(--plan-out)" : "var(--plan-floor)"}
              stroke={r.kind === "outside" ? "var(--plan-line)" : "var(--plan-wall)"}
              strokeWidth={r.kind === "outside" ? 0.05 : 0.12}
              strokeDasharray={r.kind === "outside" ? ".18 .14" : undefined}
              className="transition-[fill] duration-150"
            />
          ))}
          <g fill="none" stroke="var(--plan-line)" strokeWidth="0.035" className="pointer-events-none">
            {floor.rooms.map((r, i) => (
              <Furniture key={i} room={r} />
            ))}
            {floor.stairs && (
              <g>
                <Rect b={floor.stairs} r={0} />
                <path d={Array.from({ length: Math.round(floor.stairs[3] / 0.25) - 1 }, (_, i) => `M${floor.stairs![0]} ${floor.stairs![1] + (i + 1) * 0.25}h${floor.stairs![2]}`).join("")} />
              </g>
            )}
            <Windows list={floor.windows} />
            <Doors list={floor.doors} bounds={bounds} />
          </g>
          <g className="pointer-events-none fill-foreground font-semibold" textAnchor="middle">
            {floor.rooms.map((r, i) => (
              <g key={i}>
                <circle cx={r.at[0] + r.at[2] / 2} cy={r.at[1] + r.at[3] / 2} r="0.42" fill={lit === i ? "var(--sun)" : "var(--plan-floor)"} />
                <text x={r.at[0] + r.at[2] / 2} y={r.at[1] + r.at[3] / 2 + 0.17} fontSize="0.5" fill={lit === i ? "#2a1e00" : undefined}>
                  {i + 1}
                </text>
              </g>
            ))}
          </g>
        </svg>
      </div>
      <ol aria-label="Rooms" className="text-[15px]">
        {floor.rooms.map((r, i) => (
          <li
            key={i}
            onPointerEnter={() => setLit(i)}
            onPointerLeave={() => setLit(null)}
            className={cn("grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-x-2 rounded-[3px] border-b border-border px-1 py-2", lit === i && "bg-(--sun-soft)")}
          >
            <span className="font-semibold tabular-nums">{i + 1}</span>
            <span>{r.name}</span>
            <span className="text-muted-foreground tabular-nums">{m2(r)}</span>
          </li>
        ))}
        <li className="flex justify-between px-1 pt-3 font-semibold">
          <span>{floors.length > 1 ? "This floor" : "Indoors"}</span>
          <span className="tabular-nums">{inside.reduce((s, r) => s + r.at[2] * r.at[3], 0).toFixed(0)} m²</span>
        </li>
      </ol>
    </div>
  );
}

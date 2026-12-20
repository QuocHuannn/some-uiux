"use client";

/**
 * The light and tide study: a section through the house and the estuary at one hour of one season. The sun climbs
 * its arc, its light falls through the south glass onto the hearth room floor, and the water rises and falls on a
 * twelve and a half hour tide. All of it follows the hour slider; the readings roll.
 */
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { cn } from "@/lib/some-uiux/utils";

export type Season = "summer" | "equinox" | "winter";

export const SEASONS: Record<Season, { label: string; rise: number; set: number; peak: number }> = {
  summer: { label: "Midsummer", rise: 4.7, set: 21.3, peak: 61 },
  equinox: { label: "Equinox", rise: 6.1, set: 18.2, peak: 38 },
  winter: { label: "Midwinter", rise: 8.1, set: 15.9, peak: 14 },
};

/** Sun height in degrees at `hour`, or a negative number before sunrise and after sunset. */
export function sunAltitude(season: Season, hour: number) {
  const s = SEASONS[season];
  const t = (hour - s.rise) / (s.set - s.rise);
  return t <= 0 || t >= 1 ? -1 : s.peak * Math.sin(Math.PI * t);
}

/** High water near 09:40, about 12.4 hours between highs. */
export const TIDE_HIGH = 9.67;
export const TIDE_PERIOD = 12.42;

/** Tide height in metres. */
export function tideAt(hour: number) {
  return 2.3 + 1.7 * Math.cos((2 * Math.PI * (hour - TIDE_HIGH)) / TIDE_PERIOD);
}
export const tideRising = (hour: number) => tideAt(hour + 0.05) > tideAt(hour);

const GLASS_TOP = 186;
const GLASS_BOTTOM = 266;
const WALL_X = 220;
const FLOOR_Y = 266;
const ROOM_END = 560;
/** Plan units per metre in this drawing. */
const PER_M = 50;

/** How far the sun reaches across the hearth room floor, in metres (0 when the sun is down). */
export function lightDepth(season: Season, hour: number) {
  const alt = sunAltitude(season, hour);
  if (alt <= 0) return 0;
  const px = (GLASS_BOTTOM - GLASS_TOP) / Math.tan((alt * Math.PI) / 180);
  return Math.min(px, ROOM_END - WALL_X) / PER_M;
}

export function Study({ season, hour, className }: { season: Season; hour: number; className?: string }) {
  const s = SEASONS[season];
  const alt = sunAltitude(season, hour);
  const up = alt > 0;
  const t = Math.min(1, Math.max(0, (hour - s.rise) / (s.set - s.rise)));
  // On the dashed arc drawn below (a parabola through its peak), so the sun never floats beside its own path.
  const sunX = 30 + t * 170;
  const sunY = 250 - 4 * t * (1 - t) * (s.peak / 70) * 210;
  const depth = lightDepth(season, hour) * PER_M;
  const tide = tideAt(hour);
  // Water between the bank and the far side: always below the marsh, rising up the bank's slope.
  const waterY = 338 - tide * 9;
  const shore = 640 + (waterY - 300) * 1.5;
  // Light comes in under the glass head and lands on the floor up to `depth` inside (the glass runs down to the floor).
  const patch = up ? `M${WALL_X} ${GLASS_TOP} L${WALL_X} ${FLOOR_Y} L${WALL_X + depth} ${FLOOR_Y} Z` : "";
  return (
    <svg viewBox="0 0 1000 380" role="img" aria-label={up ? `Section at ${clockOf(hour)}: the sun is ${Math.round(alt)} degrees up and reaches ${(depth / PER_M).toFixed(1)} metres into the hearth room; the tide is ${tide.toFixed(1)} metres.` : `Section at ${clockOf(hour)}: the sun is down; the tide is ${tide.toFixed(1)} metres.`} className={cn("block h-auto w-full", className)}>
      {/* Sky band and the sun's arc for the season */}
      <path d={`M30 250 Q115 ${250 - (s.peak / 70) * 420} 200 250`} className="fill-none stroke-[var(--fp-ink)] opacity-30 [stroke-width:1]" strokeDasharray="3 5" />
      {up && (
        <g style={{ transform: `translate(${sunX}px, ${sunY}px)` }} className="transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none">
          <circle r="16" className="fill-[var(--fp-sun)] opacity-25" />
          <circle r="9" className="fill-[var(--fp-sun)]" />
        </g>
      )}
      {/* Light falling through the glass */}
      {up && <path d={patch} className="fill-[var(--fp-sun)] opacity-35" />}
      {up && <rect x={WALL_X} y={FLOOR_Y - 3} width={depth} height="3" className="fill-[var(--fp-sun)]" />}

      {/* Ground and marsh */}
      <path d="M0 300H640" className="stroke-[var(--fp-ink)] [stroke-width:1.4]" />
      <g className="stroke-[var(--fp-ink)] opacity-40 [stroke-width:0.8]">
        {Array.from({ length: 26 }, (_, i) => (
          <path key={i} d={`M${12 + i * 24} 300l${i % 2 ? 3 : -2} -${8 + (i % 3) * 3}`} />
        ))}
      </g>

      {/* The estuary: the bank, then water at the tide's height */}
      <path d="M640 300 L700 340 H1000" className="fill-none stroke-[var(--fp-ink)] [stroke-width:1.4]" />
      <path d={`M${shore} ${waterY}H1000V340H700Z`} className="fill-[var(--fp-water)] opacity-60" />
      <path d={`M${shore} ${waterY}H1000`} className="stroke-[var(--fp-water-line)] [stroke-width:1.2]" />
      {/* Jetty and steps */}
      <path d="M560 280H760M700 280v70M740 280v70M560 280l-14 20" className="fill-none stroke-[var(--fp-ink)] [stroke-width:1.2]" />

      {/* The house in section: stilts, floor, south glass, monopitch roof rising to the south */}
      <g className="fill-none stroke-[var(--fp-ink)] [stroke-width:1.4]">
        <path d={`M${WALL_X} ${FLOOR_Y}H${ROOM_END + 40}`} className="[stroke-width:3]" />
        <path d="M232 266v34M380 266v34M530 266v34" />
        <path d={`M${WALL_X} ${GLASS_TOP}V${FLOOR_Y}`} className="[stroke-width:1]" strokeDasharray="1 3" />
        <path d={`M${ROOM_END + 40} 266V206`} className="[stroke-width:6]" />
        <path d={`M${WALL_X - 40} ${GLASS_TOP - 18} L${ROOM_END + 60} 196`} className="[stroke-width:3]" />
        <path d={`M${WALL_X} ${GLASS_TOP - 15}V${GLASS_TOP}`} className="[stroke-width:4]" />
      </g>
      <g className="fill-[var(--fp-ink)] font-mono text-[11px] tracking-[0.14em] uppercase">
        <text x={WALL_X + 8} y={GLASS_TOP + 16}>South glass</text>
        <text x="400" y="248">Hearth room</text>
        <text x="760" y="372">
          Tide {tide.toFixed(1)} m {tideRising(hour) ? "↑" : "↓"}
        </text>
      </g>
    </svg>
  );
}

export const clockOf = (hour: number) => `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;

/** What the drawing shows, said as one sentence; its numbers roll when the hour or season changes. */
export function Readings({ season, hour, className }: { season: Season; hour: number; className?: string }) {
  const alt = sunAltitude(season, hour);
  const up = alt > 0;
  const n = (value: number, digits: number, suffix: string) => (
    <strong className="font-medium text-foreground tabular-nums">
      <AnimatedNumber value={value} format={(v) => v.toFixed(digits)} suffix={suffix} />
    </strong>
  );
  return (
    <p className={cn("text-[15px] leading-relaxed text-muted-foreground sm:text-[16px]", className)}>
      <strong className="font-medium text-foreground tabular-nums">
        {SEASONS[season].label}, {clockOf(hour)}.
      </strong>{" "}
      {up ? (
        <>
          The sun stands {n(Math.round(alt), 0, "°")} over the marsh and its light reaches {n(Math.round(lightDepth(season, hour) * 10) / 10, 1, " m")} across the hearth room floor.
        </>
      ) : (
        <>The sun is down and the lamps are on.</>
      )}{" "}
      The tide is at {n(Math.round(tideAt(hour) * 10) / 10, 1, " m")} and {tideRising(hour) ? "rising" : "falling"}.
    </p>
  );
}

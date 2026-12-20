"use client";

/**
 * The house drawn as an ink floor plan (walls hatched, doors swinging, windows, furniture, dimension chains, grid
 * bubbles, a north point and a scale bar) that tips up into a model: the floor tilts in CSS 3D and the walls rise as
 * stacked layers. A numbered pin in each room picks it (a radio group: Tab to the picked pin, arrow keys between
 * rooms); a click anywhere in a room does too. The picked room lights up.
 */
import { useId, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type RoomId = "hearth" | "north" | "bunks" | "snug" | "deck";

export interface Room {
  id: RoomId;
  name: string;
  /** Floor area in square metres. */
  area: number;
  /** Ceiling height in metres, or null for open sky. */
  ceiling: number | null;
  light: string;
  note: string;
  /** Rectangle in plan units (1000 × 600 sheet, 1 unit = 2 cm). */
  rect: [number, number, number, number];
  /** Where its numbered pin sits on the drawing, clear of the furniture. */
  pin: [number, number];
}

export const ROOMS: Room[] = [
  { id: "hearth", name: "Hearth room", area: 29.9, ceiling: 3.4, light: "South glass wall, 5.2 m", note: "Kitchen, a table for eight and the wood stove. The glass wall slides away onto the deck.", rect: [180, 110, 340, 220], pin: [220, 214] },
  { id: "north", name: "North bedroom", area: 22.8, ceiling: 2.7, light: "Long low window to the reeds", note: "A double bed facing the marsh. The quietest room in the house when the tide is in.", rect: [520, 110, 300, 190], pin: [746, 232] },
  { id: "bunks", name: "Bunk room", area: 12.2, ceiling: 2.6, light: "East window", note: "Two full-length bunks with their own lamps, and a door straight to the bath.", rect: [520, 300, 180, 170], pin: [609, 412] },
  { id: "snug", name: "Snug", area: 9.6, ceiling: 2.4, light: "A slice of the south glass", note: "One deep chair, a wall of books and the warmth of the stove coming through the earth.", rect: [333, 333, 184, 131], pin: [404, 402] },
  { id: "deck", name: "Covered deck", area: 15.1, ceiling: null, light: "West sun, deep eaves", note: "Larch boards under a deep roof. The steps reach the jetty when the tide is high.", rect: [180, 470, 420, 90], pin: [300, 516] },
];

const INK = "stroke-[var(--fp-ink)]";
const FINE = cn(INK, "fill-none [stroke-width:1.1]");
const LABEL = "fill-[var(--fp-ink)] font-mono text-[11px] tracking-[0.14em] uppercase";

/** Walls only: the rammed-earth shell (hatched) and the timber partitions. Drawn again for every layer of the model. */
function Walls({ hatch, top = false }: { hatch: string; top?: boolean }) {
  return (
    <g>
      <path
        fillRule="evenodd"
        d="M174 104h652v372H174zM186 116v348h628V116z"
        fill={top ? "var(--fp-wall-top)" : `url(#${hatch})`}
        className={cn(INK, "[stroke-width:1.2]")}
      />
      {/* Partitions */}
      <path d="M517 116h6v350h-6zM523 297h291v6H523zM697 303h6v161h-6zM186 327h331v6H186zM327 333h6v131h-6z" className={cn(top ? "fill-[var(--fp-wall-top)]" : "fill-[var(--fp-ink)]")} />
      {/* Openings cut through the walls: the sheet's paper shows through */}
      {!top && (
        <g className="fill-[var(--fp-paper)]">
          <rect x="230" y="463" width="270" height="14" />
          <rect x="560" y="103" width="210" height="14" />
          <rect x="813" y="350" width="14" height="80" />
          <rect x="173" y="170" width="14" height="110" />
          <rect x="517" y="200" width="6" height="56" />
          <rect x="560" y="297" width="56" height="6" />
          <rect x="697" y="400" width="6" height="44" />
          <rect x="250" y="327" width="56" height="6" />
          <rect x="327" y="360" width="6" height="56" />
          <rect x="173" y="380" width="14" height="60" />
        </g>
      )}
    </g>
  );
}

function Plan({ hatch, selected }: { hatch: string; selected: RoomId }) {
  return (
    <>
      {/* Selected room, tinted under everything */}
      {ROOMS.map((r) => (
        <rect
          key={r.id}
          x={r.rect[0]}
          y={r.rect[1]}
          width={r.rect[2]}
          height={r.rect[3]}
          className="fill-[var(--fp-accent)] transition-opacity duration-(--su-dur-slow) motion-reduce:transition-none"
          opacity={r.id === selected ? 0.16 : 0}
        />
      ))}

      {/* Deck boards */}
      <g className={cn(INK, "[stroke-width:0.6] opacity-50")}>
        {Array.from({ length: 21 }, (_, i) => (
          <line key={i} x1={180 + i * 20} y1="478" x2={180 + i * 20} y2="560" />
        ))}
      </g>
      <rect x="180" y="470" width="420" height="90" className={FINE} />

      <Walls hatch={hatch} />

      {/* Glazing in the openings */}
      <g className={cn(INK, "[stroke-width:0.8]")}>
        <path d="M230 467h270M230 470h270M230 473h270" />
        <path d="M560 107h210M560 110h210M560 113h210" />
        <path d="M817 350v80M820 350v80M823 350v80" />
        <path d="M177 170v110M180 170v110M183 170v110" />
      </g>

      {/* Doors: leaf and swing */}
      <g className={FINE}>
        <path d="M523 256h50M523 256a50 50 0 0 1 50 -50" strokeDasharray="3 3" />
        <path d="M616 303v48M616 303a48 48 0 0 1 -48 48" strokeDasharray="3 3" />
        <path d="M703 444h40M703 444a40 40 0 0 0 40 -40" strokeDasharray="3 3" />
        <path d="M306 333v52M306 333a52 52 0 0 1 -52 52" strokeDasharray="3 3" />
        <path d="M333 416h44M333 416a44 44 0 0 1 44 -44" strokeDasharray="3 3" />
        <path d="M187 440h56M187 440a56 56 0 0 0 56 -56" strokeDasharray="3 3" />
      </g>

      {/* Hearth room: counter and sink along the north wall, table and chairs, stove with flue, sofa */}
      <g className={FINE}>
        <rect x="200" y="120" width="200" height="30" />
        <rect x="250" y="126" width="34" height="18" rx="3" />
        <rect x="250" y="190" width="170" height="58" rx="2" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x={262 + i * 40} y="176" width="22" height="10" rx="3" />
            <rect x={262 + i * 40} y="252" width="22" height="10" rx="3" />
          </g>
        ))}
        <circle cx="470" cy="170" r="20" />
        <circle cx="470" cy="170" r="7" />
        <rect x="440" y="270" width="64" height="44" rx="6" />
        <path d="M446 278h52" />
      </g>

      {/* North bedroom: bed, pillows, bedside tables, wardrobe */}
      <g className={FINE}>
        <rect x="600" y="150" width="120" height="110" rx="3" />
        <rect x="610" y="158" width="46" height="22" rx="5" />
        <rect x="664" y="158" width="46" height="22" rx="5" />
        <path d="M600 196h120" />
        <rect x="576" y="152" width="18" height="18" />
        <rect x="726" y="152" width="18" height="18" />
        <rect x="770" y="140" width="34" height="140" />
        <path d="M787 140v140" />
      </g>

      {/* Bunk room: two bunks with ladders */}
      <g className={FINE}>
        <rect x="534" y="318" width="54" height="130" rx="2" />
        <rect x="630" y="318" width="54" height="130" rx="2" />
        <path d="M534 340h54M630 340h54M592 330v40M626 330v40" />
      </g>

      {/* Bath: tub, basin, wc */}
      <g className={FINE}>
        <rect x="716" y="312" width="86" height="40" rx="14" />
        <rect x="770" y="380" width="32" height="26" rx="8" />
        <ellipse cx="740" cy="440" rx="14" ry="18" />
      </g>

      {/* Boot room bench and snug chair with shelves */}
      <g className={FINE}>
        <rect x="196" y="345" width="110" height="20" />
        <path d="M204 345v-6M236 345v-6M268 345v-6M300 345v-6" />
        <rect x="430" y="380" width="56" height="52" rx="10" />
        <rect x="350" y="446" width="150" height="14" />
      </g>

      {/* Deck chairs */}
      <g className={FINE}>
        <rect x="400" y="496" width="36" height="40" rx="8" />
        <rect x="450" y="496" width="36" height="40" rx="8" />
      </g>

      {/* Dimension chains */}
      <g className={cn(INK, "fill-none [stroke-width:0.8]")}>
        <path d="M180 74h640M180 66v16M520 66v16M820 66v16" />
        <path d="M862 110v360M854 110h16M854 300h16M854 470h16" />
      </g>
      <g className={LABEL}>
        <text x="350" y="66" textAnchor="middle">6 800</text>
        <text x="670" y="66" textAnchor="middle">6 000</text>
        <text x="878" y="208" transform="rotate(90 878 208)" textAnchor="middle">3 800</text>
        <text x="878" y="388" transform="rotate(90 878 388)" textAnchor="middle">3 400</text>
      </g>

      {/* Grid bubbles */}
      <g>
        {(
          [
            ["A", 180, 30],
            ["B", 520, 30],
            ["C", 820, 30],
          ] as const
        ).map(([t, x, y]) => (
          <g key={t}>
            <circle cx={x} cy={y} r="11" className={FINE} />
            <text x={x} y={y + 4} textAnchor="middle" className={LABEL}>
              {t}
            </text>
          </g>
        ))}
        {(
          [
            ["1", 110],
            ["2", 330],
            ["3", 470],
          ] as const
        ).map(([t, y]) => (
          <g key={t}>
            <circle cx="130" cy={y} r="11" className={FINE} />
            <text x="130" y={y + 4} textAnchor="middle" className={LABEL}>
              {t}
            </text>
            <path d={`M141 ${y}h33`} className={cn(INK, "[stroke-width:0.6]")} strokeDasharray="2 3" />
          </g>
        ))}
      </g>

      {/* Room labels */}
      <g className={LABEL}>
        <text x="200" y="300">Hearth room</text>
        <text x="200" y="316" className="tracking-normal normal-case opacity-70">29.9 m²</text>
        <text x="600" y="282">North bedroom</text>
        <text x="600" y="294" className="tracking-normal normal-case opacity-70">22.8 m²</text>
        <text x="534" y="464" className="text-[10px]">Bunks</text>
        <text x="716" y="372" className="text-[10px]">Bath</text>
        <text x="196" y="400" className="text-[10px]">Boots</text>
        <text x="350" y="372" className="text-[10px]">Snug</text>
        <text x="196" y="586">Covered deck · 15.1 m²</text>
      </g>

      {/* North point and scale bar */}
      <g transform="translate(930 520)">
        <circle r="22" className={FINE} />
        <path d="M0 -30 7 6 0 1 -7 6z" className="fill-[var(--fp-accent)]" />
        <text y="-36" textAnchor="middle" className={LABEL}>
          N
        </text>
      </g>
      <g transform="translate(40 560)">
        <path d="M0 0h100M0 -5v10M50 -4v8M100 -5v10" className={cn(INK, "[stroke-width:1]")} />
        <rect x="0" y="-2" width="50" height="4" className="fill-[var(--fp-ink)]" />
        <text x="0" y="22" className={LABEL}>
          0
        </text>
        <text x="100" y="22" textAnchor="end" className={LABEL}>
          2 m
        </text>
      </g>
    </>
  );
}

const LAYERS = 9;

export interface FloorPlanProps {
  selected: RoomId;
  onSelect: (id: RoomId) => void;
  /** "plan": flat on the sheet. "model": tipped up with the walls raised. */
  mode: "plan" | "model";
  /** Accessible name of the pins' radio group. Default "Rooms". */
  label?: string;
  className?: string;
}

export function FloorPlan({ selected, onSelect, mode, label = "Rooms", className }: FloorPlanProps) {
  const pinsRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");
  const hatch = `fp-hatch-${uid}`;
  const model = mode === "model";
  const room = ROOMS.find((r) => r.id === selected)!;
  const glide = "transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none";
  return (
    <div className={cn("relative [perspective:1800px]", className)}>
      <div
        className={cn("relative aspect-[1000/600] w-full [transform-style:preserve-3d]", glide)}
        style={{ transform: model ? "translateY(-2%) rotateX(56deg) rotateZ(-34deg) scale(0.86)" : "none" } as CSSProperties}
      >
        <svg viewBox="0 0 1000 600" className="absolute inset-0 size-full" role="img" aria-label={`Floor plan. ${room.name} is highlighted.`}>
          <defs>
            <pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" className="fill-[var(--fp-paper)]" />
              <path d="M0 0v6" className={cn(INK, "[stroke-width:1]")} />
            </pattern>
          </defs>
          <Plan hatch={hatch} selected={selected} />
        </svg>
        {/* The walls rise in the model: the same outline stacked upward, the last one capped. */}
        {Array.from({ length: LAYERS }, (_, i) => (
          <svg
            key={i}
            viewBox="0 0 1000 600"
            aria-hidden="true"
            className={cn("pointer-events-none absolute inset-0 size-full", glide)}
            style={{ transform: model ? `translateZ(${(i + 1) * 3.2}px)` : "none", opacity: model ? 1 : 0 }}
          >
            <Walls hatch={hatch} top={i === LAYERS - 1} />
          </svg>
        ))}
        {/* A click anywhere in a room picks it, for the pointer only (the pins are the keyboard path): it never takes the focus. */}
        {ROOMS.map((r) => (
          <div
            key={r.id}
            aria-hidden="true"
            onClick={() => onSelect(r.id)}
            className="absolute cursor-pointer rounded-sm hover:bg-[color-mix(in_srgb,var(--fp-accent)_7%,transparent)]"
            style={{ left: `${r.rect[0] / 10}%`, top: `${r.rect[1] / 6}%`, width: `${r.rect[2] / 10}%`, height: `${r.rect[3] / 6}%` }}
          />
        ))}
        {/* Lifted a hair in the model so the pins, not the room areas in the same plane, take the pointer. */}
        <div ref={pinsRef} role="radiogroup" aria-label={label} className="pointer-events-none absolute inset-0" style={{ transform: model ? "translateZ(2px)" : undefined }}>
          {ROOMS.map((r, i) => {
            const on = r.id === selected;
            return (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={`${r.name}, ${r.area} m²`}
                tabIndex={on ? 0 : -1}
                onClick={() => onSelect(r.id)}
                onKeyDown={(e) => {
                  const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
                  if (!step) return;
                  e.preventDefault();
                  const next = (i + step + ROOMS.length) % ROOMS.length;
                  onSelect(ROOMS[next].id);
                  (pinsRef.current?.children[next] as HTMLElement | undefined)?.focus();
                }}
                className={cn(
                  "pointer-events-auto absolute grid size-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border font-mono text-[11px] font-medium shadow-sm transition-colors duration-(--su-dur-fast) outline-none sm:size-7",
                  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--fp-paper)]",
                  on ? "border-[var(--fp-accent)] bg-[var(--fp-accent)] text-[var(--fp-paper)]" : "border-[var(--fp-ink)] bg-[var(--fp-paper)] text-[var(--fp-ink)] hover:border-[var(--fp-accent)] hover:text-[var(--fp-accent)]",
                )}
                style={{ left: `${r.pin[0] / 10}%`, top: `${r.pin[1] / 6}%` }}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        {/* The picked room's tag stands up above the model. */}
        <span
          aria-hidden="true"
          className={cn("pointer-events-none absolute -translate-x-1/2 rounded-full border border-[var(--fp-accent)] bg-[var(--fp-paper)] px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] whitespace-nowrap text-[var(--fp-accent)] uppercase shadow-sm", glide)}
          style={{
            left: `${(room.rect[0] + room.rect[2] / 2) / 10}%`,
            top: `${(room.rect[1] + room.rect[3] / 2) / 6}%`,
            transform: model ? "translateZ(70px) rotateZ(34deg) rotateX(-56deg)" : "translateY(-50%)",
            opacity: model ? 1 : 0,
          }}
        >
          {room.name}
        </span>
      </div>
    </div>
  );
}

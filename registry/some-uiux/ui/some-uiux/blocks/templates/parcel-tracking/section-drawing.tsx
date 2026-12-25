"use client";
/** @registry part-of="template-parcel-tracking" */
/*
 * The whole company cut open: customs, the depot, a van on the road, the shop where parcels wait, the neighbour and you.
 * The white box is always where the parcel is, the dashed one where it is going. The drawing scrolls sideways like any
 * overflowing element and is brought to the room that matters.
 */
import { useEffect, useMemo, useRef } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import type { Courier, Instruction, Parcel, ParcelSize, Place } from "./parcel-tracking-data";
import { dayText } from "./parcel-tracking-utils";

const W = 2380;
/** The drawing starts below the empty sky. */
const TOP = 46;
const H = 330;
const GROUND = 272;
const ROWS = 4;
const HOLD = { x: 970, y: 94, w: 250, h: 124 };
const BAY = { x: 404, w: 92, n: 5 };
const KRAFT = ["var(--kraft-1)", "var(--kraft-2)", "var(--kraft-3)", "var(--kraft-4)"];
const BOX: Record<ParcelSize, [number, number]> = { small: [30, 23], medium: [40, 31], large: [50, 41] };
/** A steady scatter: the same boxes on every render, on the server and in the browser. */
const scatter = (n: number) => ((n * 7919 + 104729) % 997) / 997;

export interface SectionDrawingProps {
  courier: Courier;
  parcel: Parcel | null;
  /** What is being looked at but not confirmed yet. */
  preview?: Instruction | null;
  /** The next delivery days, one for each bay of the shelf. */
  days: string[];
  /** One sentence for people who cannot see it. */
  label: string;
  className?: string;
}

interface Spot {
  /** Middle of the box's foot. */
  x: number;
  y: number;
  scale: number;
}

/** By the depot's door, for a parcel that is fetched there. */
const COLLECT: Spot = { x: 918, y: GROUND, scale: 1 };

function spotOf(place: Place, day: string, days: string[], parcel: Parcel | null): Spot {
  if (place === "customs") return { x: 186, y: 232, scale: 1 };
  if (place === "depot") return { x: BAY.x + Math.max(0, days.indexOf(day)) * BAY.w + 60, y: 208, scale: 1 };
  if (place === "point") return { x: 1604, y: 214, scale: 1 };
  if (place === "neighbour") return { x: 1932, y: GROUND, scale: 1 };
  if (place === "door") return { x: 2214, y: GROUND, scale: 1 };
  const van = parcel?.van;
  const col = HOLD.w / Math.ceil((van?.stops ?? 38) / ROWS);
  const i = (van?.yours ?? 1) - 1;
  const [w, h] = BOX[parcel?.size ?? "medium"];
  return { x: HOLD.x + (Math.floor(i / ROWS) + 0.5) * col, y: HOLD.y + ((i % ROWS) + 1) * (HOLD.h / ROWS) - 1, scale: Math.min((col - 1) / w, 27 / h) };
}

const roomOf = (plan: Instruction): Place => (plan.kind === "day" ? "depot" : plan.kind);

function Box({ x, y, w, h, tone }: { x: number; y: number; w: number; h: number; tone: number }) {
  return (
    <g>
      <rect x={x} y={y - h} width={w} height={h} rx="1" fill={KRAFT[tone % 4]} />
      {tone % 3 === 0 ? <path d={`M${x + w / 2} ${y - h}v${h}`} stroke="var(--tape)" strokeWidth="2.500" /> : tone % 3 === 1 ? <path d={`M${x} ${y - h * 0.62}h${w}`} stroke="var(--tape)" strokeWidth="2" /> : <rect x={x + 3} y={y - h + 4} width={Math.min(9, w - 6)} height="5" fill="var(--paper)" opacity=".7" />}
    </g>
  );
}

/** Boxes along a shelf, leaving out the stretch kept for yours. */
function shelf(from: number, to: number, y: number, tall: number, seed: number, share: number, keep?: [number, number]) {
  const out = [];
  for (let x = from, i = seed; x < to - 9; i++) {
    const w = 13 + Math.round(scatter(i) * 15);
    const h = 13 + Math.round(scatter(i + 31) * (tall - 15));
    const clash = keep && x + w > keep[0] && x < keep[1];
    if (clash) {
      x = keep[1];
      continue;
    }
    if (x + w <= to && scatter(i + 77) < share) out.push(<Box key={i} x={x} y={y} w={w} h={h} tone={i} />);
    x += w + 2;
  }
  return out;
}

function Cottage({ x, door, number, lit }: { x: number; door: string; number: string; lit?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M150 128v-34h20v50Z" fill="var(--wall-shade)" />
      <path d="M-12 176 24 118h152l36 58Z" fill="var(--slate)" />
      <path d="M0 172h200v100H0Z" fill="var(--wall)" />
      <path d="M0 262h200v10H0Z" fill="var(--wall-shade)" />
      {[22, 150].map((w) => (
        <g key={w}>
          <rect x={w} y="198" width="30" height="34" fill="var(--glass)" />
          <path d={`M${w + 15} 198v34M${w} 215h30`} stroke="var(--wall)" strokeWidth="2.500" />
          <rect x={w - 3} y="232" width="36" height="4" fill="var(--wall-shade)" />
        </g>
      ))}
      <rect x="80" y="196" width="38" height="76" fill={door} />
      <path d="M86 203h26v26H86ZM86 235h26v30H86Z" fill="none" stroke="rgb(0 0 0 / .22)" strokeWidth="2" />
      <circle cx="112" cy="234" r="2.200" fill="var(--brass)" />
      <text x="99" y="190" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--wall-ink)">
        {number}
      </text>
      {lit && <circle cx="128" cy="200" r="4.500" fill="var(--lamp)" />}
    </g>
  );
}

export function SectionDrawing({ courier: c, parcel: p, preview, days, label, className }: SectionDrawingProps) {
  const pane = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const plan = preview ?? p?.plan ?? null;
  const settled = !!p && (p.place === "door" || !!p.handed || !!p.collect);
  const mine = p ? spotOf(p.place, p.day, days, p) : null;
  const atDepot = plan?.kind === "point" && !!c.points.find((x) => x.id === plan.point)?.depot;
  const goal = p && plan && !settled ? (atDepot ? COLLECT : spotOf(roomOf(plan), plan.kind === "day" ? plan.day : p.day, days, p)) : null;
  const same = mine && goal && mine.x === goal.x;
  const [bw, bh] = BOX[p?.size ?? "medium"];
  /** The middle of what should be on screen: the room looked at, else the parcel; the van without one. */
  const centre = preview && goal ? goal.x : p?.place === "van" ? 1150 : (mine?.x ?? 1150);

  useEffect(() => {
    const el = pane.current;
    if (!el) return;
    const place = (smooth: boolean) => {
      const scale = el.scrollWidth / W;
      el.scrollTo({ left: centre * scale - el.clientWidth / 2, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
    };
    place(moved.current);
    moved.current = true;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      place(false);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [centre]);

  /* Wheels and road only turn while the drawing is on screen. */
  useEffect(() => {
    const el = pane.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-still", !e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const van = p?.van ?? { no: 9, driver: "", stops: 38, done: 11, yours: 0 };
  const load = useMemo(() => {
    const cols = Math.ceil(van.stops / ROWS);
    const cw = HOLD.w / cols;
    const rh = HOLD.h / ROWS;
    return Array.from({ length: van.stops }, (_, i) => {
      const w = Math.min(cw - 2, cw * (0.62 + scatter(i) * 0.36));
      return { i, x: HOLD.x + Math.floor(i / ROWS) * cw + (cw - w) / 2, y: HOLD.y + ((i % ROWS) + 1) * rh - 1, w, h: 13 + scatter(i + 13) * (rh - 17) };
    });
  }, [van.stops]);
  const point = c.points.find((x) => !x.depot && x.id === (plan?.kind === "point" ? plan.point : p?.collect?.point)) ?? c.points.find((x) => !x.depot);
  const neighbour = plan?.kind === "neighbour" ? plan : null;
  const captions: [number, string][] = [
    [186, "Customs"],
    [p?.place === "depot" ? (mine?.x ?? 634) - 14 : plan?.kind === "day" && goal ? goal.x - 14 : 634, "The depot"],
    [1150, p?.van && p.place === "van" ? `Van ${van.no}${van.driver ? `, ${van.driver} driving` : ""}` : "On the road"],
    [1590, point?.name ?? "Collection point"],
    [1890, neighbour?.name ? `${neighbour.name}${neighbour.line ? `, ${neighbour.line}` : ""}` : "A neighbour"],
    [2172, p?.to.house ? `You, ${p.to.house}` : "You"],
  ];
  const cut = (s: string) => (s.length > 30 ? `${s.slice(0, 29)}…` : s);

  return (
    <div ref={pane} dir="ltr" tabIndex={0} role="region" aria-label="Where the parcel is, as a drawing" className={cn("su-vans-pane relative overflow-x-auto overflow-y-hidden bg-(--sky) [scrollbar-width:none]", focusRing, "focus-visible:-outline-offset-2", className)}>
      <svg viewBox={`0 ${TOP} ${W} ${H - TOP}`} role="img" aria-label={label} preserveAspectRatio="xMidYMax slice" className="block h-full w-auto max-w-none min-w-full [font-family:var(--display)]" style={{ aspectRatio: `${W} / ${H - TOP}` }}>
        {/* Out the back: the mountain, the bog and the sea. */}
        <path d="M900 272 1290 62l34 12 22-9 320 207Z" fill="var(--rock)" />
        <path d="M1290 62l34 12 22-9 62 40-40 14-30-16-38 22-34-20-44 10Z" fill="var(--scree)" />
        <path d="M0 272V176q160-44 340-14t420 24q190-32 420 14t380-6 300 4 520-22v96Z" fill="var(--hill-far)" />
        <path d="M0 272V222q240-34 520-6t560-4 520 4 780-10v66Z" fill="var(--hill)" />
        {[352, 900, 926, 1398, 1424, 1762, 2050].map((x, i) => (
          // The two by the depot make room for a parcel that is fetched there.
          <g key={x} transform={`translate(${x} ${238 + (i % 3) * 8})`} fill="var(--fleece)" className="su-vans-load" style={{ opacity: goal === COLLECT && Math.abs(x - COLLECT.x) < 40 ? 0 : 1 }}>
            <ellipse cx="0" cy="0" rx="8.500" ry="5.500" />
            <path d="M-5 4v5M5 4v5" stroke="var(--sheep-face)" strokeWidth="1.800" />
            <ellipse cx={i % 2 ? -9 : 9} cy="-2" rx="3" ry="3.600" fill="var(--sheep-face)" />
          </g>
        ))}
        <path d={`M0 ${GROUND}h${W}v58H0Z`} fill="var(--road)" />
        <path d={`M0 ${GROUND + 2}h${W}`} stroke="var(--kerb)" strokeWidth="4" />

        {/* Customs: a shed with a cage in it. */}
        <path d="M36 118 186 84l150 34v154H36Z" fill="var(--steel)" />
        <path d="M50 128h272v144H50Z" fill="var(--inside)" />
        <path d="M50 232h272v8H50Z" fill="var(--shelf)" />
        {shelf(56, 136, 232, 48, 4, 0.8)}
        {shelf(246, 318, 232, 48, 21, 0.8)}
        {shelf(56, 318, 272, 28, 40, 0.75)}
        <g stroke={p?.place === "customs" ? "var(--van)" : "var(--wire)"} strokeWidth="1.600" fill="none">
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${142 + i * 11} 158v74`} />
          ))}
          <path d="M142 158h88M142 183h88M142 208h88" />
        </g>
        <path d="M36 118 186 84l150 34" fill="none" stroke="var(--steel-edge)" strokeWidth="6" />

        {/* The depot: every bay of the shelf is a day. */}
        <path d="M382 272V88l50-34v34h50l50-34v34h50l50-34v34h50l50-34v34h50l50-34v34h50v184Z" fill="var(--steel)" />
        <path d="M394 100h476v172H394Z" fill="var(--inside)" />
        {Array.from({ length: BAY.n }, (_, i) => {
          const x = BAY.x + i * BAY.w;
          const day = days[i];
          const keep: [number, number] = [x + 60 - bw / 2 - 2, x + 60 + bw / 2 + 2];
          const mark = goal && plan?.kind === "day" && plan.day === day;
          return (
            <g key={i}>
              <rect x={x} y="104" width={BAY.w - 6} height="19" rx="2" fill={mark ? "var(--van)" : "var(--shelf)"} />
              <text x={x + (BAY.w - 6) / 2} y="118" textAnchor="middle" fontSize="13" fontWeight="700" fill={mark ? "var(--van-ink)" : "var(--shelf-ink)"}>
                {day ? dayText(day, c.locale, { weekday: "short", day: "numeric" }) : ""}
              </text>
              {shelf(x + 2, x + BAY.w - 8, 160, 30, i * 13 + 3, 0.96 - i * 0.17)}
              {shelf(x + 2, x + BAY.w - 8, 208, 40, i * 13 + 50, 0.96 - i * 0.17, keep)}
              {shelf(x + 2, x + BAY.w - 8, 262, 44, i * 13 + 90, 0.96 - i * 0.15)}
              <path d={`M${x} 160h${BAY.w - 6}v4H${x}ZM${x} 208h${BAY.w - 6}v4H${x}ZM${x} 262h${BAY.w - 6}v4H${x}ZM${x - 1} 123h3v149h-3ZM${x + BAY.w - 8} 123h3v149h-3Z`} fill="var(--shelf)" />
            </g>
          );
        })}

        {/* The van: what is left of today's round, the next door at the back. */}
        <path className="su-vans-road" d={`M930 ${GROUND + 9}H1400`} stroke="var(--kerb)" strokeWidth="3" strokeDasharray="34 30" />
        <g className="su-vans-bob">
          <path d="M970 84h250q46 0 66 22l30 50q26 4 32 22l4 46v28H960V94q0-10 10-10Z" fill="var(--van)" />
          <path d="M1238 104h26q14 0 22 13l20 37h-68Z" fill="var(--glass)" />
          <circle cx="1262" cy="136" r="9" fill="var(--driver)" />
          <path d="M1252.500 134a9.500 9.500 0 0 1 17-5.500l5 1.500v2.500h-9l-3 1.500v5h-5Z" fill="var(--driver-hair)" />
          <path d="M1246 154q2-10 16-10t18 10Z" fill="var(--driver-coat)" />
          <path d="M1232 160v82" stroke="rgb(0 0 0 / .2)" strokeWidth="2" />
          <path d="M1240 172h12" stroke="var(--van-ink)" strokeWidth="3" strokeLinecap="round" />
          <rect x="1338" y="196" width="14" height="12" rx="3" fill="var(--lamp)" />
          <rect x={HOLD.x} y={HOLD.y} width={HOLD.w} height={HOLD.h} rx="3" fill="var(--hold)" />
          {[1, 2, 3].map((r) => (
            <path key={r} d={`M${HOLD.x} ${HOLD.y + (HOLD.h / ROWS) * r}h${HOLD.w}`} stroke="var(--hold-shelf)" strokeWidth="2" />
          ))}
          {load.map(({ i, x, y, w, h }) =>
            i + 1 === van.yours && p?.place === "van" ? null : (
              <g key={i} className="su-vans-load" style={{ opacity: i < van.done ? 0 : p?.place === "van" && i >= van.yours ? 0.42 : 1 }}>
                <Box x={x} y={y} w={w} h={h} tone={i} />
              </g>
            ),
          )}
          <text x="1054" y="238" fontSize="17" fontWeight="700" fill="var(--van-ink)" letterSpacing=".2">
            {c.name}
          </text>
          <text x="1222" y="238" textAnchor="end" fontSize="17" fontWeight="700" fill="var(--van-ink)">
            {van.no}
          </text>
        </g>
        {[1022, 1288].map((x) => (
          <g key={x} transform={`translate(${x} 252)`}>
            <circle r="23" fill="var(--tyre)" />
            <g className="su-vans-wheel">
              <circle r="11" fill="var(--hub)" />
              <path d="M0-11V11M-11 0H11" stroke="var(--tyre)" strokeWidth="2.500" />
            </g>
          </g>
        ))}

        {/* The shop where parcels wait. */}
        <path d="M1452 110h276v162h-276Z" fill="var(--shop)" />
        <path d="M1444 100h292v14h-292Z" fill="var(--slate)" />
        <text x="1590" y="136" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--shop-ink)">
          {cut(point?.name ?? "")}
        </text>
        <path d="M1464 146h252v126h-252Z" fill="var(--inside)" />
        {shelf(1476, 1560, 184, 26, 7, 0.85)}
        {shelf(1648, 1712, 184, 26, 61, 0.7)}
        <path d="M1472 184h92v4h-92ZM1644 184h70v4h-70ZM1472 214h226v7h-226Z" fill="var(--shelf)" />
        <path d="M1480 221h210v51h-210Z" fill="var(--counter)" />
        <path d="M1656 214a11 11 0 0 1 22 0Z" fill="var(--brass)" />
        <circle cx="1667" cy="202" r="2" fill="var(--brass)" />
        <path d="M1464 146h252l10 20h-272Z" fill="var(--awning)" />
        {[0, 2, 4, 6].map((i) => (
          <path key={i} d={`M${1464 + i * 31.5} 146h31.500l1.500 20h-34Z`} fill="var(--shop-ink)" />
        ))}

        <Cottage x={1792} door="var(--door-2)" number={neighbour?.line.match(/^\d+\w?/)?.[0] ?? ""} />
        <Cottage x={2074} door="var(--van)" number={p?.to.house.match(/^\d+\w?/)?.[0] ?? ""} lit />

        {captions.map(([x, text]) => (
          <text key={x} x={x} y={H - 16} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--road-ink)">
            {cut(text)}
          </text>
        ))}

        {goal && !same && (
          <g className="su-vans-move" style={{ transform: `translate(${goal.x}px,${goal.y}px)` }}>
            <rect x={-bw / 2} y={-bh} width={bw} height={bh} rx="2" fill="var(--ghost)" stroke="var(--van-line)" strokeWidth="2.500" strokeDasharray="5 4" />
            <path d={`M-7 ${-bh - 17}h14l-7 9Z`} fill="var(--van-line)" />
          </g>
        )}
        {p && mine && (
          <g className="su-vans-move" style={{ transform: `translate(${mine.x}px,${mine.y}px)` }}>
            <g style={{ transform: `scale(${mine.scale})` }}>
              <rect x={-bw / 2} y={-bh} width={bw} height={bh} rx="1.500" fill="#fff" stroke="var(--box-edge)" strokeWidth="1" />
              <path d={`M${-bw * 0.16} ${-bh}v${bh}M${-bw / 2} ${-bh * 0.6}h${bw}`} stroke="var(--box-tape)" strokeWidth={bw * 0.13} />
              <path d={`M${bw * 0.1} ${-bh * 0.32}h${bw * 0.3}M${bw * 0.1} ${-bh * 0.18}h${bw * 0.2}`} stroke="#5a5560" strokeWidth="1.600" />
            </g>
            <g transform={`translate(0 ${-bh * mine.scale - 9})`}>
              <path d="M-6-1h12L0 7Z" fill="var(--tag)" />
              <rect x="-25" y="-19" width="50" height="19" rx="4" fill="var(--tag)" />
              <text y="-5" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--tag-ink)">
                Yours
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

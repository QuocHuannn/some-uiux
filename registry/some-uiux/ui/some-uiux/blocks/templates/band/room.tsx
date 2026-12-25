"use client";
/** @registry part-of="template-band" */
/*
 * The room from the lights, every show to the same scale: band on the stage, one dot for every ticket sold, and a taped
 * cross for the visitor. The cross is two range inputs lying on top of each other, so arrow keys and screen readers move
 * it the way a hand does.
 */
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Band, Show } from "./band-data";
import type { Player } from "./music";
import { crowdIn, hearing, mixAt, queueSpot, settle, stageBox, standsAt, type Spot } from "./band-utils";

/** The tape of each player. */
export const TAPE = { drums: "var(--tape-drums)", bass: "var(--tape-bass)", guitar: "var(--tape-guitar)", organ: "var(--tape-organ)" } as const;

const TOP = 0.7;
/** Metres the panel shows, for every room of a tour alike: enough for the largest one and the pavement in front of its door. */
export function viewOf(shows: readonly Pick<Show, "room">[]): { w: number; h: number } {
  const k = Math.max(0.4, ...shows.map(({ room }) => Math.max((room.width + 1.4) / 18.4, (room.depth + 2.6) / 23)));
  return { w: 18.4 * k, h: 23 * k };
}

const dots = (people: readonly Spot[]) => people.map((p) => `M${p.x.toFixed(2)} ${p.y.toFixed(2)}h.001`).join("");

/** A player from above, facing the room. */
function Musician({ part }: { part: keyof typeof TAPE }) {
  const c = TAPE[part];
  if (part === "drums")
    return (
      <g fill="none" stroke={c} strokeWidth=".09">
        <circle cy=".3" r=".42" />
        <circle cx="-.62" cy=".05" r=".24" />
        <circle cx=".66" cy=".16" r=".3" />
        <circle cx="-.98" cy=".55" r=".27" strokeDasharray=".1 .08" />
        <circle cx="1.02" cy=".72" r=".33" strokeDasharray=".1 .08" />
        <circle cy="-.42" r=".2" fill={c} />
      </g>
    );
  if (part === "organ")
    return (
      <g fill="none" stroke={c} strokeWidth=".09">
        <path d="M-.85 .02h1.7v.62h-1.7Z" />
        <path d="M-.62 .02v.36M-.38 .02v.36M-.14 .02v.36M.1 .02v.36M.34 .02v.36M.58 .02v.36" strokeWidth=".06" />
        <circle cy="-.36" r=".2" fill={c} />
      </g>
    );
  const long = part === "bass" ? 1.25 : 0.95;
  return (
    <g fill="none" stroke={c} strokeWidth=".09" strokeLinecap="round">
      <ellipse cy="-.02" rx=".42" ry=".17" />
      <circle cy="-.04" r=".2" fill={c} />
      <path d={`M.3 .3L${-long} .02`} strokeWidth=".1" />
      <ellipse cx=".28" cy=".3" rx=".26" ry=".19" transform="rotate(14 .28 .3)" fill={c} />
    </g>
  );
}

export interface FloorProps {
  band: Band;
  show: Show | null;
  /** From `viewOf`. */
  view: { w: number; h: number };
  spot: Spot;
  onSpot: (spot: Spot) => void;
  /** Heard through the wall from the queue, behind this many people. */
  queue: number | null;
  playing: boolean;
  /** Seconds of one beat, for the crowd. */
  beat: number;
  player: RefObject<Player | null>;
  className?: string;
}

export function Floor({ band, show, view, spot, onSpot, queue, playing, beat, player, className }: FloorProps) {
  const box = useRef<HTMLDivElement>(null);
  const glow = useRef<Record<string, SVGCircleElement | null>>({});
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(true);
  const room = show?.room;
  const off = !!show?.cancelled;
  const outside = queue !== null;
  const ox = room ? (view.w - room.width) / 2 : 0;
  const people = useMemo(() => (show && !show.cancelled ? crowdIn(show.room, show.sold) : []), [show]);
  // Nobody stands on your feet.
  const crowd = useMemo(() => {
    const rows: Spot[][] = [[], [], []];
    people.forEach((p, i) => (outside || Math.hypot(p.x - spot.x, p.y - spot.y) > 0.62) && rows[i % 3]!.push(p));
    return rows.map(dots);
  }, [people, spot, outside]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // The lamp over each player follows what is really coming out of their channel.
  useEffect(() => {
    if (!playing || !seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lamps = glow.current;
    let frame = 0;
    const last: Record<string, number> = {};
    const draw = () => {
      const now = player.current?.levels();
      if (now)
        for (const m of band.members) {
          const v = (last[m.part] = Math.max(now[m.part], (last[m.part] ?? 0) * 0.86));
          lamps[m.id]?.style.setProperty("transform", `scale(${(0.72 + v * 0.9).toFixed(3)})`);
        }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      for (const el of Object.values(lamps)) el?.style.removeProperty("transform");
    };
  }, [playing, seen, band.members, player]);

  if (!room || !show) return <div ref={box} className={cn("relative aspect-[18.4/23]", className)} />;

  const place = outside ? queueSpot(room, queue) : spot;
  const toRoom = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return settle(room, { x: ((e.clientX - r.left) / r.width) * view.w - ox, y: ((e.clientY - r.top) / r.height) * view.h - TOP });
  };
  const down = (e: PointerEvent, mark: boolean) => {
    if (outside || off || (e.pointerType === "mouse" && e.button !== 0)) return;
    // A finger on the bare floor may be scrolling the page: only the cross itself is dragged by touch.
    if (!mark && e.pointerType === "touch") return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (mark || e.pointerType === "mouse") {
      setHeld(true);
      if (!mark) onSpot(toRoom(e));
    }
  };
  const move = (e: PointerEvent) => held && onSpot(toRoom(e));
  const up = () => setHeld(false);
  const s = stageBox(room);
  const door = room.width * room.door;
  const rule = view.w < 13 ? 2 : 5;
  const slide = (axis: "x" | "y") => (e: ChangeEvent<HTMLInputElement>) => {
    const to = { ...spot, [axis]: Number(e.target.value) };
    const from = spot;
    const landed = settle(room, to);
    // A step into a pillar goes on past it instead of bouncing back.
    onSpot(Math.abs(landed[axis] - from[axis]) < 0.05 ? settle(room, { ...to, [axis]: to[axis] + Math.sign(to[axis] - from[axis]) * 0.9 }) : landed);
  };
  const said = hearing(room, band.members, spot);
  const input = "pointer-events-none absolute inset-0 m-0 size-full cursor-grab appearance-none rounded-full bg-transparent outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--ring) [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:opacity-0";

  return (
    <div
      ref={box}
      data-floor=""
      data-spot={outside ? "queue" : `${spot.x.toFixed(1)},${spot.y.toFixed(1)}`}
      onPointerDown={(e) => down(e, false)}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={(e) => {
        // A tap that did not turn into a scroll.
        if (!outside && !off && (e.nativeEvent as unknown as PointerEvent).pointerType === "touch") onSpot(toRoom(e as unknown as PointerEvent));
      }}
      className={cn("relative aspect-[18.4/23] select-none", !outside && !off && "cursor-crosshair", className)}
    >
      <svg viewBox={`0 0 ${view.w} ${view.h}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
        <g key={show.id} transform={`translate(${ox} ${TOP})`} className="su-band-in">
          <path d={`M0 0H${room.width}V${room.depth}H0Z`} fill={off ? "var(--floor-off)" : "var(--floor)"} />
          <path d={`M${s.x} 0h${s.w}v${s.h}h-${s.w}Z`} fill={off ? "var(--stage-off)" : "var(--stage)"} />
          {!off &&
            band.members.map((m) => {
              const at = standsAt(room, m.at);
              return (
                <g key={m.id} transform={`translate(${at.x} ${at.y})`}>
                  <circle
                    ref={(el) => {
                      glow.current[m.id] = el;
                    }}
                    r="1.7"
                    fill={`url(#su-band-${m.part})`}
                    opacity={playing ? 0.95 : 0.5}
                    style={{ transform: "scale(.72)" }}
                  />
                </g>
              );
            })}
          {room.bar && <path d={`M${room.bar[0]} ${room.bar[1]}h${room.bar[2]}v${room.bar[3]}h-${room.bar[2]}Z`} fill="var(--stage)" stroke="var(--wall)" strokeWidth=".07" />}
          {(room.pillars ?? []).map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="var(--wall)" />
          ))}
          <g fill="none" stroke="var(--crowd)" strokeWidth=".42" strokeLinecap="round">
            {crowd.map((d, i) => (
              <path key={i} d={d} className={cn(playing && seen && !outside && "su-band-bob")} style={{ animationDuration: `${(beat * 2).toFixed(3)}s`, animationDelay: `${(-i * beat * 0.31).toFixed(3)}s` }} />
            ))}
            {show.waiting && !show.cancelled && <path d={dots(Array.from({ length: Math.min(show.waiting, 28) }, (_, i) => queueSpot(room, i)).filter((_, i) => i !== queue))} />}
          </g>
          {/* The walls are white tape, open at the door. */}
          <path d={`M${door - 0.65} ${room.depth}H0V0H${room.width}V${room.depth}H${door + 0.65}`} fill="none" stroke="var(--wall)" strokeWidth=".14" />
          <path d={`M${door - 0.65} ${room.depth}a1.3 1.3 0 0 0 1.3 1.3V${room.depth}`} fill="none" stroke="var(--wall)" strokeWidth=".05" />
          <path d={`M${s.x} ${s.h}h${s.w}`} stroke="var(--wall)" strokeWidth=".08" strokeDasharray=".3 .2" />
          {!off &&
            band.members.map((m) => {
              const at = standsAt(room, m.at);
              return (
                <g key={m.id} transform={`translate(${at.x} ${at.y})`}>
                  <Musician part={m.part} />
                </g>
              );
            })}
        </g>
        {/* A measure, so a cellar and an engine shed can be told apart. */}
        <g transform={`translate(0.3 ${view.h - 0.35})`} className="@max-[60rem]/band:hidden">
          <path d={`M0 -.2V.1H${rule}V-.2`} fill="none" stroke="var(--muted-foreground)" strokeWidth=".06" />
          <text x={rule / 2} y="-.25" textAnchor="middle" fontSize=".42" fill="var(--muted-foreground)">
            {rule} m
          </text>
        </g>
        <defs>
          {(["drums", "bass", "guitar", "organ"] as const).map((p) => (
            <radialGradient key={p} id={`su-band-${p}`}>
              <stop offset="0" stopColor={TAPE[p]} stopOpacity=".75" />
              <stop offset="1" stopColor={TAPE[p]} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
      </svg>

      {!off && (
        <div className={cn("pointer-events-none absolute inset-0", !held && "transition-transform duration-300 ease-(--su-ease-out) motion-reduce:transition-none")} style={{ transform: `translate(${((ox + place.x) / view.w) * 100}%, ${((TOP + place.y) / view.h) * 100}%)` }}>
          <div onPointerDown={(e) => down(e, true)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={(e) => e.stopPropagation()} className={cn("pointer-events-auto absolute top-0 left-0 size-11 -translate-1/2 rounded-full", outside ? "cursor-default" : held ? "cursor-grabbing touch-none" : "cursor-grab touch-none")}>
            {!outside && (
              <>
                <input type="range" aria-label="You: left to right" min={0.35} max={room.width - 0.35} step={0.1} value={spot.x} onChange={slide("x")} aria-valuetext={`${spot.x.toFixed(0)} m from the left wall. ${said}`} className={input} />
                <input type="range" aria-label="You: from the stage to the door" min={0.35} max={room.depth - 0.35} step={0.1} value={spot.y} onChange={slide("y")} onKeyDown={(e) => {
                    // Down is away from the stage, the way it is drawn.
                    const by = { ArrowUp: -0.3, ArrowDown: 0.3, PageUp: -2, PageDown: 2 }[e.key];
                    if (!by) return;
                    e.preventDefault();
                    const landed = settle(room, { x: spot.x, y: spot.y + by });
                    onSpot(Math.abs(landed.y - spot.y) < 0.05 ? settle(room, { x: spot.x, y: spot.y + by * 4 }) : landed);
                  }} aria-valuetext={said} className={input} />
              </>
            )}
            <svg viewBox="0 0 44 44" aria-hidden="true" className={cn("pointer-events-none absolute inset-0 size-full transition-transform duration-150 motion-reduce:transition-none", held && "scale-125")}>
              <g fill="var(--you)" stroke="var(--floor)" strokeWidth="1.5">
                <path d="M18.5 8h7v28h-7Z" transform="rotate(45 22 22)" />
                <path d="M18.5 8h7v28h-7Z" transform="rotate(-45 22 22)" />
              </g>
            </svg>
            <span aria-hidden="true" className={cn("pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-[3px] bg-(--you) px-1.5 py-0.5 text-[12px] leading-none font-bold text-(--floor)", ox + place.x > view.w * 0.82 ? "right-full" : "left-full")}>You</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** The four players as a legend, each bar as long as that player is loud from here. */
export function Ears({ band, show, spot, outside }: { band: Band; show: Show; spot: Spot; outside: boolean }) {
  const mix = mixAt(show.room, band.members, spot, outside);
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-[13px] @min-[30rem]/band:grid-cols-4">
      {band.members.map((m) => {
        const gain = show.cancelled ? 0 : (mix.parts[m.part]?.gain ?? 0);
        return (
          <li key={m.id} className="min-w-0">
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{m.name}</span>
              <span className="text-muted-foreground">{m.plays}</span>
            </span>
            <span aria-hidden="true" className="mt-1 block h-1.5 bg-[color-mix(in_srgb,var(--foreground)_16%,transparent)]">
              <span className="block h-full origin-left transition-transform duration-150 motion-reduce:transition-none" style={{ background: TAPE[m.part], transform: `scaleX(${Math.min(1, gain * 0.95).toFixed(3)})` }} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

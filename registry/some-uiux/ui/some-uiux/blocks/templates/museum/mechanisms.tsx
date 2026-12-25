"use client";
/** @registry part-of="template-museum" */
/* Three locks cut open, each worked by hand. The drawings follow the mechanism: nothing opens unless the parts are where they have to be. */
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import type { LockObject } from "./museum-data";

const Said = ({ children }: { children: ReactNode }) => (
  <p role="status" className="min-h-[2.75em] text-[15px] leading-snug font-medium">
    {children}
  </p>
);
const MOVE = "transition-transform duration-500 ease-(--su-ease-out) motion-reduce:transition-none";

/* ── Pins ── */

const PIN_X = [176, 232, 288, 344, 400];
const SHEAR = 150;
const REST = 226;
/** Height of each cut above the resting place of a pin. */
const CUTS = { hers: [34, 12, 44, 22, 38], other: [20, 38, 26, 40, 12] } as const;
type KeyName = keyof typeof CUTS;
/** A pin is as long as it takes to reach the shear line on top of the right key. */
const PIN_LENGTH = CUTS.hers.map((c) => REST - c - SHEAR);
const TRAVEL = 330;

/** How high the key lifts at a place along it, measured from the first pin's seat; past the tip there is no key. */
export function lift(cuts: readonly number[], s: number): number {
  // Seats are 56 apart and flat for 16; the tip rises over 24.
  const points: [number, number][] = [...cuts.flatMap((c, i): [number, number][] => [[i * 56 - 8, c], [i * 56 + 8, c]]), [4 * 56 + 34, 0]];
  if (s >= 4 * 56 + 34) return 0;
  if (s <= -8) return s < -28 ? 48 : (cuts[0] ?? 0);
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    if (s <= x1) return y0 + ((y1 - y0) * (s - x0)) / (x1 - x0 || 1);
  }
  return 0;
}

export function PinLock() {
  const [key, setKey] = useState<KeyName>("other");
  const [pushed, setPushed] = useState(0);
  const [turned, setTurned] = useState(false);
  const cuts = CUTS[key];
  const out = (1 - pushed / 100) * TRAVEL;
  const pins = PIN_X.map((x, i) => {
    const bottom = REST - lift(cuts, i * 56 + out);
    const top = bottom - PIN_LENGTH[i]!;
    return { x, bottom, top, right: Math.abs(top - SHEAR) < 1.5 };
  });
  const aligned = pins.filter((p) => p.right).length;
  const opens = pushed === 100 && aligned === 5;
  // The key's own outline, from the tip on the right to the shoulder on the left.
  const outline = Array.from({ length: 80 }, (_, i) => {
    const s = -28 + (i / 79) * 288;
    return `${(PIN_X[0]! + s).toFixed(1)} ${(REST - lift(cuts, s)).toFixed(1)}`;
  }).join("L");

  return (
    <div>
      <svg viewBox="0 0 640 300" role="img" aria-label={turned ? "The barrel has turned and the bolt is drawn back." : `A lock cut open: ${aligned} of five pins break on the line.`} className="block w-full overflow-hidden">
        <path d="M118 34h330v234H118Z" fill="var(--cut)" />
        <path d={`M118 ${SHEAR}h330v96H118Z`} fill="var(--barrel)" />
        <path d="M118 188h330v44H118Z" fill="var(--keyway)" />
        {/* The bolt, drawn back when the barrel has gone round. */}
        <g className={MOVE} style={{ transform: turned ? "translateX(-62px)" : "none" }}>
          <path d="M456 176h116l18 22v28H456Z" fill="url(#su-ward-steel)" />
        </g>
        <path d="M448 34h34v130h-34ZM448 238h34v30h-34Z" fill="var(--cut)" />
        <path d="M560 20h50v148h-50ZM560 234h50v60h-50Z" fill="var(--frame)" />
        {pins.map((p) => (
          <g key={p.x}>
            <path d={`M${p.x - 11} 46h22V${REST + 5}h-22Z`} fill="var(--keyway)" />
            <path d={`M${p.x - 11} 48${Array.from({ length: 6 }, (_, i) => `L${p.x + (i % 2 ? -8 : 8)} ${(48 + ((i + 0.5) * (p.top - 48 - 48)) / 6).toFixed(1)}`).join("")}L${p.x} ${(p.top - 48).toFixed(1)}`} fill="none" stroke="var(--spring)" strokeWidth="2.6" strokeLinejoin="round" />
            <path d={`M${p.x - 9} ${(p.top - 48).toFixed(1)}h18v46h-18Z`} fill="url(#su-ward-steel)" />
            <path d={`M${p.x - 9} ${p.top.toFixed(1)}h18V${(p.bottom - 7).toFixed(1)}L${p.x} ${p.bottom.toFixed(1)}L${p.x - 9} ${(p.bottom - 7).toFixed(1)}Z`} fill={p.right ? "var(--good)" : "var(--copper)"} />
          </g>
        ))}
        <path d={`M112 ${SHEAR}h342`} stroke="var(--line)" strokeWidth="2" strokeDasharray="7 5" />
        <g style={{ transform: `translateX(${-out}px)` }}>
          <path d={`M${outline}L434 244L148 244Z`} fill="url(#su-ward-brass)" />
          <path fillRule="evenodd" d="M150 172v78H96a46 46 0 1 1 0-78Zm-88 21a18 18 0 1 0 0 36a18 18 0 1 0 0-36Z" fill="url(#su-ward-brass)" />
        </g>
        {/* Turned a quarter, the barrel shows its blank side. */}
        <path d={`M118 ${SHEAR}h330v96H118Z`} fill="var(--barrel)" className="transition-opacity duration-500 motion-reduce:transition-none" opacity={turned ? 1 : 0} />
      </svg>
      <div className="mt-4 grid gap-x-8 gap-y-4 @min-[52rem]/ward:grid-cols-[auto_minmax(0,1fr)_auto] @min-[52rem]/ward:items-end">
        <SegmentedControl
          aria-label="Key"
          value={key}
          onValueChange={(k) => {
            setKey(k as KeyName);
            setPushed(0);
            setTurned(false);
          }}
          options={[
            { value: "other", label: "A key from the drawer" },
            { value: "hers", label: "Its own key" },
          ]}
        />
        <Slider
          label="Push the key in"
          value={pushed}
          onValueChange={(v) => {
            setPushed(v);
            setTurned(false);
          }}
          formatValue={(v) => (v === 0 ? "outside" : v === 100 ? "all the way" : `${v}%`)}
        />
        <Button size="lg" variant={opens ? "primary" : "secondary"} aria-disabled={!opens || undefined} onClick={() => opens && setTurned((t) => !t)} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60">
          {turned ? "Turn it back" : "Turn the key"}
        </Button>
      </div>
      <div className="mt-4">
        <Said>{turned ? "It turns, and the bolt goes back." : opens ? "All five breaks are on the line. Turn it." : pushed === 100 ? `${aligned ? `${aligned} of five` : "None of the five"} on the line. The barrel won’t move for this key.` : pushed > 0 ? "The pins ride up and down over the cuts as the key goes in." : "With no key, the steel pins hang across the dashed line and hold the barrel."}</Said>
      </div>
    </div>
  );
}

/* ── Letters ── */

/** Six letters a ring, the right one among them and never first. */
export function ringsFor(word: string): string[][] {
  const pool = "RTKMESAOLDNBIGPU";
  return [...word.toUpperCase()].map((letter, i) => {
    const others = [...pool.slice((i * 5) % pool.length), ...pool].filter((c, n, all) => c !== letter && all.indexOf(c) === n).slice(0, 5);
    const at = 1 + ((i * 3 + 2) % 5);
    return [...others.slice(0, at), letter, ...others.slice(at)];
  });
}

export function LetterLock({ word }: { word: string }) {
  const rings = ringsFor(word);
  const answer = rings.map((r, i) => r.indexOf(word.toUpperCase()[i] ?? ""));
  // Turns are counted on, not wrapped, so a ring always rolls the way it was pushed.
  const [at, setAt] = useState<number[]>(() => rings.map(() => 0));
  const [pulled, setPulled] = useState(false);
  const [shown, setShown] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const face = (i: number) => (((at[i] ?? 0) % 6) + 6) % 6;
  const right = answer.filter((a, i) => face(i) === a).length;
  const opens = right === rings.length;
  const turn = (i: number, by: number) => {
    setPulled(false);
    setAt((all) => all.map((v, n) => (n === i ? v + by : v)));
  };
  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const letter = e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey ? rings[i]!.indexOf(e.key.toUpperCase()) : -1;
    if (e.key === "ArrowUp") turn(i, 1);
    else if (e.key === "ArrowDown") turn(i, -1);
    else if (letter >= 0) turn(i, letter - face(i));
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") row.current?.querySelectorAll<HTMLElement>("[role=spinbutton]")[i + (e.key === "ArrowRight" ? 1 : -1)]?.focus();
    else return;
    e.preventDefault();
  };

  return (
    <div>
      <div className="relative py-2">
        {/* The rod runs behind the rings and comes out to the right. */}
        <div aria-hidden="true" className={cn("absolute top-[3.75rem] right-[4%] left-[4%] h-7 rounded-[4px] bg-(--steel) shadow-[inset_0_5px_0_var(--steel-hi),inset_0_-6px_0_var(--steel-lo)]", MOVE)} style={{ transform: pulled ? "translateX(9%)" : "none" }} />
        <div aria-hidden="true" className="absolute top-3 left-0 h-31 w-[9%] rounded-[6px] bg-(--cut)" />
        <div aria-hidden="true" className={cn("absolute top-3 right-0 h-31 w-[9%] rounded-[6px] bg-(--cut)", MOVE)} style={{ transform: pulled ? "translateX(0)" : "none" }} />
        <div ref={row} role="group" aria-label="Rings" className="relative mx-[11%] grid gap-1.5" style={{ gridTemplateColumns: `repeat(${rings.length}, minmax(0, 1fr))` }}>
          {rings.map((ring, i) => (
            <div key={i} className="grid min-w-0 justify-items-stretch text-center">
              <div
                role="spinbutton"
                tabIndex={0}
                aria-label={`Ring ${i + 1}`}
                aria-valuenow={face(i) + 1}
                aria-valuemin={1}
                aria-valuemax={6}
                aria-valuetext={ring[face(i)]}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cn("relative h-28 overflow-hidden rounded-[5px] bg-(--brass) shadow-[inset_0_20px_16px_-12px_var(--brass-lo),inset_0_-20px_16px_-12px_var(--brass-lo)] select-none", focusRing)}
              >
                {[-2, -1, 0, 1, 2].map((d) => {
                  const n = (at[i] ?? 0) + d;
                  return (
                    <span key={n} aria-hidden="true" className="absolute inset-x-0 top-1/2 -mt-5 h-10 font-(family-name:--display) text-[30px] leading-10 font-medium text-(--stamp) transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none" style={{ transform: `translateY(${-d * 38}px) scaleY(${d ? 0.72 : 1})`, opacity: Math.abs(d) > 1 ? 0 : d ? 0.42 : 1 }}>
                      {ring[((n % 6) + 6) % 6]}
                    </span>
                  );
                })}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1">
                <button type="button" tabIndex={-1} aria-label={`Ring ${i + 1}, next letter`} onClick={() => turn(i, 1)} className="grid h-10 cursor-pointer place-items-center rounded-[min(5px,calc(var(--radius,1rem)*99))] bg-muted hover:bg-[color-mix(in_srgb,var(--muted)_85%,var(--foreground))]">
                  <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3">
                    <path d="M2 8l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  </svg>
                </button>
                <button type="button" tabIndex={-1} aria-label={`Ring ${i + 1}, letter before`} onClick={() => turn(i, -1)} className="grid h-10 cursor-pointer place-items-center rounded-[min(5px,calc(var(--radius,1rem)*99))] bg-muted hover:bg-[color-mix(in_srgb,var(--muted)_85%,var(--foreground))]">
                  <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3">
                    <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  </svg>
                </button>
              </div>
              {/* The same ring seen from the end: the notch has to be on top for the rod's fin. */}
              <svg viewBox="0 0 60 60" aria-hidden="true" className="mx-auto mt-3 w-full max-w-15">
                <g className="transition-transform duration-200 ease-out motion-reduce:transition-none" style={{ transform: `rotate(${((at[i] ?? 0) - answer[i]!) * 60}deg)`, transformOrigin: "30px 30px" }}>
                  <path fillRule="evenodd" d="M30 3a27 27 0 1 1 0 54a27 27 0 1 1 0-54ZM25 9v10a12 12 0 1 0 10 0V9Z" fill={face(i) === answer[i] ? "var(--good)" : "url(#su-ward-brass)"} />
                </g>
                <path d="M27.5 11h5v12h-5Z" fill="var(--steel-lo)" />
                <circle cx="30" cy="30" r="8.5" fill="var(--steel)" />
              </svg>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button size="lg" variant={opens ? "primary" : "secondary"} aria-disabled={!opens || undefined} onClick={() => opens && setPulled((p) => !p)} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60">
          {pulled ? "Push it back" : "Pull the rod"}
        </Button>
        {!opens && (
          <Button
            size="lg"
            variant="ghost"
            onClick={() => {
              if (shown) setAt((all) => all.map((v, i) => v + answer[i]! - (((v % 6) + 6) % 6)));
              setShown(true);
            }}
          >
            {shown ? "Set it for me" : "Give up"}
          </Button>
        )}
      </div>
      <div className="mt-4">
        <Said>{pulled ? "The rod slides out, and the caddy opens." : opens ? "Four notches on top. Pull the rod." : shown ? `The word is ${word.toUpperCase()}.` : right ? `${right} of ${rings.length} notches on top.` : "Turn the rings until every notch is on top."}</Said>
      </div>
    </div>
  );
}

/* ── Wards ── */

const WARDS = [
  { r: 76, from: 52, to: 214, name: "inner" },
  { r: 118, from: 128, to: 286, name: "outer" },
] as const;
const CHEST_KEYS = [
  { value: "a", label: "First", slots: [118] },
  { value: "b", label: "Second", slots: [76, 118] },
  { value: "c", label: "Third", slots: [76, 97] },
] as const;
/** Half the thickness of the bit, and how far it reaches from the shaft. */
const HALF = 11;
const REACH = 142;
const ROUND = 355;
/** The first ward a key has no slot for, and the angle at which the side of the bit meets it. */
export function stopsAt(slots: readonly number[]): { angle: number; ward: string | null } {
  const hit = WARDS.filter((w) => !slots.includes(w.r)).sort((a, b) => a.from - b.from)[0];
  return hit ? { angle: Math.floor(hit.from - (Math.asin(HALF / hit.r) * 180) / Math.PI), ward: hit.name } : { angle: ROUND, ward: null };
}
/** How far the bolt has been pushed: nothing until the bit, coming round from the right, meets the lug under it. */
export function drawn(angle: number): number {
  const a = ((angle + 180) * Math.PI) / 180;
  return angle < 270 ? 0 : Math.max(0, 70 - (HALF * Math.cos(a) + REACH * Math.sin(a)));
}

const polar = (r: number, deg: number) => `${(200 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)} ${(200 - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}`;

export function WardLock() {
  const [which, setWhich] = useState<string>("a");
  const [asked, setAsked] = useState(0);
  const key = CHEST_KEYS.find((k) => k.value === which) ?? CHEST_KEYS[0];
  const stop = stopsAt(key.slots);
  const angle = Math.min(asked, stop.angle);
  const blocked = asked > stop.angle;
  const back = drawn(angle);
  const thrown = angle >= 350;
  // The bit is one bar from the shaft out, narrowed where a slot lets a ward through.
  const bit = (() => {
    const half = HALF;
    let d = `M-${half} -22`;
    for (const r of key.slots) d += `L-${half} -${r - 6}L-4 -${r - 6}L-4 -${r + 6}L-${half} -${r + 6}`;
    d += `L-${half} -${REACH}L${half} -${REACH}`;
    for (const r of [...key.slots].reverse()) d += `L${half} -${r + 6}L4 -${r + 6}L4 -${r - 6}L${half} -${r - 6}`;
    return `${d}L${half} -22Z`;
  })();

  return (
    <div>
      <svg viewBox="0 0 520 420" role="img" aria-label={thrown ? "The key has gone round and the bolt is back." : blocked ? `The key stands against the ${stop.ward} ward.` : `The key is turned ${angle} degrees.`} className="mx-auto block w-full max-w-[30rem] overflow-hidden">
        <path d="M20 14h360v392H20Z" fill="var(--iron)" />
        {[
          [36, 30],
          [364, 30],
          [36, 392],
          [364, 392],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="var(--iron-hi)" />
        ))}
        <path d="M440 0h64v420h-64Z" fill="var(--frame)" />
        <path d="M440 341h34v44h-34Z" fill="var(--keyway)" />
        {/* The bolt runs under the keyhole. Its lug stands up where the bit comes past, and only there. */}
        <path d="M236 346V324h34v22h198v34H214v-34Z" fill="url(#su-ward-steel)" style={{ transform: `translateX(${-back}px)` }} />
        {/* The key goes in with its bit hanging down, so every angle here counts from the bottom. */}
        {WARDS.map((w) => (
          <path key={w.r} d={`M${polar(w.r, w.from + 180)}A${w.r} ${w.r} 0 0 1 ${polar(w.r, w.to + 180)}`} fill="none" stroke={blocked && stop.ward === w.name ? "var(--picked)" : "var(--ward)"} strokeWidth="9" />
        ))}
        <g style={{ transform: `translate(200px, 200px) rotate(${angle + 180}deg)` }}>
          <path d={bit} fill="url(#su-ward-brass)" />
          <circle r="24" fill="url(#su-ward-brass)" />
          <circle r="9" fill="var(--iron)" />
        </g>
      </svg>
      <div className="mt-4 grid gap-4">
        <SegmentedControl
          aria-label="Key from the chest"
          value={which}
          onValueChange={(v) => {
            setWhich(v);
            setAsked(0);
          }}
          options={CHEST_KEYS.map((k) => ({ value: k.value, label: k.label }))}
          className="w-full"
        />
        {/* The hand feels the ward: the slider stops where the key does. */}
        <Slider label="Turn it" value={asked} min={0} max={ROUND} step={5} onValueChange={(v) => setAsked(Math.min(v, Math.ceil(stop.angle / 5) * 5))} formatValue={() => `${angle}°`} />
        <Said>{thrown ? "Past both wards. The bit catches the bolt and draws it back." : blocked ? `It stops at the ${stop.ward} ward: no slot there in this key.` : angle > 0 ? "Going round." : "Turn it clockwise and see how far it gets."}</Said>
      </div>
    </div>
  );
}

export function Mechanism({ object }: { object: LockObject }) {
  if (object.kind === "pins") return <PinLock />;
  if (object.kind === "wards") return <WardLock />;
  return <LetterLock word={object.word ?? "LOCK"} />;
}

"use client";
/** @registry part-of="template-charity" */
/**
 * The washing line, which is how the page counts. One piece of laundry is one unit of what the charity does, so the
 * number on the line is always the number in the sentence. Lines fill from the front; more hang behind, smaller. A last
 * piece in outline is a unit that is only partly paid for.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type Garment = "shirt" | "tee" | "trousers" | "towel" | "socks" | "dress" | "jumper" | "pillowcase" | "pyjamas" | "babygrow" | "bib" | "mitts" | "apron" | "shorts";

const SHADE = "rgb(10 16 48 / .16)";

/** A piece of laundry hung from (0, 0): about 80 wide and 110 long. */
export function Laundry({ kind, main, trim, ghost }: { kind: Garment; main: string; trim: string; ghost?: boolean }) {
  const a = ghost ? "none" : main;
  const line = ghost ? { stroke: "currentColor", strokeWidth: 2.5, strokeDasharray: "7 6" } : {};
  const mark = { fill: "none", stroke: ghost ? "none" : trim, strokeWidth: 5 };
  const fold = { fill: "none", stroke: ghost ? "none" : SHADE, strokeWidth: 2.5 };
  switch (kind) {
    case "shirt":
      return (
        <>
          <path d="M-24-2-46 58l16 7 9-25v68q21 6 42 0V40l9 25 16-7L24-2Q0 12-24-2Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M0 6v100" {...fold} />
          <path d="M-12 1 0 14 12 1" {...mark} strokeWidth="4" />
        </>
      );
    case "tee":
      return (
        <>
          <path d="M-22-2-44 26l14 12 9-9v68q21 5 42 0V29l9 9 14-12L22-2Q0 14-22-2Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-21 50h42M-21 62h42" {...mark} />
        </>
      );
    case "jumper":
      return (
        <>
          <path d="M-24-2-48 68l17 6 10-26v54q21 6 42 0V48l10 26 17-6L24-2Q0 13-24-2Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-21 32l7-7 7 7 7-7 7 7 7-7 7 7M-21 96h42" {...mark} />
        </>
      );
    case "trousers":
      return (
        <>
          <path d="M-22-2h44l5 116H6L0 34-6 114h-21Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-21 8h42" {...mark} strokeWidth="4" />
        </>
      );
    case "shorts":
      return (
        <>
          <path d="M-26-2h52l8 58H6L0 26-6 56h-28Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-31 46h22M31 46H9" {...mark} strokeWidth="4" />
        </>
      );
    case "towel":
      return (
        <>
          <path d="M-32-2h64v106h-64Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-32 78h64M-32 90h64" {...mark} />
        </>
      );
    case "pillowcase":
      return (
        <>
          <path d="M-36-2h72v62h-72Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-22 14h.1M0 14h.1M22 14h.1M-11 30h.1M11 30h.1M-22 46h.1M0 46h.1M22 46h.1" {...mark} strokeWidth="7" strokeLinecap="round" />
        </>
      );
    case "socks":
      return (
        <>
          <path d="M-28-2h18v44q0 7 6 11t2 12q-6 8-18 2-10-5-10-16Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M10-2h18v44q0 7 6 11t2 12q-6 8-18 2-10-5-10-16Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-28 8h18M10 8h18" {...mark} />
        </>
      );
    case "dress":
      return (
        <>
          <path d="M-20-2q20 14 40 0l-4 40 24 66q-40 12-80 0l24-66Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-16 38h32M-34 90q34 10 68 0" {...mark} strokeWidth="4" />
        </>
      );
    case "pyjamas":
      return (
        <>
          <path d="M-22-2h44l4 108H7L0 36l-7 70h-19Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-14 4v98M14 4v98" {...mark} strokeWidth="3" />
        </>
      );
    case "babygrow":
      return (
        <>
          <path d="M-18-2-36 28l11 8 8-9v34q-2 14-7 20l14 11q9-9 10-20 1 11 10 20l14-11q-5-6-7-20V27l8 9 11-8L18-2Q0 12-18-2Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M0 16h.1M0 30h.1M0 44h.1" {...mark} strokeWidth="6" strokeLinecap="round" />
        </>
      );
    case "bib":
      return (
        <>
          <path d="M-20-2q2 26 20 26T20-2q12 10 12 30 0 32-32 32t-32-32q0-20 12-30Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-16 42q16 10 32 0" {...mark} strokeWidth="4" />
        </>
      );
    case "mitts":
      return (
        <>
          <path d="M-28-2h16v18l8-4q6 6-2 14l-7 8q-4 12-14 8-10-3-8-18ZM28-2H12v18l-8-4q-6 6 2 14l7 8q4 12 14 8 10-3 8-18Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-28 6h16M12 6h16" {...mark} />
        </>
      );
    case "apron":
      return (
        <>
          <path d="M-16-2h32v34l18 10v62q-34 10-68 0V42l18-10Z" fill={a} {...line} strokeLinejoin="round" />
          <path d="M-15 62h30v22h-30Z" {...mark} strokeWidth="4" />
        </>
      );
  }
}

/** Where the pegs go: at the shoulders, or the corners of something flat. */
const PEGS: Record<Garment, number> = { shirt: 19, tee: 17, trousers: 16, towel: 26, socks: 19, dress: 15, jumper: 19, pillowcase: 30, pyjamas: 16, babygrow: 13, bib: 17, mitts: 20, apron: 11, shorts: 20 };

export interface Fabric {
  kind: Garment;
  main: string;
  trim: string;
}

const Peg = ({ x }: { x: number }) => <path d={`M${x - 3}-9h6l-1 17h-4Z`} fill="var(--peg)" stroke="rgb(10 16 48 / .35)" strokeWidth="1" />;

function Hung({ f, ghost }: { f: Fabric; ghost?: boolean }) {
  return (
    <>
      <Laundry kind={f.kind} main={f.main} trim={f.trim} ghost={ghost} />
      <Peg x={-PEGS[f.kind]} />
      <Peg x={PEGS[f.kind]} />
    </>
  );
}

/** Everything is a size smaller on a phone, where the line stays in view above the amount. */
const sizeAt = (width: number) => (width < 700 ? 0.74 : 1);

/** How many hang on each line at this width, front first. */
export function capacity(width: number): number[] {
  const front = Math.max(3, Math.floor((width - 36) / (104 * sizeAt(width))));
  return [front, Math.round(front * 1.32), Math.round(front * 1.7), Math.round(front * 2.15), Math.round(front * 2.7)];
}

/** The rows a count makes: full lines from the front, the rest on the next one, and what does not fit anywhere. */
export function hang(count: number, width: number): { rows: number[]; over: number } {
  let left = count;
  const rows: number[] = [];
  for (const c of capacity(width)) {
    rows.push(Math.min(left, c));
    left -= Math.min(left, c);
  }
  return { rows, over: left };
}

export interface WashingLineProps {
  /** Whole pieces. */
  count: number;
  /** One more in outline. */
  partial?: boolean;
  fabrics: readonly Fabric[];
  /** Said when the lines are full, with how many more there are. */
  more: (n: number) => string;
  className?: string;
}

const SCALE = [1, 0.76, 0.59, 0.465, 0.37];
const TOP = [152, 100, 63, 37, 18];
const HEIGHT = 304;

/** The yard: up to five lines, one behind another, with everything on them. Decorative; the sentence beside it has the number. */
export function WashingLine({ count, partial, fabrics, more, className }: WashingLineProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1280);
  const [seen, setSeen] = useState(true);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setWidth(Math.max(280, Math.round(el.clientWidth)));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Nothing swings where nobody looks.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const size = sizeAt(width);
  const height = Math.round(HEIGHT * size);
  const caps = useMemo(() => capacity(width), [width]);
  const { rows, over } = hang(count, width);
  // The outline goes where the next piece would hang.
  const ghostRow = partial && !over ? rows.findIndex((n, i) => n < (caps[i] ?? 0)) : -1;
  const used = Math.max(1, ghostRow + 1, rows.filter(Boolean).length);
  const starts = rows.map((_, r) => rows.slice(0, r).reduce((a, n) => a + n, 0));

  return (
    <div ref={box} aria-hidden="true" data-count={count} data-partial={partial || undefined} data-over={over || undefined} className={cn("relative", !seen && "[&_*]:[animation-play-state:paused]", className)}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} className="block overflow-visible">
        {rows
          .map((n, r) => ({ n, r }))
          .slice(0, used)
          .reverse()
          .map(({ n, r }) => {
            const all = n + (r === ghostRow ? 1 : 0);
            const cap = caps[r] ?? 1;
            // A few things on a single line hang close to you; the eye steps back when it fills.
            const near = used === 1 && all <= cap * 0.7 ? 1.42 : 1;
            const k = (SCALE[r] ?? 0.37) * near * size;
            const top = (near > 1 ? 74 : (TOP[r] ?? 18)) * size;
            const sag = (10 + 26 * (all / cap)) * k;
            const step = (width / cap) * near;
            // From the middle out, so a line with three things on it still hangs level.
            const from = (width - all * step) / 2;
            const y = (x: number) => top + 4 * sag * (x / width) * (1 - x / width);
            return (
              <g key={r} opacity={r === 0 ? 1 : 0.98 - r * 0.07}>
                <path d={`M-20 ${top}Q${width / 2} ${top + sag * 2} ${width + 20} ${top}`} fill="none" stroke="var(--cord)" strokeWidth={Math.max(1.2, 2.6 * k)} style={{ transition: "d 420ms cubic-bezier(.3,.8,.4,1)" }} />
                {Array.from({ length: all }, (_, i) => {
                  const at = (starts[r] ?? 0) + i;
                  const x = from + (i + 0.5) * step;
                  const f = fabrics[at % fabrics.length] as Fabric;
                  const lean = Math.atan((4 * sag * (1 - (2 * x) / width)) / width) * (180 / Math.PI);
                  const ghost = i >= n;
                  return (
                    <g key={at} className="su-line-spot" style={{ transform: `translate(${x.toFixed(1)}px,${y(x).toFixed(1)}px) rotate(${lean.toFixed(2)}deg) scale(${k})` }}>
                      <g className="su-line-drop" style={{ animationDelay: `${Math.min(i, 14) * 18}ms` }}>
                        <g className="su-line-sway" style={{ animationDelay: `${-((at * 733) % 4200)}ms`, animationDuration: `${3600 + ((at * 397) % 1500)}ms` }}>
                          <Hung f={f} ghost={ghost} />
                        </g>
                      </g>
                    </g>
                  );
                })}
              </g>
            );
          })}
      </svg>
      {over > 0 && <p className="absolute end-5 bottom-4 rounded-[4px] bg-(--yard-ink) px-2.5 py-1 text-[15px] font-semibold text-(--yard)">{more(over)}</p>}
    </div>
  );
}

export interface PegRowProps {
  /** One entry per place, in order: taken, yours, or free. */
  places: { state: "taken" | "yours" | "free"; key: string }[];
  fabrics: readonly Fabric[];
  /** Shifts the laundry, so rows do not look alike. */
  seed: number;
  className?: string;
}

/** A short line with a pair of pegs for every place on a shift: something on it when it is taken, bare when it is free. */
export function PegRow({ places, fabrics, seed, className }: PegRowProps) {
  const gap = 46;
  const w = places.length * gap + 16;
  return (
    <svg viewBox={`0 0 ${w} 70`} width={w} height="70" aria-hidden="true" className={cn("block max-w-full overflow-visible", className)}>
      <path d={`M0 12Q${w / 2} 24 ${w} 12`} fill="none" stroke="var(--cord-quiet)" strokeWidth="2" />
      {places.map((p, i) => {
        const x = 8 + (i + 0.5) * gap;
        const f = fabrics[(seed * 3 + i) % fabrics.length] as Fabric;
        const y = 12 + 24 * (x / w) * (1 - x / w);
        return (
          <g key={p.key} transform={`translate(${x} ${y})`}>
            {p.state === "free" ? (
              <>
                <path d="M-11-6h5l-1 14h-3Z" fill="var(--peg)" stroke="rgb(10 16 48 / .35)" strokeWidth="1" />
                <path d="M6-6h5l-1 14H7Z" fill="var(--peg)" stroke="rgb(10 16 48 / .35)" strokeWidth="1" />
              </>
            ) : (
              <g transform="scale(.46)">
                <g className={p.state === "taken" ? undefined : "su-line-drop"}>
                  <Hung f={p.state === "taken" ? { ...f, main: "var(--taken)", trim: "var(--taken-trim)" } : { ...f, main: "var(--mine)", trim: "var(--mine-trim)" }} />
                </g>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

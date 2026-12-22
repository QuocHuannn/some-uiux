/** @registry part-of="template-property-listings" */

/**
 * Facade draws the front of a house from a few numbers, in metres, so every front on the page can share one scale.
 * Shutters are the state: the storeys that belong to the home swing open when the home fits, everything else stays
 * shut. FACADE_CSS holds the paint (mixed darker at night, paler when shut out) and the swing of the leaves.
 */
import type { CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Building } from "./property-listings-data";

const STOREY = 3.1;
const PLINTH = 0.35;
const EAVE = 0.55;
const ROOF: Record<Building["roof"], (w: number) => number> = { hip: () => 2.3, gable: () => 2.1, front: (w) => w * 0.36, flat: () => 0.7, mansard: () => 3.2 };

/** Height of a front in metres, roof and chimney included. */
export const facadeHeight = (b: Building) => PLINTH + b.storeys * STOREY + ROOF[b.roof](b.w) + 0.5;
export const facadeWidth = (b: Building) => b.w + EAVE * 2;

export const FACADE_CSS = `
[data-su-facade]{--day:100%;--ink:#17323a;--glass:#3b5f69;--frame:#fbfaf5;--stone:#cfc8b8;--shade:#6d7f80;--mist:#d9e3e1;--night:#0a1c27}
:where(.dark) [data-su-facade],[data-theme="dark"] [data-su-facade]{--day:50%;--glass:#12303c;--frame:#8d9a94;--stone:#4b5c61;--shade:#081821;--mist:#112a35;--ink:#06141c}
[data-theme="light"] [data-su-facade]{--day:100%;--ink:#17323a;--glass:#3b5f69;--frame:#fbfaf5;--stone:#cfc8b8;--shade:#6d7f80;--mist:#d9e3e1}
[data-su-facade] .wall{fill:color-mix(in oklab,var(--w) var(--day),var(--night))}
[data-su-facade] .shut{fill:color-mix(in oklab,var(--s) calc(var(--day) + 12%),var(--night))}
[data-su-facade] .tile{fill:color-mix(in oklab,var(--t) var(--day),var(--night))}
[data-su-facade] :is(.wall,.shut,.tile,.stone,.frame,.pane){transition:fill .35s}
[data-su-facade] .stone{fill:var(--stone)} [data-su-facade] .frame{fill:var(--frame)} [data-su-facade] .pane{fill:var(--glass)} [data-su-facade] .void{fill:var(--shade)}
[data-su-facade] .line{stroke:var(--ink);fill:none;opacity:.55}
[data-su-facade=shut] .wall{fill:color-mix(in oklab,color-mix(in oklab,var(--w) var(--day),var(--night)) 30%,var(--mist))}
[data-su-facade=shut] .shut{fill:color-mix(in oklab,color-mix(in oklab,var(--s) var(--day),var(--night)) 34%,var(--mist))}
[data-su-facade=shut] .tile{fill:color-mix(in oklab,color-mix(in oklab,var(--t) var(--day),var(--night)) 30%,var(--mist))}
[data-su-facade=shut] :is(.stone,.void,.frame){fill:color-mix(in oklab,var(--stone) 45%,var(--mist))}
[data-su-facade] .leaf{transform-box:fill-box;transition:transform .42s cubic-bezier(.3,1.25,.5,1),fill .35s}
[data-su-facade] .leaf.l{transform-origin:0 50%} [data-su-facade] .leaf.r{transform-origin:100% 50%}
[data-su-facade=open] .own .leaf{transform:scaleX(-.86)}
:where(.dark) [data-su-facade=open] .own .pane,[data-theme="dark"] [data-su-facade=open] .own .pane{fill:#ffcf73}
[data-theme="light"] [data-su-facade=open] .own .pane{fill:var(--glass)}
@media (prefers-reduced-motion:reduce){[data-su-facade] *{transition:none!important}}`;

/** Louvres, drawn only where they are big enough to read. */
function Louvres({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const n = Math.floor(h / 0.22);
  return <path d={Array.from({ length: n - 1 }, (_, i) => `M${x + 0.07} ${y + ((i + 1) * h) / n}h${w - 0.14}`).join("")} className="line" strokeWidth="0.03" />;
}

export interface FacadeProps {
  building: Building;
  open: boolean;
  /** Louvres, sills and glazing bars: for a front shown large. */
  detail?: boolean;
  /** Pixels per metre as a CSS length. Default the --m variable of the page around it. */
  scale?: string;
  className?: string;
}

export function Facade({ building: b, open, detail, scale = "var(--m)", className }: FacadeProps) {
  const H = facadeHeight(b);
  const W = facadeWidth(b);
  const wallTop = H - PLINTH - b.storeys * STOREY;
  const door = b.door ?? Math.floor(b.bays / 2);
  const step = b.w / b.bays;
  const cx = (i: number) => EAVE + step * (i + 0.5);
  const own = (s: number) => s >= b.own[0] && s <= b.own[1];
  const roofH = ROOF[b.roof](b.w);
  const l = EAVE;
  const r = EAVE + b.w;

  const windowAt = (s: number, i: number, tall = false) => {
    const w = Math.min(1.1, step * 0.42);
    const h = tall ? 2.25 : 1.65;
    const base = H - PLINTH - s * STOREY;
    const x = cx(i) - w / 2;
    const y = base - (tall ? 0.08 : 0.85) - h;
    const leaf = w / 2;
    return (
      <g key={`${s}-${i}`} className={own(s) ? "own" : undefined}>
        <rect x={x - 0.09} y={y - 0.09} width={w + 0.18} height={h + 0.18} className="frame" />
        <rect x={x} y={y} width={w} height={h} className="pane" />
        <path d={`M${cx(i)} ${y}v${h}M${x} ${y + h * 0.36}h${w}`} stroke="var(--frame)" strokeWidth="0.07" />
        <g className="shut leaf l">
          <rect x={x} y={y} width={leaf} height={h} />
          {detail && <Louvres x={x} y={y} w={leaf} h={h} />}
        </g>
        <g className="shut leaf r">
          <rect x={x + leaf} y={y} width={leaf} height={h} />
          {detail && <Louvres x={x + leaf} y={y} w={leaf} h={h} />}
        </g>
        {!tall && <rect x={x - 0.16} y={y + h + 0.09} width={w + 0.32} height="0.12" className="stone" />}
      </g>
    );
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
      data-su-facade={open ? "open" : "shut"}
      className={cn("block flex-none overflow-visible", className)}
      style={{ width: `calc(${scale} * ${W})`, height: `calc(${scale} * ${H})`, "--w": b.wall, "--s": b.shutters, "--t": b.tiles ?? "#a85a41" } as CSSProperties}
    >
      {/* Roof first, so the wall covers its lower edge. */}
      {b.roof !== "flat" && b.roof !== "front" && <rect x={l + b.w * 0.72} y={wallTop - roofH - 0.35} width="0.7" height="1.6" className="stone" />}
      {b.roof === "hip" && <path d={`M0 ${wallTop + 0.05}L${l + roofH * 1.1} ${wallTop - roofH}H${r - roofH * 1.1}L${W} ${wallTop + 0.05}Z`} className="tile" />}
      {b.roof === "gable" && <path d={`M0.1 ${wallTop + 0.05}L${l} ${wallTop - roofH}H${r}L${W - 0.1} ${wallTop + 0.05}Z`} className="tile" />}
      {b.roof === "front" && <path d={`M-.1 ${wallTop + 0.25}L${W / 2} ${wallTop - roofH - 0.28}L${W + 0.1} ${wallTop + 0.25}Z`} className="tile" />}
      {b.roof === "flat" && <path d={`M${l - 0.2} ${wallTop - 0.05}h${b.w + 0.4}v-.4h${-(b.w + 0.4)}Z`} className="stone" />}
      {b.roof === "mansard" && (
        <>
          <path d={`M${l - 0.15} ${wallTop + 0.05}L${l + 0.9} ${wallTop - roofH + 0.4}H${r - 0.9}L${r + 0.15} ${wallTop + 0.05}Z`} className="tile" />
          <rect x={l + 0.8} y={wallTop - roofH + 0.25} width={b.w - 1.6} height="0.2" className="stone" />
          {Array.from({ length: b.bays }, (_, i) => (
            <g key={i}>
              <path d={`M${cx(i) - 0.78} ${wallTop - 2.3}L${cx(i)} ${wallTop - 2.75}L${cx(i) + 0.78} ${wallTop - 2.3}V${wallTop - 0.35}h-1.56Z`} className="wall" />
              <g transform={`translate(0 ${0.5})`}>{windowAt(b.storeys, i)}</g>
            </g>
          ))}
        </>
      )}

      <rect x={l} y={wallTop} width={b.w} height={b.storeys * STOREY + PLINTH} className="wall" />
      {b.roof === "front" && (
        <>
          <path d={`M${l} ${wallTop + 0.02}L${W / 2} ${wallTop - roofH + 0.1}L${r} ${wallTop + 0.02}Z`} className="wall" />
          <circle cx={W / 2} cy={wallTop - roofH * 0.34} r="0.36" className="frame" />
          <circle cx={W / 2} cy={wallTop - roofH * 0.34} r="0.25" className="void" />
        </>
      )}
      {b.storeys > 1 && <rect x={l - 0.08} y={H - PLINTH - STOREY - 0.08} width={b.w + 0.16} height="0.16" className="stone" />}
      <rect x={l - 0.08} y={H - PLINTH} width={b.w + 0.16} height={PLINTH} className="stone" />

      {/* The street storey: a door, and arches, shop windows or plain windows beside it. */}
      {Array.from({ length: b.bays }, (_, i) => {
        const base = H - PLINTH;
        if (i === door)
          return (
            <g key={i}>
              <path d={`M${cx(i) - 0.72} ${base}v-2.05a.72 .62 0 0 1 1.44 0V${base}Z`} className="frame" />
              <path d={`M${cx(i) - 0.56} ${base}v-2a.56 .5 0 0 1 1.12 0V${base}Z`} className="shut" />
              {detail && <path d={`M${cx(i)} ${base}v-2.45M${cx(i) - 0.56} ${base - 1.98}h1.12`} className="line" strokeWidth="0.04" />}
            </g>
          );
        if (b.ground === "arcade") {
          const a = step * 0.36;
          return <path key={i} d={`M${cx(i) - a} ${base}v-1.55a${a} ${a * 0.9} 0 0 1 ${a * 2} 0V${base}Z`} className="void" />;
        }
        if (b.ground === "shop") {
          const a = step * 0.38;
          return (
            <g key={i}>
              <rect x={cx(i) - a} y={base - 2.1} width={a * 2} height="1.75" className="void" />
              <path d={`M${cx(i) - a - 0.12} ${base - 2.55}h${a * 2 + 0.24}l.18 .75h${-(a * 2 + 0.6)}Z`} className="shut" />
            </g>
          );
        }
        return windowAt(0, i);
      })}

      {Array.from({ length: b.storeys - 1 }, (_, k) => k + 1).map((s) => {
        const rail = b.balcony && s === b.own[0];
        const base = H - PLINTH - s * STOREY;
        const from = b.bays > 3 ? step * 0.7 + EAVE : EAVE + 0.4;
        const w = b.bays > 3 ? b.w - step * 1.4 : b.w - 0.8;
        return (
          <g key={s}>
            {Array.from({ length: b.bays }, (_, i) => windowAt(s, i, rail && cx(i) > from && cx(i) < from + w))}
            {rail && (
              <>
                <rect x={from} y={base - 0.05} width={w} height="0.18" className="stone" />
                <path
                  d={`M${from + 0.05} ${base - 0.98}h${w - 0.1}${Array.from({ length: Math.round(w / (detail ? 0.16 : 0.3)) + 1 }, (_, n) => `M${from + 0.05 + (n * (w - 0.1)) / Math.round(w / (detail ? 0.16 : 0.3))} ${base - 0.98}v.95`).join("")}`}
                  stroke="var(--ink)"
                  strokeWidth={detail ? 0.035 : 0.06}
                  fill="none"
                />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The sign for a home on the map and in buttons: one window, its shutters open or shut. */
export function ShutterMark({ open, className }: { open: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-4 flex-none", className)}>
      {open ? (
        <>
          <path d="M8 4h8v16H8z" fill="currentColor" opacity=".28" />
          <path d="M12 4v16M8 10h8" stroke="currentColor" strokeWidth="1.4" />
          <path d="M1.5 4.5 7 4v16l-5.5-.5ZM22.5 4.5 17 4v16l5.5-.5Z" fill="currentColor" />
        </>
      ) : (
        <path d="M5 4h6.3v16H5zM12.7 4H19v16h-6.3z" fill="currentColor" />
      )}
    </svg>
  );
}

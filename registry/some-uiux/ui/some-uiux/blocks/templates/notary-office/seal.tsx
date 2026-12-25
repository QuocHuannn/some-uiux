"use client";
/** @registry part-of="template-notary-office" */
/**
 * The notary's dry seal: no ink, only paper pushed up from behind. It is cut like a pie into one piece for every thing
 * that has to be ready; a piece stands up once its thing is ticked, and is a faint outline until then. Only the rim is up from the start.
 */
import { useId } from "react";
import { cn } from "@/lib/some-uiux/utils";

const C = 120;
const pt = (r: number, a: number) => `${(C + r * Math.sin(a)).toFixed(2)} ${(C - r * Math.cos(a)).toFixed(2)}`;

/** A round edge with `n` scallops. */
const SCALLOPS = (() => {
  const n = 28;
  let d = `M${pt(110, 0)}`;
  for (let i = 0; i < n; i++) d += `A13 13 0 0 1 ${pt(110, ((i + 1) * 2 * Math.PI) / n)}`;
  return `${d}Z`;
})();

/** The i-th of n pieces of a pie that covers the whole seal. */
function wedge(i: number, n: number): string {
  if (n === 1) return "M-10-10H250V250H-10Z";
  const a = (i * 2 * Math.PI) / n;
  const b = ((i + 1) * 2 * Math.PI) / n;
  return `M${C} ${C}L${pt(175, a)}A175 175 0 ${b - a > Math.PI ? 1 : 0} 1 ${pt(175, b)}Z`;
}

function Drawing({ id, top, bottom }: { id: string; top: string; bottom: string }) {
  return (
    <>
      <path d={SCALLOPS} />
      <circle cx={C} cy={C} r="99" />
      <circle cx={C} cy={C} r="66" />
      <text className="su-seal-ink" textAnchor="middle" style={{ fontFamily: "var(--su-display)" }} fontSize="17.5" fontWeight="700" letterSpacing="1.6">
        <textPath href={`#${id}-top`} startOffset="50%">
          {top}
        </textPath>
      </text>
      <text className="su-seal-ink" textAnchor="middle" style={{ fontFamily: "var(--su-display)" }} fontSize="17.5" fontWeight="700" letterSpacing="1.6">
        <textPath href={`#${id}-bottom`} startOffset="50%">
          {bottom}
        </textPath>
      </text>
      {/* Two cherries: the valley grows them. */}
      <path d="M98 142C100 116 112 98 134 82M140 146C142 122 140 102 134 82M134 82C146 74 158 76 166 86 154 92 142 92 134 82Z" />
      <circle className="su-seal-ink" cx="96" cy="153" r="14" />
      <circle className="su-seal-ink" cx="141" cy="157" r="14" />
    </>
  );
}

export function Seal({ ready, top, bottom, className }: { /** One for each thing, in order: is it ready? */ ready: readonly boolean[]; top: string; bottom: string; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const n = Math.max(1, ready.length);
  return (
    <svg viewBox="0 0 240 240" aria-hidden="true" className={cn("block overflow-visible", className)}>
      <defs>
        <path id={`${id}-top`} d={`M${C - 76} ${C}A76 76 0 0 1 ${C + 76} ${C}`} />
        <path id={`${id}-bottom`} d={`M${C - 89} ${C}A89 89 0 0 0 ${C + 89} ${C}`} />
        {/* Light from the upper left: a bright edge on that side, a shadow on the other, and the paper's own colour on top. */}
        <filter id={`${id}-press`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="0.9" result="soft" />
          <feOffset in="soft" dx="1.9" dy="2.1" result="low" />
          <feOffset in="soft" dx="-1.5" dy="-1.6" result="high" />
          <feFlood style={{ floodColor: "var(--relief-low)" }} />
          <feComposite in2="low" operator="in" result="shade" />
          <feFlood style={{ floodColor: "var(--relief-high)" }} />
          <feComposite in2="high" operator="in" result="light" />
          <feFlood style={{ floodColor: "var(--relief-face)" }} />
          <feComposite in2="SourceAlpha" operator="in" result="face" />
          <feMerge>
            <feMergeNode in="shade" />
            <feMergeNode in="light" />
            <feMergeNode in="face" />
          </feMerge>
        </filter>
        <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="-10" y="-10" width="260" height="260">
          {Array.from({ length: n }, (_, i) => (
            <path key={i} d={wedge(i, n)} fill="#fff" className="transition-opacity duration-500 motion-reduce:transition-none" style={{ opacity: ready[i] ? 1 : 0 }} />
          ))}
        </mask>
      </defs>
      <g className="su-seal-flat">
        <Drawing id={id} top={top} bottom={bottom} />
      </g>
      {/* The rim is always up: the seal is there from the start, and empty. */}
      <g filter={`url(#${id}-press)`} className="su-seal-up">
        <path d={SCALLOPS} />
      </g>
      <g mask={`url(#${id}-mask)`}>
        <path d={SCALLOPS} fill="var(--paper)" />
        <g filter={`url(#${id}-press)`} className="su-seal-up">
          <Drawing id={id} top={top} bottom={bottom} />
        </g>
      </g>
    </svg>
  );
}

export const SEAL_CSS = `
.su-seal-flat{fill:none;stroke:var(--relief-line);stroke-width:1}
.su-seal-flat .su-seal-ink{fill:none;stroke-width:.6}
.su-seal-up{fill:none;stroke:#000;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}
.su-seal-up .su-seal-ink{fill:#000;stroke:none}
.su-seal-up text{stroke:#000!important;stroke-width:.5}
`;

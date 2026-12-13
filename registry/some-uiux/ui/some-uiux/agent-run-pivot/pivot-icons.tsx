import type { SVGProps } from "react";

const svg = (d: string) =>
  function Glyph(props: SVGProps<SVGSVGElement>) {
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
        <path d={d} />
      </svg>
    );
  };

/** A dimension: a hash. */
export const HashIcon = svg("M3 5.5h10M3 10.5h10M6.5 2.5l-1 11M10.5 2.5l-1 11");
/** A measure: a sigma. */
export const SigmaIcon = svg("M12.5 3.5h-8L9 8l-4.5 4.5h8");
export const CloseIcon = svg("m4 4 8 8M12 4l-8 8");
export const ChevronIcon = svg("m6 3.5 4.5 4.5L6 12.5");
export const SwapIcon = svg("M3 5.5h9.5M10 3l2.5 2.5L10 8M13 10.5H3.5M6 8l-2.5 2.5L6 13");
export const DownloadIcon = svg("M8 2.5v7.5M4.75 7 8 10.25 11.25 7M3 13h10");
export const ExpandIcon = svg("M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9");
export const CollapseIcon = svg("M13.5 6.5h-4v-4M2.5 9.5h4v4M9.5 6.5l4-4M6.5 9.5l-4 4");

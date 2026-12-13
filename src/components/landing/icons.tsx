/** Props for the page's own 16px line glyphs: 1.5 stroke, round joins, hidden from assistive tech. */
export const GLYPH = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** A circular arrow: replay or start over. */
export function ReplayGlyph({ className }: { className?: string }) {
  return (
    <svg {...GLYPH} className={className}>
      <path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.77M2.75 2.75v2.5h2.5" />
    </svg>
  );
}

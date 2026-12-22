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

/** Two sheets, or a tick once it is copied. */
export function CopyGlyph({ copied, className }: { copied: boolean; className?: string }) {
  return (
    <svg {...GLYPH} className={className}>
      {copied ? (
        <path d="m3.5 8.5 3 3 6-7" strokeWidth={1.6} />
      ) : (
        <>
          <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
          <path d="M10.75 5.25v-1.5a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
        </>
      )}
    </svg>
  );
}

"use client";
/** @registry name="ratio-frame" type="ui" title="Ratio Frame" description="A compact size panel for an export, a canvas or an artboard: a preview frame that glides to the shape, preset ratios with small glyphs (hover one to preview it), width and height fields you can scrub or type, and a lock that keeps the ratio exact while either side changes." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/ratio-frame/index.tsx @dae24ee. */

import { useEffect, useId, useRef, useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ScrubInput } from "@/components/ui/some-uiux/scrub-input/scrub-input";

export interface RatioSize {
  width: number;
  height: number;
}

export interface RatioPreset {
  width: number;
  height: number;
  /** Shown on the button. Default "width:height". */
  label?: string;
}

export interface RatioFrameProps {
  value?: RatioSize;
  defaultValue?: RatioSize;
  onValueChange?: (size: RatioSize) => void;
  /** Ratio buttons. Default 1:1, 4:5, 4:3, 3:4, 3:2, 2:3, 16:9, 9:16. An empty list hides the grid. */
  presets?: readonly RatioPreset[];
  linked?: boolean;
  defaultLinked?: boolean;
  onLinkedChange?: (linked: boolean) => void;
  /** Smallest and largest side in px. */
  min?: number;
  max?: number;
  /** Heading of the panel; also its accessible name. */
  label?: string;
  /** Read preset picks and the lock politely. */
  announce?: boolean;
  className?: string;
}

const DEFAULT_PRESETS: readonly RatioPreset[] = [
  { width: 1, height: 1 },
  { width: 4, height: 5 },
  { width: 4, height: 3 },
  { width: 3, height: 4 },
  { width: 3, height: 2 },
  { width: 2, height: 3 },
  { width: 16, height: 9 },
  { width: 9, height: 16 },
];

// The stage is drawn in a 160 × 100 box; the frame may fill up to 124 × 72 of it.
const SW = 160;
const SH = 100;
const FW = 124;
const FH = 72;
const CORNERS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const same = (a: number, b: number) => Math.abs(a - b) < 0.003;

/** "16:9" when the sides reduce to small whole numbers, "1.85:1" otherwise. */
export function ratioName(width: number, height: number): string {
  const w = Math.round(width);
  const h = Math.round(height);
  if (!(w > 0) || !(h > 0)) return "–";
  const g = gcd(w, h);
  if (w / g <= 32 && h / g <= 32) return `${w / g}:${h / g}`;
  const r = w / h;
  return r >= 1 ? `${(Math.round(r * 100) / 100).toString()}:1` : `1:${(Math.round((1 / r) * 100) / 100).toString()}`;
}

function LinkGlyph({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M6.8 4.6 7.9 3.5a2.6 2.6 0 0 1 3.7 3.7l-1.1 1.1" />
      <path d="M9.2 11.4 8.1 12.5a2.6 2.6 0 0 1-3.7-3.7l1.1-1.1" />
      {on ? <path d="M6.3 9.7 9.7 6.3" /> : <path d="M3 3l1.4 1.4M13 13l-1.4-1.4" />}
    </svg>
  );
}

export function RatioFrame({
  value,
  defaultValue = { width: 1600, height: 2000 },
  onValueChange,
  presets = DEFAULT_PRESETS,
  linked: linkedProp,
  defaultLinked = true,
  onLinkedChange,
  min = 16,
  max = 8192,
  label = "Aspect ratio",
  announce = true,
  className,
}: RatioFrameProps) {
  const clampSide = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  const [own, setOwn] = useState<RatioSize>(() => ({ width: clampSide(defaultValue.width), height: clampSide(defaultValue.height) }));
  const size = value ?? own;
  const [ownLinked, setOwnLinked] = useState(defaultLinked);
  const linked = linkedProp ?? ownLinked;
  const [preview, setPreview] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const headingId = useId();
  // The exact ratio a lock keeps: a preset's own fraction, or the sides when the lock went on. Rounded sides would drift.
  const kept = useRef(size.width / size.height);

  const say = (text: string) => {
    if (!announce) return;
    setMessage((m) => (m === text ? `${text}\u00a0` : text));
  };
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const commit = (next: RatioSize) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const setSide = (axis: keyof RatioSize, n: number) => {
    const v = clampSide(n);
    if (!linked) {
      if (v !== size[axis]) commit({ ...size, [axis]: v });
      return;
    }
    // Sides changed from outside (a controlled value) so they no longer fit the kept ratio: keep theirs instead.
    if (Math.abs(Math.round(size.width / kept.current) - size.height) > 1) kept.current = size.width / size.height;
    const r = kept.current;
    let w = axis === "width" ? v : clampSide(v * r);
    let h = axis === "height" ? v : clampSide(v / r);
    // The other side hit a limit: bring this side back so the ratio holds.
    if (axis === "width" && h !== Math.round(v / r)) w = clampSide(h * r);
    if (axis === "height" && w !== Math.round(v * r)) h = clampSide(w / r);
    if (w !== size.width || h !== size.height) commit({ width: w, height: h });
  };

  const pick = (p: RatioPreset) => {
    const r = p.width / p.height;
    // Keep the long side and fit the other to the ratio, so 1600 × 2000 to 16:9 becomes 2000 × 1125.
    const long = Math.max(size.width, size.height);
    let w = r >= 1 ? long : clampSide(long * r);
    let h = r >= 1 ? clampSide(long / r) : long;
    if (r >= 1 && h !== Math.round(long / r)) w = clampSide(h * r);
    if (r < 1 && w !== Math.round(long * r)) h = clampSide(w / r);
    kept.current = r;
    commit({ width: w, height: h });
    say(`${p.label ?? `${p.width}:${p.height}`}, ${w} by ${h}`);
  };

  const toggleLink = () => {
    const next = !linked;
    if (next) kept.current = size.width / size.height;
    if (linkedProp === undefined) setOwnLinked(next);
    onLinkedChange?.(next);
    say(next ? `Ratio locked at ${ratioName(size.width, size.height)}` : "Ratio unlocked");
  };

  const current = size.width / size.height;
  const shown = preview ?? current;
  const w = Math.min(FW, FH * shown);
  const h = Math.min(FH, FW / shown);
  const active = presets.find((p) => same(current, p.width / p.height));
  const name = active?.label ?? ratioName(size.width, size.height);
  const previewName = preview === null ? name : (presets.find((p) => same(preview, p.width / p.height))?.label ?? ratioName(preview * 1000, 1000));

  return (
    <section aria-labelledby={headingId} className={cn("w-full max-w-[19rem] rounded-xl border border-border bg-card p-3 text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <div className="flex items-baseline justify-between gap-3 px-1 pb-2">
        <h3 id={headingId} className="text-[13px] font-medium text-foreground">
          {label}
        </h3>
        <span className="font-mono text-[12px] tabular-nums text-muted-foreground" aria-hidden="true">
          {previewName}
        </span>
      </div>

      {/* The preview: a 16px grid, a fill that scales to the shape, and four corner marks that travel with it. */}
      <div aria-hidden="true" className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-border/70 bg-muted/40" data-su-ratio-preview={shown.toFixed(3)}>
        <div className="absolute inset-0 opacity-70 [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-position:center] [background-size:16px_16px]" />
        <div
          className="absolute rounded-[3px] bg-foreground/[0.08] transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none dark:bg-foreground/[0.12]"
          style={{ left: `${((SW - FW) / 2 / SW) * 100}%`, top: `${((SH - FH) / 2 / SH) * 100}%`, width: `${(FW / SW) * 100}%`, height: `${(FH / SH) * 100}%`, transform: `scale(${w / FW}, ${h / FH})` }}
        />
        {CORNERS.map(([sx, sy]) => (
          // A stage-sized layer, so its translate percentages are of the stage.
          <div
            key={`${sx}${sy}`}
            className="absolute inset-0 transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none"
            style={{ transform: `translate(${((sx * w) / 2 / SW) * 100}%, ${((sy * h) / 2 / SH) * 100}%)` }}
          >
            <svg viewBox="-10 -10 20 20" className="absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 overflow-visible text-foreground">
              <path d={`M${-sx * 8} 0H${-sx * 3}Q0 0 0 ${-sy * 3}V${-sy * 8}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
        ))}
        <span dir="ltr" className="absolute inset-0 grid place-items-center font-mono text-[11px] tabular-nums text-muted-foreground">
          {preview === null ? `${size.width} × ${size.height}` : previewName}
        </span>
      </div>

      {presets.length ? (
        <div role="group" aria-label="Preset ratios" className="mt-2 grid grid-cols-4 gap-1">
          {presets.map((p) => {
            const r = p.width / p.height;
            const text = p.label ?? `${p.width}:${p.height}`;
            const on = active === p;
            return (
              <button
                key={`${p.width}:${p.height}:${p.label ?? ""}`}
                type="button"
                aria-pressed={on}
                aria-label={`Ratio ${text}`}
                onClick={() => pick(p)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setPreview(r);
                }}
                onPointerLeave={() => setPreview(null)}
                className={cn(
                  "flex min-h-9 min-w-0 items-center justify-center gap-1.5 rounded-md px-1 font-mono text-[12px] tabular-nums transition-colors duration-(--su-dur-fast)",
                  focusRing,
                  on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span aria-hidden="true" className="grid size-3.5 flex-none place-items-center">
                  <span className="rounded-[2px] border-[1.5px] border-current" style={{ width: `${14 * Math.min(1, r)}px`, height: `${14 * Math.min(1, 1 / r)}px` }} />
                </span>
                <span className="truncate">{text}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1">
        <ScrubInput label="W" aria-label="Width" unit="px" min={min} max={max} step={1} pixelsPerStep={1} value={size.width} onValueChange={(n) => setSide("width", n)} track={false} />
        <button
          type="button"
          aria-pressed={linked}
          aria-label="Lock aspect ratio"
          onClick={toggleLink}
          className={cn("grid size-8 place-items-center rounded-md transition-colors duration-(--su-dur-fast)", focusRing, linked ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
        >
          <LinkGlyph on={linked} />
        </button>
        <ScrubInput label="H" aria-label="Height" unit="px" min={min} max={max} step={1} pixelsPerStep={1} value={size.height} onValueChange={(n) => setSide("height", n)} track={false} />
      </div>

      {announce ? (
        <span role="status" className="sr-only">
          {message}
        </span>
      ) : null}
    </section>
  );
}

export default RatioFrame;

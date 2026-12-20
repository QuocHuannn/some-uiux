"use client";
/* Adapted from hiteshbandhu/bevel (MIT, © 2026 the Bevel authors) packages/ui/src/components/stamp.tsx and
   packages/ui/src/styles/stamp.css @dc3ffb7. */

/**
 * Stamp: a decision made the way an office makes it, with a rubber stamp on the paper. Pick a face from the rack
 * (Approved, Returned, Paid…), then press Stamp, or click the document where the mark should go: the stamp comes down,
 * squashes, lifts, and leaves an inked impression at a slight tilt. For a few seconds the stamp can be lifted again
 * (Undo); after that the mark is final, like ink.
 *
 * The rack is a radiogroup (one Tab stop, arrows move and select). The Stamp button never unmounts or turns `disabled`
 * under focus: once the mark is final it is aria-disabled and says so. When the Undo window closes while Undo has focus,
 * focus moves to the Stamp button. Each stamp and undo is announced politely.
 *
 * StampMark is the impression alone, for lists and tables of documents that were already stamped.
 *
 * Changes from the source: a real control around the impression (face rack, stamp action, placement by click, undo
 * window, final state), the press animation with a paper jolt, ink texture and a tilt that stays put per document, tone
 * colours from the kit's signal palette, and reduced motion that fades the mark in.
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Stamp as StampIcon } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export type StampTone = "success" | "warning" | "danger" | "accent" | "neutral";

export interface StampFace {
  value: string;
  /** The word on the stamp. Short: one or two words. */
  label: string;
  tone?: StampTone;
}

const INK: Record<StampTone, string> = {
  success: "text-emerald-700 dark:text-emerald-400",
  warning: "text-amber-700 dark:text-amber-400",
  danger: "text-red-600 dark:text-red-400",
  accent: "text-[color:var(--su-accent,var(--primary))]",
  neutral: "text-foreground/80",
};

/* Speckle: the rubber never inks evenly. A fixed noise tile used as a mask, so the mark looks pressed, not printed. */
const SPECKLE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.7 1.65'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** A tilt between -9 and 5 degrees that stays the same for the same key, so a mark does not wobble between renders. */
export function stampTilt(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return -9 + ((h >>> 0) % 1400) / 100;
}

export interface StampMarkProps {
  label: string;
  tone?: StampTone;
  /** A second, smaller line: a date, initials, a reference. */
  detail?: string;
  /** Degrees; default from the label. */
  tilt?: number;
  size?: "sm" | "md";
  className?: string;
  style?: CSSProperties;
}

/** The inked impression on its own. Read as plain text ("Paid, 20 Dec"), so it works in tables. */
export function StampMark({ label, tone = "danger", detail, tilt, size = "md", className, style }: StampMarkProps) {
  return (
    <span
      data-su-stamp-mark=""
      className={cn(
        "inline-flex flex-col items-center justify-center gap-0.5 rounded-[5px] border-[3px] border-double border-current text-center leading-none font-black tracking-[0.12em] uppercase select-none dark:opacity-90",
        "mix-blend-multiply dark:mix-blend-normal",
        size === "sm" ? "px-1.5 py-0.5 text-[10px] border-2" : "px-3 py-1.5 text-[17px]",
        INK[tone],
        className,
      )}
      style={{ transform: `rotate(${tilt ?? stampTilt(label)}deg)`, maskImage: SPECKLE, WebkitMaskImage: SPECKLE, maskSize: "120px", WebkitMaskSize: "120px", ...style }}
    >
      <span>{label}</span>
      {detail && <span className={cn("font-bold tracking-[0.08em]", size === "sm" ? "text-[7px]" : "text-[9.5px]")}>{detail}</span>}
    </span>
  );
}

export interface StampLabels {
  stamp: (face: StampFace) => string;
  final: (face: StampFace) => string;
  undo: string;
  hint: string;
}

export const STAMP_LABELS: StampLabels = {
  stamp: (f) => `Stamp ${f.label}`,
  final: (f) => `Stamped ${f.label}`,
  undo: "Undo",
  hint: "Or click the document where the stamp should go.",
};

export interface StampProps {
  /** The faces on the rack, 1 to 5. */
  faces: StampFace[];
  /** The face stamped on the document, or null (controlled). */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** The document. The mark lands on it. */
  children: ReactNode;
  /** Accessible name of the whole control, e.g. "Decision on claim 2291". */
  label: string;
  /** Second line printed on the stamp: a date, initials. Pass a fixed string (render stays deterministic). */
  detail?: string;
  /** How long the stamp can be lifted again, in ms. 0 makes every stamp final at once. Default 5000. */
  undoMs?: number;
  /** Key for the mark's tilt, so it stays put for the same document. Default the label. */
  tiltKey?: string;
  labels?: Partial<StampLabels>;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Stamp({ faces: all, value, defaultValue = null, onValueChange, children, label, detail, undoMs = 5000, tiltKey, labels, disabled = false, className, style }: StampProps) {
  const L = { ...STAMP_LABELS, ...labels };
  const faces = all.slice(0, 5);
  const [own, setOwn] = useState<string | null>(defaultValue);
  const stamped = value === undefined ? own : value;
  const stampedFace = faces.find((f) => f.value === stamped);
  const [chosen, setChosen] = useState(faces[0]?.value ?? "");
  const face = faces.find((f) => f.value === chosen) ?? faces[0];
  const [at, setAt] = useState({ x: 0.72, y: 0.62 });
  const [undoable, setUndoable] = useState(false);
  const [said, setSaid] = useState("");
  const hintId = useId();
  const paper = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const tool = useRef<HTMLDivElement>(null);
  const stampBtn = useRef<HTMLButtonElement>(null);
  const undoBtn = useRef<HTMLButtonElement>(null);
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const canUndo = undoable && !!stampedFace;
  const final = !!stampedFace && !canUndo;

  // The app cleared the stamp while Undo had focus: the Undo button is gone, so focus goes to the Stamp button.
  const undoFocused = useRef(false);
  useEffect(() => {
    if (!stampedFace && undoFocused.current && (!document.activeElement || document.activeElement === document.body)) stampBtn.current?.focus({ preventScroll: true });
    if (!stampedFace) undoFocused.current = false;
  }, [stampedFace]);
  const locked = disabled || !!stampedFace;

  const commit = (next: string | null) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const closeUndo = () => {
    if (document.activeElement === undoBtn.current) stampBtn.current?.focus({ preventScroll: true });
    setUndoable(false);
  };

  const press = (x = at.x, y = at.y) => {
    if (locked || !face) return;
    setAt({ x, y });
    commit(face.value);
    setSaid(`Stamped ${face.label}.${undoMs > 0 ? ` ${L.undo} is available for ${Math.round(undoMs / 1000)} seconds.` : ""}`);
    window.clearTimeout(timer.current);
    if (undoMs > 0) {
      setUndoable(true);
      timer.current = window.setTimeout(closeUndo, undoMs);
    }
    animate();
  };

  const undo = () => {
    window.clearTimeout(timer.current);
    stampBtn.current?.focus({ preventScroll: true });
    setUndoable(false);
    commit(null);
    setSaid("Stamp lifted. Nothing is stamped.");
  };

  // The press: the stamp comes down onto the spot, squashes, lifts; the mark appears on contact; the paper takes the knock.
  const animate = () => {
    if (prefersReducedMotion()) return;
    requestAnimationFrame(() => {
      const t = tool.current;
      const m = mark.current;
      const p = paper.current;
      if (!t?.animate || !m?.animate || !p?.animate) return;
      t.animate(
        [
          { transform: "translate(-50%, -150%) scale(1.12)", opacity: 0 },
          { transform: "translate(-50%, -120%) scale(1.1)", opacity: 1, offset: 0.25, easing: "cubic-bezier(0.55, 0, 1, 0.45)" },
          { transform: "translate(-50%, -62%) scale(1, 0.94)", opacity: 1, offset: 0.48 },
          { transform: "translate(-50%, -66%) scale(1)", opacity: 1, offset: 0.6, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
          { transform: "translate(-50%, -150%) scale(1.06)", opacity: 0 },
        ],
        { duration: 720 },
      );
      m.animate([{ opacity: 0, transform: "translate(-50%, -50%) scale(1.06)" }, { opacity: 0, offset: 0.47 }, { opacity: 1, transform: "translate(-50%, -50%) scale(1)", offset: 0.5 }, { opacity: 1, transform: "translate(-50%, -50%) scale(1)" }], { duration: 720 });
      p.animate([{ transform: "translateY(0)" }, { transform: "translateY(0)", offset: 0.47 }, { transform: "translateY(1.5px) scale(0.997)", offset: 0.52 }, { transform: "translateY(0)", offset: 0.7 }, { transform: "translateY(0)" }], { duration: 720 });
    });
  };

  const onPaperClick = (e: MouseEvent<HTMLDivElement>) => {
    // Links and buttons inside the document keep their own clicks.
    if (locked || (e.target as Element).closest("a, button, input, select, textarea, label, [role='button']")) return;
    const r = e.currentTarget.getBoundingClientRect();
    // Keep the whole mark on the paper.
    const x = Math.min(0.82, Math.max(0.18, (e.clientX - r.left) / r.width));
    const y = Math.min(0.84, Math.max(0.16, (e.clientY - r.top) / r.height));
    press(x, y);
  };

  const onRackKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = faces.length;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    // Locked: focus stays on the checked face, the rack's only Tab stop.
    if (locked) return;
    radios.current[to]?.focus();
    setChosen(faces[to].value);
  };

  const shown = stampedFace ?? face;
  const tilt = stampTilt(tiltKey ?? label);

  return (
    <div role="group" aria-label={label} data-su-stamp="" className={cn("flex w-full flex-col gap-3", className)} style={style}>
      <div
        ref={paper}
        onClick={onPaperClick}
        className={cn("relative isolate rounded-lg", !locked && "cursor-crosshair")}
      >
        {children}
        {stampedFace && (
          <div ref={mark} className="pointer-events-none absolute z-10" style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%`, transform: "translate(-50%, -50%)" }}>
            <StampMark label={stampedFace.label} tone={stampedFace.tone} detail={detail} tilt={tilt} />
          </div>
        )}
        {/* The rubber stamp itself, only seen while it comes down. */}
        <div ref={tool} aria-hidden className="pointer-events-none absolute z-20 opacity-0" style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%`, transform: "translate(-50%, -150%)" }}>
          <div className="flex flex-col items-center">
            <span className="h-7 w-7 rounded-full bg-[radial-gradient(circle_at_35%_30%,oklch(0.55_0.08_50),oklch(0.32_0.05_45))] shadow-[0_2px_3px_rgb(0_0_0/0.35)]" />
            <span className="h-5 w-3 bg-[linear-gradient(to_right,oklch(0.42_0.06_48),oklch(0.55_0.07_50),oklch(0.38_0.05_45))]" />
            <span className="h-3 w-24 rounded-t-sm bg-[linear-gradient(to_bottom,oklch(0.5_0.07_50),oklch(0.36_0.05_45))]" />
            <span className={cn("h-1.5 w-[92px] rounded-b-sm bg-current", INK[shown?.tone ?? "danger"])} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div role="radiogroup" aria-label="Stamp face" aria-disabled={locked || undefined} className="flex flex-wrap gap-1.5">
          {faces.map((f, i) => {
            const checked = (stampedFace?.value ?? face?.value) === f.value;
            return (
              <button
                key={f.value}
                ref={(el) => {
                  radios.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-disabled={locked || undefined}
                tabIndex={checked ? 0 : -1}
                onClick={() => !locked && setChosen(f.value)}
                onKeyDown={(e) => onRackKey(e, i)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-bold tracking-[0.08em] uppercase transition-[background-color,box-shadow,transform] duration-(--su-dur-fast) motion-reduce:transition-none",
                  checked ? "translate-y-px border-foreground/25 bg-muted shadow-[inset_0_2px_3px_rgb(0_0_0/0.15)]" : "border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.08)] hover:bg-muted/50",
                  locked ? "cursor-not-allowed" : "cursor-pointer",
                  locked && !checked && "opacity-50",
                  INK[f.tone ?? "danger"],
                  focusRing,
                )}
              >
                <span aria-hidden className="size-2 rounded-[2px] border-2 border-current" />
                {f.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          {canUndo && (
            <button ref={undoBtn} type="button" onClick={undo} onFocus={() => (undoFocused.current = true)} onBlur={(e) => e.relatedTarget && (undoFocused.current = false)} className={cn("h-8 rounded-md px-2.5 text-[13px] font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground", focusRing)}>
              {L.undo}
            </button>
          )}
          <button
            ref={stampBtn}
            type="button"
            onClick={() => press()}
            aria-disabled={locked || undefined}
            aria-describedby={hintId}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground shadow-xs transition-opacity",
              locked ? "cursor-not-allowed opacity-55" : "cursor-pointer hover:opacity-90 active:translate-y-px",
              focusRing,
            )}
          >
            <StampIcon aria-hidden className="size-3.5" />
            {stampedFace ? L.final(stampedFace) : face ? L.stamp(face) : ""}
          </button>
        </div>
      </div>
      <p id={hintId} className="text-[12px] text-muted-foreground">
        {disabled ? "Stamping is locked." : final ? "The stamp is final." : canUndo ? `You can lift the stamp for ${Math.round(undoMs / 1000)} seconds.` : L.hint}
      </p>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

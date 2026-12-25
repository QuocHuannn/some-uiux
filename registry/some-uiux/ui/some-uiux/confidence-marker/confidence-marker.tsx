"use client";
/** @registry name="confidence-marker" type="ui" title="Confidence Marker" description="An answer with every claim underlined by how well it is backed (a source, an inference, or nothing), a card that says what each claim rests on, and a legend that picks out one level." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/confidence-marker.tsx @37792a4. */

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { FLOAT_FADE, FLOAT_SURFACE, useFloating } from "@/components/ui/some-uiux/use-floating";
import { cn, focusRing } from "@/lib/some-uiux/utils";

/** How a claim is backed: by a source, by reasoning over sources, or not at all. */
export type Confidence = "grounded" | "inferred" | "uncertain";

export interface ConfidenceClaim {
  id: string;
  /** The words of the claim, with the space that follows it if the next claim continues the sentence. */
  text: string;
  /** Leave it out for connecting text that makes no claim: it renders plain. */
  confidence?: Confidence;
  /** What the claim rests on: a source, the reasoning, or why it could not be checked. Shown in the card. */
  basis?: ReactNode;
  /** Starts a new paragraph. */
  paragraph?: boolean;
}

export interface ConfidenceMarkerProps {
  claims: ConfidenceClaim[];
  /** The legend under the answer: one toggle per level with its count. Default true. */
  legend?: boolean;
  /** Rename the levels, e.g. { grounded: "Cited" }. */
  labels?: Partial<Record<Confidence, string>>;
  /** The level the reader picked in the legend: its claims are tinted and the rest of the text steps back. */
  focus?: Confidence | null;
  defaultFocus?: Confidence | null;
  onFocusChange?: (focus: Confidence | null) => void;
  /** A click or Enter on a claim. Without it a click pins the claim's card (the way to read it on a touch screen). */
  onClaimClick?: (claim: ConfidenceClaim) => void;
  className?: string;
}

export const CONFIDENCE_LEVELS: readonly Confidence[] = ["grounded", "inferred", "uncertain"];

const LABEL: Record<Confidence, string> = { grounded: "From a source", inferred: "Inferred", uncertain: "Unverified" };

/* Each level has its own line style as well as its colour, so the meaning never rests on colour alone. */
const UNDERLINE: Record<Confidence, string> = {
  grounded: "decoration-emerald-600/55 decoration-solid dark:decoration-emerald-400/60",
  inferred: "decoration-amber-500/80 decoration-dashed dark:decoration-amber-400/80",
  uncertain: "decoration-red-500 decoration-dotted dark:decoration-red-400",
};
const TINT: Record<Confidence, string> = {
  grounded: "bg-emerald-500/12 dark:bg-emerald-400/15",
  inferred: "bg-amber-500/14 dark:bg-amber-400/15",
  uncertain: "bg-red-500/12 dark:bg-red-400/15",
};
const INK: Record<Confidence, string> = {
  grounded: "text-emerald-700 dark:text-emerald-300",
  inferred: "text-amber-800 dark:text-amber-300",
  uncertain: "text-red-700 dark:text-red-300",
};
/* The swatch draws in the same colour as the underline it stands for. */
const LINE: Record<Confidence, string> = {
  grounded: "text-emerald-600/55 dark:text-emerald-400/60",
  inferred: "text-amber-500/80 dark:text-amber-400/80",
  uncertain: "text-red-500 dark:text-red-400",
};
const STROKE: Record<Confidence, string> = { grounded: "", inferred: "4 3", uncertain: "1.5 2.5" };

/** A short sample of the level's underline, for the legend and the card. */
function Swatch({ level, className }: { level: Confidence; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 4" className={cn("h-1 w-4 flex-none", LINE[level], className)}>
      <line x1="1" y1="2" x2="15" y2="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={STROKE[level] || undefined} />
    </svg>
  );
}

/** One shared card, placed over the claim it describes. */
function ClaimCard({ els, claim, id, labelOf }: { els: RefObject<Map<string, HTMLElement>>; claim: ConfidenceClaim | null; id: string; labelOf: (level: Confidence) => string }) {
  const claimId = claim?.id;
  const { triggerRef, floatingRef, style, placement, portalHost, closing, update } = useFloating<HTMLElement, HTMLDivElement>({ open: claim !== null, side: "top", align: "center", offset: 6 });
  // The anchor is not ours to render, so point the hook at it and place again. After every render: a claim put in front
  // makes the paragraph mount again, and the same claim is then another element.
  useLayoutEffect(() => {
    const anchor = claimId === undefined ? undefined : els.current.get(claimId);
    if (!anchor) return;
    triggerRef.current = anchor;
    update();
  });
  // Keep the last claim while the card fades out.
  const [last, setLast] = useState(claim);
  if (claim && claim !== last) setLast(claim);
  const shown = claim ?? last;
  if (!portalHost || !shown?.confidence) return null;
  const level = shown.confidence;
  return createPortal(
    <div
      ref={floatingRef}
      id={id}
      role="tooltip"
      data-side={placement}
      data-state={closing ? "closed" : "open"}
      style={style}
      className={cn("pointer-events-none z-[60] w-64 max-w-[calc(100vw-1rem)] p-3", FLOAT_SURFACE, FLOAT_FADE)}
    >
      <div className={cn("flex items-center gap-1.5 text-[12px] font-medium", INK[level])}>
        <Swatch level={level} />
        {labelOf(level)}
      </div>
      {shown.basis && <div className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{shown.basis}</div>}
    </div>,
    portalHost,
  );
}

/**
 * An answer with every claim underlined by how well it is backed: solid for a source, dashed for an inference,
 * dotted for something the assistant could not check. Hover, focus or tap a claim to read what it rests on.
 */
export function ConfidenceMarker({ claims, legend = true, labels, focus: focusProp, defaultFocus = null, onFocusChange, onClaimClick, className }: ConfidenceMarkerProps) {
  const [ownFocus, setOwnFocus] = useState<Confidence | null>(defaultFocus);
  const focus = focusProp === undefined ? ownFocus : focusProp;
  const setFocus = (next: Confidence | null) => {
    if (focusProp === undefined) setOwnFocus(next);
    onFocusChange?.(next);
  };
  const labelOf = (c: Confidence) => labels?.[c] ?? LABEL[c];

  // What the card shows: the hovered claim, else the focused one, else the pinned one.
  const [hover, setHover] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const activeId = hover ?? focused ?? pinned;
  const active = claims.find((c) => c.id === activeId && c.confidence) ?? null;
  const els = useRef(new Map<string, HTMLElement>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const rootRef = useRef<HTMLDivElement>(null);
  const cardId = useId();
  useEffect(() => () => clearTimeout(timer.current), []);

  // A tap or click elsewhere, or Escape, lets go of the card.
  useEffect(() => {
    if (!activeId) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setPinned(null);
        setHover(null);
      }
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPinned(null);
      setHover(null);
      setFocused(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [activeId]);

  const counts = { grounded: 0, inferred: 0, uncertain: 0 } as Record<Confidence, number>;
  for (const c of claims) if (c.confidence) counts[c.confidence]++;

  const paragraphs: ConfidenceClaim[][] = [];
  for (const c of claims) {
    if (c.paragraph || paragraphs.length === 0) paragraphs.push([]);
    paragraphs[paragraphs.length - 1]!.push(c);
  }

  const activate = (claim: ConfidenceClaim) => {
    if (onClaimClick) onClaimClick(claim);
    else setPinned((p) => (p === claim.id ? null : claim.id));
  };

  return (
    <div ref={rootRef} data-slot="confidence-marker" className={cn("w-full", className)}>
      <div className="grid gap-3 text-[15px] leading-[1.75] text-foreground/90">
        {paragraphs.map((para) => (
          <p key={para[0]!.id}>
            {para.map((c) => {
              const level = c.confidence;
              if (!level)
                return (
                  <span key={c.id} className={cn("transition-colors duration-(--su-dur-fast) motion-reduce:transition-none", focus !== null && "text-foreground/45")}>
                    {c.text}
                  </span>
                );
              const dim = focus !== null && focus !== level;
              const lit = focus === level || activeId === c.id;
              // Trailing space stays outside the underline.
              const words = c.text.replace(/\s+$/, "");
              const tail = c.text.slice(words.length);
              return (
                <Fragment key={c.id}>
                  <span
                    ref={(el) => {
                      if (el) els.current.set(c.id, el);
                      else els.current.delete(c.id);
                    }}
                    role="button"
                    tabIndex={0}
                    data-confidence={level}
                    aria-label={`${words.replace(/[,;:.]$/, "")}. ${labelOf(level)}`}
                    aria-describedby={active?.id === c.id ? cardId : undefined}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "touch") return;
                      clearTimeout(timer.current);
                      timer.current = setTimeout(() => setHover(c.id), 140);
                    }}
                    onPointerLeave={() => {
                      clearTimeout(timer.current);
                      setHover(null);
                    }}
                    onFocus={(e) => e.currentTarget.matches(":focus-visible") && setFocused(c.id)}
                    onBlur={() => setFocused((f) => (f === c.id ? null : f))}
                    onClick={() => activate(c)}
                    onKeyDown={(e: KeyboardEvent<HTMLSpanElement>) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        activate(c);
                      }
                    }}
                    className={cn(
                      "cursor-help rounded-[3px] underline decoration-2 underline-offset-[5px] [box-decoration-break:clone] [text-decoration-skip-ink:none]",
                      "transition-[background-color,color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                      UNDERLINE[level],
                      lit && TINT[level],
                      lit && "text-foreground",
                      dim && "text-foreground/45",
                      focusRing,
                    )}
                  >
                    {words}
                  </span>
                  {tail && <span className={cn("transition-colors duration-(--su-dur-fast)", focus !== null && "text-foreground/45")}>{tail}</span>}
                </Fragment>
              );
            })}
          </p>
        ))}
      </div>

      {legend && (
        <div role="group" aria-label="Show claims by how they are backed" className="mt-4 flex flex-wrap items-center gap-1.5">
          {CONFIDENCE_LEVELS.filter((l) => counts[l] > 0).map((level) => {
            const on = focus === level;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={on}
                onClick={() => setFocus(on ? null : level)}
                className={cn(
                  "inline-flex h-7 items-center gap-2 rounded-full px-2.5 text-[12.5px] transition-[background-color,box-shadow,color] duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-9",
                  on
                    ? cn(TINT[level], "text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_22%,transparent)]")
                    : "bg-card text-muted-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)] hover:text-foreground",
                  focusRing,
                )}
              >
                <Swatch level={level} />
                {labelOf(level)}
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{counts[level]}</span>
              </button>
            );
          })}
          {focus !== null && (
            <button
              type="button"
              onClick={(e) => {
                // This button goes away: hand focus to the toggle it releases, so the keyboard keeps its place.
                e.currentTarget.parentElement?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
                setFocus(null);
              }}
              className={cn("h-7 rounded-full px-2 text-[12.5px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline pointer-coarse:h-9", focusRing)}
            >
              Show all
            </button>
          )}
        </div>
      )}

      <ClaimCard els={els} claim={active} id={cardId} labelOf={labelOf} />
    </div>
  );
}

export default ConfidenceMarker;

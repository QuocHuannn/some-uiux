"use client";
/** @registry name="confirm-popover" type="ui" title="Confirm Popover" description="Ask before something irreversible, right where the user pressed: the button itself swells into a card that explains the cost, can ask for a typed name, turns Confirm into a progress bar, and shrinks back to the button showing a check, or stays open with the reason and a retry." */

/**
 * ConfirmPopover: one surface for an action that deserves a sentence of warning. At rest it is a button. Pressing it
 * draws a layer exactly over the button and springs its edges out to a card (title, consequence, an optional phrase
 * to type, Cancel and Confirm); the button face fades out as the card's content rises in. The edges lerp from the
 * button's box to the card's, so the corner nearest the button barely moves and the card stays 16px inside the window.
 * Running, Confirm turns into the meter: Cancel collapses, Confirm spans the row, and a solid layer clipped to the
 * progress (carrying its own inverted copy of the text) tracks ctx.setProgress, or loops a band when nothing is reported.
 * Success folds the card back into the button with a check; failure keeps it open, shakes once and shows the message.
 * Escape, Cancel and a press outside close it, and the trigger gets focus back when the fold has finished.
 * Reduced motion: the card appears and leaves at once, nothing sweeps or shakes.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, SPRING, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { buttonVariants } from "../button";
import { fixedOrigin, portalHostFor } from "../use-floating";

export type ConfirmPopoverPhase = "idle" | "confirming" | "working" | "done" | "error";

export interface ConfirmPopoverContext {
  /** Report progress from 0 to 1. Without it the Confirm bar sweeps until the promise settles. */
  setProgress: (progress: number) => void;
  /** Aborted when the component unmounts. */
  signal: AbortSignal;
}

export interface ConfirmPopoverProps {
  /** The trigger label, e.g. "Delete project". */
  children: ReactNode;
  /** A 16px glyph before the trigger label. */
  icon?: ReactNode;
  /** The question; it names the card. */
  title: ReactNode;
  /** The consequence, one or two short sentences; it describes the card. */
  description?: ReactNode;
  /** A phrase to type before Confirm unlocks (case and outer spaces ignored), for the most destructive actions. */
  confirmText?: string;
  /** Default "Delete". */
  confirmLabel?: string;
  /** Default "Cancel". */
  cancelLabel?: string;
  /** Text inside the meter during the action; a percentage is appended if setProgress is used. Default "Deleting". */
  pendingLabel?: string;
  /** Shown next to the check on the button after success. Short words keep the button's width steady. Default "Deleted". */
  doneLabel?: string;
  /** Heading of a failure; the rejection's message goes under it. Default "That didn’t work". */
  errorTitle?: ReactNode;
  /** Confirm after a failure. Default "Try again". */
  retryLabel?: string;
  /** "danger" for things that are destroyed (destructive token); "neutral" draws in the foreground colour, for weighty steps that can be undone. Default "danger". */
  tone?: "danger" | "neutral";
  /** Runs the action. A promise shows progress; a rejection shows the failure with Try again. */
  onConfirm?: (ctx: ConfirmPopoverContext) => void | Promise<unknown>;
  /** Cancel, Escape or a press outside. */
  onCancel?: () => void;
  /** Fires when the check has finished showing on the button. */
  onDone?: () => void;
  /** With the rejection when onConfirm fails. */
  onError?: (error: unknown) => void;
  /** Controlled open state of the question, with onOpenChange. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onPhaseChange?: (phase: ConfirmPopoverPhase) => void;
  /** The side of the trigger the card lines up with. Use "end" for a trigger on the right of a row, so the card opens leftward. Default "start". */
  align?: "start" | "end";
  /** Grow downward, upward, or ("auto") upward only when there is no room below. Default "auto". */
  side?: "auto" | "top" | "bottom";
  /** Card width in px; under 520px of screen the card spans it, less 16px each side. Default 320. */
  width?: number;
  /** ms the check holds on the button before it returns to rest. Default 1600. */
  resultDuration?: number;
  /** 28px or 32px high, like Button. Default "md". */
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

/** The card stays this far inside the window. */
const EDGE = 16;
/** Danger text on a destructive tint: the token pulled toward the foreground, darker in light and lighter in dark, so it stays AA. */
const DANGER_INK = "text-[color-mix(in_oklch,var(--destructive)_72%,var(--foreground))]";
/** A press this soon after the card opens is the tail of the press that opened it, not an answer. */
const ARM_MS = 320;
/** The open spring: a hint of bounce. The fold back uses the glide spring, which never overshoots. */
const MORPH = { stiffness: 420, damping: 30 };
const SNAPPY = { stiffness: 600, damping: 44 };
const CARD_RADIUS = 14;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const normal = (s: string) => s.trim().toLowerCase();

/** Share of the phrase typed so far: the typed text while it is a prefix of the phrase, else 0. */
export function phraseShare(typed: string, phrase: string): number {
  const p = normal(phrase);
  const t = typed.trimStart().toLowerCase().trimEnd();
  if (!p || !t || !p.startsWith(t)) return 0;
  return t.length / p.length;
}

const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none" data-su-m="draw">
    <circle cx="8" cy="8" r="7" className={cn("su-m-ring origin-center fill-current [transform-box:fill-box]", STATE_TEXT.finished)} />
    <path className="su-m-stroke stroke-background" pathLength={1} d="M5 8.3 7 10.2l4-4.3" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Alert = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="mt-px size-4 flex-none">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 5v3.5M8 10.9v.1" />
  </svg>
);

const shake = (el: HTMLElement | null) => {
  if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
  el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-5px)" }, { transform: "translateX(4px)" }, { transform: "translateX(-2px)" }, { transform: "translateX(0)" }], { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
};
const fade = (el: HTMLElement | null, keyframes: Keyframe[], ms: number, delay = 0) => {
  if (!el) return;
  if (prefersReducedMotion() || typeof el.animate !== "function") {
    for (const [k, v] of Object.entries(keyframes[keyframes.length - 1] ?? {})) el.style.setProperty(k, String(v));
    return;
  }
  el.animate(keyframes, { duration: ms, delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" });
};

export function ConfirmPopover({
  children,
  icon,
  title,
  description,
  confirmText,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  pendingLabel = "Deleting",
  doneLabel = "Deleted",
  errorTitle = "That didn’t work",
  retryLabel = "Try again",
  tone = "danger",
  onConfirm,
  onCancel,
  onDone,
  onError,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onPhaseChange,
  align = "start",
  side = "auto",
  width = 320,
  resultDuration = 1600,
  size = "md",
  disabled = false,
  className,
}: ConfirmPopoverProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const fieldId = `${uid}-field`;
  const errId = `${uid}-err`;

  const trigger = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const cancelBtn = useRef<HTMLButtonElement>(null);
  const confirmBtn = useRef<HTMLButtonElement>(null);
  const fillEl = useRef<HTMLSpanElement>(null);

  const [phase, setPhase] = useState<ConfirmPopoverPhase>(defaultOpen ? "confirming" : "idle");
  /** The card layer is mounted (open, or folding back). */
  const [mounted, setMounted] = useState(defaultOpen);
  /** The trigger shows the check after a success. */
  const [showDone, setShowDone] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [percent, setPercent] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [host, setHost] = useState<HTMLElement | null>(null);
  /** The trigger's width at rest, held while it shows the check so nothing beside it moves. */
  const [restWidth, setRestWidth] = useState<number | undefined>(undefined);

  const live = useRef({ phase, onPhaseChange, onOpenChange, onDone, onCancel, onError, onConfirm, resultDuration });
  useLayoutEffect(() => {
    live.current = { phase, onPhaseChange, onOpenChange, onDone, onCancel, onError, onConfirm, resultDuration };
  });

  const spring = useRef<SpringHandle | null>(null);
  const fill = useRef<SpringHandle | null>(null);
  const sweep = useRef<Animation | null>(null);
  const openedAt = useRef(0);
  const restoreFocus = useRef(false);
  const run = useRef<AbortController | null>(null);
  const closingTo = useRef<"idle" | "done" | null>(null);

  const matched = !confirmText || normal(typed) === normal(confirmText);
  const share = confirmText ? phraseShare(typed, confirmText) : 0;
  const prefixOk = !typed.trim() || share > 0;

  const go = useCallback((next: ConfirmPopoverPhase) => {
    if (live.current.phase === next) return;
    live.current.phase = next;
    setPhase(next);
    live.current.onPhaseChange?.(next);
  }, []);

  /* ── Geometry: the layer's box at progress p, from the button's box to the card's ── */

  const place = useCallback(
    (p: number) => {
      const t = trigger.current;
      const s = surface.current;
      const c = content.current;
      if (!t || !s || !c) return;
      const r = t.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // On phones the card takes the full width (less the edges), so nothing behind it peeks out at its sides.
      const cw = vw < 520 ? vw - EDGE * 2 : Math.min(width, vw - EDGE * 2);
      c.style.width = `${cw}px`;
      const ch = c.offsetHeight;
      const below = vh - r.top - EDGE;
      const above = r.bottom - EDGE;
      const up = side === "top" || (side === "auto" && ch > below && above > below);
      let left = align === "end" ? r.right - cw : r.left;
      left = clamp(left, EDGE, vw - EDGE - cw);
      let top = up ? r.bottom - ch : r.top;
      top = clamp(top, EDGE, vh - EDGE - ch);
      const o = fixedOrigin(s);
      const L = lerp(r.left, left, p);
      const T = lerp(r.top, top, p);
      const R = lerp(r.right, left + cw, p);
      const B = lerp(r.bottom, top + ch, p);
      const rest = parseFloat(getComputedStyle(t).borderTopLeftRadius) || 9;
      s.style.left = `${L - o.x}px`;
      s.style.top = `${T - o.y}px`;
      s.style.width = `${Math.max(0, R - L)}px`;
      s.style.height = `${Math.max(0, B - T)}px`;
      s.style.borderRadius = `${lerp(rest, CARD_RADIUS, clamp(p, 0, 1))}px`;
      // The content is pinned to the edges nearest the button, so it is revealed in place rather than sliding.
      c.style.left = align === "end" ? "auto" : "0px";
      c.style.right = align === "end" ? "0px" : "auto";
      c.style.top = up ? "auto" : "0px";
      c.style.bottom = up ? "0px" : "auto";
    },
    [align, side, width],
  );

  const placeRef = useRef(place);
  useLayoutEffect(() => {
    placeRef.current = place;
  });

  /** Folded back into the button: drop the layer, then hand focus back. */
  const finish = useRef(() => {});
  useLayoutEffect(() => {
    finish.current = () => {
      const to = closingTo.current;
      if (!to) return;
      closingTo.current = null;
      setMounted(false);
      go(to === "done" ? "done" : "idle");
      live.current.onOpenChange?.(false);
      if (restoreFocus.current) trigger.current?.focus({ preventScroll: true });
    };
  });

  /** Springs the layer from wherever it is to `to`: open on the morph spring, the fold on the glide spring (no undershoot). */
  const morph = useCallback((to: 0 | 1) => {
    const from = spring.current?.value ?? 0;
    spring.current?.stop();
    const sp = createSpring(from, {
      config: to === 1 ? MORPH : SPRING.glide,
      onUpdate: (v) => placeRef.current(v),
      onRest: (v) => v === 0 && finish.current(),
    });
    spring.current = sp;
    sp.set(to);
  }, []);

  /* ── Open and close ── */

  const openCard = useCallback(() => {
    if (live.current.phase !== "idle") return;
    restoreFocus.current = true;
    closingTo.current = null;
    openedAt.current = performance.now();
    setRestWidth(trigger.current?.offsetWidth);
    setTyped("");
    setError("");
    setPercent(null);
    setShowDone(false);
    setMounted(true);
    go("confirming");
    setAnnouncement("");
    live.current.onOpenChange?.(true);
  }, [go]);

  const closeCard = useCallback(
    (to: "idle" | "done") => {
      const ph = live.current.phase;
      if (ph === "idle" || closingTo.current) return;
      const active = document.activeElement;
      restoreFocus.current = !!surface.current?.contains(active) || active === document.body || active === null;
      closingTo.current = to;
      if (to === "done") setShowDone(true);
      fade(content.current, [{ opacity: 1 }, { opacity: 0 }], 100);
      fade(face.current, [{ opacity: 0 }, { opacity: 1 }], 140, 80);
      morph(0);
    },
    [morph],
  );

  const dismiss = useCallback(() => {
    const ph = live.current.phase;
    if (ph !== "confirming" && ph !== "error") return;
    live.current.onCancel?.();
    setAnnouncement("Cancelled");
    closeCard("idle");
  }, [closeCard]);

  // The layer is mounted: put it over the button, then spring it open. Runs once per mount.
  useLayoutEffect(() => {
    if (!mounted || !host || !surface.current) return;
    placeRef.current(0);
    fade(face.current, [{ opacity: 1 }, { opacity: 0 }], 100);
    fade(content.current, [{ opacity: 0, transform: "translateY(6px)", filter: "blur(4px)" }, { opacity: 1, transform: "none", filter: "none" }], 200, 60);
    morph(1);
    return () => {
      spring.current?.stop();
      spring.current = null;
    };
  }, [mounted, host, morph]);

  useEffect(() => {
    if (!mounted || !host) return;
    // Follow the page and the content (an error opening, a resize) while open.
    const follow = () => spring.current && placeRef.current(spring.current.value);
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(follow);
    if (content.current) ro?.observe(content.current);
    return () => {
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
      ro?.disconnect();
    };
  }, [mounted, host]);

  useLayoutEffect(() => {
    if (mounted) setHost(portalHostFor(trigger.current));
  }, [mounted]);

  // Focus moves into the card once it is on screen: the phrase field, else Cancel (the safe answer).
  useEffect(() => {
    if (!mounted || !host || live.current.phase !== "confirming") return;
    const t = window.setTimeout(() => (field.current ?? cancelBtn.current)?.focus({ preventScroll: true }), 0);
    return () => window.clearTimeout(t);
  }, [mounted, host]);

  // A press outside answers no (not while the action runs).
  useEffect(() => {
    if (!mounted) return;
    const down = (e: PointerEvent) => {
      const n = e.target as Node;
      if (surface.current?.contains(n) || trigger.current?.contains(n)) return;
      dismiss();
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [mounted, dismiss]);

  // Controlled open: follow the parent.
  useEffect(() => {
    if (openProp === undefined) return;
    const ph = live.current.phase;
    if (openProp && ph === "idle") openCard();
    else if (!openProp && (ph === "confirming" || ph === "error")) closeCard("idle");
  }, [openProp, openCard, closeCard]);

  // The check holds on the button, then it returns to rest.
  useEffect(() => {
    if (!showDone || mounted) return;
    const t = window.setTimeout(() => {
      setShowDone(false);
      go("idle");
      live.current.onDone?.();
    }, live.current.resultDuration);
    return () => window.clearTimeout(t);
  }, [showDone, mounted, go]);

  // Abort a running action on unmount.
  useEffect(() => () => run.current?.abort(), []);

  /* ── The Confirm bar ── */

  const writeFill = useCallback((v: number) => {
    const el = fillEl.current;
    if (el) el.style.clipPath = `inset(0 ${(100 - clamp(v, 0, 1) * 100).toFixed(2)}% 0 0)`;
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const f = createSpring(0, { config: SNAPPY, onUpdate: writeFill });
    fill.current = f;
    writeFill(0);
    return () => {
      f.stop();
      fill.current = null;
      sweep.current?.cancel();
      sweep.current = null;
    };
  }, [mounted, writeFill]);

  // While asking, the bar fills with the share of the phrase typed so far.
  useEffect(() => {
    if (phase === "confirming") fill.current?.set(confirmText ? share : 0);
  }, [phase, share, confirmText]);

  const startSweep = () => {
    const el = fillEl.current;
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
    sweep.current = el.animate(
      [
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 30% 0 0)", offset: 0.5 },
        { clipPath: "inset(0 0 0 100%)" },
      ],
      { duration: 1400, iterations: Infinity, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
    );
  };
  const stopSweep = () => {
    sweep.current?.cancel();
    sweep.current = null;
  };

  const confirm = async () => {
    const ph = live.current.phase;
    if (ph !== "confirming" && ph !== "error") return;
    if (performance.now() - openedAt.current < ARM_MS) return;
    if (!matched) {
      shake(surface.current);
      field.current?.focus();
      return;
    }
    run.current?.abort();
    const ctrl = new AbortController();
    run.current = ctrl;
    setError("");
    setPercent(null);
    go("working");
    setAnnouncement(pendingLabel);
    fill.current?.jump(0);
    writeFill(0);
    let reported = false;
    let lastSpoken = -1;
    const setProgress = (v: number) => {
      if (ctrl.signal.aborted || run.current !== ctrl) return;
      if (!reported) {
        reported = true;
        stopSweep();
      }
      const p = clamp(v, 0, 1);
      fill.current?.set(p);
      const pct = Math.round(p * 100);
      setPercent(pct);
      // Speak in quarters, not every tick.
      const q = Math.floor(pct / 25);
      if (q !== lastSpoken && pct < 100) {
        lastSpoken = q;
        setAnnouncement(`${pendingLabel} ${pct}%`);
      }
    };
    startSweep();
    // Keep focus inside while Cancel folds away: Confirm holds it.
    confirmBtn.current?.focus({ preventScroll: true });
    try {
      await live.current.onConfirm?.({ setProgress, signal: ctrl.signal });
    } catch (err) {
      if (run.current !== ctrl || ctrl.signal.aborted) return;
      stopSweep();
      fill.current?.set(0);
      const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
      setError(msg);
      go("error");
      setAnnouncement(`${typeof errorTitle === "string" ? errorTitle : "Failed"}. ${msg}`);
      live.current.onError?.(err);
      shake(surface.current);
      window.setTimeout(() => confirmBtn.current?.focus({ preventScroll: true }), 0);
      return;
    }
    if (run.current !== ctrl || ctrl.signal.aborted) return;
    stopSweep();
    fill.current?.set(1);
    setPercent(100);
    setAnnouncement(doneLabel);
    // Let the full bar register, then fold back into the button with the check.
    window.setTimeout(() => {
      if (run.current === ctrl) closeCard("done");
    }, prefersReducedMotion() ? 0 : 260);
  };

  /* ── Keyboard inside the card ── */

  const onCardKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
      return;
    }
    if (e.key !== "Tab") return;
    // Non-modal, but Tab cycles inside while it is open so focus never falls behind the card.
    const nodes = [field.current, cancelBtn.current, confirmBtn.current].filter((n): n is HTMLInputElement | HTMLButtonElement => !!n && !n.disabled && n.tabIndex >= 0 && n.offsetParent !== null);
    if (nodes.length === 0) return;
    const first = nodes[0]!;
    const last = nodes[nodes.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  /* ── Render ── */

  const danger = tone === "danger";
  const triggerClass = buttonVariants({ variant: danger ? "destructive" : "secondary", size });
  // The result reads in one tone: a neutral chip with the check and its word in the success colour.
  const doneClass = cn(buttonVariants({ variant: "secondary", size }), STATE_TEXT.finished);
  const working = phase === "working";
  const failed = phase === "error";
  const confirmFace = working ? (percent !== null ? `${pendingLabel} ${percent}%` : pendingLabel) : failed ? retryLabel : confirmLabel;
  const locked = !matched && !working;

  const restFace = (
    <>
      {icon && <span aria-hidden="true" className="contents">{icon}</span>}
      <span>{children}</span>
    </>
  );
  const doneFace = (
    <>
      <Check />
      <span>{doneLabel}</span>
    </>
  );

  // Base and fill looks of Confirm: tinted at rest, solid in the fill.
  const barBase = danger ? cn("bg-destructive/10", DANGER_INK) : "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] text-foreground";
  // In dark the raw token is loud on a dark card, so the fill is mixed down toward the card and the label goes light.
  const barFill = danger ? "bg-destructive text-primary-foreground dark:bg-[color-mix(in_oklch,var(--destructive)_55%,var(--card))] dark:text-foreground" : "bg-foreground text-background";

  const card = mounted && host
    ? createPortal(
        <div
          ref={surface}
          role="alertdialog"
          aria-modal="false"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          aria-busy={working || undefined}
          onKeyDown={onCardKey}
          className="fixed z-50 overflow-hidden bg-popover text-popover-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_16px_40px_-14px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.06)]"
          style={{ left: 0, top: 0, width: 0, height: 0 }}
        >
          {/* The button's face, drawn where the button is, fading out as the card opens and back in as it folds. */}
          <div ref={face} aria-hidden="true" className={cn(showDone ? doneClass : triggerClass, "pointer-events-none absolute inset-0 h-full! w-full! rounded-none! shadow-none! transition-none")}>
            {showDone ? doneFace : restFace}
          </div>
          <div ref={content} className="absolute p-4 opacity-0">
            <h2 id={titleId} className="text-[14px] leading-5 font-semibold tracking-[-0.005em] text-foreground">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-[13px] leading-[1.45] text-muted-foreground">
                {description}
              </p>
            )}
            {confirmText && (
              <div className="mt-3">
                <label htmlFor={fieldId} className="block text-[12.5px] text-muted-foreground">
                  Type <code className="rounded-[4px] bg-muted px-1 py-px font-mono text-[12px] text-foreground">{confirmText}</code> to confirm
                </label>
                <input
                  ref={field}
                  id={fieldId}
                  value={typed}
                  disabled={working}
                  onChange={(e) => setTyped(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    void confirm();
                  }}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder={confirmText}
                  aria-invalid={!prefixOk || undefined}
                  className={cn(
                    "mt-1.5 h-9 w-full rounded-[9px] bg-background px-3 font-mono text-[13px] text-foreground shadow-[0_0_0_1px_var(--border)] outline-none placeholder:text-muted-foreground/70 disabled:opacity-60 pointer-coarse:h-10 pointer-coarse:text-base",
                    "focus-visible:shadow-[0_0_0_1px_var(--ring),0_0_0_3px_color-mix(in_srgb,var(--ring)_25%,transparent)]",
                    !prefixOk &&
                      "shadow-[0_0_0_1px_color-mix(in_oklch,var(--destructive)_70%,transparent)] focus-visible:shadow-[0_0_0_1px_var(--destructive),0_0_0_3px_color-mix(in_oklch,var(--destructive)_20%,transparent)]",
                  )}
                />
              </div>
            )}
            <Fold open={failed}>
              <p id={errId} role="alert" className={cn("mt-3 flex gap-2 rounded-[9px] bg-destructive/[0.08] px-2.5 py-2 text-[12.5px] leading-[1.45]", DANGER_INK)}>
                <Alert />
                <span className="min-w-0">
                  <span className="block font-medium">{errorTitle}</span>
                  {error && <span className="block break-words opacity-90">{error}</span>}
                </span>
              </p>
            </Fold>
            <div
              className="mt-4 grid transition-[grid-template-columns,column-gap] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none"
              style={{ gridTemplateColumns: working ? "0fr 1fr" : "1fr 1fr", columnGap: working ? 0 : 8 }}
            >
              {/* 3px of room inside the clip, cancelled by the negative margin, so the ring and the focus outline are not cut. */}
              <div className={cn("-m-[3px] min-w-0 overflow-hidden p-[3px] transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", working && "opacity-0")}>
                <button
                  ref={cancelBtn}
                  type="button"
                  tabIndex={working ? -1 : undefined}
                  aria-hidden={working || undefined}
                  onClick={() => {
                    if (performance.now() - openedAt.current >= ARM_MS) dismiss();
                  }}
                  // A real border instead of the chip's outer ring: it sits inside the box, so the fold-away clip can never cut it.
                  className={cn(buttonVariants({ variant: "secondary", size: "md" }), "h-9 w-full rounded-[10px] border border-border shadow-none pointer-coarse:h-10 dark:shadow-none")}
                >
                  {cancelLabel}
                </button>
              </div>
              <button
                ref={confirmBtn}
                type="button"
                aria-disabled={locked || working || undefined}
                aria-describedby={failed ? errId : undefined}
                onClick={() => void confirm()}
                className={cn(
                  "relative inline-flex h-9 w-full min-w-0 cursor-pointer items-center justify-center overflow-hidden rounded-[10px] px-3 text-[13.5px] font-medium whitespace-nowrap select-none pointer-coarse:h-10",
                  focusRing,
                  barBase,
                  locked && "cursor-not-allowed",
                  working && "cursor-progress",
                )}
              >
                <span className="truncate tabular-nums">{confirmFace}</span>
                {/* The fill, with the label again in the fill's ink, clipped to the fill's edge. */}
                <span ref={fillEl} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 flex items-center justify-center px-3", barFill)} style={{ clipPath: "inset(0 100% 0 0)" }}>
                  <span className="truncate tabular-nums">{confirmFace}</span>
                </span>
              </button>
            </div>
          </div>
        </div>,
        host,
      )
    : null;

  const atRest = phase === "idle" || (phase === "done" && !mounted);

  return (
    <span className={cn("relative inline-flex", className)}>
      <MotionStyle />
      <button
        ref={trigger}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={mounted}
        aria-disabled={showDone || undefined}
        onClick={() => {
          if (showDone || !atRest) return;
          openCard();
        }}
        // Stays laid out (so nothing shifts) but transparent under the open card.
        className={cn(showDone ? doneClass : triggerClass, mounted && "opacity-0")}
        style={showDone && restWidth ? { minWidth: restWidth } : undefined}
      >
        {showDone ? doneFace : restFace}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
      {card}
    </span>
  );
}

export default ConfirmPopover;

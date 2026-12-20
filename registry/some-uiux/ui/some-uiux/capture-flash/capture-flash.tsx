"use client";
/* Adapted from kyh/uicapsule (MIT, © 2023 Kaiyu Hsu) content/screenshot-capture/screenshot-capture.tsx @bbef4bc. */

/**
 * CaptureFlash: the moment a picture of the screen is taken. A white flash, then the whole surface shrinks on a spring
 * into a framed thumbnail in a bottom corner, where it waits a few seconds before sliding out on its own. Swipe it
 * towards its edge to dismiss it sooner, press it to open it, or use the small close button; Escape works while focus
 * is on it.
 *
 * Changes from the source: a keyboard path for the swipe (close button, Escape, Delete), an optional open action, the
 * wait pauses while the thumbnail is hovered, focused, dragged or the tab is hidden, focus returns to the trigger when
 * the thumbnail leaves, a polite "taken" announcement, the copy is inert and hidden from screen readers, right-to-left
 * aware corners, a frame of any size, an imperative `capture()` for your own trigger, and reduced motion (no flash
 * and no shrink: the thumbnail fades in at its corner).
 */

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, decideRelease, prefersReducedMotion, releaseVelocity, rubberBand } from "@/lib/some-uiux/motion";
import { usePageVisible } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface CaptureFlashHandle {
  /** Takes a shot, as the built-in button does. */
  capture: () => void;
  /** Dismisses the thumbnail, if one is showing. */
  dismiss: () => void;
}

export interface CaptureFlashProps {
  /** The surface being captured. It is drawn a second time inside the thumbnail (inert, hidden from screen readers). */
  children: ReactNode;
  /** Which bottom corner the thumbnail docks in; it leaves towards that edge. Follows the text direction. */
  corner?: "start" | "end";
  /** Milliseconds the thumbnail waits before leaving. The wait pauses while it is hovered, focused or dragged. */
  linger?: number;
  /** Thumbnail size as a share of the frame. */
  thumbScale?: number;
  /** The white flash. */
  flash?: boolean;
  /** Show the built-in capture button. Off when you call `capture()` through the ref from your own control. */
  trigger?: boolean;
  /** Words on the built-in button. */
  label?: string;
  /** Hint over the button while a thumbnail shows. Empty hides it. */
  hint?: string;
  /** Spoken when a shot is taken. Empty says nothing. */
  announcement?: string;
  onCapture?: () => void;
  /** Makes the thumbnail a button that opens the shot. */
  onOpen?: () => void;
  onDismiss?: () => void;
  ref?: Ref<CaptureFlashHandle>;
  /** On the frame: give it a size here (it fills its parent by default). */
  className?: string;
  style?: CSSProperties;
}

const INSET = 14;
const DISMISS = 40;

export function CaptureFlash({ children, corner = "start", linger = 4500, thumbScale = 0.24, flash = true, trigger = true, label = "Screenshot", hint = "Swipe it away or wait", announcement = "Screenshot taken", onCapture, onOpen, onDismiss, ref, className, style }: CaptureFlashProps) {
  const [shot, setShot] = useState<{ id: number; side: -1 | 1; w: number; h: number } | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [said, setSaid] = useState("");
  const [hold, setHold] = useState({ hover: false, focus: false, drag: false });
  const visible = usePageVisible();
  const frameRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const nextId = useRef(1);
  const leaving = useRef(false);
  const opener = useRef<HTMLElement | null>(null);
  const drag = useRef<{ id: number; x0: number; dx: number; samples: { x: number; t: number }[]; live: boolean } | null>(null);
  const hintId = useId();

  const capture = useCallback(() => {
    const el = frameRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const side: -1 | 1 = (corner === "start") !== rtl ? -1 : 1;
    leaving.current = false;
    // A new shot replaces the thumbnail: focus on the old one's controls moves out first, and its hold goes with it.
    if (handleRef.current?.contains(document.activeElement)) (triggerRef.current ?? el).focus();
    setHold({ hover: false, focus: false, drag: false });
    const active = document.activeElement;
    opener.current = active instanceof HTMLElement && active !== document.body && !handleRef.current?.contains(active) ? active : null;
    setShot({ id: nextId.current++, side, w: el.offsetWidth, h: el.offsetHeight });
    setFlashKey((k) => k + 1);
    if (announcement) setSaid((s) => (s === announcement ? `${announcement}\u00a0` : announcement));
    onCapture?.();
  }, [corner, announcement, onCapture]);

  const s = thumbScale;
  const place = (sh: { side: -1 | 1; w: number; h: number }, dx = 0) => `translate(${sh.side * ((sh.w * (1 - s)) / 2 - INSET) + dx}px, ${(sh.h * (1 - s)) / 2 - INSET}px) scale(${s})`;

  const dismiss = useCallback(() => {
    if (!shot || leaving.current) return;
    leaving.current = true;
    const frame = frameRef.current;
    // Focus on the thumbnail's controls goes back to whatever took the shot (else the trigger or the frame) first.
    if (handleRef.current?.contains(document.activeElement)) (opener.current?.isConnected ? opener.current : (triggerRef.current ?? frame))?.focus();
    const copy = copyRef.current;
    const handle = handleRef.current;
    const id = shot.id;
    const end = () => {
      setShot((cur) => (cur && cur.id === id ? null : cur));
      onDismiss?.();
    };
    if (!copy || prefersReducedMotion() || typeof copy.animate !== "function") return end();
    const from = getComputedStyle(copy).transform;
    const to = place(shot, shot.side * (shot.w * s + INSET * 2 + 24));
    const opts = { duration: MOTION.slow, easing: EASE.out, fill: "forwards" as const };
    handle?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.fast, fill: "forwards" });
    copy.animate([{ transform: from, opacity: 1 }, { transform: to, opacity: 0 }], opts).onfinish = end;
  }, [shot, s, onDismiss]); // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({ capture, dismiss }), [capture, dismiss]);

  // The shrink: from the full frame to the corner, just after the flash peaks.
  useLayoutEffect(() => {
    const copy = copyRef.current;
    if (!shot || !copy || typeof copy.animate !== "function") return;
    if (prefersReducedMotion()) {
      const a = copy.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, easing: EASE.out });
      return () => a.cancel();
    }
    const a = copy.animate([{ transform: "none", borderRadius: "0px" }, { transform: place(shot), borderRadius: `${14 / s}px` }], { duration: MOTION.pop, delay: 120, easing: EASE.pop, fill: "backwards" });
    const h = handleRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, delay: 120 + MOTION.pop * 0.6, fill: "backwards" });
    return () => {
      a.cancel();
      h?.cancel();
    };
  }, [shot?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // The wait, paused while someone is with it or the tab is hidden.
  const held = hold.hover || hold.focus || hold.drag || !visible;
  useEffect(() => {
    if (!shot || held) return;
    const t = setTimeout(dismiss, linger);
    return () => clearTimeout(t);
  }, [shot, held, linger, dismiss]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button > 0 || (e.target as HTMLElement).closest("[data-su-capture-close]")) return;
    drag.current = { id: e.pointerId, x0: e.clientX, dx: 0, samples: [{ x: e.clientX, t: e.timeStamp }], live: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !shot) return;
    d.dx = e.clientX - d.x0;
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    if (!d.live && Math.abs(d.dx) > 5) {
      d.live = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      copyRef.current?.getAnimations().forEach((a) => a.finish());
      setHold((h) => ({ ...h, drag: true }));
    }
    if (!d.live) return;
    // Free towards its edge, a stiff rubber band the other way.
    const dx = d.dx * shot.side > 0 ? d.dx : rubberBand(d.dx, 16);
    if (copyRef.current) copyRef.current.style.transform = place(shot, dx);
    if (handleRef.current) handleRef.current.style.translate = `${dx}px 0`;
  };
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !shot) return;
    drag.current = null;
    if (!d.live) return;
    setHold((h) => ({ ...h, drag: false }));
    const v = releaseVelocity(d.samples, e.timeStamp);
    const out = !cancelled && (d.dx * shot.side > DISMISS || decideRelease({ offset: d.dx * shot.side, velocity: v * shot.side, size: shot.w * s * 2 }) === 1);
    const copy = copyRef.current;
    const handle = handleRef.current;
    if (out) {
      if (copy) copy.style.transform = place(shot, d.dx);
      if (handle) handle.style.translate = "";
      dismiss();
      return;
    }
    const from = copy?.style.transform;
    // Back to the resting place React rendered (not "", which would be the full frame).
    if (copy) copy.style.transform = place(shot);
    if (handle) handle.style.translate = "";
    if (copy && from && !prefersReducedMotion() && typeof copy.animate === "function") copy.animate([{ transform: from }, { transform: place(shot) }], { duration: MOTION.glide, easing: EASE.glide });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" || e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    }
  };

  const thumb = shot ? { w: shot.w * s, h: shot.h * s } : null;

  return (
    <div ref={frameRef} data-slot="capture-flash" tabIndex={-1} className={cn("relative isolate overflow-hidden rounded-xl outline-none", className)} style={style}>
      {children}
      {shot ? (
        <>
          <div ref={copyRef} key={shot.id} aria-hidden="true" inert className="pointer-events-none absolute inset-0 z-20 overflow-hidden" style={{ transform: place(shot), borderRadius: 14 / s, boxShadow: `0 0 0 ${3 / s}px #fff, 0 ${12 / s}px ${28 / s}px rgb(0 0 0 / 0.35)` }}>
            {children}
          </div>
          <div
            ref={handleRef}
            key={`h-${shot.id}`}
            role="group"
            aria-label="Screenshot"
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e)}
            onPointerCancel={(e) => endDrag(e, true)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHold((h) => ({ ...h, hover: true }))}
            onPointerLeave={() => setHold((h) => ({ ...h, hover: false }))}
            onFocus={() => setHold((h) => ({ ...h, focus: true }))}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setHold((h) => ({ ...h, focus: false }))}
            className="absolute bottom-[14px] z-30 cursor-grab touch-pan-y active:cursor-grabbing"
            style={{ width: thumb!.w, height: thumb!.h, [shot.side < 0 ? "left" : "right"]: INSET }}
          >
            {onOpen ? (
              <button
                type="button"
                aria-label="Open screenshot"
                aria-describedby={hint && trigger ? hintId : undefined}
                onClick={() => {
                  if (drag.current?.live) return;
                  onOpen();
                  dismiss();
                }}
                className={cn("absolute inset-0 rounded-[14px]", focusRing)}
              />
            ) : null}
            <button
              type="button"
              data-su-capture-close=""
              aria-label="Dismiss screenshot"
              onClick={dismiss}
              className={cn("absolute -top-2.5 grid size-6 place-items-center rounded-full bg-foreground text-background shadow-md", shot.side < 0 ? "-right-2.5" : "-left-2.5", focusRing)}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="m3 3 6 6M9 3 3 9" />
              </svg>
            </button>
          </div>
        </>
      ) : null}
      {flash && flashKey > 0 && !prefersReducedMotion() ? <div key={flashKey} aria-hidden="true" className="pointer-events-none absolute inset-0 z-40 bg-white opacity-0 [animation:su-capture-flash_450ms_ease-out]" /> : null}
      {trigger ? (
        <div className="absolute inset-x-0 bottom-4 z-10 flex flex-col items-center gap-2">
          {hint ? (
            <p id={hintId} aria-hidden={!shot} className={cn("rounded-full bg-background/80 px-2.5 py-0.5 text-[11px] text-foreground backdrop-blur-md transition-opacity duration-200", shot ? "opacity-100" : "opacity-0")}>
              {hint}
            </p>
          ) : null}
          <button ref={triggerRef} type="button" onClick={capture} className={cn("flex items-center gap-2 rounded-full bg-background/85 px-4 py-2 text-[13px] font-medium text-foreground shadow-md ring-1 ring-foreground/10 backdrop-blur-xl transition-transform active:scale-95", focusRing)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 5.5V3.5A1.5 1.5 0 0 1 3.5 2h2M10.5 2h2A1.5 1.5 0 0 1 14 3.5v2M14 10.5v2a1.5 1.5 0 0 1-1.5 1.5h-2M5.5 14h-2A1.5 1.5 0 0 1 2 12.5v-2" />
              <circle cx="8" cy="8" r="2.2" />
            </svg>
            {label}
          </button>
        </div>
      ) : null}
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

"use client";

/**
 * Orbit Menu: a round button whose actions swing out along an arc. Press, slide toward an action and let go to run it
 * in one gesture (aimed by angle, like a pie menu), or tap to keep the arc open and pick. A label pill names what the
 * gesture is aimed at and confirms what ran.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText } from "@/lib/some-uiux/motion";

export interface OrbitAction {
  id: string;
  label: string;
  icon: ReactNode;
  /** The short confirmation shown after it runs ("Pinned"). Defaults to the label. */
  done?: string;
  tone?: "neutral" | "danger";
}

export interface OrbitMenuProps {
  /** Three to six actions, in reading order along the arc. */
  actions: OrbitAction[];
  onAction: (id: string) => void;
  /** Names the button and the menu; shown in the pill while the arc is open and nothing is aimed at. Default "Actions". */
  label?: string;
  /** Distance from the button's centre to each action, px. Default 96. */
  radius?: number;
  /** Degrees the arc spans. Default 150. */
  spread?: number;
  /** Angle of the arc's middle in screen degrees (0 points right, -90 points up, 180 points left). Default -90. */
  direction?: number;
  disabled?: boolean;
  /** Read confirmations in a polite status region. Default true. */
  announce?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

/** Inside this distance from the centre nothing is aimed at. */
const DEAD_ZONE = 34;
/** A press held this long without a slide folds the arc away on release, instead of keeping it open. */
const HOLD = 450;
const DONE_FOR = 1400;

const rad = (deg: number) => (deg * Math.PI) / 180;
/** The smallest signed difference between two angles, in degrees. */
const angleGap = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;

const Glyph = ({ shown, children }: { shown: boolean; children: ReactNode }) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    data-shown={shown ? "" : undefined}
    className="absolute inset-0 m-auto size-5 scale-50 rotate-[-45deg] opacity-0 transition-[scale,rotate,opacity] duration-(--su-dur-slow) ease-(--su-ease-pop) data-[shown]:scale-100 data-[shown]:rotate-0 data-[shown]:opacity-100 motion-reduce:transition-opacity"
  >
    {children}
  </svg>
);

export function OrbitMenu({ actions, onAction, label = "Actions", radius = 96, spread = 150, direction = -90, disabled = false, announce = true, onOpenChange, className }: OrbitMenuProps) {
  const menuId = useId();
  const [open, setOpenState] = useState(false);
  const [target, setTarget] = useState<number | null>(null);
  const [outside, setOutside] = useState(false);
  const [done, setDone] = useState<{ text: string; n: number } | null>(null);
  const [stop, setStop] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const pill = useRef<HTMLSpanElement>(null);
  const press = useRef<{ id: number; cx: number; cy: number; t0: number; wasOpen: boolean; moved: boolean } | null>(null);
  const doneTimer = useRef(0);

  const n = actions.length;
  const step = n > 1 ? spread / (n - 1) : 0;
  const angleOf = (i: number) => (n > 1 ? direction - spread / 2 + step * i : direction);

  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next) {
      setTarget(null);
      setOutside(false);
    }
  };

  useEffect(() => () => window.clearTimeout(doneTimer.current), []);
  // Disabled folds the arc (this component's own state, adjusted while rendering; the parent hears it from the effect below).
  if (disabled && open) {
    setOpenState(false);
    setTarget(null);
    setOutside(false);
  }
  // Tell the parent after each committed change, never from inside a render or a state updater.
  const told = useRef(open);
  useEffect(() => {
    if (told.current === open) return;
    told.current = open;
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  // A press elsewhere closes the arc.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  const fire = (i: number) => {
    const a = actions[i];
    if (!a) return;
    const hadFocus = root.current?.contains(document.activeElement) && document.activeElement !== trigger.current;
    onAction(a.id);
    setOpen(false);
    setDone((d) => ({ text: a.done ?? a.label, n: (d?.n ?? 0) + 1 }));
    window.clearTimeout(doneTimer.current);
    doneTimer.current = window.setTimeout(() => setDone(null), DONE_FOR);
    if (hadFocus) trigger.current?.focus();
  };

  const focusItem = (i: number) => {
    const k = ((i % n) + n) % n;
    setStop(k);
    items.current[k]?.focus();
  };
  const openWithFocus = (i: number) => {
    setDone(null);
    setOpen(true);
    // The actions are inert until the open state lands.
    requestAnimationFrame(() => focusItem(i));
  };

  /* ── Press, slide, release ── */
  const aim = (x: number, y: number) => {
    const p = press.current;
    if (!p) return;
    const dx = x - p.cx;
    const dy = y - p.cy;
    const dist = Math.hypot(dx, dy);
    if (dist <= DEAD_ZONE) {
      setTarget(null);
      setOutside(false);
      return;
    }
    p.moved = true;
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    let best = -1;
    let gap = Infinity;
    actions.forEach((_, i) => {
      const g = Math.abs(angleGap(ang, angleOf(i)));
      if (g < gap) {
        gap = g;
        best = i;
      }
    });
    const reach = Math.max(step / 2, 18) + 10;
    const hit = best >= 0 && gap <= reach && dist <= radius + 72;
    setTarget(hit ? best : null);
    setOutside(!hit);
  };
  const onTriggerPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    press.current = { id: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, t0: e.timeStamp, wasOpen: open, moved: false };
    if (!open) {
      setDone(null);
      setOpen(true);
    }
  };
  const onTriggerPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (press.current?.id === e.pointerId) aim(e.clientX, e.clientY);
  };
  const onTriggerPointerUp = (e: ReactPointerEvent<HTMLButtonElement>, cancel: boolean) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    if (cancel) return setOpen(false);
    if (target !== null) return fire(target);
    // Slid off the arc, or a tap on an open arc, or a long hold: fold away. A short tap keeps it open to pick.
    if (p.moved || p.wasOpen || e.timeStamp - p.t0 > HOLD) setOpen(false);
  };

  const onTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      openWithFocus(e.key === "ArrowUp" ? n - 1 : 0);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };
  const onItemKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      focusItem(i + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      focusItem(i - 1);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      focusItem(e.key === "Home" ? 0 : n - 1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const face = done ? "done" : open ? "open" : "rest";
  const pillText = done ? done.text : outside ? "Release to cancel" : target !== null ? (actions[target]?.label ?? label) : label;
  // Where the pill sits. Open on a vertical arc: inside the arc, halfway out. Open on a sideways arc: past the far side
  // of the arc, so a long name never covers an action. With a result: just past the button. Off the centre it is
  // anchored by its near edge, so it grows away from the button.
  const cos = Math.cos(rad(direction));
  const sin = Math.sin(rad(direction));
  const inside = open && !done && Math.abs(sin) >= 0.7;
  const pillAt = done || !open ? 28 + 8 : inside ? radius * 0.46 : radius + 22 + 10;
  const px = cos * pillAt;
  const py = sin * pillAt;
  const ax = inside ? -50 : -50 + 50 * cos;
  const ay = inside ? -50 : -50 + 50 * sin;
  // Keep the pill on screen: nudge it sideways by however much it would cross the viewport's edge (8px margin).
  useLayoutEffect(() => {
    const el = pill.current;
    const r = root.current;
    if (!el || !r) return;
    const w = el.offsetWidth;
    const left = r.getBoundingClientRect().left + r.offsetWidth / 2 + px + (ax / 100) * w;
    const vw = document.documentElement.clientWidth;
    const nudge = left < 8 ? 8 - left : left + w > vw - 8 ? vw - 8 - (left + w) : 0;
    el.style.setProperty("--su-orbit-nudge", `${Math.round(nudge)}px`);
  });
  // The orbit's own bounding box (sampled along the arc), so the hairline never widens the page.
  const a0 = rad(angleOf(0));
  const a1 = rad(angleOf(n - 1));
  const pts = Array.from({ length: 25 }, (_, k) => {
    const t = a0 + ((a1 - a0) * k) / 24;
    return [Math.cos(t) * radius, Math.sin(t) * radius] as const;
  });
  const minX = Math.min(...pts.map((p) => p[0])) - 2;
  const minY = Math.min(...pts.map((p) => p[1])) - 2;
  const arcW = Math.max(...pts.map((p) => p[0])) + 2 - minX;
  const arcH = Math.max(...pts.map((p) => p[1])) + 2 - minY;

  return (
    <div
      ref={root}
      className={cn("relative inline-flex size-14 flex-none", className)}
      onBlur={(e) => {
        if (open && !press.current && !e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <MotionStyle />
      {/* The orbit: a hairline arc the actions ride on. */}
      {n > 1 && (
        <svg
          aria-hidden="true"
          width={arcW}
          height={arcH}
          viewBox={`${minX} ${minY} ${arcW} ${arcH}`}
          data-open={open ? "" : undefined}
          style={{ marginLeft: minX, marginTop: minY }}
          className="pointer-events-none absolute top-1/2 left-1/2 text-border opacity-0 transition-opacity duration-(--su-dur-slow) data-[open]:opacity-100"
        >
          <path
            d={`M ${pts[0]![0]} ${pts[0]![1]} A ${radius} ${radius} 0 ${spread > 180 ? 1 : 0} 1 ${pts[24]![0]} ${pts[24]![1]}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            pathLength={1}
            strokeDasharray="1"
            className={cn("transition-[stroke-dashoffset] duration-(--su-dur-pop) ease-(--su-ease-out) motion-reduce:transition-none", open ? "[stroke-dashoffset:0]" : "[stroke-dashoffset:1]")}
          />
        </svg>
      )}

      <div id={menuId} role="menu" aria-label={label} aria-orientation="horizontal" inert={!open} className="pointer-events-none absolute inset-0">
        {actions.map((a, i) => {
          const ang = angleOf(i);
          const aimed = target === i;
          // Swing out along the arc: the rotation turns from a little behind each action's angle as it travels out.
          const transform = open ? `rotate(${ang}deg) translateX(${radius + (aimed ? 6 : 0)}px) rotate(${-ang}deg)` : `rotate(${ang - 40}deg) translateX(0px) rotate(${-(ang - 40)}deg) scale(0.4)`;
          return (
            <span
              key={a.id}
              data-open={open ? "" : undefined}
              style={{ transform, transitionDelay: open ? `${i * 32}ms` : `${(n - 1 - i) * 18}ms` }}
              className={cn(
                "absolute top-1/2 left-1/2 -mt-[22px] -ml-[22px] size-11 opacity-0 data-[open]:pointer-events-auto data-[open]:opacity-100",
                "transition-[transform,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) data-[open]:duration-(--su-dur-pop) data-[open]:ease-(--su-ease-pop)",
                "motion-reduce:transition-opacity motion-reduce:[transition-delay:0ms]",
              )}
            >
              <button
                ref={(node) => {
                  items.current[i] = node;
                }}
                type="button"
                role="menuitem"
                tabIndex={stop === i ? 0 : -1}
                data-aimed={aimed ? "" : undefined}
                data-tone={a.tone === "danger" ? "danger" : undefined}
                onFocus={() => {
                  setStop(i);
                  if (!press.current) setTarget(i);
                }}
                onBlur={() => !press.current && setTarget((t) => (t === i ? null : t))}
                onPointerEnter={(e) => e.pointerType === "mouse" && !press.current && setTarget(i)}
                onPointerLeave={(e) => e.pointerType === "mouse" && !press.current && setTarget((t) => (t === i ? null : t))}
                onKeyDown={(e) => onItemKeyDown(e, i)}
                onClick={() => fire(i)}
                className={cn(
                  "flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-popover text-foreground shadow-[0_6px_16px_-8px_rgb(0_0_0/0.3)] outline-none select-none touch-none",
                  "transition-[scale,background-color,color,border-color] duration-(--su-dur-slow) ease-(--su-ease-pop) motion-reduce:transition-colors",
                  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  "data-[tone=danger]:text-destructive",
                  "data-[aimed]:scale-[1.22] data-[aimed]:border-transparent data-[aimed]:bg-foreground data-[aimed]:text-background data-[aimed]:data-[tone=danger]:bg-destructive data-[aimed]:data-[tone=danger]:text-background motion-reduce:data-[aimed]:scale-100",
                )}
              >
                <span aria-hidden="true" className="inline-flex size-[18px] [&>svg]:size-full">
                  {a.icon}
                </span>
                <span className="sr-only">{a.label}</span>
              </button>
            </span>
          );
        })}
      </div>

      {/* The pill: what the gesture is aimed at, Release to cancel, or what just ran. */}
      <span
        ref={pill}
        aria-hidden="true"
        data-on={open || done ? "" : undefined}
        style={{ transform: `translate(calc(${px}px + var(--su-orbit-nudge, 0px)), ${py}px) translate(${ax}%, ${ay}%)` }}
        className="pointer-events-none absolute top-1/2 left-1/2 z-[3] flex h-8 max-w-[min(16rem,calc(100vw-1rem))] items-center gap-1.5 rounded-full border border-border bg-popover px-3 text-[13px] font-medium whitespace-nowrap text-foreground [&>span]:truncate opacity-0 shadow-[0_6px_18px_-10px_rgb(0_0_0/0.35)] transition-[transform,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) data-[on]:opacity-100 motion-reduce:transition-opacity"
      >
        {done && (
          <svg key={done.n} data-su-m="draw" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 flex-none">
            <path d="m3.5 8.5 3 3 6-7" pathLength={1} className="su-m-stroke" />
          </svg>
        )}
        <SwapText value={pillText}>{pillText}</SwapText>
      </span>

      <button
        ref={trigger}
        type="button"
        aria-label={done ? `${label}: ${done.text}` : label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={disabled}
        data-face={face}
        onPointerDown={onTriggerPointerDown}
        onPointerMove={onTriggerPointerMove}
        onPointerUp={(e) => onTriggerPointerUp(e, false)}
        onPointerCancel={(e) => onTriggerPointerUp(e, true)}
        onKeyDown={onTriggerKeyDown}
        onClick={(e) => {
          // Pointer presses are handled above; this is Enter or Space.
          if (e.detail !== 0 || disabled) return;
          if (open) setOpen(false);
          else openWithFocus(0);
        }}
        className={cn(
          "relative z-[2] size-14 cursor-pointer rounded-full outline-none select-none touch-none",
          "bg-foreground text-background shadow-[0_8px_22px_-8px_rgb(0_0_0/0.45)]",
          "data-[face=open]:bg-popover data-[face=open]:text-foreground data-[face=open]:shadow-[0_0_0_1px_var(--border),0_8px_22px_-10px_rgb(0_0_0/0.35)]",
          "transition-[background-color,color,box-shadow,scale] duration-(--su-dur-slow) ease-(--su-ease-out) active:scale-95 motion-reduce:active:scale-100",
          "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "disabled:cursor-not-allowed disabled:opacity-45",
        )}
      >
        <Glyph shown={face === "rest"}>
          <path d="M5 10h.01M10 10h.01M15 10h.01" strokeWidth="2.6" />
        </Glyph>
        <Glyph shown={face === "open"}>
          <path d="m6 6 8 8M14 6l-8 8" />
        </Glyph>
        <Glyph shown={face === "done"}>
          <path d="m5 10.5 3.25 3.25L15 7" />
        </Glyph>
      </button>

      {announce && (
        <span role="status" className="sr-only">
          {done?.text ?? ""}
        </span>
      )}
    </div>
  );
}

export default OrbitMenu;

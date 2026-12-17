"use client";
/** @registry name="padlock-toggle" type="ui" title="Padlock Toggle" description="A two-state setting drawn as a padlock, for the one lock-or-unlock decision on a screen. Click or tap it, use Space or Enter, or drag the raised shackle downward: it turns back over the hole, drops in, the body takes the hit and the keyhole lights up, while the state word rolls over. Unlocking pops the shackle up against its stop and turns it aside. A real switch underneath, for forms too." */

/**
 * PadlockToggle: a role="switch" button whose face is a drawn padlock.
 *
 * Motion is three springs stepped by one frame loop (only while something moves) and written straight to SVG
 * transforms: the shackle's lift, its turn about the long leg, and a dip of the body. Locking first turns the shackle
 * back over the hole, then lets it fall; the landing dips the body, lights the keyhole and sends a ring out, and
 * `onLatch(true)` fires at that moment. Unlocking springs the shackle up against its stop (it bounces off) and turns
 * it aside a beat later; `onLatch(false)` fires at the stop. Pushing the open shackle down follows the finger and
 * locks once it is low enough; pulling a locked one up gives a little and pops it open past a point. A tap, Space or
 * Enter toggles. Controlled use: if `checked` does not follow a request, the shackle goes back where it was.
 * Reduced motion: no springs; the shackle and the light change at once and the word crossfades.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { isSettled, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "../illustrations/use-in-view";

export interface PadlockToggleProps {
  /** Controlled: locked or not. */
  checked?: boolean;
  /** Uncontrolled starting state. Default false (unlocked). */
  defaultChecked?: boolean;
  /** Asked for on every tap, key press, push or pull. */
  onCheckedChange?: (locked: boolean) => void;
  /** Fires when the shackle bottoms out in the body (true) or strikes its stop going up (false). Hook a sound here. */
  onLatch?: (locked: boolean) => void;
  /** State word while locked. Default "Locked". */
  lockedText?: string;
  /** State word while unlocked. Default "Unlocked". */
  unlockedText?: string;
  /** Line under the word while locked; empty hides it. */
  lockedHint?: string;
  /** Line under the word while unlocked; empty hides it. */
  unlockedHint?: string;
  /** Accessible name of the switch. Default `lockedText`, so it reads "Locked, switch, on". */
  label?: string;
  /** Width of the padlock in px. It shrinks with a narrow container. Default 104. */
  size?: number;
  /** Form field name; submits `value` while locked. */
  name?: string;
  value?: string;
  disabled?: boolean;
  /** CSS colour of the keyhole light. Default the kit's emerald. */
  glow?: string;
  className?: string;
  style?: CSSProperties;
}

/* Drawing units: a 120 × 150 box. The shackle's long leg (the pivot) is at x = 38, the short leg at x = 82. */
const VB_W = 120;
const VB_H = 150;
const PIVOT_X = 38;
const LIFT = 20;
const TURN = 38;
const BODY_Y = 62;

const LIFT_UP: SpringConfig = { stiffness: 620, damping: 22 };
const LIFT_DOWN: SpringConfig = { stiffness: 900, damping: 34 };
const TURN_SPRING: SpringConfig = { stiffness: 300, damping: 17, rest: 0.002 };
const DIP: SpringConfig = { stiffness: 700, damping: 16, rest: 0.002 };

const fixed = (v: number) => Math.round(v * 100) / 100;

export function PadlockToggle({
  checked,
  defaultChecked = false,
  onCheckedChange,
  onLatch,
  lockedText = "Locked",
  unlockedText = "Unlocked",
  lockedHint = "",
  unlockedHint = "",
  label,
  size = 104,
  name,
  value = "on",
  disabled = false,
  glow,
  className,
  style,
}: PadlockToggleProps) {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const reduced = useReducedMotion();
  const hintId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const shackle = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  /** The keyhole lights once the shackle has landed (not at the request), so the light follows the metal. */
  const [landed, setLanded] = useState(on);
  const lit = on && (landed || reduced);
  // The first pose, as constant attributes: React never rewrites them, the frame loop owns them after mount.
  const [pose] = useState(() => {
    const cos = Math.cos(((on ? 0 : 1) * TURN * Math.PI) / 180);
    return `translate(${fixed(PIVOT_X * (1 - cos))} ${on ? 0 : -LIFT}) scale(${fixed(cos)} 1)`;
  });

  const request = (next: boolean) => {
    if (disabled) return;
    if (checked === undefined) setOwn(next);
    onCheckedChange?.(next);
  };

  // The physics: lift 1 = open height, turn 1 = turned aside, dip in drawing units.
  const sim = useRef({
    lift: { x: on ? 0 : 1, v: 0 } as SpringState,
    turn: { x: on ? 0 : 1, v: 0 } as SpringState,
    dip: { x: 0, v: 0 } as SpringState,
    liftTarget: on ? 0 : 1,
    turnTarget: on ? 0 : 1,
    /** Locking: the shackle has been over the hole once, so it may fall. */
    cleared: on,
    /** ms left before the turn may follow an unlock. */
    turnDelay: 0,
    /** A hand on the shackle: lift follows it instead of the spring. */
    held: null as null | { lift: number },
    raf: 0,
    last: 0,
    latched: on,
  });
  const latest = useRef({ onLatch, reduced, on });
  useEffect(() => {
    latest.current = { onLatch, reduced, on };
  });

  const write = () => {
    const s = sim.current;
    const lift = s.held ? s.held.lift : s.lift.x;
    const cos = Math.cos((s.turn.x * TURN * Math.PI) / 180);
    shackle.current?.setAttribute("transform", `translate(${fixed(PIVOT_X * (1 - cos))} ${fixed(-LIFT * lift)}) scale(${fixed(cos)} 1)`);
    body.current?.setAttribute("transform", `translate(0 ${fixed(s.dip.x)})`);
  };

  const land = (locked: boolean) => {
    const s = sim.current;
    s.latched = locked;
    latest.current.onLatch?.(locked);
    setLanded(locked);
    if (locked) {
      s.dip.v = 95;
      const r = ring.current;
      if (r && typeof r.animate === "function" && !latest.current.reduced) {
        r.animate({ transform: ["scale(0.4)", "scale(2.1)"], opacity: [0.75, 0] }, { duration: 560, easing: "cubic-bezier(.22,1,.36,1)" });
      }
    } else s.dip.v = -55;
  };

  const frame = (now: number) => {
    const s = sim.current;
    s.raf = 0;
    const dt = s.last ? Math.min(64, now - s.last) : 16;
    s.last = now;
    // Locking waits until the shackle has turned back over the hole before it falls.
    if (s.liftTarget === 0 && Math.abs(s.turn.x) < 0.06) s.cleared = true;
    const liftGoal = s.liftTarget === 0 && !s.cleared ? Math.max(0.32, Math.min(1, s.lift.x)) : s.liftTarget;
    if (!s.held) {
      const before = s.lift.x;
      s.lift = stepSpring(s.lift, liftGoal, dt, liftGoal < before ? LIFT_DOWN : LIFT_UP);
      if (s.lift.x <= 0 && liftGoal === 0) {
        // Floor of the body: the landing.
        s.lift = { x: 0, v: 0 };
        if (!s.latched) land(true);
      } else if (s.lift.x >= 1 && s.liftTarget === 1) {
        // The stop collar: bounce off it.
        s.lift = { x: 1, v: -Math.abs(s.lift.v) * 0.32 };
        if (s.latched) land(false);
      }
    }
    if (s.turnDelay > 0) s.turnDelay -= dt;
    else s.turn = stepSpring(s.turn, s.turnTarget, dt, TURN_SPRING);
    s.dip = stepSpring(s.dip, 0, dt, DIP);
    write();
    const resting = !s.held && liftGoal === s.liftTarget && isSettled(s.lift, liftGoal, { ...LIFT_UP, rest: 0.002 }) && isSettled(s.turn, s.turnTarget, TURN_SPRING) && isSettled(s.dip, 0, DIP) && s.turnDelay <= 0;
    if (resting) {
      s.lift = { x: s.liftTarget, v: 0 };
      s.turn = { x: s.turnTarget, v: 0 };
      s.dip = { x: 0, v: 0 };
      s.last = 0;
      write();
      return;
    }
    s.raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    const s = sim.current;
    if (!s.raf) s.raf = requestAnimationFrame(frame);
  };

  // Follow `on`: lock = turn back, then fall; unlock = spring up, turn aside a beat later.
  useEffect(() => {
    const s = sim.current;
    s.liftTarget = on ? 0 : 1;
    s.turnTarget = on ? 0 : 1;
    if (!on) s.cleared = false;
    if (!on && s.latched) s.turnDelay = 70;
    if (reduced) {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.lift = { x: s.liftTarget, v: 0 };
      s.turn = { x: s.turnTarget, v: 0 };
      s.dip = { x: 0, v: 0 };
      s.turnDelay = 0;
      if (s.latched !== on) {
        s.latched = on;
        latest.current.onLatch?.(on);
      }
      write();
      return;
    }
    if (!on && s.latched) s.lift.v = Math.max(s.lift.v, 9);
    wake();
    // write/wake/frame read refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, reduced]);

  useEffect(() => {
    const s = sim.current;
    return () => {
      // Cleared too, so a remount (Strict Mode, a moved subtree) can start the loop again.
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.last = 0;
    };
  }, []);

  // Pointer: a tap toggles (through click); a vertical drag on the shackle pushes or pulls it.
  const drag = useRef<null | { id: number; y0: number; start: number; moved: boolean; unit: number; samples: { y: number; t: number }[] }>(null);
  const suppressClick = useRef(false);
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || reduced || e.button !== 0) return;
    const rect = e.currentTarget.querySelector("svg")?.getBoundingClientRect();
    if (!rect) return;
    const unit = rect.height / VB_H;
    const s = sim.current;
    drag.current = { id: e.pointerId, y0: e.clientY, start: s.lift.x, moved: false, unit, samples: [{ y: e.clientY, t: e.timeStamp }] };
    suppressClick.current = false;
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y0;
    if (!d.moved && Math.abs(dy) < 4) return;
    if (!d.moved) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    d.samples.push({ y: e.clientY, t: e.timeStamp });
    if (d.samples.length > 6) d.samples.shift();
    const s = sim.current;
    const wanted = d.start - dy / (LIFT * d.unit);
    if (!latest.current.on) {
      // Pushing down: the shackle turns back over the hole, rests on the body until it lines up, then catches.
      s.turnTarget = 0;
      const floor = Math.abs(s.turn.x) < 0.08 ? 0 : 0.32;
      s.held = { lift: Math.min(1.08, Math.max(floor, wanted)) };
      if (s.held.lift < 0.2 && floor === 0) {
        s.held = null;
        s.lift = { x: 0.2, v: -6 };
        // If a controlled parent turns the request down, the shackle goes back aside.
        s.turnTarget = 1;
        drag.current = null;
        suppressClick.current = true;
        request(true);
      }
    } else {
      // Pulling up: it stretches slightly, then releases once pulled far enough.
      const pull = Math.max(0, wanted);
      s.held = { lift: Math.min(0.14, pull * 0.35) };
      if (pull > 0.5) {
        s.held = null;
        s.lift = { x: 0.14, v: 8 };
        drag.current = null;
        suppressClick.current = true;
        request(false);
      }
    }
    wake();
  };
  const onPointerEnd = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const s = sim.current;
    if (!d.moved) return;
    suppressClick.current = true;
    const held = s.held;
    s.held = null;
    if (!held) return;
    // A flick toward the body locks; otherwise it springs back where the state says.
    const first = d.samples[0]!;
    const lastS = d.samples[d.samples.length - 1]!;
    const speed = (lastS.y - first.y) / Math.max(1, lastS.t - first.t);
    s.lift = { x: held.lift, v: 0 };
    s.turnTarget = latest.current.on ? 0 : 1;
    if (!latest.current.on && (held.lift < 0.45 || speed > 0.6)) request(true);
    wake();
  };

  const word = on ? lockedText : unlockedText;
  const hint = on ? lockedHint : unlockedHint;
  const glowColor = glow ?? "var(--su-padlock-glow)";

  return (
    <div data-slot="padlock-toggle" data-state={on ? "locked" : "unlocked"} className={cn("inline-grid justify-items-center gap-3 text-center [--su-padlock-glow:#10b981] dark:[--su-padlock-glow:#34d399]", disabled && "opacity-55", className)} style={style}>
      <button
        ref={button}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label ?? lockedText}
        aria-describedby={hint ? hintId : undefined}
        disabled={disabled}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          request(!on);
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={() => void (suppressClick.current = false)}
        onContextMenu={(e) => e.preventDefault()}
        className={cn("group relative grid cursor-pointer touch-none place-items-center rounded-2xl p-2 select-none disabled:cursor-not-allowed", focusRing)}
        style={{ width: `min(${size + 16}px, 100%)` }}
      >
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="block h-auto w-full overflow-visible transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) group-active:scale-[0.97] group-disabled:scale-100 motion-reduce:transition-none" aria-hidden="true">
          {/* Shackle, behind the body: a dark edge, the face, then a thin highlight. */}
          <g ref={shackle} transform={pose}>
            <path d={`M${PIVOT_X} ${BODY_Y + 14} V42 A22 22 0 0 1 82 42 V${BODY_Y + 10}`} fill="none" strokeWidth="13" strokeLinecap="round" className="stroke-muted-foreground" />
            <path d={`M${PIVOT_X} ${BODY_Y + 14} V42 A22 22 0 0 1 82 42 V${BODY_Y + 10}`} fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-[color-mix(in_oklab,var(--muted-foreground)_45%,var(--background))]" />
            <path d={`M${PIVOT_X - 2} ${BODY_Y} V42 A24 24 0 0 1 52 21`} fill="none" strokeWidth="2" strokeLinecap="round" className="stroke-background/60" />
          </g>
          <g ref={body}>
            {/* Body: an enamel block in the ink colour, with a sheen line, a rim and a soft shadow under it. */}
            <ellipse cx="60" cy="142" rx="40" ry="4" className="fill-black/10 dark:fill-black/40" />
            <rect x="14" y={BODY_Y} width="92" height="76" rx="16" className="fill-foreground" />
            <rect x="30" y={BODY_Y + 6} width="60" height="3" rx="1.5" className="fill-background/15" />
            <rect x="15" y={BODY_Y + 1} width="90" height="74" rx="15" fill="none" strokeWidth="1.5" className="stroke-background/20" />
            {/* Holes the shackle legs enter. */}
            <ellipse cx={PIVOT_X} cy={BODY_Y + 3} rx="7" ry="2.4" className="fill-black/45" />
            <ellipse cx="82" cy={BODY_Y + 3} rx="7" ry="2.4" className="fill-black/45" />
            {/* Keyhole: dark until it lights; the glow sits behind the hole. */}
            <circle cx="60" cy="100" r="15" style={{ fill: glowColor, opacity: lit ? 0.32 : 0 }} className="transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" />
            <circle ref={ring} cx="60" cy="100" r="15" fill="none" strokeWidth="2" style={{ stroke: glowColor, opacity: 0, transformBox: "fill-box", transformOrigin: "center" }} />
            <path d="M60 89a7 7 0 0 0-3.6 13l-2 10.5h11.2l-2-10.5A7 7 0 0 0 60 89z" style={{ fill: lit ? glowColor : undefined }} className={cn("transition-[fill] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", !lit && "fill-background")} />
          </g>
        </svg>
      </button>
      <div className="grid min-w-0 justify-items-center">
        {/* Both words share one cell, so the caption keeps its size when the state changes. */}
        <div className="grid overflow-hidden text-base font-medium" aria-hidden="true">
          {[lockedText, unlockedText].map((w, i) => {
            const showing = (i === 0) === on;
            return (
              <span
                key={i}
                className={cn("col-start-1 row-start-1 transition-[translate,opacity] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:translate-y-0 motion-reduce:transition-opacity", showing ? "translate-y-0 opacity-100" : i === 0 ? "-translate-y-full opacity-0" : "translate-y-full opacity-0")}
              >
                {w}
              </span>
            );
          })}
        </div>
        {(lockedHint || unlockedHint) && (
          <div className="grid max-w-64 text-[13px] text-muted-foreground">
            <span id={on ? hintId : undefined} aria-hidden={!on} className={cn("col-start-1 row-start-1 transition-opacity duration-(--su-dur) motion-reduce:transition-none", on ? "opacity-100" : "opacity-0")}>
              {lockedHint}
            </span>
            <span id={on ? undefined : hintId} aria-hidden={on} className={cn("col-start-1 row-start-1 transition-opacity duration-(--su-dur) motion-reduce:transition-none", on ? "opacity-0" : "opacity-100")}>
              {unlockedHint}
            </span>
          </div>
        )}
        <span className="sr-only">{word}</span>
      </div>
      {name && <input type="hidden" name={on ? name : undefined} value={value} disabled={!on} />}
    </div>
  );
}

export default PadlockToggle;

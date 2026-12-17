"use client";
/** @registry name="arming-switch" type="ui" title="Arming Switch" description="A guarded control for an action that must never fire by accident. Raise the hinged cover, flip the lever up until it snaps past centre and the lamp warms, then keep the lamp pressed while its ring fills, and the action runs. Shut the lid and the lever drops back to off; Escape puts everything back; the outcome turns the lamp green or red." */

/**
 * ArmingSwitch: three real buttons laid over a drawn panel, in the order you use them.
 *
 * 1. The cover (a button): tap, Enter/Space or Arrow Up/Down, or drag it up and down by its lip. It swings on a hinge
 *    at the top of the lever's well (CSS 3D), springs into its stops and gives a small jolt to the panel when it lands.
 * 2. The lever (role="switch"): tap, Enter/Space, Arrow Up/Down, or drag it. It follows the finger until it passes
 *    centre, then snaps over; let go before centre and it springs back. With the lid down, the lever bumps it instead
 *    and the hint says why. Shutting the lid while armed drops the lever back to off.
 * 3. The lamp (a button): keep the pointer, Space or Enter down until the ring is full (`holdMs`); release early and
 *    the ring empties at double speed, and a new press resumes from its level. Then `onRun` runs: while a promise is
 *    pending the lamp pulses; false, a throw or a rejection shows the failed state (hold again to retry). After success the cover
 *    closes by itself (`closeAfterDone`) and the lamp stays green until the cover is raised again.
 *
 * Nothing ever unmounts or becomes `disabled` under focus: controls that cannot act are aria-disabled and explain why.
 * Each step change is announced with the next step; refusals are announced too. One frame loop steps the springs
 * (cover, lever, panel jolt) and the hold ring while something moves. Reduced motion: the cover and the lever jump,
 * the lamp fades, the hold still fills so the safeguard stays.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Check, CircleAlert, CircleCheck, Loader, ShieldCheck, ShieldOff, Zap } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { stepSpring, isSettled, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "../illustrations/use-in-view";

export type ArmingPhase = "guarded" | "uncovered" | "armed" | "running" | "done" | "failed";

export interface ArmingLabels {
  /** Engraved beside the lever's up and down positions. */
  up: string;
  down: string;
  /** Engraved under the lamp; also the lamp button's name. */
  hold: string;
  /** Status word for each phase. */
  phase: Record<ArmingPhase, string>;
  /** The next step for each phase: shown under the panel and announced with each change. */
  next: Record<ArmingPhase, string>;
}

export const ARMING_LABELS: ArmingLabels = {
  up: "Armed",
  down: "Off",
  hold: "Hold to run",
  phase: { guarded: "Covered", uncovered: "Cover up", armed: "Armed", running: "Running", done: "Done", failed: "Failed" },
  next: {
    guarded: "Raise the cover over the lever.",
    uncovered: "Now flip the lever up to Armed.",
    armed: "Keep the lamp pressed until its ring is full.",
    running: "Working on it. The controls are locked until it finishes.",
    done: "Finished. Raise the cover to run it again.",
    failed: "It did not go through. Hold the lamp to try again.",
  },
};

export interface ArmingSwitchProps {
  /** The action, as the card's heading. */
  title: string;
  /** What it touches, on one line under the heading; empty hides it. */
  description?: string;
  /** Hold time for the lamp in ms, 300 to 6000. Default 1400. */
  holdMs?: number;
  /** Runs when a hold completes. Nothing or true is success; false, a throw or a rejection is failure. */
  onRun?: () => void | boolean | Promise<void | boolean>;
  /** Close the cover by itself a moment after success, which puts the lever back to off. Default true. */
  closeAfterDone?: boolean;
  /** Lock every control; attempts explain that it is locked. */
  disabled?: boolean;
  /** Words: merged over ARMING_LABELS (phase and next are merged key by key). */
  labels?: Partial<Omit<ArmingLabels, "phase" | "next">> & { phase?: Partial<Record<ArmingPhase, string>>; next?: Partial<Record<ArmingPhase, string>> };
  /** Any CSS colour for the cover. Default a safety amber. */
  coverColor?: string;
  /** Vibrate briefly on the snap, the landing and the result, where supported, after the first touch. Default true. */
  haptics?: boolean;
  onPhaseChange?: (phase: ArmingPhase) => void;
  /** Accessible name of the group. Default the title. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/* Panel drawing units: 320 × 196. The well (under the cover) and the lamp. */
const VB_W = 320;
const VB_H = 196;
const WELL = { x: 34, y: 52, w: 104, h: 118 };
const PIVOT = { x: WELL.x + WELL.w / 2, y: WELL.y + WELL.h / 2 + 4 };
const LEVER = 36;
const LAMP = { x: 240, y: 104, r: 30, ring: 40 };
const OPEN_DEG = 106;

const COVER_SPRING: SpringConfig = { stiffness: 300, damping: 17, rest: 0.002 };
const LEVER_SPRING: SpringConfig = { stiffness: 1100, damping: 30, rest: 0.002 };
const JOLT: SpringConfig = { stiffness: 700, damping: 14, rest: 0.01 };
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export function ArmingSwitch({ title, description = "", holdMs = 1400, onRun, closeAfterDone = true, disabled = false, labels, coverColor, haptics = true, onPhaseChange, label, className, style }: ArmingSwitchProps) {
  const L: ArmingLabels = { ...ARMING_LABELS, ...labels, phase: { ...ARMING_LABELS.phase, ...labels?.phase }, next: { ...ARMING_LABELS.next, ...labels?.next } };
  const hold = Math.min(6000, Math.max(300, holdMs));
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState(false);
  const [result, setResult] = useState<null | "running" | "done" | "failed">(null);
  const phase: ArmingPhase = result ?? (armed ? "armed" : open ? "uncovered" : "guarded");
  const [refusal, setRefusal] = useState("");
  const [said, setSaid] = useState("");
  const titleId = useId();
  const hintId = useId();
  const stripes = useId().replace(/:/g, "");

  const cover = useRef<HTMLDivElement>(null);
  const coverShade = useRef<HTMLDivElement>(null);
  const bat = useRef<SVGLineElement>(null);
  const tip = useRef<SVGGElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const touched = useRef(false);

  const buzz = (ms: number) => {
    if (haptics && touched.current && typeof navigator !== "undefined") navigator.vibrate?.(ms);
  };

  // The physics: cover 0 closed .. 1 open; lever -1 armed (up) .. 1 off (down); panel jolt in px; hold 0..1.
  const sim = useRef({
    cover: { x: 0, v: 0 } as SpringState,
    lever: { x: 1, v: 0 } as SpringState,
    jolt: { x: 0, v: 0 } as SpringState,
    coverTarget: 0,
    leverTarget: 1,
    coverHeld: null as null | number,
    leverHeld: null as null | number,
    hold: 0,
    holding: false,
    raf: 0,
    last: 0,
  });
  const latest = useRef({ reduced, phase, hold, onRun, onPhaseChange, closeAfterDone, L });
  useEffect(() => {
    latest.current = { reduced, phase, hold, onRun, onPhaseChange, closeAfterDone, L };
  });

  const draw = () => {
    const s = sim.current;
    const a = s.coverHeld ?? s.cover.x;
    if (cover.current) cover.current.style.transform = `rotateX(${(-a * OPEN_DEG).toFixed(2)}deg)`;
    if (coverShade.current) coverShade.current.style.opacity = (0.5 * (1 - Math.min(1, a))).toFixed(3);
    // Seen from the front: the bat foreshortens to nothing at centre and its tip rides up or down.
    const reach = ((s.leverHeld ?? s.lever.x) * LEVER * 0.62).toFixed(2);
    bat.current?.setAttribute("y1", (PIVOT.y + Number(reach)).toFixed(2));
    tip.current?.setAttribute("transform", `translate(0 ${reach})`);
    if (panel.current) panel.current.style.transform = `translateY(${s.jolt.x.toFixed(2)}px)`;
    if (ring.current) ring.current.style.strokeDashoffset = (1 - s.hold).toFixed(4);
  };

  const frame = (now: number) => {
    const s = sim.current;
    s.raf = 0;
    const dt = s.last ? Math.min(64, now - s.last) : 16;
    s.last = now;
    const o = latest.current;
    if (s.coverHeld === null) {
      const was = s.cover.x;
      s.cover = stepSpring(s.cover, s.coverTarget, dt, COVER_SPRING);
      // Stops: the cover bounces off the open stop and the panel; landing jolts the panel.
      if (s.cover.x < 0) {
        if (was > 0.02 && Math.abs(s.cover.v) > 1.2) {
          s.jolt.v += Math.min(60, Math.abs(s.cover.v) * 9);
          buzz(8);
        }
        s.cover = { x: 0, v: Math.abs(s.cover.v) * 0.25 };
      } else if (s.cover.x > 1.04) s.cover = { x: 1.04, v: -Math.abs(s.cover.v) * 0.3 };
    }
    if (s.leverHeld === null) s.lever = stepSpring(s.lever, s.leverTarget, dt, LEVER_SPRING);
    s.jolt = stepSpring(s.jolt, 0, dt, JOLT);
    // Hold: fills with the clock while held and armed, drains twice as fast otherwise.
    if (s.holding) s.hold = Math.min(1, s.hold + dt / o.hold);
    else s.hold = Math.max(0, s.hold - (dt / o.hold) * 2);
    if (s.holding && s.hold >= 1) {
      s.holding = false;
      complete();
    }
    draw();
    const resting = s.coverHeld === null && s.leverHeld === null && isSettled(s.cover, s.coverTarget, COVER_SPRING) && isSettled(s.lever, s.leverTarget, LEVER_SPRING) && isSettled(s.jolt, 0, JOLT) && !s.holding && s.hold === 0;
    if (resting) {
      s.cover = { x: s.coverTarget, v: 0 };
      s.lever = { x: s.leverTarget, v: 0 };
      s.jolt = { x: 0, v: 0 };
      s.last = 0;
      draw();
      return;
    }
    s.raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    const s = sim.current;
    if (latest.current.reduced && !s.holding && s.hold === 0) {
      s.cover = { x: s.coverTarget, v: 0 };
      s.lever = { x: s.leverTarget, v: 0 };
      draw();
      return;
    }
    if (!s.raf) s.raf = requestAnimationFrame(frame);
  };

  // Announce each phase with its next step; tell the parent.
  const lastPhase = useRef(phase);
  useEffect(() => {
    if (lastPhase.current === phase) return;
    lastPhase.current = phase;
    latest.current.onPhaseChange?.(phase);
  }, [phase]);

  const announce = (p: ArmingPhase) => setSaid(`${L.phase[p]}. ${L.next[p]}`);
  const refuse = (text: string) => {
    setRefusal(text);
    setSaid(text);
  };
  useEffect(() => {
    if (!refusal) return;
    const t = window.setTimeout(() => setRefusal(""), 2400);
    return () => window.clearTimeout(t);
  }, [refusal]);

  const locked = disabled || phase === "running";

  const setCover = (next: boolean, velocity?: number) => {
    const s = sim.current;
    s.coverTarget = next ? 1 : 0;
    if (velocity !== undefined) s.cover.v = velocity;
    setOpen(next);
    setRefusal("");
    if (next) {
      // Raising the cover after a result starts over.
      if (result === "done") setResult(null);
      announce(result === "failed" ? "failed" : armed ? "armed" : "uncovered");
    } else {
      // The closing lid catches the lever and pushes it back to off.
      if (armed) {
        setArmed(false);
        s.leverTarget = 1;
      }
      if (result === "failed") setResult(null);
      announce(result === "done" ? "done" : "guarded");
    }
    wake();
  };

  const setLever = (next: boolean) => {
    const s = sim.current;
    s.leverTarget = next ? -1 : 1;
    setArmed(next);
    setRefusal("");
    if (!next && result === "failed") setResult(null);
    buzz(12);
    announce(next ? (result === "failed" ? "failed" : "armed") : "uncovered");
    wake();
  };

  const knock = () => {
    const s = sim.current;
    // The lever bumps the closed lid up off its seat.
    s.cover.v = Math.max(s.cover.v, 2.6);
    wake();
  };

  const complete = () => {
    const o = latest.current;
    setResult("running");
    setSaid(`${o.L.phase.running}. ${o.L.next.running}`);
    sim.current.jolt.v += 30;
    const finish = (ok: boolean) => {
      // A run that settles after unmount must not start the auto close.
      if (!alive.current) return;
      setResult(ok ? "done" : "failed");
      setSaid(`${o.L.phase[ok ? "done" : "failed"]}. ${o.L.next[ok ? "done" : "failed"]}`);
      buzz(ok ? 18 : 40);
      if (ok && latest.current.closeAfterDone) closeLater.current = window.setTimeout(() => closeAfter(), 1300);
    };
    let out: void | boolean | Promise<void | boolean>;
    try {
      out = o.onRun?.();
    } catch {
      finish(false);
      return;
    }
    if (out && typeof (out as Promise<unknown>).then === "function") (out as Promise<void | boolean>).then((v) => finish(v !== false), () => finish(false));
    else finish(out !== false);
  };

  // After success the cover falls shut by itself and pushes the lever to off; the lamp stays green.
  const closeLater = useRef(0);
  const closeAfter = () => {
    const s = sim.current;
    s.coverTarget = 0;
    s.leverTarget = 1;
    setOpen(false);
    setArmed(false);
    wake();
  };
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearTimeout(closeLater.current);
    };
  }, []);
  useEffect(() => {
    const s = sim.current;
    return () => {
      // Cleared too, so a remount (Strict Mode, a moved subtree) can start the loop again.
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.last = 0;
    };
  }, []);

  /* ── Input ── */

  const coverPress = () => {
    if (locked) return refuse(disabled ? "This switch is locked." : L.next.running);
    window.clearTimeout(closeLater.current);
    setCover(!open);
  };
  const leverPress = (next = !armed) => {
    if (locked) return refuse(disabled ? "This switch is locked." : L.next.running);
    if (!open) {
      knock();
      return refuse("Raise the cover first.");
    }
    if (next !== armed) setLever(next);
  };
  const startHold = () => {
    if (locked) return refuse(disabled ? "This switch is locked." : L.next.running);
    if (!armed) {
      knock();
      return refuse(open ? "Flip the lever up to Armed first." : "Raise the cover and arm the lever first.");
    }
    const s = sim.current;
    s.holding = true;
    wake();
  };
  const endHold = () => {
    const s = sim.current;
    if (!s.holding) return;
    s.holding = false;
    wake();
  };

  // Drags: the cover by its lip (up opens), the lever up and down.
  const drag = useRef<null | { what: "cover" | "lever"; id: number; y0: number; start: number; moved: boolean; px: number; last: { y: number; t: number }[] }>(null);
  const suppress = useRef(false);
  const unitPx = () => (panel.current?.getBoundingClientRect().height ?? VB_H) / VB_H;
  const onDown = (what: "cover" | "lever", e: PointerEvent<HTMLButtonElement>) => {
    touched.current = true;
    suppress.current = false;
    if (locked || reduced || e.button !== 0) return;
    if (what === "lever" && !open) return;
    const s = sim.current;
    drag.current = { what, id: e.pointerId, y0: e.clientY, start: what === "cover" ? s.cover.x : s.lever.x, moved: false, px: unitPx(), last: [{ y: e.clientY, t: e.timeStamp }] };
  };
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y0;
    if (!d.moved && Math.abs(dy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    d.last.push({ y: e.clientY, t: e.timeStamp });
    if (d.last.length > 6) d.last.shift();
    const s = sim.current;
    if (d.what === "cover") {
      // The lip follows the finger: up opens. Past the stop it gives with resistance.
      const raw = d.start - dy / (WELL.h * 1.2 * d.px);
      s.coverHeld = raw > 1 ? 1 + Math.tanh((raw - 1) * 2) * 0.06 : Math.max(0, raw);
    } else {
      const raw = d.start + dy / (LEVER * 0.62 * d.px);
      s.leverHeld = Math.max(-1.05, Math.min(1.05, raw));
      // Past centre the over-centre spring takes it out of the hand.
      const crossed = d.start > 0 ? raw < -0.05 : raw > 0.05;
      if (crossed) {
        s.leverHeld = null;
        s.lever = { x: raw, v: (d.start > 0 ? -1 : 1) * 14 };
        drag.current = null;
        suppress.current = true;
        setLever(d.start > 0);
        return;
      }
    }
    wake();
  };
  const onUp = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    suppress.current = true;
    const s = sim.current;
    const first = d.last[0]!;
    const lastP = d.last[d.last.length - 1]!;
    const vy = (lastP.y - first.y) / Math.max(1, lastP.t - first.t);
    if (d.what === "cover") {
      const at = s.coverHeld ?? s.cover.x;
      s.coverHeld = null;
      s.cover = { x: at, v: -vy * 4 };
      const next = vy < -0.4 ? true : vy > 0.4 ? false : at > 0.45;
      if (next !== open) setCover(next, -vy * 4);
      else {
        s.coverTarget = open ? 1 : 0;
        wake();
      }
    } else {
      // Released short of centre: the spring returns it, starting from the release velocity.
      const at = s.leverHeld ?? s.lever.x;
      s.leverHeld = null;
      s.lever = { x: at, v: vy * 20 };
      wake();
    }
  };
  /** A click that ends a drag is not a press. */
  const guarded = (fn: () => void) => {
    if (suppress.current) {
      suppress.current = false;
      return;
    }
    fn();
  };

  const onKeyAll = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape") return;
    if (phase === "running") return;
    const s = sim.current;
    s.holding = false;
    window.clearTimeout(closeLater.current);
    if (open || armed) {
      e.stopPropagation();
      if (armed) setArmed(false);
      s.leverTarget = 1;
      s.coverTarget = 0;
      setOpen(false);
      if (result === "failed") setResult(null);
      announce(result === "done" ? "done" : "guarded");
      wake();
    }
  };

  const lampKey = (e: KeyboardEvent<HTMLButtonElement>, down: boolean) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (down) {
      if (!e.repeat) startHold();
    } else endHold();
  };

  const hint = refusal || L.next[phase];
  const lit = phase === "armed" || phase === "running";
  const lampTone = phase === "done" ? "done" : phase === "failed" ? "failed" : lit ? "lit" : "off";
  const StatusIcon = { guarded: ShieldCheck, uncovered: ShieldOff, armed: Zap, running: Loader, done: CircleCheck, failed: CircleAlert }[phase];
  const step = phase === "guarded" ? 0 : phase === "uncovered" ? 1 : 2;
  const coverDisabled = locked;
  const leverDisabled = locked || !open;
  const lampDisabled = locked || !armed;

  return (
    <div
      role="group"
      {...(label ? { "aria-label": label } : { "aria-labelledby": titleId })}
      data-slot="arming-switch"
      data-phase={phase}
      onKeyDown={onKeyAll}
      className={cn("w-full max-w-xl rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}
      style={{ ["--su-arm-cover" as string]: coverColor ?? "#f5b301", ...style }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={titleId} className="text-sm font-medium">
            {title}
          </h3>
          {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
        </div>
        {/* Every status word shares one cell, so the chip never changes width. */}
        <span className={cn("grid shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium", phase === "done" ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" : phase === "failed" ? "bg-red-500/10 text-red-700 dark:text-red-300" : lit ? "bg-amber-500/14 text-amber-800 dark:text-amber-300" : "bg-muted text-muted-foreground")}>
          {(Object.keys(L.phase) as ArmingPhase[]).map((p) => (
            <span key={p} aria-hidden={p !== phase} className={cn("col-start-1 row-start-1 inline-flex items-center gap-1.5", p === phase ? "visible" : "invisible")}>
              {p === phase && <StatusIcon aria-hidden="true" className={cn("size-3.5", p === "running" && "animate-spin motion-reduce:animate-none")} />}
              {p !== phase && <span className="size-3.5" />}
              {L.phase[p]}
            </span>
          ))}
        </span>
      </div>

      {/* The panel. Room above the well keeps the raised cover clear of the heading. */}
      <div className="mx-auto mt-3 w-full max-w-[30rem]">
        <div ref={panel} className="relative w-full" style={{ aspectRatio: `${VB_W} / ${VB_H}` }}>
          <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="absolute inset-0 size-full" aria-hidden="true">
            <defs>
              <pattern id={`${stripes}-hz`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="10" height="10" className="fill-black/85" />
                <rect width="5" height="10" style={{ fill: "var(--su-arm-cover)" }} />
              </pattern>
            </defs>
            {/* Plate */}
            <rect x="4" y="22" width={VB_W - 8} height={VB_H - 26} rx="16" className="fill-muted stroke-border" strokeWidth="1.5" />
            <rect x="9" y="27" width={VB_W - 18} height={VB_H - 36} rx="12" fill="none" strokeWidth="1" className="stroke-background/70" />
            {[
              [20, 38],
              [VB_W - 20, 38],
              [20, VB_H - 18],
              [VB_W - 20, VB_H - 18],
            ].map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="4.5" className="fill-background stroke-border" strokeWidth="1" />
                <line x1={x! - 2.6} x2={x! + 2.6} y1={y} y2={y} strokeWidth="1.2" className="stroke-muted-foreground/60" />
              </g>
            ))}
            {/* Hazard frame and well */}
            <rect x={WELL.x - 6} y={WELL.y - 6} width={WELL.w + 12} height={WELL.h + 12} rx="12" fill={`url(#${stripes}-hz)`} />
            {/* The well is dark in both themes, like a recess in the plate. */}
            <rect x={WELL.x} y={WELL.y} width={WELL.w} height={WELL.h} rx="8" className="fill-muted" />
            <rect x={WELL.x} y={WELL.y} width={WELL.w} height={WELL.h} rx="8" className="fill-black/80" />
            {/* Engraving beside the lever's two positions */}
            <text x={WELL.x + WELL.w + 14} y={PIVOT.y - LEVER * 0.62 + 4} className="fill-muted-foreground text-[10px] font-semibold tracking-wide uppercase">
              {L.up}
            </text>
            <text x={WELL.x + WELL.w + 14} y={PIVOT.y + LEVER * 0.62 + 4} className="fill-muted-foreground text-[10px] font-semibold tracking-wide uppercase">
              {L.down}
            </text>
            {/* Lever: a hex nut and a bat whose tip rides up or down; its length foreshortens through centre. */}
            <polygon points={Array.from({ length: 6 }, (_, i) => `${(PIVOT.x + 13 * Math.cos((i * Math.PI) / 3)).toFixed(1)},${(PIVOT.y + 13 * Math.sin((i * Math.PI) / 3)).toFixed(1)}`).join(" ")} className="fill-muted-foreground stroke-background/40" strokeWidth="1" />
            <circle cx={PIVOT.x} cy={PIVOT.y} r="7" className="fill-background/80" />
            <line ref={bat} x1={PIVOT.x} x2={PIVOT.x} y1={(PIVOT.y + LEVER * 0.62).toFixed(2)} y2={PIVOT.y} strokeWidth="7" strokeLinecap="round" className="stroke-white/85" />
            <g ref={tip} transform={`translate(0 ${(LEVER * 0.62).toFixed(2)})`}>
              <circle cx={PIVOT.x} cy={PIVOT.y} r="8.5" className="fill-white/90 stroke-black/40" strokeWidth="1" />
              <circle cx={PIVOT.x - 2.5} cy={PIVOT.y - 2.5} r="2.5" className="fill-white" />
            </g>
            {/* Lamp: bezel, lens and the hold ring (pathLength 1, so the dash offset is the share left). */}
            <circle cx={LAMP.x} cy={LAMP.y} r={LAMP.ring + 6} className="fill-background stroke-border" strokeWidth="1.5" />
            <circle cx={LAMP.x} cy={LAMP.y} r={LAMP.ring} fill="none" strokeWidth="4" className="stroke-border" />
            <circle
              ref={ring}
              cx={LAMP.x}
              cy={LAMP.y}
              r={LAMP.ring}
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset="1"
              transform={`rotate(-90 ${LAMP.x} ${LAMP.y})`}
              className={cn(phase === "failed" ? "stroke-red-500" : phase === "done" ? "stroke-emerald-500" : "stroke-amber-500")}
            />
            <circle cx={LAMP.x} cy={LAMP.y} r={LAMP.r + 6} className={cn("transition-[fill,opacity] duration-(--su-dur-slow) motion-reduce:transition-none", lampTone === "off" ? "fill-transparent opacity-0" : lampTone === "done" ? "fill-emerald-400/30" : lampTone === "failed" ? "fill-red-500/30" : "fill-amber-400/35")} />
            <circle cx={LAMP.x} cy={LAMP.y} r={LAMP.r} className={cn("transition-[fill] duration-(--su-dur-slow) motion-reduce:transition-none", lampTone === "off" ? "fill-[color-mix(in_oklab,var(--foreground)_58%,var(--background))]" : lampTone === "done" ? "fill-emerald-500" : lampTone === "failed" ? "fill-red-500" : "fill-amber-400", phase === "running" && "animate-pulse motion-reduce:animate-none")} />
            <ellipse cx={LAMP.x - 9} cy={LAMP.y - 11} rx="11" ry="6" className="fill-white/35" />
            <text x={LAMP.x} y={LAMP.y + LAMP.ring + 22} textAnchor="middle" className="fill-muted-foreground text-[10.5px] font-semibold tracking-wide uppercase">
              {L.hold}
            </text>
          </svg>

          {/* The cover: a translucent lid on a hinge at the top of the well, in 3D. */}
          <div className="pointer-events-none absolute" style={{ left: pct(WELL.x - 3, VB_W), top: pct(WELL.y - 3, VB_H), width: pct(WELL.w + 6, VB_W), height: pct(WELL.h + 6, VB_H), perspective: "520px" }}>
            <div ref={coverShade} className="absolute inset-0 rounded-[10px] bg-black" style={{ opacity: 0.5 }} />
            <div ref={cover} className="absolute inset-0 origin-top rounded-[10px] border border-black/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.5)]" style={{ background: "color-mix(in oklab, var(--su-arm-cover) 72%, transparent)", transform: "rotateX(0deg)", backfaceVisibility: "visible" }}>
              <div className="absolute inset-x-3 top-3 h-[3px] rounded-full bg-white/45" />
              <div className="absolute inset-x-[18%] bottom-2 h-2 rounded-full bg-black/25" />
            </div>
          </div>

          {/* Real controls over the drawing. */}
          <button
            type="button"
            aria-label={open ? "Lower the cover" : "Raise the cover"}
            aria-expanded={open}
            aria-describedby={hintId}
            aria-disabled={coverDisabled || undefined}
            onClick={() => guarded(coverPress)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                if ((e.key === "ArrowUp") !== open) coverPress();
              }
            }}
            onPointerDown={(e) => onDown("cover", e)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className={cn("absolute z-20 touch-none rounded-[10px]", focusRing, coverDisabled ? "cursor-not-allowed" : "cursor-grab")}
            style={open ? { left: pct(WELL.x - 3, VB_W), top: pct(WELL.y - 34, VB_H), width: pct(WELL.w + 6, VB_W), height: pct(34, VB_H) } : { left: pct(WELL.x - 3, VB_W), top: pct(WELL.y - 3, VB_H), width: pct(WELL.w + 6, VB_W), height: pct(WELL.h + 6, VB_H) }}
          />
          <button
            type="button"
            role="switch"
            aria-checked={armed}
            aria-label={`${L.up} lever`}
            aria-describedby={hintId}
            aria-disabled={leverDisabled || undefined}
            onClick={() => guarded(() => leverPress())}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                leverPress(e.key === "ArrowUp");
              }
            }}
            onPointerDown={(e) => onDown("lever", e)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className={cn("absolute z-10 touch-none rounded-[8px]", focusRing, leverDisabled ? "cursor-not-allowed" : "cursor-ns-resize")}
            style={{ left: pct(WELL.x + 8, VB_W), top: pct(WELL.y + 8, VB_H), width: pct(WELL.w - 16, VB_W), height: pct(WELL.h - 16, VB_H) }}
          />
          <button
            type="button"
            aria-label={L.hold}
            aria-describedby={hintId}
            aria-disabled={lampDisabled || undefined}
            onPointerDown={(e) => {
              touched.current = true;
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              startHold();
            }}
            onPointerUp={endHold}
            onPointerCancel={endHold}
            onLostPointerCapture={endHold}
            onKeyDown={(e) => lampKey(e, true)}
            onKeyUp={(e) => lampKey(e, false)}
            onBlur={endHold}
            onContextMenu={(e) => e.preventDefault()}
            className={cn("absolute z-10 touch-none rounded-full select-none [-webkit-touch-callout:none]", focusRing, lampDisabled ? "cursor-not-allowed" : "cursor-pointer")}
            style={{ left: pct(LAMP.x - LAMP.ring - 6, VB_W), top: pct(LAMP.y - LAMP.ring - 6, VB_H), width: pct((LAMP.ring + 6) * 2, VB_W), height: pct((LAMP.ring + 6) * 2, VB_H) }}
          />
        </div>
      </div>

      {/* Three steps, then the next thing to do. */}
      <ol className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3 text-[12px]" aria-label="Steps">
        {["Raise cover", `Flip to ${L.up}`, L.hold].map((s, i) => {
          const done = phase === "done" || i < step;
          const current = i === step && phase !== "done";
          return (
            <li key={s} aria-current={current ? "step" : undefined} className={cn("flex min-w-0 items-start gap-1.5 leading-[18px]", done ? "text-foreground" : current ? "font-medium text-foreground" : "text-muted-foreground")}>
              <span className={cn("grid size-4.5 shrink-0 place-items-center rounded-full text-[10.5px] tabular-nums", done ? "bg-emerald-500 text-white" : current ? "bg-foreground text-background" : "bg-muted")}>{done ? <Check aria-hidden="true" className="size-3" strokeWidth={3} /> : i + 1}</span>
              <span className="min-w-0">{s}</span>
            </li>
          );
        })}
      </ol>
      <p id={hintId} className={cn("mt-2.5 text-[13px]", refusal ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
        {hint}
      </p>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

export default ArmingSwitch;

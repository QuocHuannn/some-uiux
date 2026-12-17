"use client";
/** @registry part-of="gesture-onboarding" */
/**
 * The four practice scenes of Gesture Onboarding: pull to sync, double tap to react, swipe right to finish and hold to
 * peek. Each is a small piece of interface with sample content and a touch-dot hint that plays the gesture on a seamless
 * loop. Each scene runs its own frame loop only while it is the current slide on screen, writes transforms and opacity
 * straight to the DOM, and hands the target to the person's finger the moment they touch it (the hint fades and comes
 * back 2.5s after they stop). `still` freezes the hint in its key pose; `reduced` lands results at once.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref, type RefObject } from "react";
import { Check, CheckCircle2, FileText, Pin, RefreshCw, Share, ThumbsUp } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { decideRelease, releaseVelocity, rubberBand, stepSpring, SPRING, type SpringState } from "@/lib/some-uiux/motion-utils";

export type Gesture = "swipe" | "hold" | "double-tap" | "pull";

export interface SceneProps {
  /** Current slide, on screen and in a visible tab: the hint may play. */
  active: boolean;
  /** Reduced motion or paused: the hint holds its key pose. */
  still: boolean;
  /** Reduced motion: results land at once. */
  reduced: boolean;
  hintSpeed: number;
  done: boolean;
  onDone: () => void;
  /** Accessible name of the practice surface. */
  name: string;
  /** Id of the prompt line (with the keyboard equivalent) that describes the surface. */
  describedBy: string;
}

const HINT_MS = 2800;
const IDLE_MS = 2500;

/**
 * The hint as a pure function of its loop phase u (0..1): the dot fades in slightly large, presses, does the gesture
 * (`move` 0..1 on an ease in out), lets go and disappears while the target is still easing back, then waits. Starts and ends at rest.
 */
export function hintPose(u: number): { alpha: number; press: number; move: number } {
  const seg = (a: number, b: number) => Math.min(1, Math.max(0, (u - a) / (b - a)));
  const io = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const alpha = seg(0, 0.1) * (1 - seg(0.68, 0.8));
  const press = seg(0.1, 0.16) * (1 - seg(0.6, 0.68));
  const move = io(seg(0.18, 0.58)) * (1 - io(seg(0.66, 0.9)));
  return { alpha, press, move };
}
/** The pose a still hint holds: pressed, two thirds through the gesture. */
const KEY_POSE = { alpha: 1, press: 1, move: 0.66 };

/** A frame loop that runs while `run` is true and `frame` asks for more. `kick` wakes it after it slept. */
function useFrameLoop(run: boolean, frame: (dt: number, now: number) => boolean): () => void {
  const fn = useRef(frame);
  useLayoutEffect(() => {
    fn.current = frame;
  });
  const raf = useRef(0);
  const runRef = useRef(run);
  const kick = useCallback(() => {
    if (raf.current || !runRef.current) return;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, last ? now - last : 16);
      last = now;
      raf.current = fn.current(dt, now) && runRef.current ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
  }, []);
  useEffect(() => {
    runRef.current = run;
    if (run) kick();
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [run, kick]);
  return kick;
}

/** The touch dot: a soft disc with a ring that tightens on press. */
function TouchDot({ dotRef }: { dotRef: RefObject<HTMLSpanElement | null> }) {
  return (
    <span ref={dotRef} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-20 size-10 rounded-full opacity-0" style={{ willChange: "transform, opacity" }}>
      <span className="absolute inset-0 rounded-full bg-foreground/15 ring-2 ring-foreground/45 backdrop-blur-[1px]" />
      <span className="absolute inset-[13px] rounded-full bg-foreground/50" />
    </span>
  );
}
const placeDot = (el: HTMLSpanElement | null, x: number, y: number, alpha: number, press: number) => {
  if (!el) return;
  el.style.transform = `translate(${(x - 20).toFixed(1)}px, ${(y - 20).toFixed(1)}px) scale(${(1.15 - 0.25 * press).toFixed(3)})`;
  el.style.opacity = alpha.toFixed(3);
};

/** A focusable practice surface with its keys. */
function Surface({ name, describedBy, onKeyDown, onKeyUp, className, children, surfaceRef, ...pointer }: { name: string; describedBy: string; onKeyDown?: (e: ReactKeyboardEvent<HTMLDivElement>) => void; onKeyUp?: (e: ReactKeyboardEvent<HTMLDivElement>) => void; className?: string; children: ReactNode; surfaceRef?: Ref<HTMLDivElement> } & Pick<HTMLAttributes<HTMLDivElement>, "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onPointerLeave" | "onContextMenu">) {
  return (
    <div ref={surfaceRef} role="button" tabIndex={0} aria-label={name} aria-describedby={describedBy} data-practice onKeyDown={onKeyDown} onKeyUp={onKeyUp} className={cn("outline-none", focusRing, className)} {...pointer}>
      {children}
    </div>
  );
}

/* ── Pull to sync ───────────────────────────────────────────────────────────────────────────────────────────────── */

const PARCELS = [
  { id: "p1", what: "Linen tablecloth", state: "Delivered Monday" },
  { id: "p2", what: "Herb planter, terracotta", state: "In transit" },
  { id: "p3", what: "Desk lamp", state: "Label created" },
];
const NEW_PARCEL = { id: "p0", what: "Ceramic mugs, set of 4", state: "Arriving today" };
const PULL_LIMIT = 84;
const PULL_ARM = 50;
const PULL_HOLD = 44;

export function PullScene({ active, still, reduced, hintSpeed, done, onDone, name, describedBy }: SceneProps) {
  const list = useRef<HTMLDivElement>(null);
  const spin = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const [rows, setRows] = useState(PARCELS);
  const [phase, setPhase] = useState<"idle" | "syncing" | "done">(done ? "done" : "idle");
  const s = useRef({ offset: { x: 0, v: 0 } as SpringState, drag: null as null | { y0: number; dy: number }, lastInput: -Infinity, hint0: 0, phase: "idle" as string, spinAt: 0 });
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    s.current.phase = phase;
  });

  const write = (offset: number, spinning: boolean, now: number) => {
    if (list.current) list.current.style.transform = `translateY(${offset.toFixed(1)}px)`;
    if (spin.current) {
      const armed = offset >= PULL_ARM - 2 || spinning;
      spin.current.style.opacity = Math.min(1, offset / PULL_HOLD).toFixed(3);
      spin.current.style.transform = `rotate(${(spinning ? (now - s.current.spinAt) * 0.5 : offset * 4).toFixed(1)}deg)`;
      spin.current.dataset.armed = armed ? "true" : "false";
    }
  };

  const hintOn = active && !done && phase === "idle";
  const kick = useFrameLoop(active, (dt, now) => {
    const st = s.current;
    const syncing = st.phase === "syncing";
    if (st.drag) {
      write(rubberBand(st.drag.dy, PULL_LIMIT), false, now);
      placeDot(dot.current, 0, 0, 0, 0);
      return true;
    }
    const hinting = hintOn && now - st.lastInput > IDLE_MS;
    if (hinting) {
      if (!st.hint0) st.hint0 = now;
      const pose = still ? KEY_POSE : hintPose((((now - st.hint0) * hintSpeed) / HINT_MS) % 1);
      const off = rubberBand(pose.move * 80, PULL_LIMIT);
      st.offset = { x: off, v: 0 };
      write(off, false, now);
      const l = list.current;
      placeDot(dot.current, (l?.parentElement?.offsetLeft ?? 12) + (l?.offsetWidth ?? 200) / 2, 24 + off, pose.alpha, pose.press);
      return !still;
    }
    st.hint0 = 0;
    placeDot(dot.current, 0, 0, 0, 0);
    const target = syncing ? PULL_HOLD : 0;
    st.offset = stepSpring(st.offset, target, dt, SPRING.glide);
    write(st.offset.x, syncing, now);
    const moving = Math.abs(st.offset.x - target) > 0.2 || Math.abs(st.offset.v) > 0.5;
    return moving || syncing || hintOn;
  });
  useEffect(() => {
    kick();
  }, [still, kick]);

  const finish = () => {
    setRows((r) => (r[0]?.id === NEW_PARCEL.id ? r : [NEW_PARCEL, ...r]));
    setPhase("done");
    onDone();
  };
  const sync = () => {
    if (s.current.phase !== "idle") return;
    s.current.lastInput = performance.now();
    if (reduced) {
      finish();
      return;
    }
    setPhase("syncing");
    s.current.phase = "syncing";
    s.current.spinAt = performance.now();
    kick();
    timer.current = window.setTimeout(finish, 900);
  };

  return (
    <div className="flex h-full flex-col">
      <p className="px-4 pt-3 pb-2 text-[13px] font-semibold">Deliveries</p>
      <div className="relative flex-1 overflow-hidden">
        <span ref={spin} aria-hidden="true" className="absolute top-2.5 left-1/2 -ml-3 grid size-6 place-items-center rounded-full bg-background text-muted-foreground opacity-0 shadow-sm data-[armed=true]:text-[var(--su-accent,var(--chart-1))]">
          <RefreshCw className="size-3.5" />
        </span>
        <Surface
          name={name}
          describedBy={describedBy}
          className="absolute inset-x-3 top-0 bottom-3 touch-none rounded-xl select-none"
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              sync();
            }
          }}
          onPointerDown={(e: ReactPointerEvent<HTMLDivElement>) => {
            if (s.current.phase !== "idle") return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            s.current.drag = { y0: e.clientY, dy: 0 };
            s.current.lastInput = performance.now();
            kick();
          }}
          onPointerMove={(e) => {
            const d = s.current.drag;
            if (!d) return;
            d.dy = Math.max(0, e.clientY - d.y0);
            s.current.lastInput = performance.now();
          }}
          onPointerUp={() => {
            const d = s.current.drag;
            s.current.drag = null;
            if (!d) return;
            const off = rubberBand(d.dy, PULL_LIMIT);
            s.current.offset = { x: off, v: 0 };
            s.current.lastInput = performance.now();
            if (off >= PULL_ARM) sync();
            kick();
          }}
          onPointerCancel={() => {
            s.current.drag = null;
            kick();
          }}
        >
          <div ref={list} className="rounded-xl bg-background shadow-[0_0_0_1px_var(--border)]" style={{ willChange: "transform" }}>
            {rows.map((r, i) => (
              <div key={r.id} className={cn("flex items-center gap-3 px-3 py-2.5", i > 0 && "border-t border-border", r.id === NEW_PARCEL.id && !reduced && "animate-[su-gesture-onboarding-in_420ms_cubic-bezier(0.22,1,0.36,1)]")}>
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-[11px] font-semibold text-muted-foreground">
                  {r.what[0]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium">{r.what}</span>
                  <span className={cn("block truncate text-[11.5px]", r.id === NEW_PARCEL.id ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>{r.state}</span>
                </span>
              </div>
            ))}
          </div>
        </Surface>
        <TouchDot dotRef={dot} />
      </div>
    </div>
  );
}

/* ── Double tap to react ────────────────────────────────────────────────────────────────────────────────────────── */

const TAP_GAP = 330;

export function DoubleTapScene({ active, still, reduced, hintSpeed, done, onDone, name, describedBy }: SceneProps) {
  const bubble = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const ripple = useRef<HTMLSpanElement>(null);
  const pops = useRef<HTMLDivElement>(null);
  const [reacted, setReacted] = useState(done);
  const s = useRef({ lastTap: { t: -Infinity, x: 0, y: 0 }, lastKey: -Infinity, lastInput: -Infinity, hint0: 0 });

  const kick = useFrameLoop(active, (_dt, now) => {
    const st = s.current;
    const hinting = active && !reacted && now - st.lastInput > IDLE_MS;
    const el = bubble.current;
    if (!hinting || !el) {
      st.hint0 = 0;
      placeDot(dot.current, 0, 0, 0, 0);
      if (ripple.current) ripple.current.style.opacity = "0";
      return active && !reacted;
    }
    if (still) {
      // Key pose: pressed on the bubble with the first ripple out.
      const x = el.offsetLeft + el.offsetWidth * 0.55;
      const y = el.offsetTop + el.offsetHeight * 0.5;
      placeDot(dot.current, x, y, 1, 1);
      if (ripple.current) {
        ripple.current.style.transform = `translate(${(x - 20).toFixed(1)}px, ${(y - 20).toFixed(1)}px) scale(1.6)`;
        ripple.current.style.opacity = "0.35";
      }
      return false;
    }
    if (!st.hint0) st.hint0 = now;
    const u = (((now - st.hint0) * hintSpeed) / HINT_MS) % 1;
    // Two quick taps at 0.22 and 0.34 of the loop.
    const tap = (c: number) => Math.max(0, 1 - Math.abs(u - c) / 0.035);
    const press = Math.max(tap(0.22), tap(0.34));
    const alpha = Math.min(1, u / 0.08) * (1 - Math.min(1, Math.max(0, (u - 0.5) / 0.12)));
    const x = el.offsetLeft + el.offsetWidth * 0.55;
    const y = el.offsetTop + el.offsetHeight * 0.5;
    placeDot(dot.current, x, y, alpha, press);
    if (ripple.current) {
      const r = (u > 0.22 && u < 0.5 ? (u - 0.22) / 0.28 : 0) % 0.45;
      ripple.current.style.transform = `translate(${(x - 20).toFixed(1)}px, ${(y - 20).toFixed(1)}px) scale(${(1 + r * 2.4).toFixed(3)})`;
      ripple.current.style.opacity = (u > 0.22 && u < 0.5 ? 0.5 * (1 - r / 0.45) : 0).toFixed(3);
    }
    return true;
  });

  useEffect(() => {
    kick();
  }, [still, kick]);

  const pop = (x: number, y: number) => {
    const host = pops.current;
    if (!host || reduced) return;
    const el = document.createElement("span");
    el.setAttribute("aria-hidden", "true");
    el.className = "pointer-events-none absolute grid size-12 place-items-center rounded-full bg-background text-[var(--su-accent,var(--chart-1))] shadow-lg";
    el.style.left = `${x - 24}px`;
    el.style.top = `${y - 24}px`;
    el.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>';
    host.appendChild(el);
    const a = el.animate(
      [
        { transform: "scale(0.2)", opacity: 0 },
        { transform: "scale(1.15)", opacity: 1, offset: 0.25 },
        { transform: "translateY(-8px) scale(1)", opacity: 1, offset: 0.55 },
        { transform: "translateY(-34px) scale(0.9)", opacity: 0 },
      ],
      { duration: 900, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    a.finished.then(() => el.remove(), () => el.remove());
  };
  const react = (x: number, y: number) => {
    pop(x, y);
    if (!reacted) {
      setReacted(true);
      onDone();
    }
  };
  useEffect(() => {
    const host = pops.current;
    return () => host?.replaceChildren();
  }, []);

  return (
    <div className="relative flex h-full flex-col justify-end gap-2 p-4">
      <p className="pb-1 text-center text-[11.5px] text-muted-foreground">Noor · 18:42</p>
      <div className="ml-auto max-w-[78%] rounded-2xl rounded-br-md bg-foreground px-3 py-2 text-[12.5px] text-background">Table for two at seven?</div>
      <Surface
        surfaceRef={bubble}
        name={name}
        describedBy={describedBy}
        className="relative mr-auto max-w-[82%] touch-manipulation rounded-2xl rounded-bl-md bg-background px-3 py-2 text-[12.5px] shadow-[0_0_0_1px_var(--border)] select-none"
        onPointerUp={(e) => {
          const st = s.current;
          // The gap is measured between the taps themselves (event time), so a busy main thread between the two
          // handlers cannot turn a quick double tap into two single taps.
          const now = e.timeStamp;
          st.lastInput = now;
          const host = pops.current!.getBoundingClientRect();
          const x = e.clientX - host.left;
          const y = e.clientY - host.top;
          if (now - st.lastTap.t < TAP_GAP && Math.hypot(x - st.lastTap.x, y - st.lastTap.y) < 36) {
            st.lastTap = { t: -Infinity, x: 0, y: 0 };
            react(x, y);
          } else st.lastTap = { t: now, x, y };
          kick();
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          if (e.repeat) return;
          const st = s.current;
          const now = e.timeStamp;
          st.lastInput = now;
          if (now - st.lastKey < 450) {
            st.lastKey = -Infinity;
            const el = bubble.current!;
            react(el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2);
          } else st.lastKey = now;
          kick();
        }}
      >
        Running ten minutes late. Save me a seat by the window?
        <span aria-hidden="true" className={cn("absolute -right-2 -bottom-3 flex items-center gap-1 rounded-full border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium shadow-sm transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none", reacted ? "scale-100 opacity-100" : "scale-50 opacity-0")}>
          <ThumbsUp className="size-3 fill-current text-[var(--su-accent,var(--chart-1))]" /> 1
        </span>
      </Surface>
      <div ref={pops} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10" />
      <span ref={ripple} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-20 size-10 rounded-full border-2 border-foreground/40 opacity-0" />
      <TouchDot dotRef={dot} />
    </div>
  );
}

/* ── Swipe right to finish ──────────────────────────────────────────────────────────────────────────────────────── */

const TASKS = [
  { id: "t1", text: "Water the ferns" },
  { id: "t2", text: "Return library books", target: true },
  { id: "t3", text: "Call the plumber" },
  { id: "t4", text: "Pick up dry cleaning" },
];

export function SwipeScene({ active, still, reduced, hintSpeed, done, onDone, name, describedBy }: SceneProps) {
  const row = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const reveal = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(done);
  const doneLine = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const landTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(landTimer.current), []);
  useLayoutEffect(() => {
    if (gone && refocus.current) {
      refocus.current = false;
      doneLine.current?.focus({ preventScroll: true });
    }
  }, [gone]);
  const [closing, setClosing] = useState(false);
  const s = useRef({ x: { x: 0, v: 0 } as SpringState, drag: null as null | { x0: number; dx: number; samples: { x: number; t: number }[] }, lastInput: -Infinity, hint0: 0, flying: false });

  // The dot lives in the scene root; the row sits in a positioned cell, so offsets add up without any transform.
  const dotX = (x: number) => (row.current?.parentElement?.offsetLeft ?? 12) + (row.current?.offsetWidth ?? 200) * 0.18 + x;
  const dotY = () => (row.current?.parentElement?.offsetTop ?? 0) + (row.current?.offsetHeight ?? 40) / 2;
  const write = (x: number) => {
    if (row.current) row.current.style.transform = `translateX(${x.toFixed(1)}px)`;
    if (reveal.current) {
      const w = row.current?.offsetWidth ?? 200;
      reveal.current.style.opacity = Math.min(1, Math.max(0, x / (w * 0.25))).toFixed(3);
      reveal.current.style.transform = `scale(${(0.8 + 0.2 * Math.min(1, x / (w * 0.4))).toFixed(3)})`;
    }
  };

  const kick = useFrameLoop(active && !gone, (dt, now) => {
    const st = s.current;
    if (st.flying) return false;
    if (st.drag) {
      write(st.drag.dx >= 0 ? st.drag.dx : -rubberBand(-st.drag.dx, 24));
      placeDot(dot.current, 0, 0, 0, 0);
      return true;
    }
    const w = row.current?.offsetWidth ?? 200;
    const hinting = now - st.lastInput > IDLE_MS;
    if (hinting && row.current) {
      if (!st.hint0) st.hint0 = now;
      const pose = still ? KEY_POSE : hintPose((((now - st.hint0) * hintSpeed) / HINT_MS) % 1);
      const x = pose.move * w * 0.42;
      st.x = { x, v: 0 };
      write(x);
      placeDot(dot.current, dotX(x), dotY(), pose.alpha, pose.press);
      return !still;
    }
    st.hint0 = 0;
    placeDot(dot.current, 0, 0, 0, 0);
    st.x = stepSpring(st.x, 0, dt, SPRING.glide);
    write(st.x.x);
    return true;
  });
  useEffect(() => {
    kick();
  }, [still, kick]);

  const complete = (velocity = 0) => {
    const st = s.current;
    if (st.flying || gone) return;
    st.flying = true;
    placeDot(dot.current, 0, 0, 0, 0);
    const el = row.current;
    const w = el?.offsetWidth ?? 200;
    const land = () => {
      setClosing(true);
      landTimer.current = window.setTimeout(
        () => {
          // The row is about to unmount: if it had focus, the "done" line below takes it.
          refocus.current = !!row.current?.contains(document.activeElement);
          setGone(true);
          onDone();
        },
        reduced ? 0 : 260,
      );
    };
    if (!el || reduced || typeof el.animate !== "function") {
      land();
      return;
    }
    const from = st.x.x;
    const ms = Math.max(140, Math.min(320, ((w - from) / Math.max(0.6, velocity)) * 1));
    el.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${w + 24}px)` }], { duration: ms, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished.then(land, land);
  };

  return (
    <div ref={wrap} className="relative flex h-full flex-col">
      <p className="px-4 pt-3 pb-2 text-[13px] font-semibold">Today</p>
      <ul className="mx-3 overflow-hidden rounded-xl bg-background shadow-[0_0_0_1px_var(--border)]">
        {TASKS.filter((t) => !(t.target && gone)).map((t, i) =>
          t.target ? (
            <li key={t.id} className={cn("grid transition-[grid-template-rows] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", closing ? "grid-rows-[0fr]" : "grid-rows-[1fr]")}>
              <div className={cn("relative overflow-hidden", i > 0 && "border-t border-border")}>
                <span ref={reveal} aria-hidden="true" className="absolute inset-y-0 left-0 flex w-full items-center gap-1.5 bg-emerald-600 pl-3 text-[12px] font-medium text-white opacity-0 dark:bg-emerald-500 dark:text-emerald-950">
                  <Check className="size-3.5" /> Done
                </span>
                <Surface
                  surfaceRef={row}
                  name={name}
                  describedBy={describedBy}
                  className="relative flex touch-pan-y items-center gap-3 bg-background px-3 py-2.5 select-none"
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      s.current.lastInput = performance.now();
                      complete(1.2);
                    }
                  }}
                  onPointerDown={(e) => {
                    if (s.current.flying) return;
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    s.current.drag = { x0: e.clientX - s.current.x.x, dx: s.current.x.x, samples: [{ x: e.clientX, t: e.timeStamp }] };
                    s.current.lastInput = performance.now();
                    kick();
                  }}
                  onPointerMove={(e) => {
                    const d = s.current.drag;
                    if (!d) return;
                    d.dx = e.clientX - d.x0;
                    d.samples.push({ x: e.clientX, t: e.timeStamp });
                    if (d.samples.length > 8) d.samples.shift();
                    s.current.lastInput = performance.now();
                  }}
                  onPointerUp={(e) => {
                    const d = s.current.drag;
                    s.current.drag = null;
                    if (!d) return;
                    const x = d.dx >= 0 ? d.dx : -rubberBand(-d.dx, 24);
                    s.current.x = { x, v: 0 };
                    s.current.lastInput = performance.now();
                    const v = releaseVelocity(d.samples, e.timeStamp);
                    if (decideRelease({ offset: x, velocity: v, size: row.current?.offsetWidth ?? 200, threshold: 0.4 }) === 1) complete(v);
                    kick();
                  }}
                  onPointerCancel={() => {
                    s.current.drag = null;
                    kick();
                  }}
                >
                  <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-[1.5px] border-muted-foreground/60" />
                  <span className="text-[12.5px] font-medium">{t.text}</span>
                  <span aria-hidden="true" className="ml-auto size-1.5 rounded-full bg-[var(--su-accent,var(--chart-1))]" />
                </Surface>
              </div>
            </li>
          ) : (
            <li key={t.id} className={cn("flex items-center gap-3 px-3 py-2.5", i > 0 && "border-t border-border")}>
              <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-[1.5px] border-muted-foreground/40" />
              <span className="text-[12.5px] text-muted-foreground">{t.text}</span>
            </li>
          ),
        )}
      </ul>
      {gone ? (
        <Surface surfaceRef={doneLine} name={name} describedBy={describedBy} className="mx-3 mt-2 flex items-center gap-1.5 self-start rounded-md px-1 text-[12px] text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 aria-hidden="true" className="size-3.5" /> 1 done today
        </Surface>
      ) : null}
      <TouchDot dotRef={dot} />
    </div>
  );
}

/* ── Hold to peek ───────────────────────────────────────────────────────────────────────────────────────────────── */

const NOTES = ["Recipe: dal", "Packing list", "Gift ideas", "Book club", "Wi-Fi codes", "Garden plan"];
const TARGET = 1;
const HOLD_MS = 650;
const RING = 2 * Math.PI * 15;

export function HoldScene({ active, still, reduced, hintSpeed, done, onDone, name, describedBy }: SceneProps) {
  const tile = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const s = useRef({ p: 0, holding: false, lastInput: -Infinity, hint0: 0, open: false });
  useLayoutEffect(() => {
    s.current.open = open;
  });

  const write = (p: number) => {
    if (ring.current) {
      ring.current.style.strokeDashoffset = (RING * (1 - p)).toFixed(2);
      ring.current.style.opacity = p > 0.001 ? "1" : "0";
    }
    // Reduced motion: the ring still fills (the hold has to be a hold), but the tile does not sink.
    if (tile.current && !reduced) tile.current.style.transform = `scale(${(1 - 0.05 * p).toFixed(4)})`;
  };

  const kick = useFrameLoop(active, (dt, now) => {
    const st = s.current;
    if (st.holding) {
      st.p = Math.min(1, st.p + dt / HOLD_MS);
      write(st.p);
      placeDot(dot.current, 0, 0, 0, 0);
      if (st.p >= 1) {
        st.holding = false;
        st.p = 0;
        write(0);
        setOpen(true);
        if (!done) onDone();
      }
      return true;
    }
    const hinting = !done && !st.open && now - st.lastInput > IDLE_MS;
    if (hinting && tile.current) {
      if (!st.hint0) st.hint0 = now;
      const pose = still ? KEY_POSE : hintPose((((now - st.hint0) * hintSpeed) / HINT_MS) % 1);
      write(pose.move * (still ? 1 : 0.66));
      const el = tile.current;
      placeDot(dot.current, el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2, pose.alpha, pose.press);
      return !still;
    }
    st.hint0 = 0;
    placeDot(dot.current, 0, 0, 0, 0);
    if (st.p > 0) {
      st.p = Math.max(0, st.p - (2 * dt) / HOLD_MS);
      write(st.p);
      return true;
    }
    return !done && !st.open;
  });
  useEffect(() => {
    kick();
  }, [still, kick]);

  // Times come from the triggering event (same clock as performance.now and the frame loop).
  const start = (t: number) => {
    if (s.current.open) return;
    s.current.lastInput = t;
    s.current.holding = true;
    kick();
  };
  const release = (t: number) => {
    s.current.holding = false;
    s.current.lastInput = t;
    kick();
  };
  const close = (t: number) => {
    setOpen(false);
    s.current.lastInput = t;
    kick();
  };

  return (
    <div className="relative flex h-full flex-col" onPointerDown={(e) => open && !(e.target as Element).closest("[data-peek]") && close(e.timeStamp)}>
      <p className="px-4 pt-3 pb-2 text-[13px] font-semibold">Notes</p>
      <div className={cn("grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-2 px-3 pb-3 transition-opacity duration-200 motion-reduce:transition-none", open && "opacity-40")}>
        {NOTES.map((n, i) =>
          i === TARGET ? (
            <Surface
              key={n}
              surfaceRef={tile}
              name={name}
              describedBy={describedBy}
              className="relative flex min-h-0 touch-manipulation flex-col justify-between rounded-lg bg-background p-2 shadow-[0_0_0_1px_var(--border)] select-none [-webkit-touch-callout:none]"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                if (open) return;
                e.stopPropagation();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                start(e.timeStamp);
              }}
              onPointerUp={(e) => release(e.timeStamp)}
              onPointerCancel={(e) => release(e.timeStamp)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && open) {
                  e.preventDefault();
                  e.stopPropagation();
                  close(e.timeStamp);
                  return;
                }
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                if (e.repeat) return;
                if (open) close(e.timeStamp);
                else start(e.timeStamp);
              }}
              onKeyUp={(e) => {
                if (e.key === "Enter" || e.key === " ") release(e.timeStamp);
              }}
            >
              <FileText aria-hidden="true" className="size-3.5 text-muted-foreground" />
              <span className="text-[11px] leading-tight font-medium">{n}</span>
              <svg aria-hidden="true" viewBox="0 0 36 36" className="pointer-events-none absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-1/2 -rotate-90">
                <circle ref={ring} cx="18" cy="18" r="15" fill="none" stroke="var(--su-accent, var(--chart-1))" strokeWidth="3" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING} opacity="0" />
              </svg>
            </Surface>
          ) : (
            <div key={n} aria-hidden="true" className="flex min-h-0 flex-col justify-between rounded-lg bg-background/70 p-2 shadow-[0_0_0_1px_var(--border)]">
              <FileText className="size-3.5 text-muted-foreground/70" />
              <span className="text-[11px] leading-tight text-muted-foreground">{n}</span>
            </div>
          ),
        )}
      </div>
      <div
        data-peek
        aria-hidden="true"
        className={cn(
          "absolute inset-x-6 top-8 z-10 rounded-xl bg-background p-3 shadow-xl ring-1 ring-border transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
          open ? "scale-100 opacity-100" : "pointer-events-none scale-90 opacity-0",
        )}
      >
        <p className="text-[12.5px] font-semibold">Packing list</p>
        <ul className="mt-1.5 space-y-0.5 text-[11.5px] text-muted-foreground">
          <li>Passport and two copies</li>
          <li>Rain jacket</li>
          <li>Phone charger, adapter</li>
        </ul>
        <div className="mt-2.5 flex gap-1.5 border-t border-border pt-2 text-[11px] font-medium">
          <span className="flex items-center gap-1 rounded-md bg-muted px-2 py-1">
            <Pin className="size-3" /> Pin
          </span>
          <span className="flex items-center gap-1 rounded-md bg-muted px-2 py-1">
            <Share className="size-3" /> Share
          </span>
        </div>
      </div>
      <TouchDot dotRef={dot} />
    </div>
  );
}

export const SCENES: Record<Gesture, (p: SceneProps) => ReactNode> = {
  pull: PullScene,
  "double-tap": DoubleTapScene,
  swipe: SwipeScene,
  hold: HoldScene,
};

"use client";
/** @registry name="paper-toss" type="ui" title="Paper Toss" description="Delete a file by throwing it away: drag the document and it crumples into a paper ball, flick it up and it flies under gravity into a bin, or drop it straight in. A miss bounces and comes back; a hit swaps to a deleted row with Undo. A press or the keyboard throws a clean shot." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/paper-toss/index.tsx @dae24ee. */

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { FileText, Trash2 } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface PaperTossProps {
  /** The file being thrown away, shown under the sheet and in the deleted row. */
  fileName: string;
  /** Heading above the stage. */
  title?: string;
  /** Instruction under the stage. */
  hint?: string;
  /** Called when the ball lands in the bin. */
  onDiscard?: () => void;
  /** Called by Undo. */
  onRestore?: () => void;
  /** Read hits, misses and Undo out politely. Turn off when many instances share a page. */
  announce?: boolean;
  className?: string;
}

type Phase = "ready" | "held" | "flying" | "sinking" | "deleted";

// Stage geometry in px. The sheet rests at START; the bin's mouth is an ellipse centred on MOUTH.
const WIDTH = 272;
const START = { x: 136, y: 233 };
const MOUTH = { x: 136, y: 101, r: 34 };
const GRAVITY = 1120;
const CATCH_Y = MOUTH.y - 7;
const CATCH_R = MOUTH.r - 9;
const FLOOR = 270;
const C = 21;
/** A crumpled ball as 26 facets in a 42-unit box; each is pulled flat towards a square sheet as `fold` goes to 0. */
const FACETS = [
  "18,6 25,8 22,14", "25,8 30,10 22,14", "30,10 35,16 28,17", "30,10 28,17 22,14", "35,16 37,23 28,17", "37,23 33,29 29,24",
  "37,23 29,24 28,17", "33,29 27,32 29,24", "27,32 18,34 20,27", "27,32 20,27 29,24", "18,34 11,31 15,25", "18,34 15,25 20,27",
  "11,31 7,26 15,25", "7,26 6,20 13,19", "7,26 13,19 15,25", "6,20 10,13 13,19", "10,13 18,6 16,13", "10,13 16,13 13,19",
  "18,6 22,14 16,13", "16,13 22,14 20,21", "16,13 20,21 13,19", "13,19 20,21 15,25", "15,25 20,21 20,27", "20,27 20,21 29,24",
  "20,21 22,14 28,17", "20,21 28,17 29,24",
].map((s) => s.split(" ").map((p) => p.split(",").map(Number) as [number, number]));
/** Facet shades, all from the card and foreground tokens: paper, a light crease and a shadowed crease. */
const SHADES = ["var(--card)", "color-mix(in oklab, var(--card), var(--foreground) 9%)", "color-mix(in oklab, var(--card), var(--foreground) 22%)"];
const SKIN = [0, 0, 2, 0, 1, 2, 0, 1, 1, 2, 0, 1, 2, 0, 2, 1, 2, 0, 0, 1, 2, 1, 0, 0, 2, 1];

/** Piecewise-linear map of `v` through matching stops. */
function ramp(v: number, from: readonly number[], to: readonly number[]) {
  if (v <= from[0]!) return to[0]!;
  for (let i = 1; i < from.length; i++) {
    if (v <= from[i]!) return to[i - 1]! + ((v - from[i - 1]!) / (from[i]! - from[i - 1]!)) * (to[i]! - to[i - 1]!);
  }
  return to[to.length - 1]!;
}

function facetPoints(facet: [number, number][], fold: number) {
  return facet
    .map(([x, y]) => {
      const dx = x - C;
      const dy = y - C;
      const edge = Math.max(Math.abs(dx), Math.abs(dy));
      const flat = edge > 9 ? 18 / edge : 1;
      const k = flat + (1 - flat) * fold;
      return `${C + dx * k},${C + dy * k}`;
    })
    .join(" ");
}

/** Release velocity in px/s from the last ~100ms of samples, capped so a wild flick stays on the stage. */
function velocity(samples: { x: number; y: number; t: number }[], now: number) {
  const latest = samples.at(-1);
  if (!latest || now - latest.t > 90) return { x: 0, y: 0 };
  const first = samples.find((s) => now - s.t <= 105 && latest.t - s.t >= 15);
  if (!first) return { x: 0, y: 0 };
  const dt = (now - first.t) / 1000;
  const x = (latest.x - first.x) / dt;
  const y = (latest.y - first.y) / dt;
  const cap = Math.min(1, 770 / Math.max(1, Math.hypot(x, y)));
  return { x: x * cap, y: y * cap };
}

export function PaperToss({ fileName, title = "Delete this file?", hint = "Flick it up, or drop it straight in.", onDiscard, onRestore, announce = true, className }: PaperTossProps) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [misses, setMisses] = useState(0);
  const [said, setSaid] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLSpanElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const ball = useRef<SVGSVGElement>(null);
  const facets = useRef<(SVGPolygonElement | null)[]>([]);
  const undo = useRef<HTMLButtonElement>(null);
  const frame = useRef(0);
  const grab = useRef<{ id: number; moved: boolean; samples: { x: number; y: number; t: number }[]; sx: number; sy: number } | null>(null);
  const skipClick = useRef(false);
  const focusNext = useRef<"undo" | "file" | null>(null);
  const pos = useRef({ x: START.x, y: START.y, fold: 0, spin: 0 });

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Hand focus across the swap between the stage and the deleted row.
  useEffect(() => {
    const want = focusNext.current;
    if (!want) return;
    if (want === "undo" && phase === "deleted") undo.current?.focus();
    else if (want === "file" && phase === "ready") file.current?.focus();
    else return;
    focusNext.current = null;
  }, [phase]);

  function pose(x: number, y: number, fold: number, spin: number) {
    pos.current = { x, y, fold, spin };
    if (file.current) file.current.style.transform = `translate(${x - START.x}px, ${y - START.y}px)`;
    if (sheet.current) {
      sheet.current.style.opacity = String(ramp(fold, [0, 0.45, 0.82], [1, 0.5, 0]));
      sheet.current.style.transform = `scale(${1 - 0.48 * fold})`;
    }
    if (name.current) name.current.style.opacity = String(ramp(fold, [0, 0.45, 0.82], [1, 0.5, 0]));
    if (ball.current) {
      ball.current.style.opacity = String(ramp(fold, [0.12, 0.52, 1], [0, 0.65, 1]));
      ball.current.style.transform = `rotate(${spin}deg) scale(${1.12 - 0.28 * fold})`;
    }
    facets.current.forEach((el, i) => el?.setAttribute("points", facetPoints(FACETS[i]!, fold)));
  }

  function reset() {
    cancelAnimationFrame(frame.current);
    pose(START.x, START.y, 0, 0);
    setPhase("ready");
  }

  function discard() {
    if (root.current?.contains(document.activeElement)) focusNext.current = "undo";
    setPhase("deleted");
    setSaid(`${fileName} moved to the bin.`);
    onDiscard?.();
  }

  function tween(ms: number, step: (t: number) => void, done: () => void) {
    cancelAnimationFrame(frame.current);
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      step(t);
      if (t === 1) done();
      else frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  function land(x: number, y: number) {
    setPhase("sinking");
    if (prefersReducedMotion()) return discard();
    const spin = pos.current.spin;
    tween(175, (t) => pose(x + (MOUTH.x - x) * t, y + (MOUTH.y + 36 - y) * t, 1, spin + 24 * t), discard);
  }

  function recover(x: number, y: number, miss: boolean) {
    if (miss) {
      setMisses((n) => n + 1);
      setSaid("Missed. It came back, try again.");
    }
    if (prefersReducedMotion()) return reset();
    setPhase("flying");
    const { fold, spin } = pos.current;
    tween(
      330,
      (t) => {
        const e = 1 - (1 - t) ** 3;
        pose(x + (START.x - x) * e, y + (START.y - y) * e, fold * (1 - e), spin * (1 - e));
      },
      reset,
    );
  }

  function toss(x: number, y: number, vx: number, vy: number) {
    const overRim = Math.abs(x - MOUTH.x) < CATCH_R && y > MOUTH.y - 24 && y < MOUTH.y + 13;
    if (overRim && Math.hypot(vx, vy) < 380) return land(x, y);
    if (prefersReducedMotion() || !(vy < -145 || Math.abs(vx) > 250)) return recover(x, y, false);
    setPhase("flying");
    let last = performance.now();
    const launch = last;
    let bx = x;
    let by = y;
    let ux = vx;
    let uy = vy;
    let bounced = false;
    let spin = pos.current.spin;
    const fold0 = pos.current.fold;
    const flight = (now: number) => {
      const dt = Math.min(0.034, Math.max(0, (now - last) / 1000));
      last = now;
      const nx = bx + ux * dt;
      const ny = by + uy * dt + 0.5 * GRAVITY * dt * dt;
      uy += GRAVITY * dt;
      // Falling through the mouth's plane inside its radius is a catch.
      if (uy > 0 && by <= CATCH_Y && ny > CATCH_Y) {
        const ix = bx + (nx - bx) * ((CATCH_Y - by) / (ny - by));
        if (Math.abs(ix - MOUTH.x) <= CATCH_R) return land(ix, CATCH_Y);
      }
      bx = nx;
      by = ny;
      if (bx < 13 || bx > WIDTH - 13) {
        bx = Math.max(13, Math.min(WIDTH - 13, bx));
        ux *= -0.46;
      }
      if (by >= FLOOR && uy > 0) {
        if (bounced || uy < 120) return recover(bx, FLOOR, true);
        by = FLOOR;
        uy *= -0.28;
        ux *= 0.61;
        bounced = true;
      }
      if (now - launch > 1600) return recover(bx, by, true);
      spin += dt * (ux * 0.9 + (uy < 0 ? 55 : 105));
      pose(bx, by, Math.min(1, fold0 + (now - launch) / 120), spin);
      frame.current = requestAnimationFrame(flight);
    };
    frame.current = requestAnimationFrame(flight);
  }

  function at(e: ReactPointerEvent) {
    const box = stage.current?.getBoundingClientRect();
    const k = box && box.width > 0 ? WIDTH / box.width : 1;
    return { x: (e.clientX - (box?.left ?? 0)) * k, y: (e.clientY - (box?.top ?? 0)) * k };
  }

  function down(e: ReactPointerEvent<HTMLButtonElement>) {
    skipClick.current = false;
    if (e.button !== 0 || phase !== "ready") return;
    const p = at(e);
    grab.current = { id: e.pointerId, moved: false, samples: [{ ...p, t: e.timeStamp }], sx: p.x - START.x, sy: p.y - START.y };
    // Browsers that do not focus a pressed button (Safari) would miss Escape mid-drag and the hand-off to Undo.
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function move(e: ReactPointerEvent<HTMLButtonElement>) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    const p = at(e);
    const x = p.x - g.sx;
    const y = p.y - g.sy;
    const dist = Math.hypot(x - START.x, y - START.y);
    if (dist < 4 && !g.moved) return;
    if (!g.moved) setPhase("held");
    g.moved = true;
    g.samples = g.samples.filter((s) => e.timeStamp - s.t <= 120);
    g.samples.push({ ...p, t: e.timeStamp });
    // The sheet crumples as it is pulled away and leans with the drag.
    pose(x, y, Math.min(1, dist / 54), (x - START.x) * 0.32);
  }

  function release(e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    grab.current = null;
    if (!g.moved) return;
    skipClick.current = true;
    const { x, y } = pos.current;
    if (cancelled) return recover(x, y, false);
    const v = velocity(g.samples, e.timeStamp);
    toss(x, y, v.x, v.y);
  }

  const busy = phase === "flying" || phase === "sinking";

  return (
    <div ref={root} data-su-paper={phase} className={cn("relative grid min-h-[25rem] w-full max-w-[19rem] content-center justify-items-center", className)}>
      {phase === "deleted" ? (
        <div className="flex w-full animate-[su-paper-in_var(--su-dur)_var(--su-ease-out)] items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm motion-reduce:animate-none">
          <span className="grid size-9 flex-none place-items-center rounded-full bg-destructive/12 text-destructive">
            <Trash2 aria-hidden="true" className="size-[17px]" />
          </span>
          <div className="min-w-0 flex-1 text-[14px]">
            <p className="font-semibold">File deleted</p>
            <p className="truncate text-[12px] text-muted-foreground">{fileName}</p>
          </div>
          <button
            ref={undo}
            type="button"
            onClick={() => {
              focusNext.current = "file";
              pos.current = { x: START.x, y: START.y, fold: 0, spin: 0 };
              setPhase("ready");
              setSaid(`${fileName} restored.`);
              onRestore?.();
            }}
            className={cn("min-h-10 flex-none rounded-xl border border-border bg-card px-3 text-[12px] font-medium hover:bg-muted", focusRing)}
          >
            Undo
          </button>
        </div>
      ) : (
        <div className="grid w-full animate-[su-paper-in_var(--su-dur)_var(--su-ease-out)] justify-items-center motion-reduce:animate-none">
          <div className="w-full">
            <p className="text-[18px] font-semibold leading-tight tracking-tight">{title}</p>
            <p className="mt-1 text-[12px] text-muted-foreground">Crumple {fileName} and throw it in the bin.</p>
          </div>
          <div ref={stage} className="relative h-[300px] w-[272px] flex-none">
            {/* Mouth of the bin, behind the ball. */}
            <div aria-hidden="true" className="absolute left-[99px] top-[92px] h-[19px] w-[74px] rounded-[50%] border border-border bg-foreground/15 shadow-inner" />
            <button
              ref={file}
              type="button"
              aria-label={`Throw ${fileName} in the bin`}
              aria-disabled={busy || undefined}
              data-su-paper-file=""
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={(e) => release(e, false)}
              onPointerCancel={(e) => release(e, true)}
              onLostPointerCapture={(e) => release(e, true)}
              onKeyDown={(e) => {
                if (e.key !== "Escape" || !grab.current) return;
                e.preventDefault();
                const id = grab.current.id;
                if (e.currentTarget.hasPointerCapture(id)) e.currentTarget.releasePointerCapture(id);
                grab.current = null;
                skipClick.current = true;
                recover(pos.current.x, pos.current.y, false);
              }}
              onClick={() => {
                if (skipClick.current) {
                  skipClick.current = false;
                  return;
                }
                if (phase !== "ready") return;
                // A press is a clean shot: straight up, falling into the mouth.
                if (prefersReducedMotion()) land(MOUTH.x, MOUTH.y);
                else toss(START.x, START.y, 0, -610);
              }}
              className={cn(
                "absolute left-[105px] top-[205px] grid size-[62px] cursor-grab touch-none select-none place-items-center rounded-xl active:cursor-grabbing",
                phase === "sinking" ? "z-0" : "z-10",
                focusRing,
              )}
            >
              <span ref={sheet} className="absolute inset-3 grid place-items-center rounded-md border border-border bg-card text-muted-foreground shadow-sm">
                <FileText aria-hidden="true" className="size-5" />
              </span>
              <svg ref={ball} aria-hidden="true" viewBox="0 0 42 42" className="size-10 overflow-visible opacity-0 drop-shadow-sm">
                {FACETS.map((f, i) => (
                  <polygon
                    key={i}
                    ref={(el) => {
                      facets.current[i] = el;
                    }}
                    points={facetPoints(f, 0)}
                    fill={SHADES[SKIN[i]!]}
                    stroke="color-mix(in oklab, var(--foreground) 20%, transparent)"
                    strokeWidth=".38"
                  />
                ))}
              </svg>
              <span ref={name} aria-hidden="true" className="absolute top-full mt-1 max-w-[200px] truncate whitespace-nowrap text-[12px] text-muted-foreground">
                {fileName}
              </span>
            </button>
            {/* Front of the bin, in front of the ball while it sinks. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[99px] top-[103px] z-[2] h-[76px] w-[74px] bg-linear-to-r from-muted-foreground/40 via-muted to-muted-foreground/30 shadow-inner [clip-path:path('M0_0_Q37_15_74_0_L66_62_Q64_77_37_76_Q10_77_8_62Z')]"
            />
          </div>
          <div className="flex w-full items-center justify-between gap-3 text-[12px] text-muted-foreground">
            <span>{hint}</span>
            {misses > 0 ? <span className="flex-none tabular-nums">{misses === 1 ? "1 miss" : `${misses} misses`}</span> : null}
          </div>
        </div>
      )}
      {announce ? (
        <span aria-live="polite" className="sr-only">
          {said}
        </span>
      ) : null}
    </div>
  );
}

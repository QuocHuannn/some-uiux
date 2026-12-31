"use client";
/** @registry name="lanyard-badge" type="ui" title="Lanyard Badge" description="A badge on a woven strap that hangs, swings and turns over. Drag it and the strap goes slack or taut; flick it and it spins; a tap, Enter or Space shows the back. Your own content goes on both sides, or use the ready-made pass." */

/*
 * Lanyard Badge. The strap is SVG drawn from the rig's points (so the server can send it hanging still), the badge is
 * two faces on one CSS 3D card that hangs from the same clip point. The loop runs only while something moves: at rest,
 * off screen and in a hidden tab there is none.
 */

import { useCallback, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { readableOn } from "./badge-pass";
import { CLIP_NODE, LanyardRig, restingNodes, strapEnd, strapPath } from "./lanyard-rig";

export type LanyardBadgeSide = "front" | "back";

export interface LanyardBadgeProps {
  /** What this badge is, for the group and its button: "Speaker badge of Mira Okafor". */
  label: string;
  /** The side in front at first. Links and buttons in it work as usual. */
  front: ReactNode;
  /** The other side. Without it the badge swings and spins but does not turn over. */
  back?: ReactNode;
  /** Controlled side. */
  side?: LanyardBadgeSide;
  defaultSide?: LanyardBadgeSide;
  /** Called with the side a tap, a key or a flick asks for. */
  onSideChange?: (side: LanyardBadgeSide) => void;
  /** Names of the button that turns it. Default "Show the back" and "Show the front". */
  turnLabels?: { back: string; front: string };
  /** Colour of the strap: any CSS colour. Default `--su-accent`, else `--chart-1`. */
  strapColor?: string;
  /** Printed along the strap, repeated. */
  strapText?: string;
  /** From the top edge to the clip, px. Default 128, at least 80. */
  length?: number;
  /** Width of the badge, px. Its height comes from `front`. Default 232. */
  width?: number;
  /** Strength of the foil light that crosses it as it turns, 0 to 1. Default 0.6. */
  foil?: number;
  className?: string;
  style?: CSSProperties;
}

/** From the top of the badge to the clip in its slot, px. */
const SLOT = 15;
const SPREAD = 30;
/** Sideways speed at which letting go spins it, px/s. */
const FLICK = 700;
const flat = (turns: number) => (turns % 2 ? "rotateY(180deg)" : "none");
/** Room on both sides of `el` before the nearest edge that would scroll or cut, px: a swing may use it, a page may not widen. */
function roomBeside(el: HTMLElement): [number, number] {
  const box = el.getBoundingClientRect();
  const k = layoutScale(el).x;
  let from = 0;
  let to = document.documentElement.clientWidth;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).overflowX === "visible") continue;
    const b = p.getBoundingClientRect();
    from = Math.max(from, b.left + p.clientLeft);
    to = Math.min(to, b.left + p.clientLeft + p.clientWidth);
    break;
  }
  return [Math.max(0, Math.floor((box.left - from) / k)), Math.max(0, Math.floor((to - box.right) / k))];
}
const clampFoil = (v: number) => Math.min(34, Math.max(-34, v));
const LABELS = { back: "Show the back", front: "Show the front" };
const OWN = "a,button,input,select,textarea,label,summary,[contenteditable],[role=button]";

export function LanyardBadge({ label, front, back, side: sideProp, defaultSide = "front", onSideChange, turnLabels = LABELS, strapColor = "var(--su-accent, var(--chart-1))", strapText, length: lengthProp = 128, width = 232, foil = 0.6, className, style }: LanyardBadgeProps) {
  const id = useId().replace(/\W/g, "");
  const length = Math.max(80, lengthProp);
  const [own, setOwn] = useState(defaultSide);
  const side: LanyardBadgeSide = back === undefined ? "front" : (sideProp ?? own);
  // The transform the server sends; from then on the loop writes it.
  const [first] = useState(side);

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const turner = useRef<HTMLButtonElement>(null);
  const metal = useRef<SVGGElement>(null);
  const claw = useRef<SVGGElement>(null);
  const straps = useRef<(SVGGElement | null)[]>([null, null]);
  const rig = useRef<LanyardRig>(null);
  const loop = useRef({ raf: 0, last: 0, seen: true, greeted: false });
  const grip = useRef<{ id: number; x: number; y: number; moved: boolean; samples: { x: number; t: number }[]; end: (how: "drop" | "cancel") => void } | null>(null);
  /** The press now going on was a drag: the click that ends it counts for nothing. */
  const dragged = useRef(false);
  /** The side as the page last had it. */
  const shown = useRef(side);
  /** Half turns a flick asked for, used when the side changes. */
  const spin = useRef(0);

  const draw = useCallback(() => {
    const r = rig.current;
    const el = card.current;
    if (!r || !el) return;
    const cx = r.x[CLIP_NODE]!;
    const cy = r.y[CLIP_NODE]! - length;
    const tilt = r.tilt;
    // At rest it is flat on the page, with nothing for the browser to resample: the print stays sharp.
    el.style.transform = r.still ? flat(r.turns) : `translate(${cx.toFixed(2)}px,${cy.toFixed(2)}px) rotate(${tilt.toFixed(4)}rad) perspective(900px) rotateX(${r.pitch.toFixed(4)}rad) rotateY(${r.yaw.toFixed(4)}rad)`;
    el.style.willChange = r.still ? "" : "transform";
    // Over its neighbours while it swings into them.
    if (root.current) root.current.style.zIndex = r.still ? "" : "10";
    const facing = Math.abs(Math.cos(r.yaw));
    // Not left to backface-visibility alone: some engines give it up inside a clipped box.
    for (const s of el.querySelectorAll<HTMLElement>(":scope > [data-su-face]")) s.style.visibility = Math.cos(r.yaw) > 0 === (s.dataset.suFace === "front") ? "visible" : "hidden";
    if (shadow.current) shadow.current.style.transform = `translate(${cx.toFixed(2)}px,${(cy + 16).toFixed(2)}px) rotate(${tilt.toFixed(4)}rad) scaleX(${Math.max(0.12, facing).toFixed(3)})`;
    // The light stays where it is, so the foil slides as the badge turns.
    const slide = clampFoil(Math.sin(r.yaw) * Math.cos(r.yaw) * 90 + tilt * 70 + r.pitch * 60);
    for (const s of el.querySelectorAll<HTMLElement>(":scope > [data-su-face] > [data-su-foil]")) s.style.transform = `translateX(${slide.toFixed(1)}%)`;
    ([-1, 1] as const).forEach((half, i) => {
      const d = strapPath(r.x, r.y, length, half, SPREAD);
      straps.current[i]?.querySelectorAll("path").forEach((p) => p.setAttribute("d", d));
    });
    const { dx, dy } = strapEnd(r.x, r.y, length);
    metal.current?.setAttribute("transform", `translate(${cx.toFixed(2)} ${(cy + length).toFixed(2)}) rotate(${((Math.atan2(dx, -dy) * 180) / Math.PI).toFixed(2)})`);
    claw.current?.setAttribute("transform", `scale(${Math.max(0.3, facing).toFixed(3)} 1)`);
  }, [length]);

  const wake = useCallback(() => {
    const l = loop.current;
    if (l.raf || !l.seen || prefersReducedMotion()) return;
    l.last = performance.now();
    const frame = (now: number) => {
      l.raf = 0;
      const r = rig.current;
      if (!r) return;
      const busy = r.advance(Math.min(0.034, (now - l.last) / 1000));
      l.last = now;
      draw();
      if (busy && l.seen) l.raf = requestAnimationFrame(frame);
    };
    l.raf = requestAnimationFrame(frame);
  }, [draw]);

  // Hang it, and again when its size or the strap changes.
  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const r = (rig.current ??= new LanyardRig());
    r.turns = shown.current === "back" ? 1 : 0;
    r.settleTurn();
    const arm = () => Math.max(60, el.offsetHeight * 0.55);
    const lay = () => {
      r.lay(length, arm());
      draw();
    };
    const l = loop.current;
    // A new size does not stop a swing.
    const fit = () => {
      const room = root.current && roomBeside(root.current);
      if (room && stage.current) Object.assign(stage.current.style, { marginLeft: `${-room[0]}px`, marginRight: `${-room[1]}px`, paddingLeft: `${room[0]}px`, paddingRight: `${room[1]}px` });
      r.fit(arm());
      draw();
    };
    lay();
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    if (root.current) ro.observe(root.current);
    window.addEventListener("resize", fit);
    const io = new IntersectionObserver(([e]) => {
      l.seen = !!e?.isIntersecting;
      if (!l.seen) {
        cancelAnimationFrame(l.raf);
        l.raf = 0;
        return;
      }
      if (!l.greeted) {
        // Seen for the first time: a breath of air, so it reads as hanging.
        l.greeted = true;
        r.push(150);
      }
      wake();
    }, { threshold: 0.2 });
    // The box, not the badge: a badge flung out of view has to come back.
    if (root.current) io.observe(root.current);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const calm = () => {
      grip.current?.end("cancel");
      if (!still.matches) return;
      cancelAnimationFrame(l.raf);
      l.raf = 0;
      r.over = null;
      r.settleTurn();
      lay();
    };
    still.addEventListener("change", calm);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
      io.disconnect();
      still.removeEventListener("change", calm);
      grip.current?.end("cancel");
      cancelAnimationFrame(l.raf);
      l.raf = 0;
    };
  }, [length, draw, wake]);

  // The side on show turns the badge, whoever changed it.
  useLayoutEffect(() => {
    const r = rig.current;
    if (!r) return;
    shown.current = side;
    const want = side === "back" ? 1 : 0;
    if (Math.abs(r.turns % 2) !== want) {
      r.turns += spin.current || (want ? 1 : -1);
      if (prefersReducedMotion()) {
        r.settleTurn();
        draw();
      } else wake();
    }
    spin.current = 0;
    // A link on the side that just went away must not take the focus with it.
    const gone = card.current?.querySelector<HTMLElement>(`:scope > [data-su-face=${side === "back" ? "front" : "back"}]`);
    if (gone?.contains(document.activeElement)) turner.current?.focus({ preventScroll: true });
  }, [side, draw, wake]);

  const turn = (halves = 0) => {
    if (back === undefined) return;
    spin.current = halves;
    const next = side === "back" ? "front" : "back";
    if (sideProp === undefined) setOwn(next);
    onSideChange?.(next);
    // Refused by the parent: nothing turns, and the flick is forgotten.
    setTimeout(() => (spin.current = 0), 0);
  };
  const turnRef = useRef(turn);
  useLayoutEffect(() => {
    turnRef.current = turn;
  });

  const local = (e: { clientX: number; clientY: number }) => {
    const el = root.current!;
    const box = el.getBoundingClientRect();
    const k = layoutScale(el);
    return { x: (e.clientX - box.left) / k.x - el.offsetWidth / 2, y: (e.clientY - box.top) / k.y };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (grip.current) return;
    dragged.current = false;
    const r = rig.current;
    if (!r || e.button !== 0 || prefersReducedMotion()) return;
    if ((e.target as Element).closest("input,select,textarea,[contenteditable]")) return;
    const p = local(e);
    r.over = null;
    r.take(p.x, p.y);
    const move = (ev: PointerEvent) => {
      const g = grip.current;
      if (!g || ev.pointerId !== g.id || !r.hold) return;
      const q = local(ev);
      if (Math.hypot(q.x - g.x, q.y - g.y) > 5) {
        g.moved = dragged.current = true;
        if (card.current) card.current.style.cursor = "grabbing";
      }
      g.samples.push({ x: q.x, t: ev.timeStamp });
      while (g.samples.length > 2 && ev.timeStamp - g.samples[0]!.t > 80) g.samples.shift();
      const a = g.samples[0]!;
      r.hold.x = q.x;
      r.hold.y = q.y;
      r.hold.vx = ev.timeStamp > a.t ? ((q.x - a.x) / (ev.timeStamp - a.t)) * 1000 : 0;
      wake();
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== grip.current?.id) return;
      // Held still before letting go is not a flick.
      const lastMove = grip.current.samples.at(-1);
      if (r.hold && lastMove && ev.timeStamp - lastMove.t > 90) r.hold.vx = 0;
      grip.current.end("drop");
    };
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId === grip.current?.id) grip.current.end("cancel");
    };
    const stop = () => grip.current?.end("cancel");
    const key = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      dragged.current = true;
      stop();
    };
    const end = (how: "drop" | "cancel") => {
      const g = grip.current;
      const vx = r.hold?.vx ?? 0;
      grip.current = null;
      r.hold = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", stop);
      window.removeEventListener("keydown", key, true);
      if (card.current) card.current.style.cursor = "";
      if (how === "drop" && g?.moved && Math.abs(vx) > FLICK) {
        const n = Math.sign(vx) * Math.min(4, Math.round(Math.abs(vx) / FLICK));
        if (n % 2 && back !== undefined) turnRef.current(n);
        else r.turns += n % 2 ? n + Math.sign(n) : n;
      }
      wake();
    };
    grip.current = { id: e.pointerId, x: p.x, y: p.y, moved: false, samples: [{ x: p.x, t: e.timeStamp }], end };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", stop);
    window.addEventListener("keydown", key, true);
    wake();
  };

  const onHover = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = rig.current;
    if (!r || e.pointerType === "touch" || grip.current || prefersReducedMotion()) return;
    const p = local(e);
    const h = card.current?.offsetHeight || 1;
    r.over = { x: Math.min(0.5, Math.max(-0.5, (p.x - r.x[CLIP_NODE]!) / width)), y: Math.min(0.5, Math.max(-0.5, (p.y - r.y[CLIP_NODE]! + SLOT) / h - 0.5)) };
    wake();
  };

  // A drag that began on a link ends on it too, as the badge stays under the pointer. Keys give a click without a count.
  const onClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (!dragged.current || e.detail === 0) return;
    dragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const hit = (e.target as Element).closest(OWN);
    if (hit && hit !== turner.current && card.current?.contains(hit)) return;
    turn();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    if (prefersReducedMotion()) return;
    rig.current?.push(e.key === "ArrowRight" ? 420 : -420);
    wake();
  };

  const rest = restingNodes(length);
  const print = strapText ? `${strapText}   •   `.repeat(Math.ceil((length + 80) / (strapText.length * 5 + 24))) : "";
  const face = "absolute inset-0 overflow-hidden rounded-[18px] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";
  const finish = (
    <>
      {foil > 0 && (
        <span
          data-su-foil=""
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-4 -inset-x-full bg-[linear-gradient(112deg,transparent_41%,oklch(0.86_0.12_210/.34)_45%,oklch(1_0_0/.42)_49%,oklch(0.82_0.14_340/.36)_53%,oklch(0.9_0.13_95/.24)_57%,transparent_61%)] opacity-(--su-foil) dark:opacity-[calc(var(--su-foil)*0.6)]"
          style={{ "--su-foil": Math.min(1, foil) } as CSSProperties}
        />
      )}
      {/* The slot the clip goes through, and the cut edge of the plastic. */}
      <span aria-hidden="true" className="pointer-events-none absolute top-[11px] left-1/2 h-2 w-9 -translate-x-1/2 rounded-full bg-[color-mix(in_oklab,var(--foreground)_30%,var(--background))] shadow-[inset_0_1px_2px_rgb(0_0_0/.45),0_1px_0_rgb(255_255_255/.35)] dark:bg-black/70" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/.22),inset_0_1px_0_rgb(255_255_255/.5)] ring-1 ring-black/10 ring-inset dark:ring-white/5" />
    </>
  );

  return (
    <div ref={root} role="group" aria-label={label} data-slot="lanyard-badge" data-side={side} className={cn("relative w-full", className)} style={{ minWidth: width, ...style }}>
      {/* As wide as the page around it allows, so a swing is not cut at the edge of a column. */}
      <div ref={stage} className="overflow-x-clip">
        <div className="relative pb-10" style={{ paddingTop: length - SLOT }}>
          <span ref={shadow} aria-hidden="true" className="absolute left-1/2 rounded-[24px] bg-black/25 blur-[16px] dark:bg-black/60" style={{ top: length - SLOT + 6, bottom: 40, width: width - 16, marginLeft: 8 - width / 2, transformOrigin: "50% 0", transform: "translateY(16px)" }} />
          <div
            ref={card}
            onPointerDown={onPointerDown}
            onPointerMove={onHover}
            onPointerLeave={() => {
              if (!rig.current) return;
              rig.current.over = null;
              wake();
            }}
            onClickCapture={onClickCapture}
            onClick={onClick}
            onDragStart={(e) => e.preventDefault()}
            className="relative mx-auto touch-pan-y cursor-grab select-none [-webkit-touch-callout:none] [transform-style:preserve-3d] motion-reduce:cursor-default"
            style={{ width, transformOrigin: `50% ${SLOT}px`, transform: flat(first === "back" ? 1 : 0) }}
          >
            {back !== undefined && (
              // Under the faces, so what is on them stays clickable; its ring runs round the badge and turns with it.
              <button ref={turner} type="button" onKeyDown={onKeyDown} aria-label={side === "back" ? turnLabels.front : turnLabels.back} className={cn("absolute inset-0 rounded-[18px]", focusRing, "focus-visible:outline-offset-4")} />
            )}
            <span aria-hidden="true" className="absolute inset-px rounded-[17px] bg-[color-mix(in_oklab,var(--foreground)_24%,var(--card))]" />
            <div data-su-face="front" inert={side === "back"} className={cn(face, "relative bg-card text-card-foreground")} style={{ transform: "translateZ(1px)", visibility: first === "back" ? "hidden" : "visible" }}>
              {front}
              {finish}
            </div>
            <div data-su-face="back" inert={side === "front"} aria-hidden={back === undefined || undefined} className={cn(face, "bg-card text-card-foreground")} style={{ transform: "rotateY(180deg) translateZ(1px)", visibility: first === "back" ? "visible" : "hidden" }}>
              {back}
              {finish}
            </div>
          </div>

          <svg aria-hidden="true" width="1" height="1" className="pointer-events-none absolute top-0 left-1/2 overflow-visible" style={{ color: strapColor, direction: "ltr" }}>
            <defs>
              <linearGradient id={`${id}m`} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#7c828d" />
                <stop offset=".32" stopColor="#f4f6f9" />
                <stop offset=".55" stopColor="#b7bcc6" />
                <stop offset="1" stopColor="#6b717c" />
              </linearGradient>
              {/* The strap ends in a straight line at the top edge, also where the box around it does not cut it. */}
              <clipPath id={`${id}c`}>
                <rect x="-4000" width="8000" height="4000" />
              </clipPath>
            </defs>
            {([-1, 1] as const).map((half, i) => {
              const d = strapPath(rest.x, rest.y, length, half, SPREAD);
              return (
                <g
                  key={half}
                  ref={(el) => {
                    straps.current[i] = el;
                  }}
                  fill="none"
                  clipPath={`url(#${id}c)`}
                >
                  <path d={d} stroke="black" strokeOpacity=".16" strokeWidth="19" />
                  <path d={d} stroke="currentColor" strokeWidth="17" />
                  {/* The selvedge, then ribs across the weave, then the light down the middle. */}
                  <path d={d} stroke="black" strokeOpacity=".2" strokeWidth="17" />
                  <path d={d} stroke="currentColor" strokeWidth="14" />
                  <path d={d} stroke="black" strokeOpacity=".13" strokeWidth="16" strokeDasharray="1 1.5" />
                  <path d={d} stroke="white" strokeOpacity=".14" strokeWidth="6" />
                  {half === -1 && <path d={d} stroke="black" strokeOpacity=".32" strokeWidth="17" />}
                  {half === 1 && print && (
                    <>
                      <path id={`${id}p`} d={d} />
                      <text dy="3" className="fill-white font-sans text-[8.5px] font-semibold tracking-[0.08em]" style={{ fill: readableOn(strapColor) }}>
                        <textPath href={`#${id}p`} startOffset="10">
                          {print}
                        </textPath>
                      </text>
                    </>
                  )}
                </g>
              );
            })}
            <g ref={metal} transform={`translate(0 ${length})`}>
              <rect x="-11" y="-42" width="22" height="14" rx="2.5" fill={`url(#${id}m)`} stroke="black" strokeOpacity=".28" strokeWidth=".6" />
              <path d="M-8 -38.5h16M-8 -31.5h16" stroke="black" strokeOpacity=".22" strokeWidth=".8" />
              <rect x="-3.5" y="-28" width="7" height="6" rx="1.2" fill={`url(#${id}m)`} stroke="black" strokeOpacity=".25" strokeWidth=".5" />
              <g ref={claw} fill="none">
                <path d="M0 -22c-6 0 -8.5 4 -8.5 10.5c0 8 3 13 8.5 13c5 0 7.5 -3.500 7.500 -8" stroke="black" strokeOpacity=".3" strokeWidth="4" />
                <path d="M0 -22c-6 0 -8.5 4 -8.5 10.5c0 8 3 13 8.5 13c5 0 7.5 -3.500 7.500 -8" stroke={`url(#${id}m)`} strokeWidth="3" strokeLinecap="round" />
                <path d="M0 -22c4.500 1.500 7 6 7.500 15" stroke="#9aa0ab" strokeWidth="2" strokeLinecap="round" />
              </g>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

export default LanyardBadge;

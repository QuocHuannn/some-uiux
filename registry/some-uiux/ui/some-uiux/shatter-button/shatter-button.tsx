"use client";
/** @registry name="shatter-button" type="ui" title="Shatter Button" description="A delete that breaks the row like a pane of glass. The button asks once; on the second press cracks run out from where you pressed, the row splits into shards cut along them, the shards tumble away and fade, and the gap closes. Undo plays it backwards, so the pieces fly up and find each other. Works on any row or card, with keyboard, touch and reduced motion." */

/**
 * Shatter wraps something that can be deleted; ShatterButton inside it asks, then breaks it from the press point.
 *
 * Breaking: the content is measured once and cut into Voronoi cells around seeds that cluster near the impact (small
 * pieces there, big ones at the edges). Each shard is a clipped, inert copy of the content's DOM, laid on top while
 * the real content hides. Cracks draw out from the impact for 140 ms with a shiver, then the shards tumble under
 * gravity (nearest first and fastest) and fade, while the height closes. Every animation is a WAAPI animation of the
 * same length, so restoring is the same animations played in reverse: the pieces fly back and meet, and a press in
 * either direction mid-flight turns them around from where they are. Once broken the content is inert and hidden from
 * assistive technology, and focus inside it moves to `focusAfter` (or the next focusable thing after the row).
 * Reduced motion: no shards or cracks; the row just fades out as its space shrinks, and undo fades it in again.
 */
import { createContext, use, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type MouseEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { buttonClass, type ButtonSize } from "../button";

type Pt = { x: number; y: number };
type Phase = "whole" | "breaking" | "broken" | "restoring";

interface ShatterContext {
  /** Break from a point in viewport px (the press point), or the middle of `from`. */
  smash: (at: Pt | null, from: HTMLElement) => void;
  phase: Phase;
}

const Ctx = createContext<ShatterContext | null>(null);

/* ── Geometry ── */

/** Clip a convex polygon to the half-plane of points closer to `a` than to `b`. */
function clipCloser(poly: Pt[], a: Pt, b: Pt): Pt[] {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const nx = b.x - a.x;
  const ny = b.y - a.y;
  // Inside when (p - m) · n <= 0.
  const side = (p: Pt) => (p.x - mx) * nx + (p.y - my) * ny;
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const sp = side(p);
    const sq = side(q);
    if (sp <= 0) out.push(p);
    if (sp * sq < 0) {
      const t = sp / (sp - sq);
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
  }
  return out;
}

/** Voronoi cells of `seeds` inside a w × h box. */
export function voronoiCells(seeds: Pt[], w: number, h: number): Pt[][] {
  return seeds.map((s, i) => {
    let poly: Pt[] = [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ];
    for (let j = 0; j < seeds.length && poly.length > 2; j++) if (j !== i) poly = clipCloser(poly, s, seeds[j]!);
    return poly;
  });
}

/** Seeds for `n` shards: half packed around the impact, the rest spread over the box. */
function seedsAround(impact: Pt, w: number, h: number, n: number, rand: () => number): Pt[] {
  const seeds: Pt[] = [];
  const near = Math.ceil(n / 2);
  const reach = Math.min(w, h * 3) * 0.28;
  for (let i = 0; i < n; i++) {
    if (i < near) {
      const a = rand() * Math.PI * 2;
      const r = reach * Math.sqrt(rand()) * (0.25 + 0.75 * (i / near));
      seeds.push({ x: Math.min(w - 1, Math.max(1, impact.x + Math.cos(a) * r)), y: Math.min(h - 1, Math.max(1, impact.y + Math.sin(a) * r * 0.6)) });
    } else seeds.push({ x: 1 + rand() * (w - 2), y: 1 + rand() * (h - 2) });
  }
  return seeds;
}

const centroid = (poly: Pt[]) => poly.reduce((c, p) => ({ x: c.x + p.x / poly.length, y: c.y + p.y / poly.length }), { x: 0, y: 0 });
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

/** Total length of every break animation; the parts sit inside it as keyframe offsets so they reverse together. */
const TOTAL = 1100;
const CRACK = 140;

/* ── Shatter ── */

export interface ShatterProps {
  children: ReactNode;
  /** Controlled: broken (deleted, waiting for undo) or whole. false again rebuilds the row. */
  broken?: boolean;
  defaultBroken?: boolean;
  /** Receives true once a ShatterButton in this row is confirmed. */
  onBrokenChange?: (broken: boolean) => void;
  /** Number of shards. Default 14; 10 to 24 reads well. */
  shards?: number;
  /** Shrink the row's space to nothing once it has broken, and grow it back on undo. Default true. */
  closeGap?: boolean;
  /** Where focus goes when the content breaks with focus inside it. Default: the next focusable element after the row. */
  focusAfter?: () => HTMLElement | null | undefined;
  /** Called after the pieces are gone and the space is collapsed. */
  onBroken?: () => void;
  /** The content is whole and usable again. */
  onRestored?: () => void;
  className?: string;
  style?: CSSProperties;
}

export function Shatter({ children, broken: brokenProp, defaultBroken = false, onBrokenChange, shards = 14, closeGap = true, focusAfter, onBroken, onRestored, className, style }: ShatterProps) {
  const [own, setOwn] = useState(defaultBroken);
  const broken = brokenProp ?? own;
  const [phase, setPhase] = useState<Phase>(broken ? "broken" : "whole");
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const impact = useRef<Pt | null>(null);
  const run = useRef<{ anims: Animation[]; forward: boolean } | null>(null);
  /** The finished break, kept (filling) so a restore can play it backwards. */
  const finished = useRef<Animation[]>([]);
  const latest = useRef({ onBroken, onRestored, focusAfter, shards, closeGap });
  useEffect(() => {
    latest.current = { onBroken, onRestored, focusAfter, shards, closeGap };
  });

  const smash = useCallback(
    (at: Pt | null, from: HTMLElement) => {
      const b = from.getBoundingClientRect();
      impact.current = at ?? { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      if (brokenProp === undefined) setOwn(true);
      onBrokenChange?.(true);
    },
    [brokenProp, onBrokenChange],
  );

  /** Settle a finished run in whichever direction it ended. */
  const settle = (anims: Animation[], forward: boolean) => {
    const r = root.current;
    run.current = null;
    if (forward) {
      finished.current = anims;
      if (latest.current.closeGap && r) r.hidden = true;
      setPhase("broken");
      latest.current.onBroken?.();
    } else {
      finished.current = [];
      anims.forEach((a) => a.cancel());
      layer.current?.replaceChildren();
      // Usable now, before React's next commit, so onRestored can put focus back inside.
      if (content.current) {
        content.current.inert = false;
        content.current.removeAttribute("aria-hidden");
      }
      setPhase("whole");
      latest.current.onRestored?.();
    }
  };

  const watch = (anims: Animation[], forward: boolean) => {
    const current = { anims, forward };
    run.current = current;
    Promise.all(anims.map((a) => a.finished))
      .then(() => {
        // Reversed mid-flight: the newer direction settles it.
        if (run.current === current) settle(anims, current.forward);
      })
      .catch(() => {});
  };

  const build = (from: Pt) => {
    const r = root.current;
    const c = content.current;
    const l = layer.current;
    if (!r || !c || !l) return [];
    const box = c.getBoundingClientRect();
    const w = box.width;
    const h = box.height;
    const height = r.offsetHeight;
    const anims: Animation[] = [];
    const reduced = reducedMotion();
    const close = latest.current.closeGap;
    // The gap closes on a curve that eases out like a damped spring, after the shards have left the row.
    if (close) anims.push(r.animate([{ height: `${height}px` }, { height: `${height}px`, offset: reduced ? 0 : 0.24, easing: "cubic-bezier(.33,0,.2,1)" }, { height: "0px" }], { duration: reduced ? 320 : TOTAL, fill: "forwards" }));
    if (reduced) {
      anims.push(c.animate({ opacity: [1, 0] }, { duration: 220, fill: "forwards" }));
      return anims;
    }
    const impactLocal = { x: Math.min(w, Math.max(0, from.x - box.left)), y: Math.min(h, Math.max(0, from.y - box.top)) };
    const cells = voronoiCells(seedsAround(impactLocal, w, h, Math.max(4, Math.min(40, latest.current.shards)), Math.random), w, h).filter((p) => p.length > 2);
    const reach = Math.hypot(Math.max(impactLocal.x, w - impactLocal.x), Math.max(impactLocal.y, h - impactLocal.y)) || 1;
    // The shards sit where the content is, inside the root.
    const rb = r.getBoundingClientRect();
    Object.assign(l.style, { left: `${box.left - rb.left}px`, top: `${box.top - rb.top}px`, width: `${w}px`, height: `${h}px` });
    const tpl = c.cloneNode(true) as HTMLElement;
    tpl.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    tpl.removeAttribute("aria-hidden");
    for (const poly of cells) {
      const ct = centroid(poly);
      const shard = document.createElement("div");
      shard.className = "absolute inset-0";
      shard.style.clipPath = `polygon(${poly.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(",")})`;
      shard.style.transformOrigin = `${ct.x.toFixed(1)}px ${ct.y.toFixed(1)}px`;
      shard.append(tpl.cloneNode(true));
      l.append(shard);
      // Nearest the impact: first and fastest; everything flies away from it, a little up, then falls.
      const dx = ct.x - impactLocal.x;
      const dy = ct.y - impactLocal.y;
      const d = Math.hypot(dx, dy) || 1;
      const near = 1 - Math.min(1, d / reach);
      const speed = 160 + 260 * near;
      const vx = (dx / d) * speed * 0.8 + (Math.random() - 0.5) * 60;
      const vy = (dy / d) * speed * 0.35 - 120 - 120 * near;
      const g = 2100;
      const spin = { x: (Math.random() - 0.5) * 300, y: (Math.random() - 0.5) * 300, z: (Math.random() - 0.5) * 90 };
      const start = (CRACK + (1 - near) * 120) / TOTAL;
      const frames: Keyframe[] = [{ offset: 0, transform: "none", opacity: 1 }, { offset: start, transform: "none", opacity: 1 }];
      const steps = 10;
      for (let k = 1; k <= steps; k++) {
        const f = k / steps;
        const t = (f * (TOTAL * (1 - start))) / 1000;
        frames.push({
          offset: start + (1 - start) * f,
          transform: `perspective(700px) translate(${(vx * t).toFixed(1)}px, ${(vy * t + 0.5 * g * t * t).toFixed(1)}px) rotateX(${(spin.x * f).toFixed(1)}deg) rotateY(${(spin.y * f).toFixed(1)}deg) rotateZ(${(spin.z * f).toFixed(1)}deg)`,
          opacity: f < 0.45 ? 1 : Math.max(0, 1 - (f - 0.45) / 0.5),
        });
      }
      anims.push(shard.animate(frames, { duration: TOTAL, fill: "forwards" }));
    }
    // Cracks: every cell edge, drawn outward from the impact during the first 140 ms, then gone with the shards.
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "absolute inset-0 overflow-visible text-foreground/45");
    svg.setAttribute("width", String(w));
    svg.setAttribute("height", String(h));
    const seen = new Set<string>();
    for (const poly of cells) {
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i]!;
        const q = poly[(i + 1) % poly.length]!;
        const onEdge = (a: Pt) => a.x < 0.5 || a.y < 0.5 || a.x > w - 0.5 || a.y > h - 0.5;
        if (onEdge(p) && onEdge(q) && (Math.abs(p.x - q.x) < 0.5 || Math.abs(p.y - q.y) < 0.5)) continue;
        const key = [p, q].map((a) => `${a.x.toFixed(0)},${a.y.toFixed(0)}`).sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        // Draw from the end nearer the impact.
        const [a, b] = Math.hypot(p.x - impactLocal.x, p.y - impactLocal.y) <= Math.hypot(q.x - impactLocal.x, q.y - impactLocal.y) ? [p, q] : [q, p];
        const line = document.createElementNS(svgNS, "path");
        line.setAttribute("d", `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
        line.setAttribute("pathLength", "1");
        line.setAttribute("fill", "none");
        line.setAttribute("stroke", "currentColor");
        line.setAttribute("stroke-width", "1");
        line.setAttribute("stroke-dasharray", "1");
        svg.append(line);
        const lead = Math.min(1, Math.hypot(a.x - impactLocal.x, a.y - impactLocal.y) / reach);
        const s0 = (lead * CRACK * 0.6) / TOTAL;
        const s1 = (CRACK + 10) / TOTAL;
        anims.push(
          line.animate(
            [
              { offset: 0, strokeDashoffset: 1, opacity: 1 },
              { offset: s0, strokeDashoffset: 1, opacity: 1 },
              { offset: s1, strokeDashoffset: 0, opacity: 1 },
              { offset: Math.min(1, s1 + 0.12), strokeDashoffset: 0, opacity: 0 },
              { offset: 1, strokeDashoffset: 0, opacity: 0 },
            ],
            { duration: TOTAL, fill: "forwards" },
          ),
        );
      }
    }
    l.append(svg);
    // The real content shivers under the cracks, then hides behind its shards.
    anims.push(
      c.animate(
        [
          { offset: 0, transform: "none", opacity: 1 },
          { offset: 0.03, transform: "translateX(-1px)", opacity: 1 },
          { offset: 0.06, transform: "translateX(1px)", opacity: 1 },
          { offset: 0.09, transform: "translateX(-0.5px)", opacity: 1 },
          { offset: CRACK / TOTAL, transform: "none", opacity: 1 },
          { offset: CRACK / TOTAL + 0.001, transform: "none", opacity: 0 },
          { offset: 1, transform: "none", opacity: 0 },
        ],
        { duration: TOTAL, fill: "forwards" },
      ),
    );
    // Shards are invisible until the cracks are done, so only the shivering original shows during them.
    for (const shard of Array.from(l.children)) {
      if (shard.tagName === "svg") continue;
      anims.push((shard as HTMLElement).animate([{ offset: 0, visibility: "hidden" }, { offset: CRACK / TOTAL, visibility: "hidden" }, { offset: CRACK / TOTAL + 0.001, visibility: "visible" }, { offset: 1, visibility: "visible" }], { duration: TOTAL, fill: "forwards" }));
    }
    return anims;
  };

  // Follow `broken`: break from the stored impact, restore by reversing, turn around mid-flight.
  // The state the DOM shows; comparing against it keeps a Strict Mode re-run from breaking or restoring again.
  const shown = useRef<boolean | null>(null);
  useLayoutEffect(() => {
    if (shown.current === null) {
      shown.current = broken;
      if (broken && root.current && latest.current.closeGap) root.current.hidden = true;
      return;
    }
    if (shown.current === broken) return;
    shown.current = broken;
    const r = root.current;
    const c = content.current;
    if (!r || !c) return;
    const live = run.current;
    if (live && live.forward !== broken) {
      // Turn around from where everything is.
      live.anims.forEach((a) => a.reverse());
      watch(live.anims, broken);
      // The phase mirrors the animations this effect just turned around.
      setPhase(broken ? "breaking" : "restoring");
      return;
    }
    if (broken) {
      const hadFocus = c.contains(document.activeElement);
      const b = c.getBoundingClientRect();
      const at = impact.current ?? { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      impact.current = null;
      const anims = build(at);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhase("breaking");
      watch(anims, true);
      if (hadFocus) {
        const target = latest.current.focusAfter?.() ?? nextFocusable(r);
        target?.focus({ preventScroll: true });
      }
    } else {
      // Restore: the finished break animations, played back.
      r.hidden = false;
      const anims = finished.current;
      if (!anims.length) {
        settle([], false);
        return;
      }
      anims.forEach((a) => a.reverse());
      setPhase("restoring");
      watch(anims, false);
    }
    // build/watch/settle read refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [broken]);

  useEffect(() => {
    const live = run;
    return () => live.current?.anims.forEach((a) => a.cancel());
  }, []);

  const gone = phase === "broken" || phase === "breaking" || (phase === "restoring" && broken);
  return (
    <Ctx value={{ smash, phase }}>
      <div ref={root} data-slot="shatter" data-phase={phase} className={cn("relative", className)} style={style}>
        <div ref={content} inert={gone || phase === "restoring" || undefined} aria-hidden={gone || undefined}>
          {children}
        </div>
        <div ref={layer} aria-hidden="true" className="pointer-events-none absolute z-10" />
      </div>
    </Ctx>
  );
}

/** The first focusable element after `el` in document order, or before it, outside it. */
function nextFocusable(el: HTMLElement): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((e) => !el.contains(e) && !e.closest("[inert]") && e.offsetParent !== null);
  const after = all.find((e) => el.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
  return after ?? all.filter((e) => el.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING).pop() ?? null;
}

/* ── ShatterButton ── */

export interface ShatterButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  /** Resting label. Default "Delete". */
  children?: ReactNode;
  /** Label while it waits for the second press. Default "Delete now". */
  confirmText?: ReactNode;
  /** What the second press announces it needs. Default "Press again to delete." */
  confirmHint?: string;
  /** Ask for a second press first. Default true. */
  askFirst?: boolean;
  /** How long it waits for the second press, ms. Default 4000. */
  armedFor?: number;
  /** Runs on the confirming press, right before the row shatters. */
  onConfirm?: () => void;
  size?: ButtonSize;
  ref?: Ref<HTMLButtonElement>;
}

export function ShatterButton({ children = "Delete", confirmText = "Delete now", confirmHint = "Press again to delete.", askFirst = true, armedFor = 4000, onConfirm, size = "sm", className, disabled, onKeyDown, onBlur, ref, ...rest }: ShatterButtonProps) {
  const ctx = use(Ctx);
  const [armed, setArmed] = useState(false);
  const hintId = useId();
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), armedFor);
    return () => window.clearTimeout(t);
  }, [armed, armedFor]);
  const busy = ctx ? ctx.phase !== "whole" : false;

  const press = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled || busy) return;
    if (askFirst && !armed) {
      setArmed(true);
      return;
    }
    setArmed(false);
    onConfirm?.();
    // A pointer press breaks from the pointer; a key press (detail 0) from the button's middle.
    ctx?.smash(e.detail > 0 ? { x: e.clientX, y: e.clientY } : null, e.currentTarget);
  };

  return (
    <>
      <button
        ref={ref}
        type="button"
        {...rest}
        disabled={disabled}
        aria-describedby={armed ? hintId : rest["aria-describedby"]}
        data-armed={armed || undefined}
        onClick={press}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.key === "Escape" && armed) {
            e.stopPropagation();
            setArmed(false);
          }
        }}
        onBlur={(e) => {
          onBlur?.(e);
          setArmed(false);
        }}
        className={buttonClass(armed ? "destructive" : "secondary", size, false, cn("relative", className))}
      >
        {/* The two labels are stacked in one grid cell, so the button does not resize. */}
        <span className="grid">
          <span aria-hidden={armed || undefined} className={cn("col-start-1 row-start-1 transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", armed ? "opacity-0" : "opacity-100")}>
            {children}
          </span>
          <span aria-hidden={!armed} className={cn("col-start-1 row-start-1 transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", armed ? "opacity-100" : "opacity-0")}>
            {confirmText}
          </span>
        </span>
      </button>
      <span id={hintId} role="status" className="sr-only">
        {armed ? confirmHint : ""}
      </span>
    </>
  );
}

export default Shatter;

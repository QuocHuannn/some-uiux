"use client";

/**
 * GradientMesh: an editor for soft mesh gradients. A base colour plus a few colour points, each an elliptical glow with
 * a smoothstep falloff. Drag a point (or nudge it with the arrow keys), double-click empty space for another, change its
 * reach with + and −, recolour it or the base from the swatches, add grain, and let the points drift on a loop that
 * returns to its start without a seam. The canvas is painted with the very CSS you copy, so the export always matches;
 * Save PNG draws the same model at 2400px wide.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Button } from "@/components/ui/some-uiux/button";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";

export interface MeshPoint {
  id?: string;
  /** Hex colour, e.g. "#5b6cff". */
  color: string;
  /** Fractions of the canvas from the top left, 0 to 1. */
  x: number;
  y: number;
  /** Reach as a share of the canvas, 0.15 to 1.2. Default 0.6. */
  spread?: number;
}

export interface MeshSwatch {
  name: string;
  color: string;
}

export interface GradientMeshValue {
  base: string;
  grain: number;
  drift: boolean;
  points: Required<MeshPoint>[];
}

export interface GradientMeshProps {
  /** Starting points, painted first to last (later ones on top). The editor owns them after mount. */
  points?: readonly MeshPoint[];
  /** Starting base colour (hex). */
  base?: string;
  /** Colours offered for points and the base. A custom colour is always available. */
  palette?: readonly MeshSwatch[];
  /** Starting grain, 0 to 1. Default 0.25. */
  grain?: number;
  /** Starting drift. Default false. */
  drift?: boolean;
  /** Seconds for one drift loop. Default 18. */
  loopSeconds?: number;
  /** Most points, 2 to 8. Default 7. */
  maxPoints?: number;
  /** Names the editor. Default "Gradient mesh". */
  label?: string;
  /** Whenever the design settles: on drop, each key step, colour, grain, drift, shuffle and point count changes. */
  onChange?: (value: GradientMeshValue) => void;
  /** After Copy CSS (the text) or Save PNG (the image). */
  onExport?: (kind: "css" | "png", output: string | Blob) => void;
  className?: string;
}

export const MESH_PALETTE: MeshSwatch[] = [
  { name: "Pine", color: "#17352b" },
  { name: "Moss", color: "#4f7a3a" },
  { name: "Lime", color: "#c4e05a" },
  { name: "Mint", color: "#9fe3c8" },
  { name: "Sky", color: "#7fb7e8" },
  { name: "Clay", color: "#c8734f" },
  { name: "Plum", color: "#6b3a5e" },
  { name: "Sand", color: "#ede3cc" },
];

const DEFAULT_POINTS: MeshPoint[] = [
  { color: "#4f7a3a", x: 0.12, y: 0.85, spread: 0.75 },
  { color: "#7fb7e8", x: 0.82, y: 0.22, spread: 0.7 },
  { color: "#c4e05a", x: 0.3, y: 0.18, spread: 0.55 },
  { color: "#c8734f", x: 0.68, y: 0.72, spread: 0.5 },
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const hex = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : "#888888");
const rgba = (c: string, a: number) => {
  const h = hex(c);
  return `rgba(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)}, ${a.toFixed(3)})`;
};
/** Stops of a smoothstep falloff (1 at the centre, 0 at the edge). */
const FALLOFF = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ t, a: 1 - t * t * (3 - 2 * t) }));

/** An SVG noise tile for grain, as a data URL. */
function grainUrl(amount: number) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 ${(amount * 0.9).toFixed(2)} 0'/></filter><rect width='180' height='180' filter='url(%23n)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${svg.replace(/</g, "%3C").replace(/>/g, "%3E").replace(/"/g, "'")}")`;
}

/** The mesh as CSS background properties: grain on top (overlay), then points last to first, over the base. */
function meshCss(base: string, points: readonly { color: string; x: number; y: number; spread: number }[], grain: number) {
  const layers = [...points].reverse().map((p) => {
    const stops = FALLOFF.map((s) => `${rgba(p.color, s.a)} ${(s.t * 100).toFixed(0)}%`).join(", ");
    return `radial-gradient(ellipse ${(p.spread * 100).toFixed(1)}% ${(p.spread * 100).toFixed(1)}% at ${(p.x * 100).toFixed(2)}% ${(p.y * 100).toFixed(2)}%, ${stops})`;
  });
  const g = grain > 0.001;
  return {
    backgroundColor: hex(base),
    backgroundImage: [...(g ? [grainUrl(grain)] : []), ...layers].join(", "),
    backgroundBlendMode: [...(g ? ["overlay"] : []), ...layers.map(() => "normal")].join(", "),
  };
}

let seq = 0;
const newId = () => `p${++seq}`;

export function GradientMesh({
  points: initialPoints = DEFAULT_POINTS,
  base: initialBase = "#ede3cc",
  palette = MESH_PALETTE,
  grain: initialGrain = 0.25,
  drift: initialDrift = false,
  loopSeconds = 18,
  maxPoints = 7,
  label = "Gradient mesh",
  onChange,
  onExport,
  className,
}: GradientMeshProps) {
  const max = clamp(Math.round(maxPoints), 2, 8);
  const [points, setPoints] = useState<Required<MeshPoint>[]>(() =>
    initialPoints.slice(0, max).map((p, i) => ({ id: p.id ?? `start-${i}`, color: hex(p.color), x: clamp(p.x, 0, 1), y: clamp(p.y, 0, 1), spread: clamp(p.spread ?? 0.6, 0.15, 1.2) })),
  );
  const [base, setBase] = useState(hex(initialBase));
  const [grain, setGrain] = useState(clamp(initialGrain, 0, 1));
  const [driftOn, setDriftOn] = useState(initialDrift);
  const [selected, setSelected] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "done" | "failed">("idle");
  const [saveState, setSaveState] = useState<"idle" | "done" | "failed">("idle");
  const reduced = useReducedMotion();
  const uid = useId();
  const keysId = `${uid}-keys`;
  const canvasRef = useRef<HTMLDivElement>(null);
  const handleRefs = useRef(new Map<string, HTMLButtonElement>());
  const inView = useInView(canvasRef);
  const visible = usePageVisible();
  const drifting = driftOn && !reduced;

  const nameOf = useCallback((c: string) => palette.find((s) => hex(s.color) === hex(c))?.name ?? c.toUpperCase(), [palette]);
  const sel = points.find((p) => p.id === selected) ?? null;
  const selIndex = sel ? points.indexOf(sel) : -1;

  // Report saved changes (not every drag frame: points change on drop and keys only).
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onChangeRef.current?.({ base, grain, drift: driftOn, points });
  }, [base, grain, driftOn, points]);

  /* ── Drift: every point traces its own closed curve (whole-number sine frequencies), so the loop has no seam ── */

  const pointsRef = useRef(points);
  const baseRef = useRef(base);
  const grainRef = useRef(grain);
  const dragId = useRef<string | null>(null);
  useLayoutEffect(() => {
    pointsRef.current = points;
    baseRef.current = base;
    grainRef.current = grain;
  });
  const paint = useCallback((t: number | null) => {
    const el = canvasRef.current;
    if (!el) return;
    const ps = pointsRef.current.map((p, i) => {
      if (t === null || p.id === dragId.current) return p;
      const a = t * Math.PI * 2;
      const fx = (i % 3) + 1;
      const fy = ((i + 1) % 2) + 1;
      return { ...p, x: p.x + Math.sin(a * fx + i * 1.7) * 0.05, y: p.y + Math.cos(a * fy + i * 0.9) * 0.05, spread: p.spread * (1 + Math.sin(a * 2 + i) * 0.04) };
    });
    const css = meshCss(baseRef.current, ps, grainRef.current);
    el.style.backgroundColor = css.backgroundColor;
    el.style.backgroundImage = css.backgroundImage;
    el.style.backgroundBlendMode = css.backgroundBlendMode;
  }, []);

  const phase = useRef(0);
  useEffect(() => {
    if (!drifting || !inView || !visible) {
      paint(drifting ? phase.current : null);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      phase.current = (phase.current + dt / (loopSeconds * 1000)) % 1;
      paint(phase.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [drifting, inView, visible, loopSeconds, paint, points, base, grain]);

  /* ── Editing ── */

  const update = (id: string, patch: Partial<MeshPoint>) => setPoints((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const describe = (p: Required<MeshPoint>, i: number) => `Point ${i + 1}, ${nameOf(p.color)}, ${Math.round(p.x * 100)}% across, ${Math.round(p.y * 100)}% down, reach ${Math.round(p.spread * 100)}%`;

  const addAt = (x: number, y: number) => {
    if (points.length >= max) {
      setSaid(`At most ${max} points`);
      return;
    }
    const swatch = palette[points.length % palette.length]?.color ?? "#3d5cf0";
    const p = { id: newId(), color: hex(swatch), x: clamp(x, 0, 1), y: clamp(y, 0, 1), spread: 0.5 };
    setPoints((ps) => [...ps, p]);
    setSelected(p.id);
    setSaid(`Added point ${points.length + 1}, ${nameOf(p.color)}`);
    requestAnimationFrame(() => handleRefs.current.get(p.id)?.focus({ preventScroll: true }));
  };

  /** A new point from the button: a free-ish spot that walks around the centre, so repeated presses do not stack. */
  const addNear = () => {
    const a = points.length * 2.4;
    addAt(0.5 + Math.cos(a) * 0.22, 0.5 + Math.sin(a) * 0.22);
  };

  const removePoint = (id: string) => {
    const i = points.findIndex((p) => p.id === id);
    if (i < 0) return;
    if (points.length <= 2) {
      setSaid("A mesh keeps at least two points");
      return;
    }
    const next = points.filter((p) => p.id !== id);
    setPoints(next);
    const neighbour = next[Math.min(i, next.length - 1)];
    setSelected(neighbour?.id ?? null);
    setSaid(`Removed point ${i + 1}`);
    // The removed handle had focus: hand it to the neighbour that takes its place.
    // The neighbour's handle already exists, so focus can move before the removed one unmounts.
    (neighbour ? handleRefs.current.get(neighbour.id) : canvasRef.current)?.focus({ preventScroll: true });
  };

  const recolour = (c: string) => {
    const h = hex(c);
    if (sel) {
      update(sel.id, { color: h });
      setSaid(`Point ${selIndex + 1} is ${nameOf(h)}`);
    } else {
      setBase(h);
      setSaid(`Base is ${nameOf(h)}`);
    }
  };

  const onHandleKey = (e: KeyboardEvent<HTMLButtonElement>, p: Required<MeshPoint>, i: number) => {
    const step = e.shiftKey ? 0.1 : e.altKey ? 0.0025 : 0.01;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      const x = clamp(p.x + m[0], 0, 1);
      const y = clamp(p.y + m[1], 0, 1);
      update(p.id, { x, y });
      setSaid(`Point ${i + 1}: ${Math.round(x * 100)}% across, ${Math.round(y * 100)}% down`);
      return;
    }
    if (e.key === "+" || e.key === "=" || e.key === "]" || e.key === "-" || e.key === "[") {
      e.preventDefault();
      const s = clamp(p.spread + (e.key === "+" || e.key === "=" || e.key === "]" ? 0.05 : -0.05), 0.15, 1.2);
      update(p.id, { spread: s });
      setSaid(`Point ${i + 1} reach ${Math.round(s * 100)}%`);
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      removePoint(p.id);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setSelected(null);
      setSaid("Base selected");
    }
  };

  // Drag a handle: it follows the pointer; the drop is one saved change.
  const drag = useRef<{ id: string; pid: number; rect: DOMRect; x: number; y: number } | null>(null);
  const onHandleDown = (e: ReactPointerEvent<HTMLButtonElement>, p: Required<MeshPoint>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelected(p.id);
    drag.current = { id: p.id, pid: e.pointerId, rect, x: p.x, y: p.y };
    dragId.current = p.id;
  };
  const onHandleMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pid !== e.pointerId) return;
    d.x = clamp((e.clientX - d.rect.left) / d.rect.width, 0, 1);
    d.y = clamp((e.clientY - d.rect.top) / d.rect.height, 0, 1);
    e.currentTarget.style.left = `${d.x * 100}%`;
    e.currentTarget.style.top = `${d.y * 100}%`;
    pointsRef.current = pointsRef.current.map((p) => (p.id === d.id ? { ...p, x: d.x, y: d.y } : p));
    if (!drifting || !inView) paint(null);
  };
  const onHandleUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pid !== e.pointerId) return;
    drag.current = null;
    dragId.current = null;
    const i = points.findIndex((p) => p.id === d.id);
    update(d.id, { x: d.x, y: d.y });
    setSaid(`Point ${i + 1} moved to ${Math.round(d.x * 100)}% across, ${Math.round(d.y * 100)}% down`);
  };

  /* ── Randomise and export ── */

  const randomise = () => {
    // Randomness only on a press (never during render).
    const pick = () => palette[Math.floor(Math.random() * palette.length)]?.color ?? "#3d5cf0";
    const count = 3 + Math.floor(Math.random() * (Math.min(max, 6) - 2));
    const next = Array.from({ length: count }, () => ({ id: newId(), color: hex(pick()), x: 0.08 + Math.random() * 0.84, y: 0.08 + Math.random() * 0.84, spread: 0.35 + Math.random() * 0.5 }));
    const nextBase = hex(pick());
    setPoints(next);
    setBase(nextBase);
    setGrain(Math.round(Math.random() * 6) / 10);
    setSelected(null);
    setSaid(`New mesh: ${count} points on ${nameOf(nextBase)}`);
  };

  const cssText = () => {
    const c = meshCss(base, points, grain);
    return `.mesh {\n  background-color: ${c.backgroundColor};\n  background-image: ${c.backgroundImage.split("), ").join("),\n    ")};\n  background-blend-mode: ${c.backgroundBlendMode};\n}`;
  };

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const flash = (set: (s: "idle" | "done" | "failed") => void, s: "done" | "failed") => {
    set(s);
    timers.current.push(window.setTimeout(() => set("idle"), 1800));
  };

  const copyCss = async () => {
    const text = cssText();
    try {
      await writeClipboard(text);
      flash(setCopyState, "done");
      setSaid("CSS copied");
      onExport?.("css", text);
    } catch {
      flash(setCopyState, "failed");
      setSaid("Could not copy the CSS");
    }
  };

  const savePng = () => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const W = 2400;
    const H = Math.round(W * ((rect?.height || 9) / (rect?.width || 16)));
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext("2d");
    if (!ctx) return flash(setSaveState, "failed");
    ctx.fillStyle = hex(base);
    ctx.fillRect(0, 0, W, H);
    for (const p of points) {
      ctx.save();
      ctx.translate(p.x * W, p.y * H);
      ctx.scale(p.spread * W, p.spread * H);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const s of FALLOFF) g.addColorStop(s.t, rgba(p.color, s.a));
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    if (grain > 0.001) {
      const img = ctx.getImageData(0, 0, W, H);
      const d = img.data;
      let s = 1234567;
      for (let k = 0; k < d.length; k += 4) {
        s = (s * 1103515245 + 12345) & 0x7fffffff;
        const n = ((s / 0x7fffffff) - 0.5) * grain * 46;
        d[k] = clamp((d[k] ?? 0) + n, 0, 255);
        d[k + 1] = clamp((d[k + 1] ?? 0) + n, 0, 255);
        d[k + 2] = clamp((d[k + 2] ?? 0) + n, 0, 255);
      }
      ctx.putImageData(img, 0, 0);
    }
    cv.toBlob((blob) => {
      if (!blob) {
        flash(setSaveState, "failed");
        setSaid("Could not save the PNG");
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "gradient-mesh.png";
      a.click();
      // Not in `timers`: the URL is released even if the editor unmounts before the download has read it.
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      flash(setSaveState, "done");
      setSaid("PNG saved");
      onExport?.("png", blob);
    }, "image/png");
  };

  const still = meshCss(base, points, grain);
  const target = sel ? `point ${selIndex + 1}` : "the base";
  const current = sel ? sel.color : base;
  const inPalette = palette.some((s) => hex(s.color) === hex(current));

  return (
    <div data-slot="gradient-mesh" role="group" aria-label={label} className={cn("@container w-full", className)}>
      <div className="relative">
      <div
        ref={canvasRef}
        tabIndex={-1}
        role="img"
        aria-label={`Mesh on ${nameOf(base)} with ${points.map((p) => nameOf(p.color)).join(", ")}; grain ${Math.round(grain * 100)}%`}
        onDoubleClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          if ((e.target as Element).closest("button")) return;
          addAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSelected(null);
        }}
        style={still as CSSProperties}
        className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border outline-none @min-[640px]:aspect-video"
      />
      {/* Handles sit over the canvas but outside the img role, so they stay real buttons. */}
      <div className="pointer-events-none absolute inset-px">
        {points.map((p, i) => {
          const on = p.id === selected;
          return (
            <button
              key={p.id}
              ref={(el) => {
                if (el) handleRefs.current.set(p.id, el);
                else handleRefs.current.delete(p.id);
              }}
              type="button"
              aria-roledescription="draggable point"
              aria-label={describe(p, i)}
              aria-pressed={on}
              aria-describedby={keysId}
              onClick={() => setSelected(p.id)}
              onKeyDown={(e) => onHandleKey(e, p, i)}
              onPointerDown={(e) => onHandleDown(e, p)}
              onPointerMove={onHandleMove}
              onPointerUp={onHandleUp}
              onPointerCancel={onHandleUp}
              style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
              className={cn("pointer-events-auto absolute -mt-[22px] -ml-[22px] flex size-11 touch-none items-center justify-center rounded-full", focusRing)}
            >
              <span
                className={cn("size-5 rounded-full border-2 border-white shadow-[0_1px_6px_rgb(0_0_0/0.35)] transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", on && "scale-125 ring-2 ring-foreground ring-offset-2 ring-offset-white")}
                style={{ background: p.color }}
              />
            </button>
          );
        })}
      </div>
      </div>
      <p id={keysId} className="sr-only">
        Arrow keys move the point (Shift for bigger steps, Alt for finer), plus and minus change its reach, Delete removes it, Escape selects the base.
      </p>

      <div className="mt-3 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 @min-[640px]:flex-row @min-[640px]:items-start @min-[640px]:justify-between">
        <div className="min-w-0">
          <p id={`${uid}-target`} className="text-sm text-muted-foreground">
            Colour for <span className="font-medium text-foreground">{target}</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <div
              role="radiogroup"
              aria-labelledby={`${uid}-target`}
              className="flex flex-wrap gap-1.5"
              onKeyDown={(e) => {
                const at = palette.findIndex((s) => hex(s.color) === hex(current));
                const n = palette.length;
                const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (at + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (at - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
                const s = to !== null ? palette[to] : undefined;
                if (!s || to === null) return;
                e.preventDefault();
                recolour(s.color);
                (e.currentTarget.children[to] as HTMLElement | undefined)?.focus();
              }}
            >
              {palette.map((s, i) => {
                const on = hex(s.color) === hex(current);
                return (
                  <button
                    key={s.name}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={s.name}
                    tabIndex={on || (!inPalette && i === 0) ? 0 : -1}
                    onClick={() => recolour(s.color)}
                    className={cn("size-7 rounded-full border border-black/10 transition-transform duration-(--su-dur-fast) active:scale-95 motion-reduce:transition-none dark:border-white/15", on && "ring-2 ring-foreground ring-offset-2 ring-offset-card", focusRing)}
                    style={{ background: s.color }}
                  />
                );
              })}
            </div>
            <label className={cn("relative inline-flex size-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-border text-muted-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring", !inPalette && "ring-2 ring-foreground ring-offset-2 ring-offset-card")} style={!inPalette ? { background: current } : undefined}>
              <span aria-hidden className={cn("text-base leading-none", !inPalette && "sr-only")}>+</span>
              <input type="color" aria-label={`Custom colour for ${target}`} value={hex(current)} onChange={(e) => recolour(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
            </label>
            {sel && (
              <Button variant="secondary" size="sm" className="ml-1" onClick={() => removePoint(sel.id)} disabled={points.length <= 2} aria-label={`Remove point ${selIndex + 1}`}>
                Remove
              </Button>
            )}
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {/* The keyboard way to add a point (double-click is pointer only). Stays enabled at the cap and says why. */}
            <button type="button" onClick={addNear} className={cn("rounded-sm font-medium text-foreground underline-offset-2 hover:underline", focusRing)}>
              New point
            </button>
            <span aria-hidden>·</span>
            <span>or double-click empty space · {points.length} of {max}</span>
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-3 @min-[640px]:w-64">
          <Slider label="Grain" value={Math.round(grain * 100)} onValueChange={(v) => setGrain(v / 100)} min={0} max={100} step={5} formatValue={(v) => `${v}%`} size="sm" />
          <Switch checked={drifting} onCheckedChange={setDriftOn} disabled={reduced} label={reduced ? "Drift (off with reduced motion)" : "Drift"} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={randomise}>
              Shuffle
            </Button>
            <Button variant="secondary" size="sm" onClick={copyCss}>
              {copyState === "done" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy CSS"}
            </Button>
            <Button variant="secondary" size="sm" onClick={savePng}>
              {saveState === "done" ? "Saved" : saveState === "failed" ? "Save failed" : "Save PNG"}
            </Button>
          </div>
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}

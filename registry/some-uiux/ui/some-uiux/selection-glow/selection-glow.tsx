"use client";
/** @registry name="selection-glow" type="ui" title="Selection Glow" description="Text that answers when it is selected: the lines under the selection catch fire, freeze over or catch the light, each as it is reached. It wraps your content and follows the browser's own selection, by mouse, touch or keyboard, over any number of lines and in both reading directions. The selected words stay readable, and with nothing selected it does nothing, unless you name a passage to light." */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { cssColor, ShaderCanvas, type ShaderCanvasHandle, type ShaderFrame } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { MAX_LINES, readElement, readSelection, trackLines, type TrackedLine } from "./selection-lines";
import { EFFECT_ID, SELECTION_FRAGMENT, SETTLE } from "./selection-shader";

export type SelectionGlowEffect = "ember" | "frost" | "glint";

export interface SelectionGlowProps {
  /** `ember`: flames and sparks that burn down to a glow. `frost`: ice needles growing from the edges. `glint`: a light running along each line. Default "ember". */
  effect?: SelectionGlowEffect;
  /** The effect's colour: a theme token, a CSS variable or any CSS colour. Each effect has its own default. */
  color?: string;
  /** Strength of the glow, 0 to 1. The plain selection colour stays at any strength. Default 1. */
  intensity?: number;
  /** An element in your text to light while nothing is selected, such as the line a shared link points to. */
  passage?: RefObject<HTMLElement | null>;
  /** Leaves the browser's own selection alone. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Your text. Boxes in it with a solid background of their own hide the glow. */
  children?: ReactNode;
}

const COLOR: Record<SelectionGlowEffect, string> = {
  ember: "oklch(0.7 0.19 47)",
  frost: "oklch(0.74 0.11 226)",
  glint: "var(--su-brand, var(--chart-1))",
};

/** Room around the lines for the effect, in CSS px. */
const PAD = { x: 26, top: 50, bottom: 24 };
/** An age (s) at which every effect has settled. */
const LONG_AGO = 60;
/** The canvas goes away this long after the last selection, so picking words one after another reuses it. */
const KEEP_MS = 5000;

interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * SelectionGlow: `selectionchange` is the only input, so every way of selecting text works. The selected lines are
 * measured once per change and handed to a canvas just big enough to hold them, behind the text. Each effect settles
 * within a few seconds and then holds still; clearing the selection fades it, and the canvas is freed soon after.
 */
export function SelectionGlow({ effect = "ember", color, intensity = 1, passage, disabled = false, className, style, children }: SelectionGlowProps) {
  const root = useRef<HTMLDivElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const reduced = useReducedMotion();
  const [area, setArea] = useState<Area | null>(null);
  const [lit, setLit] = useState(false);
  const [moving, setMoving] = useState(false);
  const lines = useRef<TrackedLine[]>([]);
  const fill = useRef(0);
  const origin = useRef({ x: 0, y: 0 });
  const reread = useRef(() => {});
  const tint = cssColor(color ?? COLOR[effect]);
  const power = Number.isFinite(intensity) ? Math.min(1, Math.max(0, intensity)) : 1;
  const off = disabled || power === 0;

  useEffect(() => {
    const el = root.current;
    if (!el || off) return;
    let raf = 0;
    let settle = 0;
    let drop = 0;
    let had = false;
    let key = "";
    let shown: Element | null = null;
    const read = () => {
      raf = 0;
      const box = el.getBoundingClientRect();
      const k = el.offsetWidth ? box.width / el.offsetWidth : 1;
      let raw = readSelection(el);
      const own = !raw.length && !!passage?.current && el.contains(passage.current);
      if (own && passage?.current) raw = readElement(el, passage.current);
      const found = raw.map((l) => ({ x: (l.x - box.left) / k, y: (l.y - box.top) / k, w: l.w / k, h: l.h / k }));
      if (!found.length) {
        key = "";
        if (!had) return;
        had = false;
        setLit(false);
        // It keeps moving while it fades, then rests, then goes.
        window.clearTimeout(settle);
        settle = window.setTimeout(() => {
          lines.current = [];
          setMoving(false);
        }, 260);
        window.clearTimeout(drop);
        drop = window.setTimeout(() => setArea(null), KEEP_MS);
        return;
      }
      const next = String(own) + found.map((l) => `${l.x.toFixed(1)} ${l.y.toFixed(1)} ${l.w.toFixed(1)} ${l.h.toFixed(1)}`).join();
      if (next === key) return;
      key = next;
      if (!had || fill.current !== Number(own)) lines.current = [];
      had = true;
      fill.current = Number(own);
      // Reduced motion shows the settled glow at once; so does a passage that has already had its moment.
      const still = reduced || (own && shown === passage?.current);
      if (own) shown = passage?.current ?? null;
      window.clearTimeout(drop);
      lines.current = trackLines(lines.current, found, (shader.current?.getFrame() ?? 0) / 1000 - (still ? LONG_AGO : 0));
      // Never wider than the page, so the glow at a screen edge does not make it scroll sideways.
      const page = document.documentElement.clientWidth;
      const left = Math.max(Math.min(...found.map((l) => l.x)) - PAD.x, -box.left / k);
      const right = Math.min(Math.max(...found.map((l) => l.x + l.w)) + PAD.x, (page - box.left) / k);
      const top = Math.min(...found.map((l) => l.y)) - PAD.top;
      const bottom = Math.max(...found.map((l) => l.y + l.h)) + PAD.bottom;
      // Whole steps, so a selection that grows letter by letter does not resize the canvas every time.
      const x = Math.max(Math.floor(left / 64) * 64, Math.ceil(-box.left / k));
      const y = Math.floor(top / 32) * 32;
      const w = Math.min(Math.ceil((right - x) / 64) * 64, Math.floor((page - box.left) / k) - x);
      const h = Math.ceil((bottom - y) / 32) * 32;
      origin.current = { x, y };
      setArea((a) => (a && a.x === x && a.y === y && a.w === w && a.h === h ? a : { x, y, w, h }));
      setLit(true);
      setMoving(!still);
      shader.current?.render();
      window.clearTimeout(settle);
      if (!still) settle = window.setTimeout(() => setMoving(false), SETTLE[effect] * 1000);
    };
    const later = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    const moved = () => {
      if (had) later();
    };
    const doc = el.ownerDocument;
    doc.addEventListener("selectionchange", later);
    addEventListener("scroll", moved, { passive: true, capture: true });
    addEventListener("resize", moved);
    const ro = new ResizeObserver(moved);
    ro.observe(el);
    // Your text, or the element `passage` points to, may be another one after a render.
    reread.current = () => {
      if (had || passage?.current) later();
    };
    later();
    return () => {
      reread.current = () => {};
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.clearTimeout(drop);
      doc.removeEventListener("selectionchange", later);
      removeEventListener("scroll", moved, { capture: true });
      removeEventListener("resize", moved);
      ro.disconnect();
      lines.current = [];
      setArea(null);
      setLit(false);
      setMoving(false);
    };
  }, [off, effect, reduced, passage]);
  useEffect(() => reread.current());
  // A loop that stops drops its last frame: draw once more, so the still picture is of the newest lines.
  useEffect(() => shader.current?.render(), [moving, area]);

  const onFrame = (f: ShaderFrame) => {
    const o = origin.current;
    const at = lines.current;
    const rows = Array.from({ length: MAX_LINES }, (_, i) => at[i]);
    f.setUniforms({
      u_lines: rows.map((l) => (l ? [l.x - o.x, l.y - o.y, l.w, l.h] : [0, 0, 0, 0])),
      u_state: rows.map((l) => (l ? [l.born, l.seed, 0, 0] : [0, 0, 0, 0])),
      u_count: at.length,
      u_fill: fill.current,
    });
  };

  return (
    <div
      ref={root}
      data-su-selection-glow={effect}
      data-state={off ? "off" : lit ? (moving ? "lit" : "held") : "idle"}
      className={cn("relative isolate", !disabled && "selection:bg-(--su-selection) selection:text-foreground [&_a]:selection:text-foreground", className)}
      style={{ "--su-selection": `color-mix(in srgb, ${tint} 30%, transparent)`, ...style } as CSSProperties}
    >
      {area && !off ? (
        <div
          aria-hidden="true"
          className={cn("pointer-events-none absolute -z-10 transition-opacity duration-200 print:hidden forced-colors:hidden", lit ? "opacity-100" : "opacity-0")}
          style={{ left: area.x, top: area.y, width: area.w, height: area.h }}
        >
          <ShaderCanvas
            ref={shader}
            fragment={SELECTION_FRAGMENT}
            uniforms={{ u_effect: EFFECT_ID[effect], u_color: tint, u_page: "background", u_power: power }}
            paused={!moving}
            onFrame={onFrame}
            className="size-full [&>div]:!duration-100"
          />
        </div>
      ) : null}
      {children}
    </div>
  );
}

export default SelectionGlow;

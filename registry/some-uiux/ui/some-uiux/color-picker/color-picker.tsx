"use client";
/** @registry name="color-picker" type="ui" title="Color picker" description="Pick a colour on a saturation and brightness area, a hue and an optional alpha slider, in HEX, RGB or HSL fields, from swatches, or from the screen with the eyedropper. Inline panel or a swatch button that opens it in a popover." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/color-picker.tsx @8385bba.
 *
 * ColorPickerPanel holds the colour as hue, saturation, value and alpha, so the hue survives a trip through grey. The
 * area and the sliders follow the slider pattern: each is one focusable element (role slider; the area is a 2D slider
 * that announces both values), arrows step by 1 (Shift by 10), PageUp and PageDown by 10, Home and End jump; pointer
 * drags are captured, so they keep working outside the box. The fields commit on Enter or blur and fall back to the
 * current colour when what was typed does not parse. Swatches are toggle buttons. The eyedropper shows only where the
 * browser has one. ColorPicker is a swatch button that opens the panel in the kit's Popover (Escape and an outside press
 * close it, focus returns to the button).
 *
 * `layout="wheel"` swaps the hue slider for a hue ring with the saturation and brightness square inside it. The ring's
 * behaviour follows the ARIA colour wheel: one focusable slider for hue in degrees, arrows and Page keys step it, Home
 * and End jump, and a press only starts a drag inside the ring. The hue maths are the kit's own.
 */

import { useEffect, useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Input } from "../input";
import { Popover } from "../popover";
import { Select } from "../select";

/* ── Colour math (pure, exported for tests) ── */

export interface Hsva {
  /** 0–360 */
  h: number;
  /** 0–100 */
  s: number;
  /** 0–100 */
  v: number;
  /** 0–1 */
  a: number;
}
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function hsvaToRgba({ h, s, v, a }: Hsva): Rgba {
  const sv = s / 100;
  const vv = v / 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return vv - vv * sv * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return { r: Math.round(f(5) * 255), g: Math.round(f(3) * 255), b: Math.round(f(1) * 255), a };
}

/** RGB to HSV; grey keeps `hue` (the hue it had before), since it has none of its own. */
export function rgbaToHsva({ r, g, b, a }: Rgba, hue = 0): Hsva {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const d = max - Math.min(rr, gg, bb);
  let h = hue;
  if (d) {
    if (max === rr) h = 60 * (((gg - bb) / d) % 6);
    else if (max === gg) h = 60 * ((bb - rr) / d + 2);
    else h = 60 * ((rr - gg) / d + 4);
    if (h < 0) h += 360;
  }
  return { h, s: max ? (d / max) * 100 : 0, v: max * 100, a };
}

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, "0");

/** "#rrggbb", or "#rrggbbaa" when alpha is below 1. */
export function rgbaToHex({ r, g, b, a }: Rgba): string {
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${a < 1 ? hex2(a * 255) : ""}`;
}

/** Parses "#rgb", "#rgba", "#rrggbb" or "#rrggbbaa" (the # optional). Null when it is not one. */
export function hexToRgba(text: string): Rgba | null {
  let t = text.trim().replace(/^#/, "");
  if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t)) return null;
  if (t.length <= 4) t = [...t].map((c) => c + c).join("");
  const n = (i: number) => parseInt(t.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: t.length === 8 ? +(n(6) / 255).toFixed(3) : 1 };
}

export function rgbaToHsl({ r, g, b }: Rgba): { h: number; s: number; l: number } {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const { h } = rgbaToHsva({ r, g, b, a: 1 });
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToRgba(h: number, s: number, l: number, a = 1): Rgba {
  const ss = s / 100;
  const ll = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const c = ss * Math.min(ll, 1 - ll);
  const f = (n: number) => ll - c * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return { r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255), a };
}

/* ── Pieces ── */

const CHECKER = "bg-[conic-gradient(#d4d4d8_25%,#fff_0_50%,#d4d4d8_0_75%,#fff_0)] bg-[length:8px_8px] dark:bg-[conic-gradient(#52525b_25%,#27272a_0_50%,#52525b_0_75%,#27272a_0)]";
const THUMB =
  "pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_2px_#fff,0_0_0_3px_rgb(0_0_0/0.25),0_1px_4px_rgb(0_0_0/0.3)]";
/** The ring of a focused slider, drawn on its thumb. */
const THUMB_FOCUS = "group-focus-visible/slider:shadow-[0_0_0_2px_#fff,0_0_0_4px_var(--ring),0_1px_4px_rgb(0_0_0/0.3)]";

function stepFor(e: KeyboardEvent, axis: "x" | "y"): number | "home" | "end" | null {
  const big = e.shiftKey ? 10 : 1;
  if (axis === "x") {
    if (e.key === "ArrowRight") return big;
    if (e.key === "ArrowLeft") return -big;
  } else {
    if (e.key === "ArrowUp") return big;
    if (e.key === "ArrowDown") return -big;
  }
  if (e.key === "PageUp") return 10;
  if (e.key === "PageDown") return -10;
  if (e.key === "Home") return "home";
  if (e.key === "End") return "end";
  return null;
}

/** Hue in degrees for a point in a box, measured clockwise from the right, with 0 to the right (as the ring paints it). */
export function hueAt(clientX: number, clientY: number, box: { left: number; top: number; width: number; height: number }): number {
  const dx = clientX - (box.left + box.width / 2);
  const dy = clientY - (box.top + box.height / 2);
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (deg + 360) % 360;
}

/** How far a point sits from the centre of a box, as a fraction of its radius (1 at the edge). */
export function radiusAt(clientX: number, clientY: number, box: { left: number; top: number; width: number; height: number }): number {
  const dx = (clientX - (box.left + box.width / 2)) / (box.width / 2);
  const dy = (clientY - (box.top + box.height / 2)) / (box.height / 2);
  return Math.hypot(dx, dy);
}

/** Captures the pointer and reports the fraction (0–1, x and y) under it until release. */
function useDrag(onMove: (fx: number, fy: number) => void) {
  const move = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onMove(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.focus({ preventScroll: true });
      move(e);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
    },
  };
}

function Slider1D({ label, value, max, text, track, thumbColor, onChange, disabled }: { label: string; value: number; max: number; text: string; track: ReactNode; thumbColor: string; onChange: (v: number) => void; disabled?: boolean }) {
  const drag = useDrag((fx) => onChange(Math.round(fx * max)));
  return (
    <div
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-valuetext={text}
      aria-orientation="horizontal"
      aria-disabled={disabled || undefined}
      {...(disabled ? {} : drag)}
      onKeyDown={(e) => {
        const st = stepFor(e, "x") ?? stepFor(e, "y");
        if (st === null || disabled) return;
        e.preventDefault();
        onChange(st === "home" ? 0 : st === "end" ? max : clamp(Math.round(value) + st, 0, max));
      }}
      className="group/slider relative h-3 w-full cursor-pointer touch-none rounded-full outline-none"
    >
      {track}
      <span className={cn(THUMB, THUMB_FOCUS, "top-1/2")} style={{ left: `${(value / max) * 100}%`, background: thumbColor }} />
    </div>
  );
}

/** Fraction of the wheel's radius taken by the coloured ring. */
const WHEEL_BAND = 0.18;
/** Radius (fraction of the wheel's) of the hole the square's corners sit on: a little inside the ring's inner edge. */
const WHEEL_HOLE = 1 - WHEEL_BAND - 0.08;

function HueWheel({ hue, thumbColor, onChange, disabled, children }: { hue: number; thumbColor: string; onChange: (h: number) => void; disabled?: boolean; children: ReactNode }) {
  const onPointer = (e: PointerEvent<HTMLDivElement>, start: boolean) => {
    const el = e.currentTarget;
    if (start) {
      if (e.button !== 0) return;
      // A press in the hole belongs to the square inside the ring, not to the hue.
      if (radiusAt(e.clientX, e.clientY, el.getBoundingClientRect()) < WHEEL_HOLE) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.focus({ preventScroll: true });
    } else if (!el.hasPointerCapture(e.pointerId)) return;
    onChange(Math.round(hueAt(e.clientX, e.clientY, el.getBoundingClientRect())) % 360);
  };
  const angle = (hue * Math.PI) / 180;
  // The thumb rides the middle of the band (radius 50% of the box).
  const ring = 50 * (1 - WHEEL_BAND / 2);
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[216px]">
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hue)}
        aria-valuetext={`Hue ${Math.round(hue)}°`}
        aria-disabled={disabled || undefined}
        onPointerDown={disabled ? undefined : (e) => onPointer(e, true)}
        onPointerMove={disabled ? undefined : (e) => onPointer(e, false)}
        onKeyDown={(e) => {
          const st = stepFor(e, "x") ?? stepFor(e, "y");
          if (st === null || disabled) return;
          e.preventDefault();
          // Hue wraps: one step past 359 is 0.
          onChange(st === "home" ? 0 : st === "end" ? 359 : (Math.round(hue) + st + 360) % 360);
        }}
        className="group/slider absolute inset-0 cursor-pointer touch-none rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[conic-gradient(from_90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]"
          style={{
            // The ring is the disc with its middle cut out, so the square inside it stays reachable.
            maskImage: `radial-gradient(farthest-side, transparent calc(100% - ${WHEEL_BAND * 100}%), #000 calc(100% - ${WHEEL_BAND * 100}%))`,
            WebkitMaskImage: `radial-gradient(farthest-side, transparent calc(100% - ${WHEEL_BAND * 100}%), #000 calc(100% - ${WHEEL_BAND * 100}%))`,
          }}
        />
        <span aria-hidden="true" className={THUMB} style={{ left: `${50 + ring * Math.cos(angle)}%`, top: `${50 + ring * Math.sin(angle)}%`, background: thumbColor }} />
      </div>
      {/* The largest square inside the hole, a little inside it so its corners clear the ring. */}
      <div className="pointer-events-none absolute" style={{ inset: `${(1 - WHEEL_HOLE / Math.SQRT2) * 50}%` }}>
        <div className="pointer-events-auto size-full">{children}</div>
      </div>
    </div>
  );
}

const Dropper = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d="M10.5 2.5a1.77 1.77 0 0 1 2.5 0l.5.5a1.77 1.77 0 0 1 0 2.5L12 7l.5.5-1.25 1.25L7.25 4.75 8.5 3.5 9 4z" />
    <path d="M8.5 6 3.25 11.25 2.5 13.5l2.25-.75L10 7.5" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

/** WCAG relative luminance of an opaque colour, 0 (black) to 1 (white). */
export function luminance({ r, g, b }: Pick<Rgba, "r" | "g" | "b">): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Black or white text, whichever has the higher WCAG contrast on `color` (a hex string or RGB). */
export function readableInk(color: string | Pick<Rgba, "r" | "g" | "b">): "#000" | "#fff" {
  const c = typeof color === "string" ? hexToRgba(color) : color;
  if (!c) return "#000";
  const l = luminance(c);
  // Contrast with black (l + .05) / .05 against contrast with white 1.05 / (l + .05).
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000" : "#fff";
}

type Format = "hex" | "rgb" | "hsl";

/** The EyeDropper API (Chromium only so far); typed here rather than on the global Window. */
type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };
const eyeDropper = () => (typeof window === "undefined" ? undefined : (window as Window & { EyeDropper?: EyeDropperCtor }).EyeDropper);

/* ── Panel ── */

export interface ColorPickerPanelProps {
  /** "#rrggbb" or "#rrggbbaa". Controlled. */
  value?: string;
  defaultValue?: string;
  /** Called with "#rrggbb" (or "#rrggbbaa" below full opacity) as the colour changes. */
  onValueChange?: (hex: string) => void;
  /** Shows the alpha slider and field. */
  alpha?: boolean;
  /** Colours offered as one-press swatches. */
  swatches?: string[];
  /** The field format to start with. Default "hex". */
  defaultFormat?: Format;
  /**
   * "area" (default): a saturation and brightness box with a hue slider under it. "wheel": a hue ring with that box
   * inside it, and no hue slider.
   */
  layout?: "area" | "wheel";
  disabled?: boolean;
  className?: string;
}

/** The picker itself: area, hue and alpha sliders, fields, swatches and an eyedropper. */
export function ColorPickerPanel({ value: valueProp, defaultValue = "#3b82f6", onValueChange, alpha = false, swatches, defaultFormat = "hex", layout = "area", disabled, className }: ColorPickerPanelProps) {
  const [hsva, setHsva] = useState<Hsva>(() => rgbaToHsva(hexToRgba(valueProp ?? defaultValue) ?? { r: 59, g: 130, b: 246, a: 1 }));
  const [format, setFormat] = useState<Format>(defaultFormat);
  const [dropper, setDropper] = useState(false);
  const id = useId();
  const rgba = hsvaToRgba(hsva);
  const hex = rgbaToHex(alpha ? rgba : { ...rgba, a: 1 });

  // A new value from outside: take it, keeping the hue when it is grey.
  useEffect(() => {
    if (valueProp === undefined) return;
    const next = hexToRgba(valueProp);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncs a controlled value from outside; equal values are skipped
    if (next && rgbaToHex(next).toLowerCase() !== hex.toLowerCase()) setHsva((cur) => rgbaToHsva(next, cur.h));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueProp]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the EyeDropper API is read after mount so the server render matches
  useEffect(() => setDropper(!!eyeDropper()), []);

  const set = (next: Hsva) => {
    setHsva(next);
    const out = rgbaToHex(alpha ? hsvaToRgba(next) : { ...hsvaToRgba(next), a: 1 });
    if (out !== hex) onValueChange?.(out);
  };
  const setRgba = (c: Rgba) => set(rgbaToHsva(c, hsva.h));

  const area = useDrag((fx, fy) => set({ ...hsva, s: Math.round(fx * 100), v: Math.round((1 - fy) * 100) }));
  const pure = `hsl(${hsva.h} 100% 50%)`;
  const solid = `rgb(${rgba.r} ${rgba.g} ${rgba.b})`;

  const pick = async () => {
    const Ctor = eyeDropper();
    if (!Ctor) return;
    try {
      const { sRGBHex } = await new Ctor().open();
      const c = hexToRgba(sRGBHex);
      if (c) setRgba({ ...c, a: hsva.a });
    } catch {
      // Escape in the eyedropper: nothing picked.
    }
  };

  const hsl = rgbaToHsl(rgba);
  const fields: { key: string; label: string; value: string; max?: number; suffix?: string; commit: (t: string) => boolean }[] =
    format === "hex"
      ? [
          {
            key: "hex",
            label: "Hex",
            value: hex.slice(1, 7).toUpperCase(),
            commit: (t) => {
              const c = hexToRgba(t);
              if (!c || t.replace(/^#/, "").length > 6) return false;
              setRgba({ ...c, a: hsva.a });
              return true;
            },
          },
        ]
      : format === "rgb"
        ? (["r", "g", "b"] as const).map((k) => ({
            key: k,
            label: { r: "Red", g: "Green", b: "Blue" }[k],
            value: String(rgba[k]),
            max: 255,
            commit: (t: string) => {
              const n = Number(t);
              if (t.trim() === "" || !Number.isFinite(n)) return false;
              setRgba({ ...rgba, [k]: clamp(Math.round(n), 0, 255) });
              return true;
            },
          }))
        : (["h", "s", "l"] as const).map((k) => ({
            key: k,
            label: { h: "Hue", s: "Saturation", l: "Lightness" }[k],
            value: String(hsl[k]),
            max: k === "h" ? 360 : 100,
            suffix: k === "h" ? "°" : "%",
            commit: (t: string) => {
              const n = Number(t.replace(/[°%]/g, ""));
              if (t.trim() === "" || !Number.isFinite(n)) return false;
              const next = { ...hsl, [k]: clamp(Math.round(n), 0, k === "h" ? 360 : 100) };
              set(rgbaToHsva(hslToRgba(next.h, next.s, next.l, hsva.a), k === "h" ? next.h : hsva.h));
              return true;
            },
          }));

  const satValArea = (
        <div
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-roledescription="2D slider"
          aria-label="Saturation and brightness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(hsva.s)}
          aria-valuetext={`Saturation ${Math.round(hsva.s)}%, brightness ${Math.round(hsva.v)}%`}
          {...area}
          onKeyDown={(e) => {
            const sx = stepFor(e, "x");
            const sy = e.key === "ArrowUp" || e.key === "ArrowDown" ? stepFor(e, "y") : null;
            if (sx === null && sy === null) return;
            e.preventDefault();
            if (typeof sy === "number") set({ ...hsva, v: clamp(Math.round(hsva.v) + sy, 0, 100) });
            else if (sx === "home") set({ ...hsva, s: 0 });
            else if (sx === "end") set({ ...hsva, s: 100 });
            else if (typeof sx === "number") set({ ...hsva, s: clamp(Math.round(hsva.s) + sx, 0, 100) });
          }}
          className={cn("group/slider relative w-full cursor-crosshair touch-none rounded-[8px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid", layout === "wheel" ? "h-full" : "h-36")}
          style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pure})` }}
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[8px] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]" />
          <span aria-hidden="true" className={THUMB} style={{ left: `${hsva.s}%`, top: `${100 - hsva.v}%`, background: solid }} />
        </div>
  );

  return (
    <div data-slot="color-picker" role="group" aria-label="Colour picker" aria-disabled={disabled || undefined} className={cn("flex w-full min-w-0 flex-col gap-3", disabled && "pointer-events-none opacity-50", className)}>
      {layout === "wheel" ? <HueWheel hue={hsva.h} thumbColor={pure} disabled={disabled} onChange={(h) => set({ ...hsva, h })}>{satValArea}</HueWheel> : satValArea}

      <div className="flex items-center gap-3">
        {dropper && (
          <button
            type="button"
            aria-label="Pick a colour from the screen"
            onClick={pick}
            className={cn("grid size-8 flex-none cursor-pointer place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}
          >
            <Dropper />
          </button>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 px-1.5">
          {layout === "area" && (
            <Slider1D
              label="Hue"
              value={hsva.h}
              max={360}
              text={`Hue ${Math.round(hsva.h)}°`}
              thumbColor={pure}
              disabled={disabled}
              onChange={(h) => set({ ...hsva, h })}
              track={<span aria-hidden="true" className="absolute inset-0 rounded-full bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]" />}
            />
          )}
          {alpha && (
            <Slider1D
              label="Opacity"
              value={Math.round(hsva.a * 100)}
              max={100}
              text={`Opacity ${Math.round(hsva.a * 100)}%`}
              thumbColor={solid}
              disabled={disabled}
              onChange={(a) => set({ ...hsva, a: a / 100 })}
              track={
                <span aria-hidden="true" className={cn("absolute inset-0 overflow-hidden rounded-full", CHECKER)}>
                  <span className="absolute inset-0 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]" style={{ background: `linear-gradient(to right, transparent, ${solid})` }} />
                </span>
              }
            />
          )}
        </div>
        <span aria-hidden="true" className={cn("relative size-8 flex-none overflow-hidden rounded-[8px]", CHECKER)}>
          <span className="absolute inset-0 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)]" style={{ background: `rgb(${rgba.r} ${rgba.g} ${rgba.b} / ${alpha ? hsva.a : 1})` }} />
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="w-[4.5rem] flex-none">
          <Select size="sm" aria-label="Colour format" value={format} onChange={(e) => setFormat(e.target.value as Format)} options={[{ value: "hex", label: "HEX" }, { value: "rgb", label: "RGB" }, { value: "hsl", label: "HSL" }]} disabled={disabled} />
        </span>
        <span className="flex min-w-0 flex-1 gap-1.5">
          {fields.map((f) => (
            <ColorField key={`${format}-${f.key}`} id={`${id}-${f.key}`} label={f.label} value={f.value} prefix={f.key === "hex" ? "#" : undefined} commit={f.commit} disabled={disabled} numeric={f.key !== "hex"} max={f.max} />
          ))}
          {alpha && (
            <span className="w-14 flex-none">
              <ColorField
                id={`${id}-a`}
                label="Opacity"
                value={String(Math.round(hsva.a * 100))}
                suffix="%"
                numeric
                max={100}
                disabled={disabled}
                commit={(t) => {
                  const n = Number(t.replace("%", ""));
                  if (t.trim() === "" || !Number.isFinite(n)) return false;
                  set({ ...hsva, a: clamp(Math.round(n), 0, 100) / 100 });
                  return true;
                }}
              />
            </span>
          )}
        </span>
      </div>

      {swatches && swatches.length > 0 && (
        // Eight to a row: rows of a palette line up (pass 8 or 16 for full rows).
        <div role="group" aria-label="Swatches" className="grid grid-cols-8 gap-1.5">
          {swatches.map((s) => {
            const c = hexToRgba(s);
            if (!c) return null;
            const on = rgbaToHex(c).toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={s}
                type="button"
                aria-label={s.toUpperCase()}
                aria-pressed={on}
                onClick={() => setRgba(alpha ? c : { ...c, a: 1 })}
                className={cn("relative grid aspect-square w-full cursor-pointer place-items-center overflow-hidden rounded-[6px] transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-95 motion-reduce:transition-none", CHECKER, focusRing)}
              >
                <span className="absolute inset-0 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)]" style={{ background: `rgb(${c.r} ${c.g} ${c.b} / ${c.a})` }} />
                {on && (
                  <span className="relative" style={{ color: readableInk(c) }}>
                    <Check />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** A field that edits freely and commits on Enter or blur, going back to the colour when the text does not parse. */
function ColorField({ id, label, value, commit, prefix, suffix, numeric, max, disabled }: { id: string; label: string; value: string; commit: (t: string) => boolean; prefix?: string; suffix?: string; numeric?: boolean; max?: number; disabled?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const done = () => {
    if (draft !== null) commit(draft);
    setDraft(null);
  };
  return (
    <Input
      id={id}
      size="sm"
      aria-label={label}
      value={draft ?? value}
      prefix={prefix}
      suffix={suffix}
      disabled={disabled}
      inputMode={numeric ? "numeric" : "text"}
      maxLength={numeric ? String(max ?? 999).length : 7}
      spellCheck={false}
      autoComplete="off"
      onChange={(e) => setDraft(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={done}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          done();
        } else if (e.key === "Escape" && draft !== null) {
          e.preventDefault();
          e.stopPropagation();
          setDraft(null);
        } else if (numeric && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
          e.preventDefault();
          const n = Number((draft ?? value).replace(/[^\d.-]/g, "")) || 0;
          commit(String(clamp(n + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1), 0, max ?? 255)));
          setDraft(null);
        }
      }}
      className="min-w-0 flex-1 px-2 font-mono text-[12px] tabular-nums"
    />
  );
}

/* ── Trigger + popover ── */

export interface ColorPickerProps extends ColorPickerPanelProps {
  /** Names the button, e.g. "Brand colour". The current value is read after it. */
  "aria-label"?: string;
  /** Hides the hex text next to the swatch (a square button). */
  swatchOnly?: boolean;
  size?: "sm" | "md";
}

/** A swatch button that opens the picker in a popover. */
export function ColorPicker({ "aria-label": label = "Colour", swatchOnly, size = "md", className, ...panel }: ColorPickerProps) {
  const [own, setOwn] = useState(panel.defaultValue ?? "#3b82f6");
  const value = panel.value ?? own;
  const c = hexToRgba(value) ?? { r: 0, g: 0, b: 0, a: 1 };
  return (
    <Popover
      aria-label={label}
      className="w-64 max-w-[calc(100vw-16px)]"
      trigger={
        <button
          type="button"
          aria-label={`${label}: ${value.toUpperCase()}`}
          disabled={panel.disabled}
          className={cn(
            "inline-flex flex-none cursor-pointer items-center gap-2 rounded-[9px] bg-card font-mono tabular-nums text-foreground",
            "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.04)] transition-[background-color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))]",
            "dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))] disabled:cursor-not-allowed disabled:opacity-50",
            size === "sm" ? "h-7 text-[12px]" : "h-8 text-[12.5px]",
            swatchOnly ? (size === "sm" ? "w-7 justify-center" : "w-8 justify-center") : "pr-2.5 pl-1",
            focusRing,
            className,
          )}
        >
          <span aria-hidden="true" className={cn("relative flex-none overflow-hidden rounded-[6px]", size === "sm" ? "size-5" : "size-6", CHECKER)}>
            <span className="absolute inset-0 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: `rgb(${c.r} ${c.g} ${c.b} / ${c.a})` }} />
          </span>
          {!swatchOnly && <span aria-hidden="true">{value.toUpperCase()}</span>}
        </button>
      }
    >
      <ColorPickerPanel
        {...panel}
        value={value}
        onValueChange={(hex) => {
          if (panel.value === undefined) setOwn(hex);
          panel.onValueChange?.(hex);
        }}
      />
    </Popover>
  );
}

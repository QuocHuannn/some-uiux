"use client";
/** @registry name="shader-canvas" type="ui" title="Shader Canvas" description="One WebGL2 mount for fragment shaders: theme colours as uniforms, a capped pixel ratio and pixel budget, pauses offscreen and in hidden tabs, a still frame with reduced motion, survives a lost GPU context, and shows a CSS fallback without WebGL2." */

// Adapted from paper-design/shaders (Apache-2.0, © Paper Shaders) packages/shaders-react/src/shader-mount.tsx @0b37965.
// Modified by some-uiux.

/**
 * ShaderCanvas: React shell around ShaderMount. The root is a relative, isolated box; behind its children sit a CSS
 * fallback layer (painted on the server, so the first paint is never empty) and the WebGL layer, which fades in once
 * its first frame is drawn and fades the fallback out. Uniforms are diffed per key, so re-renders only send what
 * changed. Without WebGL2, or when the shader fails, the fallback simply stays.
 */

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { ShaderMount, type ShaderFrame, type ShaderStatus, type ShaderUniforms, type ShaderUniformValue } from "./shader-mount";

export type { ShaderFrame, ShaderStatus, ShaderTexture, ShaderUniforms, ShaderUniformValue } from "./shader-mount";
export { ShaderMount, resolveShaderColor, webgl2Supported, DEFAULT_MAX_PIXEL_COUNT } from "./shader-mount";
export { cssColor, overBackground, GLSL_DEBAND, GLSL_HASH11, GLSL_HASH21, GLSL_NOISE_TEXTURE, GLSL_PI, GLSL_ROTATE, GLSL_SIMPLEX, SHADER_VERTEX, noiseTexture, sizingUniforms, type ShaderFit, type ShaderPixels, type ShaderSizing } from "./shader-glsl";

/** Imperative access, for uniforms that change faster than React renders (pointer, audio level). */
export interface ShaderCanvasHandle {
  /** Sets uniforms now. Canvas and pixel textures passed here are re-uploaded every call. */
  setUniforms: (uniforms: ShaderUniforms) => void;
  /** Seeks to a time in ms. */
  setFrame: (frame: number) => void;
  /** Current animation time in ms. */
  getFrame: () => number;
  /** Draws one frame now (when the loop is not running). */
  render: () => void;
  /** Re-reads colour uniforms after theme variables changed outside <html>. */
  refreshColors: () => void;
  /** The canvas, or null before mount / without WebGL2. */
  canvas: () => HTMLCanvasElement | null;
}

export interface ShaderCanvasProps {
  /** GLSL ES 3.00 fragment source. Built-ins: u_time (s), u_resolution (px), u_pixelRatio, plus the vertex outputs (v_uv, v_objectUV…). */
  fragment: string;
  /** Uniform values. Colour strings ("chart-1", "--brand", "#7c5cff", "oklch(…)") become vec4 and follow the theme. */
  uniforms?: ShaderUniforms;
  /** Time multiplier; 0 is a still frame. Default 1. */
  speed?: number;
  /** Time in ms to start at, or to seek to when it changes. Default 0. */
  frame?: number;
  /** Holds the animation (it also holds offscreen, in hidden tabs and with prefers-reduced-motion). */
  paused?: boolean;
  /** Highest pixel ratio drawn. Default 2. */
  maxDpr?: number;
  /** Lowest pixel ratio drawn. Default 1. */
  minPixelRatio?: number;
  /** Pixel budget per frame. Default 2,500,000. */
  maxPixelCount?: number;
  /** Texture uniforms that get mipmaps. */
  mipmaps?: string[];
  /** Called before each draw with the time and size; set time-based uniforms with frame.setUniforms. */
  onFrame?: (frame: ShaderFrame) => void;
  /** idle → ready, or unsupported / error; lost while the GPU context is gone. */
  onStatus?: (status: ShaderStatus) => void;
  /** CSS background shown before the first frame and whenever WebGL cannot draw. A string is a CSS `background`. */
  fallback?: string | ReactNode;
  /** Draw only the fallback (a low-power or data-saver setting). */
  disabled?: boolean;
  /** Accessible name when the picture carries meaning; otherwise the layer is aria-hidden. */
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Content drawn above the shader. */
  children?: ReactNode;
  ref?: Ref<ShaderCanvasHandle>;
}

const same = (a: ShaderUniformValue, b: ShaderUniformValue): boolean => {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.every((x, i) => same(x as ShaderUniformValue, b[i] as ShaderUniformValue));
  return false;
};

/** The keys of `next` whose value differs from `prev`. */
function changed(prev: ShaderUniforms, next: ShaderUniforms): ShaderUniforms | null {
  let out: ShaderUniforms | null = null;
  for (const k of Object.keys(next)) {
    if (!same(prev[k], next[k])) (out ??= {})[k] = next[k];
  }
  return out;
}

export function ShaderCanvas({
  fragment,
  uniforms,
  speed = 1,
  frame = 0,
  paused = false,
  maxDpr,
  minPixelRatio,
  maxPixelCount,
  mipmaps,
  onFrame,
  onStatus,
  fallback,
  disabled = false,
  label,
  className,
  style,
  children,
  ref,
}: ShaderCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const mount = useRef<ShaderMount | null>(null);
  const [status, setStatus] = useState<ShaderStatus>("idle");
  // Latest props for the mount effect, which only re-runs when the fragment changes.
  const latest = useRef({ uniforms, speed, frame, paused, maxDpr, minPixelRatio, maxPixelCount, mipmaps, onFrame, onStatus });
  const sentUniforms = useRef<ShaderUniforms>({});
  const sentFrame = useRef(frame);

  useLayoutEffect(() => {
    latest.current = { uniforms, speed, frame, paused, maxDpr, minPixelRatio, maxPixelCount, mipmaps, onFrame, onStatus };
  });

  useEffect(() => {
    const el = host.current;
    if (!el || disabled) return;
    const p = latest.current;
    const m = new ShaderMount(el, {
      fragment,
      uniforms: p.uniforms,
      speed: p.speed,
      frame: p.frame,
      paused: p.paused,
      maxDpr: p.maxDpr,
      minPixelRatio: p.minPixelRatio,
      maxPixelCount: p.maxPixelCount,
      mipmaps: p.mipmaps,
      onFrame: (f) => latest.current.onFrame?.(f),
      onStatus: (s) => {
        setStatus(s);
        latest.current.onStatus?.(s);
      },
    });
    mount.current = m;
    sentUniforms.current = { ...p.uniforms };
    sentFrame.current = p.frame;
    // A mount that failed straight away (no WebGL2, a compile error) reported before React could listen.
    if (m.status !== "idle") setStatus(m.status);
    return () => {
      m.dispose();
      mount.current = null;
      setStatus("idle");
    };
  }, [fragment, disabled]);

  useEffect(() => {
    const m = mount.current;
    if (!m || !uniforms) return;
    const diff = changed(sentUniforms.current, uniforms);
    if (!diff) return;
    sentUniforms.current = { ...sentUniforms.current, ...diff };
    m.setUniforms(diff);
  }, [uniforms]);

  useEffect(() => mount.current?.setSpeed(speed), [speed]);
  useEffect(() => mount.current?.setPaused(paused), [paused]);
  useEffect(() => {
    if (sentFrame.current === frame) return;
    sentFrame.current = frame;
    mount.current?.setFrame(frame);
  }, [frame]);
  useEffect(() => mount.current?.setSizing({ maxDpr, minPixelRatio, maxPixelCount }), [maxDpr, minPixelRatio, maxPixelCount]);

  useImperativeHandle(
    ref,
    () => ({
      setUniforms: (u) => mount.current?.setUniforms(u),
      setFrame: (f) => mount.current?.setFrame(f),
      getFrame: () => mount.current?.getFrame() ?? 0,
      render: () => mount.current?.render(),
      refreshColors: () => mount.current?.refreshColors(),
      canvas: () => (mount.current?.gl ? mount.current.canvas : null),
    }),
    [],
  );

  const ready = status === "ready" && !disabled;
  const shown = disabled ? "fallback" : status;

  return (
    <div data-su-shader="" data-state={shown} className={cn("relative isolate overflow-hidden", className)} style={style}>
      {fallback !== undefined && (
        <div
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 -z-10 [border-radius:inherit] motion-safe:transition-opacity motion-safe:duration-500", ready && "opacity-0")}
          style={typeof fallback === "string" ? { background: fallback } : undefined}
        >
          {typeof fallback === "string" ? null : fallback}
        </div>
      )}
      <div
        ref={host}
        {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
        className={cn("pointer-events-none absolute inset-0 -z-10 [border-radius:inherit] motion-safe:transition-opacity motion-safe:duration-500", ready ? "opacity-100" : "opacity-0")}
      />
      {children}
    </div>
  );
}

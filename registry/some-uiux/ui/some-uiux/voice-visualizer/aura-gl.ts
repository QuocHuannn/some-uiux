/* Adapted from livekit/components-js (Apache-2.0, © LiveKit, Inc.) packages/shadcn/components/agents-ui/agent-audio-visualizer-aura.tsx @3d740ff.
   Modified by some-uiux: the aura's fragment shader on a small WebGL runner of our own (no shader-toy component), with
   fewer passes, the theme's colour, and a light-page blend that draws the colour itself as ink (so a dark accent reads).
   Returns null where WebGL is missing or the shader does not compile, so the caller can draw its 2D fallback. */

import type { AuraParams } from "./voice-patterns";

const VERTEX = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAGMENT = `precision highp float;
uniform vec2 iResolution;
uniform float iTime;
uniform float uSpeed;
uniform float uBlur;
uniform float uScale;
uniform float uFrequency;
uniform float uAmplitude;
uniform float uMix;
uniform float uColorShift;
uniform float uMode;
uniform vec3 uColor;

const float TAU = 6.283185;
const float ITERATIONS = 28.0;
const float SPACING = 0.5;
const float VARIANCE = 0.1;
const float SMOOTHING = 1.0;

vec3 tonemap(vec3 x) { x *= 4.0; return x / (1.0 + x); }
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
vec2 turb(vec2 pos, float t, float it) {
  mat2 rotation = mat2(0.6, -0.25, 0.25, 0.9);
  mat2 layerRotation = mat2(0.6, -0.8, 0.8, 0.6);
  float frequency = mix(2.0, 15.0, uFrequency);
  float amplitude = uAmplitude;
  float animTime = t * 0.1 * uSpeed;
  for (int i = 0; i < 4; i++) {
    vec2 wave = sin(frequency * (pos * rotation) + float(i) * animTime + it);
    pos += (amplitude / frequency) * rotation[0] * wave;
    rotation *= layerRotation;
    amplitude *= mix(1.0, max(wave.x, wave.y), VARIANCE);
    frequency *= 1.4;
  }
  return pos;
}
void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  vec3 pp = vec3(0.0);
  float w = 0.0;
  float t = iTime * 0.5;
  vec2 pos = uv - 0.5;
  vec2 prevPos = turb(pos, t, -1.0 / ITERATIONS);
  float spacing = mix(1.0, TAU, SPACING);
  for (float i = 1.0; i < ITERATIONS + 1.0; i++) {
    float iter = i / ITERATIONS;
    vec2 st = turb(pos, t, iter * spacing);
    float d = abs(length(st) - uScale);
    float pd = distance(st, prevPos);
    prevPos = st;
    float dynamicBlur = exp2(pd * 2.0 * 1.4426950408889634) - 1.0;
    float ds = smoothstep(0.0, uBlur * 0.05 + max(dynamicBlur * SMOOTHING, 0.001), d);
    vec3 color = uColor;
    if (uColorShift > 0.01) {
      vec3 hsv = rgb2hsv(color);
      hsv.x = fract(hsv.x + (1.0 - iter) * uColorShift * 0.3);
      color = hsv2rgb(hsv);
    }
    pp += (ds - 1.0) * color;
    w += 1.0 - ds;
  }
  vec3 color;
  if (uMode < 0.5) {
    // On a dark page: light added with a soft tone map.
    color = tonemap(max((-pp / ITERATIONS) * 1.2, 0.0));
    // Drop the last step of faint haze, so the canvas has no visible box around the swirl.
    color = max(color - 2.0 / 255.0, 0.0);
    float alpha = luma(color) * uMix;
    gl_FragColor = vec4(color * uMix, alpha);
  } else {
    // On a light page: the colour itself as ink, as strong as the swirl is dense, so a dark accent reads too.
    float density = w / ITERATIONS;
    vec3 ink = w > 0.0 ? -pp / w : uColor;
    float alpha = clamp(density * 1.8 * (0.5 + 0.3 * uMix), 0.0, 1.0);
    alpha = max(alpha - 2.0 / 255.0, 0.0);
    gl_FragColor = vec4(ink * alpha, alpha);
  }
}`;

export interface AuraFrame extends AuraParams {
  /** Seconds of shader time. */
  time: number;
  /** sRGB 0..1. */
  color: readonly [number, number, number];
  colorShift: number;
  /** True on a light background. */
  light: boolean;
}

export interface AuraRenderer {
  /** Draws one frame at the canvas's current backing size. Does nothing while the context is lost. */
  draw: (f: AuraFrame) => void;
  dispose: () => void;
}

const NAMES = ["iResolution", "iTime", "uSpeed", "uBlur", "uScale", "uFrequency", "uAmplitude", "uMix", "uColorShift", "uMode", "uColor"] as const;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

interface Resources {
  vs: WebGLShader;
  fs: WebGLShader;
  program: WebGLProgram;
  buffer: WebGLBuffer;
  pos: number;
  u: Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
}

/** Compiles and links the aura's program on `gl`; null when the shader does not compile or link here. */
function build(gl: WebGLRenderingContext): Resources | null {
  // Some mobile GPUs have no highp in fragment shaders.
  const high = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const fragment = high && high.precision > 0 ? FRAGMENT : FRAGMENT.replace("precision highp float;", "precision mediump float;");
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  if (!vs || !fs || !program || !buffer) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const u = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(program, n)])) as Resources["u"];
  return { vs, fs, program, buffer, pos: gl.getAttribLocation(program, "aPos"), u };
}

/**
 * A WebGL aura on `canvas`, built once and kept for the canvas's life. Null only when WebGL is missing or the shader does
 * not compile; a context that is lost for now is not that. While lost it draws nothing; when the browser restores the
 * context it rebuilds the program and calls `onRestored`, so the caller can draw again.
 */
export function createAura(canvas: HTMLCanvasElement, onRestored?: () => void): AuraRenderer | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  } catch {
    return null;
  }
  if (!gl) return null;
  const ctx = gl;
  let lost = ctx.isContextLost();
  let res = lost ? null : build(ctx);
  if (!res && !ctx.isContextLost()) return null;
  lost = ctx.isContextLost();

  // preventDefault asks the browser to restore the context; its old objects are gone with it, so they are dropped, not deleted.
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    res = null;
  };
  const onRestore = () => {
    lost = false;
    res = build(ctx);
    onRestored?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestore);

  return {
    draw: (f) => {
      if (lost || !res) return;
      const { program, buffer, pos, u } = res;
      ctx.viewport(0, 0, canvas.width, canvas.height);
      ctx.clearColor(0, 0, 0, 0);
      ctx.clear(ctx.COLOR_BUFFER_BIT);
      ctx.useProgram(program);
      ctx.bindBuffer(ctx.ARRAY_BUFFER, buffer);
      ctx.enableVertexAttribArray(pos);
      ctx.vertexAttribPointer(pos, 2, ctx.FLOAT, false, 0, 0);
      ctx.uniform2f(u.iResolution, canvas.width, canvas.height);
      ctx.uniform1f(u.iTime, f.time);
      ctx.uniform1f(u.uSpeed, f.speed);
      ctx.uniform1f(u.uBlur, 0.2);
      ctx.uniform1f(u.uScale, f.scale);
      ctx.uniform1f(u.uFrequency, f.frequency);
      ctx.uniform1f(u.uAmplitude, f.amplitude);
      ctx.uniform1f(u.uMix, f.brightness);
      ctx.uniform1f(u.uColorShift, f.colorShift);
      ctx.uniform1f(u.uMode, f.light ? 1 : 0);
      ctx.uniform3f(u.uColor, f.color[0], f.color[1], f.color[2]);
      ctx.drawArrays(ctx.TRIANGLES, 0, 6);
    },
    dispose: () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestore);
      // Objects of a lost context belong to no context any more: deleting them only logs INVALID_OPERATION.
      if (!res || lost || ctx.isContextLost()) {
        res = null;
        return;
      }
      ctx.deleteBuffer(res.buffer);
      ctx.deleteProgram(res.program);
      ctx.deleteShader(res.vs);
      ctx.deleteShader(res.fs);
      res = null;
    },
  };
}

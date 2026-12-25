/** @registry part-of="film-gradient" */
import type { Rgb01 } from "./film-gradient-utils";

export interface FilmFrame {
  /** CSS px per device px of the canvas backing store. */
  dpr: number;
  /** Loop phase in radians. */
  phase: number;
  /** Grain frame index: a new grain pattern each step, 0 to hold it. */
  grainStep: number;
  grain: number;
  warp: number;
  scale: number;
  angle: number;
  mode: number;
  pointerX: number;
  pointerY: number;
  colors: Rgb01[];
  /** 1 when the ground is light (gentler grain, no lifted blacks). */
  light: number;
}

export interface FilmGradientWebGLRenderer {
  readonly version: 1 | 2;
  render: (frame: FilmFrame) => void;
  /** Frees the GPU objects. With `loseContext`, also gives the context back (the canvas is going away). */
  dispose: (loseContext?: boolean) => void;
}

// Adapted from knowns-dev/knowns-ui (MIT, © 2026 Knowns Lab) registry/knowns/ui/knowns/grain-gradient/grain-gradient.tsx @780e4e8 (v0.16.0):
// four of its six shapes and its film grain; the renderer object, colour stops and disposal are the kit's.

const CORE = `
uniform vec2 uResolution;
uniform float uDpr;
uniform float uPhase;
uniform float uGrain;
uniform float uWarp;
uniform float uAngle;
uniform float uScale;
uniform float uMode;
uniform float uLight;
uniform vec2 uPointer;
uniform float uGrainStep;
uniform vec3 uColor0;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;

float sq(float x) { return x * x; }

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Slow drift driven by a point on the unit circle, so it repeats exactly once per loop.
float drift(vec2 p, vec2 ct) {
  float a = vnoise(p + ct * 0.42);
  float b = vnoise(p * 1.45 + vec2(ct.y, -ct.x) * 0.36 + 7.1);
  return a * 0.68 + b * 0.32;
}

// Interleaved gradient noise: a sub-step dither against 8-bit banding.
float ign(vec2 fragCoord) {
  return fract(52.9829189 * fract(dot(fragCoord, vec2(0.06711056, 0.00583715))));
}

// 0: a lens-shaped band of light on a diagonal, bright upper rim, wide soft lower wing.
vec3 shapeHalo(vec2 p, vec2 ct, vec2 ct2, float warp) {
  vec2 q = rot2(0.68) * p;
  float dr = (drift(q * 0.44 + vec2(0.35, -0.25), ct) - 0.5) * 0.14 * warp;
  float u = (q.x + 0.08 * ct.x * warp) / 1.12;
  float env = exp(-u * u * 1.12);
  float breath = 1.0 + 0.14 * ct.y * warp + 0.05 * ct2.x * warp;
  float bandW = (0.055 + 0.58 * env) * breath;
  float spine = 0.22 * cos(q.x * 0.94 - 0.12 + ct.x * 0.22 * warp)
              - 0.045 * sin(q.x * 1.70 + ct.y * 0.24 * warp) * (0.4 + 0.6 * warp)
              + dr;
  float d = q.y - spine;
  float side = smoothstep(-bandW * 0.32, bandW * 0.32, d);
  float sigma = mix(max(0.058, bandW * 1.22), max(0.036, bandW * 0.36), side);
  float body = exp(-sq(d / sigma));
  float belly = exp(-sq((d + bandW * 0.22) / max(0.06, bandW * 0.88)));
  float rim = exp(-sq((d - bandW * 0.22) / max(0.036, bandW * 0.28)))
            * smoothstep(-bandW * 0.28, bandW * 0.20, d) * (0.28 + 0.72 * env);
  float crest = exp(-sq((d - bandW * 0.14) / max(0.022, bandW * 0.14)));
  float halo = exp(-sq((d + bandW * 0.46) / max(0.22, bandW * 1.75))) * env * 0.42;
  vec3 col = uColor0;
  col = mix(col, uColor1, clamp(body * 0.96 + halo, 0.0, 1.0));
  col = mix(col, uColor2, clamp(belly * 0.86 + body * 0.44, 0.0, 1.0));
  col = mix(col, uColor3, clamp(rim * 0.88, 0.0, 1.0));
  return col + uColor3 * crest * 0.36 * (1.0 - uLight);
}

// 1: vertical folds of a curtain catching light on their ridges.
vec3 shapeDrape(vec2 p, vec2 ct, vec2 ct2, float warp) {
  float sway = (drift(p * vec2(0.52, 0.40), ct) - 0.5) * 0.30 * warp;
  float x = p.x + 0.16 * sin(p.y * 1.25 + ct.x * 0.62) * warp + sway;
  float f1 = sin(x * 2.95 + ct.x * 0.90 + 0.35 * sin(p.y * 0.85 + ct.y * 0.48));
  float f2 = cos(x * 5.10 - ct.y * 0.82 + 0.30 * cos(p.y * 1.15 - ct2.x * 0.4));
  float f3 = sin(x * 1.75 + p.y * 0.32 + ct2.y * 0.50);
  float drape = clamp(0.5 + 0.36 * f1 + 0.18 * f2 + 0.16 * f3, 0.0, 1.0);
  float vMask = exp(-sq((p.y - 0.06 - 0.08 * ct.y) / 1.22));
  float lit = pow(clamp(0.5 + 0.5 * f1, 0.0001, 1.0), 2.2) * vMask;
  float ridge = pow(clamp(0.5 + 0.5 * (f1 * 0.72 + f2 * 0.28), 0.0001, 1.0), 4.2) * vMask;
  vec3 col = uColor0;
  col = mix(col, uColor1, clamp(drape * 0.94 * (0.45 + 0.55 * vMask), 0.0, 1.0));
  col = mix(col, uColor2, clamp(lit * 0.92, 0.0, 1.0));
  col = mix(col, uColor3, clamp(ridge * 0.88, 0.0, 1.0));
  return col + uColor3 * pow(clamp(0.5 + 0.5 * f1, 0.0001, 1.0), 7.5) * vMask * 0.24 * (1.0 - uLight);
}

// 2: a curved veil falling the other way, with a thin bright edge on its lower side.
vec3 shapeVeil(vec2 p, vec2 ct, vec2 ct2, float warp) {
  vec2 q = rot2(-0.56) * p;
  float dr = (drift(q * 0.44 + vec2(0.22, -0.30), ct) - 0.5) * 0.14 * warp;
  float u = (q.x + 0.08 * ct.y * warp) / 1.10;
  float env = exp(-u * u * 1.08);
  float breath = 1.0 + 0.13 * ct.x * warp + 0.05 * ct2.y * warp;
  float w = (0.056 + 0.54 * env) * breath;
  float curve = 0.20 * cos(q.x * 0.96 + 0.14 + ct.y * 0.22 * warp)
              - 0.04 * sin(q.x * 1.68 - ct.x * 0.22 * warp) * warp
              + dr;
  float d = q.y - curve;
  float side = smoothstep(-w * 0.32, w * 0.32, d);
  float sigma = mix(max(0.034, w * 0.36), max(0.056, w * 1.24), side);
  float body = exp(-sq(d / sigma));
  float wing = exp(-sq((d - w * 0.32) / max(0.07, w * 1.12)));
  float mid = exp(-sq((d - w * 0.12) / max(0.055, w * 0.72))) * (0.30 + 0.70 * env);
  float edge = exp(-sq((d + w * 0.12) / max(0.026, w * 0.22))) * smoothstep(w * 0.28, -w * 0.18, d);
  float razor = exp(-sq((d + w * 0.08) / max(0.018, w * 0.12)));
  float halo = exp(-sq((d - w * 0.44) / max(0.22, w * 1.8))) * env * 0.45;
  vec3 col = uColor0;
  col = mix(col, uColor1, clamp(wing * 0.94 + halo, 0.0, 1.0));
  col = mix(col, uColor2, clamp(mid * 0.88 + body * 0.42, 0.0, 1.0));
  col = mix(col, uColor3, clamp(edge * 0.92, 0.0, 1.0));
  return col + uColor3 * razor * 0.38 * (1.0 - uLight);
}

// 3: layered horizon bands with a thin luminous ribbon between them.
vec3 shapeRibbon(vec2 p, vec2 ct, vec2 ct2, float warp) {
  float dr = (drift(p * vec2(0.52, 0.72), ct) - 0.5) * 0.18 * warp;
  float waveA = 0.14 * sin(p.x * 1.18 - 0.45 + ct.x * 0.55) * (0.55 + 0.45 * warp);
  float waveB = 0.045 * cos(p.x * 2.05 + ct2.y * 0.42) * warp;
  float y = p.y - (waveA + waveB + dr);
  float upper = exp(-sq((y - 0.42) / 0.36));
  float lower = smoothstep(0.18, -0.78, y);
  float bloom = exp(-sq((y + 0.24 - 0.06 * cos(p.x * 1.25 + ct.y * 0.45)) / 0.26))
              * exp(-sq((p.x - 0.14 + ct.x * 0.14) / 0.98));
  float glow = exp(-sq((y - 0.02) / 0.16));
  float core = exp(-sq((y - 0.02) / 0.065)) * (0.76 + 0.24 * cos(p.x * 1.35 - ct.x * 0.58));
  vec3 col = uColor0;
  col = mix(col, uColor1, clamp(upper * 0.84 + lower * 0.86, 0.0, 1.0));
  // Below the ribbon the light settles into a dim mix of body and lit colour, so the lower half never goes flat.
  col = mix(col, mix(uColor1, uColor2, 0.4), clamp(smoothstep(0.10, -0.58, y) * 0.62, 0.0, 1.0));
  col = mix(col, uColor2, clamp(glow * 0.78, 0.0, 1.0));
  col = mix(col, mix(uColor2, uColor3, 0.55), clamp(bloom * 0.55, 0.0, 1.0));
  return mix(col, uColor3, clamp(core * 0.86, 0.0, 1.0));
}

vec3 filmGrain(vec3 col, vec2 fragCoord) {
  float dither = (ign(fragCoord) - 0.5) / 255.0;
  if (uGrain <= 0.001) return clamp(col + dither, 0.0, 1.0);
  // Grain size in CSS px, so it reads the same at 1x and 2x.
  vec2 g = floor(fragCoord / max(uDpr * 0.72, 1.0));
  vec2 shift = vec2(fract(uGrainStep * 0.317) * 211.0, fract(uGrainStep * 0.713) * 173.0);
  float fine = (hash12(g + shift) + hash12(g + shift.yx + vec2(41.7, 19.3)) - 1.0) * 0.82;
  float clump = (vnoise(g * 0.52 + shift * 0.17) - 0.5) * 0.55;
  float mono = fine * 0.76 + clump * 0.24;
  float r = hash12(g + shift + vec2(11.3, 5.7)) - 0.5;
  float b = hash12(g + shift + vec2(29.1, 47.9)) - 0.5;
  vec3 noise = vec3(mono + r * 0.14, mono, mono + b * 0.14);
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float curve = 0.72 + 0.36 * (4.0 * lum * (1.0 - lum));
  float strength = pow(uGrain, 0.88) * mix(0.44, 0.28, uLight) * curve;
  // Lift the deepest blacks a touch on dark grounds so the grain shows in them too.
  vec3 base = mix(max(col, vec3(0.032 * uGrain)), col, uLight);
  return clamp(base + noise * strength + dither, 0.0, 1.0);
}

vec3 film(vec2 fragCoord) {
  vec2 uv = fragCoord / max(uResolution, vec2(1.0));
  vec2 p = (uv - 0.5) * 2.0;
  p.x *= uResolution.x / max(uResolution.y, 1.0);
  p -= uPointer * 0.16;
  p = rot2(uAngle) * p;
  p /= max(uScale, 0.2);
  vec2 ct = vec2(cos(uPhase), sin(uPhase));
  vec2 ct2 = vec2(cos(uPhase * 2.0), sin(uPhase * 2.0));
  vec3 col;
  if (uMode < 0.5) col = shapeHalo(p, ct, ct2, uWarp);
  else if (uMode < 1.5) col = shapeDrape(p, ct, ct2, uWarp);
  else if (uMode < 2.5) col = shapeVeil(p, ct, ct2, uWarp);
  else col = shapeRibbon(p, ct, ct2, uWarp);
  return filmGrain(col, fragCoord);
}
`;

const VERT_WEBGL2 = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;
const FRAG_WEBGL2 = `#version 300 es
precision highp float;
out vec4 outColor;
${CORE}
void main() { outColor = vec4(film(gl_FragCoord.xy), 1.0); }
`;
const VERT_WEBGL1 = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;
const FRAG_WEBGL1 = `
precision highp float;
${CORE}
void main() { gl_FragColor = vec4(film(gl_FragCoord.xy), 1.0); }
`;

type AnyGL = WebGLRenderingContext | WebGL2RenderingContext;

function compileShader(gl: AnyGL, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(gl: AnyGL, vertSrc: string, fragSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const program = vs && fs ? gl.createProgram() : null;
  if (!program) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs!);
  gl.attachShader(program, fs!);
  gl.linkProgram(program);
  gl.deleteShader(vs!);
  gl.deleteShader(fs!);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

const UNIFORMS = ["uResolution", "uDpr", "uPhase", "uGrain", "uWarp", "uAngle", "uScale", "uMode", "uLight", "uPointer", "uGrainStep", "uColor0", "uColor1", "uColor2", "uColor3"] as const;

/**
 * A WebGL2 (else WebGL1) renderer on `canvas`, or null when neither is available or the shader does not compile,
 * so the caller can draw the 2D still instead. When it returns null the context it may have opened is handed back.
 */
export function createFilmGradientWebGLRenderer(canvas: HTMLCanvasElement): FilmGradientWebGLRenderer | null {
  const attrs: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: "default" };
  let gl: AnyGL | null = null;
  let version: 1 | 2 = 2;
  try {
    gl = canvas.getContext("webgl2", attrs);
  } catch {
    gl = null;
  }
  if (!gl) {
    version = 1;
    try {
      gl = canvas.getContext("webgl", attrs);
    } catch {
      gl = null;
    }
  }
  if (!gl) return null;

  const program = version === 2 ? linkProgram(gl, VERT_WEBGL2, FRAG_WEBGL2) : linkProgram(gl, VERT_WEBGL1, FRAG_WEBGL1);
  const buffer = program ? gl.createBuffer() : null;
  if (!program || !buffer) {
    if (program) gl.deleteProgram(program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  // One triangle that covers the viewport.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  const loc = Object.fromEntries(UNIFORMS.map((u) => [u, gl!.getUniformLocation(program, u)])) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  let disposed = false;

  return {
    version,
    render(f) {
      if (disposed || !gl || gl.isContextLost()) return;
      const w = canvas.width;
      const h = canvas.height;
      if (w < 1 || h < 1) return;
      gl.viewport(0, 0, w, h);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(loc.uResolution, w, h);
      gl.uniform1f(loc.uDpr, f.dpr);
      gl.uniform1f(loc.uPhase, f.phase);
      gl.uniform1f(loc.uGrain, f.grain);
      gl.uniform1f(loc.uWarp, f.warp);
      gl.uniform1f(loc.uAngle, f.angle);
      gl.uniform1f(loc.uScale, f.scale);
      gl.uniform1f(loc.uMode, f.mode);
      gl.uniform1f(loc.uLight, f.light);
      gl.uniform2f(loc.uPointer, f.pointerX, f.pointerY);
      gl.uniform1f(loc.uGrainStep, f.grainStep);
      const [c0, c1, c2, c3] = f.colors as [Rgb01, Rgb01, Rgb01, Rgb01];
      gl.uniform3f(loc.uColor0, c0[0], c0[1], c0[2]);
      gl.uniform3f(loc.uColor1, c1[0], c1[1], c1[2]);
      gl.uniform3f(loc.uColor2, c2[0], c2[1], c2[2]);
      gl.uniform3f(loc.uColor3, c3[0], c3[1], c3[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose(loseContext = false) {
      if (disposed || !gl) return;
      disposed = true;
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      if (loseContext) gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

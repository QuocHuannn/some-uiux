/**
 * Cloth for the covers (zipper-reveal, veil-reveal): ClothSheet moves it, ClothView draws it. A sheet is a grid of points
 * held together by lengths that do not change; z is its height over the page. The view puts the points in a texture and
 * lets the GPU draw a smooth surface through them: a real over-and-under weave, light from the top left, darker folds,
 * and a soft shadow on what lies under it. All distances are in CSS px of the canvas, y down.
 */

export interface ClothBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ClothStep {
  /** Pull towards the page, px/s². Default 1400. */
  gravity?: number;
  /** Speed kept per step in the plane and in height. Default 0.99 and 0.975. */
  keep?: [number, number];
  /** How much of a slide is lost per step where it lies on the page, 0 to 1. Default 0.14. */
  grip?: number;
  /** Lowest and highest z of each point. Default 0 and no ceiling. */
  floor?: Float32Array;
  ceiling?: Float32Array;
  /** Runs several times a step: hold points where they have to be by writing to `p`. */
  hold?: (p: Float32Array) => void;
}

// Adapted from inkspireadi/fabric-kit (MIT, Copyright (c) 2026 Aditya Sur) lib/fabricui/cloth-sheet.js at 62a2969.
// Rewritten for some-uiux: surface, weave, light and shadow are drawn on the GPU, several sheets share one canvas.

/** Steps a second. Even steps keep the motion smooth, whatever the screen's rate. */
export const CLOTH_HZ = 120;
/** Times the lengths are put right in a step: fewer on a slow machine, where the cloth gets a little stretchy instead of late. */
const PASSES = 8;
const PASSES_SLOW = 5;
/** A frame's worth of steps takes longer than the first: fewer passes. Under the second: all of them again. */
const SLOW_MS = 6;
const QUICK_MS = 2.5;

export class ClothSheet {
  readonly nx: number;
  readonly ny: number;
  readonly n: number;
  /** Distance between points, px. */
  readonly sx: number;
  readonly sy: number;
  /** Points now, and one step ago. */
  readonly p: Float32Array;
  readonly q: Float32Array;
  /** Where it was laid: x, y, z. */
  readonly rest: Float32Array;
  /** Between the last two steps, for drawing. */
  readonly shown: Float32Array;
  private readonly before: Float32Array;
  private readonly ends: Uint32Array;
  private readonly lengths: Float32Array;
  private readonly firm: Float32Array;
  private due = 0;
  private cost = 0;
  private slow = false;

  constructor(
    readonly box: ClothBox,
    { spacing = 8, bend = 0.12, height }: { spacing?: number; bend?: number; height?: (x: number, y: number) => number } = {},
  ) {
    const nx = (this.nx = Math.max(4, Math.round(box.w / spacing) + 1));
    const ny = (this.ny = Math.max(4, Math.round(box.h / spacing) + 1));
    const n = (this.n = nx * ny);
    this.sx = box.w / (nx - 1);
    this.sy = box.h / (ny - 1);
    this.rest = new Float32Array(3 * n);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = 3 * (j * nx + i);
        this.rest[k] = box.x + i * this.sx;
        this.rest[k + 1] = box.y + j * this.sy;
        this.rest[k + 2] = height?.(i * this.sx, j * this.sy) ?? 0;
      }
    this.p = this.rest.slice();
    this.q = this.rest.slice();
    this.before = this.rest.slice();
    this.shown = this.rest.slice();
    const ends: number[] = [];
    const firm: number[] = [];
    const tie = (a: number, b: number, k: number) => {
      ends.push(3 * a, 3 * b);
      firm.push(k * 0.5);
    };
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        if (i + 1 < nx) tie(k, k + 1, 1);
        if (j + 1 < ny) tie(k, k + nx, 1);
        if (i + 1 < nx && j + 1 < ny) tie(k, k + nx + 1, 0.5);
        if (i > 0 && j + 1 < ny) tie(k, k + nx - 1, 0.5);
        if (i + 2 < nx) tie(k, k + 2, bend);
        if (j + 2 < ny) tie(k, k + 2 * nx, bend);
      }
    this.ends = Uint32Array.from(ends);
    this.firm = Float32Array.from(firm);
    const r = this.rest;
    this.lengths = Float32Array.from(firm, (_, c) => {
      const a = ends[2 * c]!;
      const b = ends[2 * c + 1]!;
      return Math.hypot(r[b]! - r[a]!, r[b + 1]! - r[a + 1]!, r[b + 2]! - r[a + 2]!);
    });
  }

  /** Puts every point somewhere, at rest there. */
  place(at: (k: number, rest: Float32Array, out: Float32Array) => void) {
    for (let k = 0; k < this.n; k++) at(3 * k, this.rest, this.p);
    this.q.set(this.p);
    this.before.set(this.p);
    this.shown.set(this.p);
  }

  /** Moves on by `dt` seconds in even steps. `each` runs before a step with its share of the frame, 0 to 1. */
  advance(dt: number, step: ClothStep, each?: (share: number) => void) {
    const h = 1 / CLOTH_HZ;
    this.due = Math.min(4 * h, this.due + dt);
    const steps = Math.floor(this.due / h + 1e-6);
    const from = performance.now();
    this.due -= steps * h;
    for (let s = 1; s <= steps; s++) {
      this.before.set(this.p);
      each?.(s / steps);
      this.step(h, step);
    }
    this.cost += (performance.now() - from - this.cost) * 0.1;
    this.slow = this.cost > (this.slow ? QUICK_MS : SLOW_MS);
    const t = this.due / h;
    const { shown, before, p } = this;
    for (let i = 0; i < p.length; i++) shown[i] = before[i]! + (p[i]! - before[i]!) * t;
  }

  /** The most any point moved in the last step, px. */
  get stir(): number {
    let most = 0;
    for (let i = 0; i < this.p.length; i++) most = Math.max(most, Math.abs(this.p[i]! - this.before[i]!));
    return most;
  }

  private step(h: number, { gravity = 1400, keep = [0.99, 0.975], grip = 0.14, floor, ceiling, hold }: ClothStep) {
    const { p, q, n, ends, lengths, firm } = this;
    const g = gravity * h * h;
    const [kx, kz] = keep;
    for (let a = 0; a < 3 * n; a += 3) {
      const x = p[a]!;
      const y = p[a + 1]!;
      const z = p[a + 2]!;
      p[a] = x + (x - q[a]!) * kx;
      p[a + 1] = y + (y - q[a + 1]!) * kx;
      p[a + 2] = z + (z - q[a + 2]!) * kz - g;
      q[a] = x;
      q[a + 1] = y;
      q[a + 2] = z;
    }
    const m = lengths.length;
    const passes = this.slow ? PASSES_SLOW : PASSES;
    for (let pass = 0; pass < passes; pass++) {
      for (let c = 0; c < m; c++) {
        const a = ends[2 * c]!;
        const b = ends[2 * c + 1]!;
        const dx = p[b]! - p[a]!;
        const dy = p[b + 1]! - p[a + 1]!;
        const dz = p[b + 2]! - p[a + 2]!;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < 1e-6) continue;
        const f = ((d - lengths[c]!) / d) * firm[c]!;
        p[a] = p[a]! + dx * f;
        p[a + 1] = p[a + 1]! + dy * f;
        p[a + 2] = p[a + 2]! + dz * f;
        p[b] = p[b]! - dx * f;
        p[b + 1] = p[b + 1]! - dy * f;
        p[b + 2] = p[b + 2]! - dz * f;
      }
      hold?.(p);
      for (let k = 0; k < n; k++) {
        const low = floor ? floor[k]! : 0;
        const a = 3 * k + 2;
        if (p[a]! < low) p[a] = low;
        else if (ceiling && p[a]! > ceiling[k]!) p[a] = ceiling[k]!;
      }
    }
    for (let k = 0; k < n; k++) {
      const a = 3 * k;
      if (p[a + 2]! > (floor ? floor[k]! : 0) + 0.05) continue;
      p[a] = q[a]! + (p[a]! - q[a]!) * (1 - grip);
      p[a + 1] = q[a + 1]! + (p[a + 1]! - q[a + 1]!) * (1 - grip);
    }
  }
}

/* ── Drawing ── */

/** How a cloth looks. Colours are sRGB, 0 to 1. */
export interface ClothLook {
  color: readonly number[];
  /** 1 hides what is under it; less lets it through between the threads. Default 1. */
  cover?: number;
  /** Width of a thread, px. Default 1.5. */
  thread?: number;
  /** 0 plain weave (linen, voile), 1 twill (canvas, denim). Default 0. */
  twill?: number;
  /** Satin gloss along the threads, 0 to 1. Default 0.25. */
  gloss?: number;
  /** How dark the shadow under it is, 0 to 1. Default 0.35. */
  shadow?: number;
  /** Which edges have a sewn hem: left, top, right, bottom. Default all. */
  hem?: readonly [number, number, number, number];
  /** Everything fades by this, shadow too. Default 1. */
  alpha?: number;
  /** Width of a fade along the canvas edges, px: left, top, right, bottom. For cloth that leaves the canvas. Default none. */
  feather?: readonly [number, number, number, number];
}

const LIGHT = "vec3(-0.46, -0.62, 1.0)";
/** Eye over the middle of the canvas, px: what lifts looks a little larger. */
export const EYE = 1100;

const SURFACE = `
uniform highp sampler2D u_points;
uniform ivec2 u_size;
uniform vec2 u_cell;
uniform vec2 u_canvas;
in vec2 a_at;
vec3 raw(ivec2 i) { return texelFetch(u_points, i, 0).xyz; }
// Past the edge it goes on straight, so the edge itself stays where its points are.
vec3 at(ivec2 i) {
  ivec2 c = clamp(i, ivec2(0), u_size - 1);
  vec3 v = raw(c);
  return i == c ? v : 2.0 * v - raw(clamp(2 * c - i, ivec2(0), u_size - 1));
}
vec4 w0(float t) { float u = 1.0 - t; return vec4(u*u*u, 3.0*t*t*t - 6.0*t*t + 4.0, -3.0*t*t*t + 3.0*t*t + 3.0*t + 1.0, t*t*t) / 6.0; }
vec4 w1(float t) { float u = 1.0 - t; return vec4(-u*u, 3.0*t*t - 4.0*t, -3.0*t*t + 2.0*t + 1.0, t*t) * 0.5; }
vec4 w2(float t) { return vec4(1.0 - t, 3.0*t - 2.0, 1.0 - 3.0*t, t); }
void surface(out vec3 pos, out vec3 ds, out vec3 dt, out float bend) {
  ivec2 b = min(ivec2(floor(a_at)), u_size - 2);
  vec2 f = a_at - vec2(b);
  vec4 x0 = w0(f.x), y0 = w0(f.y), x1 = w1(f.x), y1 = w1(f.y), x2 = w2(f.x), y2 = w2(f.y);
  pos = ds = dt = vec3(0.0);
  vec3 dd = vec3(0.0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
    vec3 v = at(b + ivec2(i - 1, j - 1));
    pos += v * x0[i] * y0[j];
    ds += v * x1[i] * y0[j];
    dt += v * x0[i] * y1[j];
    dd += v * (x2[i] * y0[j] / (u_cell.x * u_cell.x) + x0[i] * y2[j] / (u_cell.y * u_cell.y));
  }
  ds /= u_cell.x;
  dt /= u_cell.y;
  bend = dot(dd, normalize(cross(ds, dt)));
}
vec4 place(vec3 p) {
  vec2 mid = u_canvas * 0.5;
  vec2 xy = mid + (p.xy - mid) * (${EYE.toFixed(1)} / (${EYE.toFixed(1)} - min(p.z, 500.0)));
  return vec4(xy.x / u_canvas.x * 2.0 - 1.0, 1.0 - xy.y / u_canvas.y * 2.0, clamp(-p.z / 500.0, -1.0, 1.0), 1.0);
}`;

const FEATHER = `
uniform vec4 u_feather; uniform vec3 u_screen;
float feather() {
  vec2 at = vec2(gl_FragCoord.x, u_screen.y - gl_FragCoord.y) / u_screen.z;
  vec4 d = vec4(at, u_screen.xy / u_screen.z - at) / max(u_feather, vec4(0.001));
  vec4 k = mix(vec4(1.0), smoothstep(0.0, 1.0, d), step(0.5, u_feather));
  return k.x * k.y * k.z * k.w;
}`;

const CLOTH_VERT = `#version 300 es
precision highp float;
precision highp int;
${SURFACE}
out vec3 v_s; out vec3 v_t; out vec2 v_uv; out float v_bend;
void main() {
  vec3 p;
  surface(p, v_s, v_t, v_bend);
  v_uv = a_at * u_cell;
  gl_Position = place(p);
}`;

const CLOTH_FRAG = `#version 300 es
precision highp float;
in vec3 v_s; in vec3 v_t; in vec2 v_uv; in float v_bend;
uniform vec3 u_color;
uniform vec2 u_sheet;
uniform float u_cover, u_thread, u_twill, u_gloss, u_alpha;
uniform vec4 u_hem;
uniform sampler2D u_print;
uniform vec4 u_printBox;
uniform vec3 u_printColor;
out vec4 o;${FEATHER}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec3 S = normalize(v_s), T = normalize(v_t);
  vec3 N = normalize(cross(v_s, v_t));
  bool back = N.z < 0.0;
  if (back) N = -N;
  float bend = back ? -v_bend : v_bend;

  // The weave: each cell is one thread lying over the other, warp down the sheet or weft across it.
  vec2 g = v_uv / u_thread;
  float fine = 1.0 - smoothstep(0.36, 0.66, max(length(dFdx(g)), length(dFdy(g))));
  vec2 c = floor(g), f = fract(g) - 0.5;
  float plain = mod(c.x + c.y, 2.0);
  float twill = step(mod(c.x + c.y, 4.0), 1.5);
  float warp = mix(plain, twill, step(0.5, u_twill));
  // Round across the thread, and a long bulge along it where it comes up.
  vec2 round_ = mix(vec2(f.x * 0.45, f.y * 1.7), vec2(f.x * 1.7, f.y * 0.45), warp);
  vec3 n = normalize(N + (S * round_.x + T * round_.y) * 0.5 * fine);
  // No two threads are alike: a little thicker here, a little paler there.
  float slub = mix(noise(vec2(v_uv.x * 0.035, c.y * 0.73)), noise(vec2(c.x * 0.73, v_uv.y * 0.035)), warp) - 0.5;
  float gap = smoothstep(0.32, 0.5, abs(warp > 0.5 ? f.x : f.y)) * fine;

  vec3 L = normalize(${LIGHT});
  float flat_ = L.z;
  float lit = dot(n, L);
  // Wrapped light, so folds turn dark slowly; 1 on a sheet that lies flat.
  float shade = pow(max(lit * 0.62 + 0.38, 0.0), 1.7) / pow(flat_ * 0.62 + 0.38, 1.7);
  float valley = clamp(bend * 2.6, 0.0, 0.5), ridge = clamp(-bend * 1.5, 0.0, 0.2);
  shade *= (1.0 - valley) * (1.0 + ridge);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float along = dot(H, warp > 0.5 ? T : S);
  float shine = pow(max(1.0 - along * along, 0.0), 26.0) * pow(max(dot(N, H), 0.0), 7.0) - pow(H.z, 7.0) * 0.72;

  vec3 base = pow(u_color, vec3(2.2)) * (back ? 0.72 : 1.0) * (1.0 + slub * 0.34) * (1.0 - gap * 0.3) * mix(1.0, warp > 0.5 ? 1.05 : 0.94, fine);

  // Embroidery: long shiny stitches laid across, a hair proud of the cloth.
  vec2 pu = (v_uv - u_printBox.xy) / u_printBox.zw;
  float ink = !back && u_printBox.z > 0.0 && all(greaterThan(pu, vec2(0.0))) && all(lessThan(pu, vec2(1.0))) ? texture(u_print, pu).a : 0.0;
  float rib = 0.5 + 0.5 * sin((v_uv.y * 0.9 + v_uv.x * 0.35) * 4.2);
  base = mix(base, pow(u_printColor, vec3(2.2)) * (0.8 + 0.3 * rib), ink);

  // The hem: folded over once and sewn down.
  vec4 e4 = vec4(v_uv, u_sheet - v_uv) + (1.0 - u_hem) * 1e4;
  float e = min(min(e4.x, e4.y), min(e4.z, e4.w));
  float fold = smoothstep(6.6, 7.4, e);
  float run = min(e4.x, e4.z) < min(e4.y, e4.w) ? v_uv.y : v_uv.x;
  float stitch = (1.0 - smoothstep(0.35, 0.75, abs(e - 5.2))) * smoothstep(0.12, 0.2, abs(fract(run / 4.6) - 0.5));
  shade *= 1.0 - 0.16 * smoothstep(9.0, 7.4, e) * fold;
  shade *= 1.0 + 0.07 * (1.0 - fold);
  base = mix(base, base * 1.5 + 0.03, stitch * 0.7);

  vec3 rgb = base * shade + vec3(max(shine, -0.03)) * u_gloss * (0.25 + base) ;
  // Never brighter than white: with alpha below 1 the browser would wrap round.
  rgb = min(pow(max(rgb, 0.0), vec3(1.0 / 2.2)), 1.0);
  // Seen at a slant there are more threads in the way.
  float hole = (1.0 - u_cover) * mix(0.75, 1.0 - warp * 0.35, fine);
  float a = 1.0 - pow(hole, 1.0 / max(N.z, 0.2));
  a = max(max(a, ink), mix(1.0 - (1.0 - u_cover) * 0.35, a, fold)) * u_alpha * feather();
  o = vec4(rgb * a, a);
}`;

const SHADE_VERT = `#version 300 es
precision highp float;
precision highp int;
${SURFACE}
void main() {
  vec3 p, s, t; float b;
  surface(p, s, t, b);
  p.xy += vec2(0.42, 0.62) * max(p.z, 0.0) + vec2(0.6, 1.4);
  p.z = 0.0;
  gl_Position = place(p);
}`;
const SHADE_FRAG = `#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(1.0); }`;
const FULL_VERT = `#version 300 es
in vec2 a_at; out vec2 v_uv;
void main() { v_uv = a_at; gl_Position = vec4(a_at * 2.0 - 1.0, 0.0, 1.0); }`;
const BLUR_FRAG = `#version 300 es
precision mediump float;
in vec2 v_uv; uniform sampler2D u_from; uniform vec2 u_by; out vec4 o;
void main() {
  float s = texture(u_from, v_uv).r * 0.1964;
  s += (texture(u_from, v_uv + u_by * 1.4118).r + texture(u_from, v_uv - u_by * 1.4118).r) * 0.2969;
  s += (texture(u_from, v_uv + u_by * 3.2941).r + texture(u_from, v_uv - u_by * 3.2941).r) * 0.0945;
  s += (texture(u_from, v_uv + u_by * 5.1765).r + texture(u_from, v_uv - u_by * 5.1765).r) * 0.0104;
  o = vec4(s);
}`;
const STAIN_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv; uniform sampler2D u_from; uniform float u_dark; out vec4 o;${FEATHER}
void main() { o = vec4(0.0, 0.0, 0.0, texture(u_from, v_uv).r * u_dark * feather()); }`;

interface Mesh {
  points: WebGLTexture;
  vao: WebGLVertexArrayObject;
  buffers: WebGLBuffer[];
  count: number;
  data: Float32Array;
}

/** Words sewn onto a sheet: drawn once to a canvas, stretched over `box` (px on the cloth). */
export interface ClothPrint {
  image: HTMLCanvasElement;
  box: ClothBox;
  color: readonly number[];
}

/** Subdivisions between two points: enough for smooth folds at any size. */
const FINE = 3;

/** Calls `run` when the pixel ratio changes: page zoom, or a window moved to another screen. Returns the way to stop. */
export function onPixelRatio(run: () => void): () => void {
  let query: MediaQueryList;
  const watch = () => {
    query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    query.addEventListener("change", changed, { once: true });
  };
  const changed = () => {
    watch();
    run();
  };
  watch();
  return () => query.removeEventListener("change", changed);
}

export class ClothView {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null;
  private programs: { cloth: WebGLProgram; shade: WebGLProgram; blur: WebGLProgram; stain: WebGLProgram } | null = null;
  private places = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private meshes = new Map<ClothSheet, Mesh>();
  private quad: WebGLVertexArrayObject | null = null;
  private soft: { fbo: WebGLFramebuffer; tex: WebGLTexture }[] = [];
  private softW = 0;
  private softH = 0;
  private prints = new Map<ClothPrint, WebGLTexture>();
  private blank: WebGLTexture | null = null;
  private w = 1;
  private h = 1;

  /** `onLost(true)` when the browser takes the GPU away, `onLost(false)` when it is back and the next draw works again. */
  constructor(
    host: HTMLElement,
    private onLost: (lost: boolean) => void,
  ) {
    // Its own canvas: one whose context was given back cannot be used again (React mounts twice in development).
    const canvas = (this.canvas = host.ownerDocument.createElement("canvas"));
    Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    host.appendChild(canvas);
    this.gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, depth: true });
    if (this.gl && !this.init()) this.gl = null;
    canvas.addEventListener("webglcontextlost", this.lost);
    canvas.addEventListener("webglcontextrestored", this.restored);
  }

  /** False without WebGL2: show the still cover. */
  get ok() {
    return !!this.gl && !!this.programs;
  }

  private lost = (e: Event) => {
    e.preventDefault();
    this.programs = null;
    this.onLost(true);
  };

  private restored = () => {
    this.meshes.clear();
    this.prints.clear();
    this.places.clear();
    this.soft = [];
    this.softW = 0;
    if (this.init()) this.onLost(false);
  };

  private init(): boolean {
    const gl = this.gl!;
    const make = (vert: string, frag: string) => {
      const program = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, vert],
        [gl.FRAGMENT_SHADER, frag],
      ] as const) {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(`Cloth: a shader did not compile.\n${gl.getShaderInfoLog(s) ?? ""}`);
        gl.attachShader(program, s);
        gl.deleteShader(s);
      }
      gl.bindAttribLocation(program, 0, "a_at");
      gl.linkProgram(program);
      return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
    };
    const cloth = make(CLOTH_VERT, CLOTH_FRAG);
    const shade = make(SHADE_VERT, SHADE_FRAG);
    const blur = make(FULL_VERT, BLUR_FRAG);
    const stain = make(FULL_VERT, STAIN_FRAG);
    if (!cloth || !shade || !blur || !stain) return false;
    this.programs = { cloth, shade, blur, stain };
    this.quad = gl.createVertexArray();
    gl.bindVertexArray(this.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.blank = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return true;
  }

  private at(program: WebGLProgram, name: string) {
    let m = this.places.get(program);
    if (!m) this.places.set(program, (m = new Map()));
    if (!m.has(name)) m.set(name, this.gl!.getUniformLocation(program, name));
    return m.get(name)!;
  }

  /** Canvas size in CSS px. */
  resize(w: number, h: number, dpr = Math.min(2, window.devicePixelRatio || 1)) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    const [W, H] = [Math.max(1, Math.round(w * dpr)), Math.max(1, Math.round(h * dpr))];
    if (this.canvas.width !== W) this.canvas.width = W;
    if (this.canvas.height !== H) this.canvas.height = H;
  }

  private mesh(sheet: ClothSheet): Mesh {
    const have = this.meshes.get(sheet);
    if (have) return have;
    const gl = this.gl!;
    const cols = (sheet.nx - 1) * FINE + 1;
    const rows = (sheet.ny - 1) * FINE + 1;
    const at = new Float32Array(2 * cols * rows);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        at[2 * (j * cols + i)] = i / FINE;
        at[2 * (j * cols + i) + 1] = j / FINE;
      }
    const index = new Uint32Array(6 * (cols - 1) * (rows - 1));
    let m = 0;
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < cols - 1; i++) {
        const a = j * cols + i;
        index.set([a, a + 1, a + cols, a + 1, a + cols + 1, a + cols], m);
        m += 6;
      }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, at, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    const points = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, points);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, sheet.nx, sheet.ny);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const made: Mesh = { points, vao, buffers: [vb, ib], count: index.length, data: new Float32Array(4 * sheet.n) };
    this.meshes.set(sheet, made);
    return made;
  }

  /** Lets go of a sheet that was replaced. */
  drop(sheet: ClothSheet) {
    const m = this.meshes.get(sheet);
    if (!m || !this.gl) return;
    this.gl.deleteTexture(m.points);
    this.gl.deleteVertexArray(m.vao);
    m.buffers.forEach((b) => this.gl!.deleteBuffer(b));
    this.meshes.delete(sheet);
  }

  private softTargets(w: number, h: number) {
    const gl = this.gl!;
    if (this.softW === w && this.softH === h) return;
    this.soft.forEach((s) => (gl.deleteFramebuffer(s.fbo), gl.deleteTexture(s.tex)));
    this.softW = w;
    this.softH = h;
    this.soft = [0, 1].map(() => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { fbo, tex };
    });
  }

  private printTexture(print: ClothPrint) {
    const gl = this.gl!;
    let tex = this.prints.get(print);
    if (!tex) {
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print.image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      this.prints.set(print, tex);
    }
    return tex;
  }

  /** Cloth on its way out fades at the edge of the canvas instead of being cut. */
  private edge(program: WebGLProgram, { feather = [0, 0, 0, 0] }: ClothLook) {
    this.gl!.uniform4f(this.at(program, "u_feather"), feather[0], feather[1], feather[2], feather[3]);
    this.gl!.uniform3f(this.at(program, "u_screen"), this.canvas.width, this.canvas.height, this.canvas.width / this.w);
  }

  /** Draws the sheets with one shadow for all of them. */
  draw(sheets: { sheet: ClothSheet; hem?: ClothLook["hem"]; print?: ClothPrint | null }[], look: ClothLook) {
    const gl = this.gl;
    const P = this.programs;
    if (!gl || !P || gl.isContextLost()) return;
    const { w, h } = this;
    const alpha = look.alpha ?? 1;
    gl.activeTexture(gl.TEXTURE0);
    const meshes = sheets.map(({ sheet }) => {
      const m = this.mesh(sheet);
      const { shown, n } = sheet;
      for (let k = 0; k < n; k++) {
        m.data[4 * k] = shown[3 * k]!;
        m.data[4 * k + 1] = shown[3 * k + 1]!;
        m.data[4 * k + 2] = shown[3 * k + 2]!;
      }
      gl.bindTexture(gl.TEXTURE_2D, m.points);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, sheet.nx, sheet.ny, gl.RGBA, gl.FLOAT, m.data);
      return m;
    });
    const mesh = (program: WebGLProgram, i: number) => {
      const { sheet } = sheets[i]!;
      gl.bindTexture(gl.TEXTURE_2D, meshes[i]!.points);
      gl.uniform2i(this.at(program, "u_size"), sheet.nx, sheet.ny);
      gl.uniform2f(this.at(program, "u_cell"), sheet.sx, sheet.sy);
      gl.uniform2f(this.at(program, "u_canvas"), w, h);
      gl.bindVertexArray(meshes[i]!.vao);
    };

    // The shadow: the sheets pushed away from the light by their height, small and blurred.
    const dark = (look.shadow ?? 0.35) * alpha;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    if (dark > 0.002) {
      const [sw, sh] = [Math.ceil(w / 2), Math.ceil(h / 2)];
      this.softTargets(sw, sh);
      gl.viewport(0, 0, sw, sh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.soft[0]!.fbo);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(P.shade);
      gl.uniform1i(this.at(P.shade, "u_points"), 0);
      sheets.forEach((_, i) => {
        mesh(P.shade, i);
        gl.drawElements(gl.TRIANGLES, meshes[i]!.count, gl.UNSIGNED_INT, 0);
      });
      gl.useProgram(P.blur);
      gl.uniform1i(this.at(P.blur, "u_from"), 0);
      gl.bindVertexArray(this.quad);
      for (const [from, to, x, y] of [
        [0, 1, 1, 0],
        [1, 0, 0, 1],
        [0, 1, 1.6, 0],
        [1, 0, 0, 1.6],
      ] as const) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.soft[to]!.fbo);
        gl.bindTexture(gl.TEXTURE_2D, this.soft[from]!.tex);
        gl.uniform2f(this.at(P.blur, "u_by"), x / sw, y / sh);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (alpha <= 0.002) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (dark > 0.002) {
      gl.useProgram(P.stain);
      gl.uniform1i(this.at(P.stain, "u_from"), 0);
      gl.bindTexture(gl.TEXTURE_2D, this.soft[0]!.tex);
      gl.uniform1f(this.at(P.stain, "u_dark"), dark);
      this.edge(P.stain, look);
      gl.bindVertexArray(this.quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // The cloth: depth first, so where it lies over itself only the top layer shows.
    const u = P.cloth;
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(u);
    gl.uniform1i(this.at(u, "u_points"), 0);
    gl.uniform1i(this.at(u, "u_print"), 1);
    gl.uniform3fv(this.at(u, "u_color"), look.color.slice(0, 3));
    gl.uniform1f(this.at(u, "u_cover"), look.cover ?? 1);
    // Whole device pixels to a thread, or the weave beats against the screen's grid.
    const k = this.canvas.width / w;
    gl.uniform1f(this.at(u, "u_thread"), Math.max(2, Math.round((look.thread ?? 1.5) * k)) / k);
    gl.uniform1f(this.at(u, "u_twill"), look.twill ?? 0);
    gl.uniform1f(this.at(u, "u_gloss"), look.gloss ?? 0.25);
    gl.uniform1f(this.at(u, "u_alpha"), alpha);
    this.edge(u, look);
    for (const pass of ["depth", "colour"] as const) {
      const colour = pass === "colour";
      gl.colorMask(colour, colour, colour, colour);
      gl.depthMask(!colour);
      gl.depthFunc(colour ? gl.LEQUAL : gl.LESS);
      sheets.forEach(({ sheet, hem = [1, 1, 1, 1], print }, i) => {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, print ? this.printTexture(print) : this.blank);
        gl.activeTexture(gl.TEXTURE0);
        mesh(u, i);
        gl.uniform2f(this.at(u, "u_sheet"), sheet.box.w, sheet.box.h);
        gl.uniform4f(this.at(u, "u_hem"), hem[0], hem[1], hem[2], hem[3]);
        gl.uniform4f(this.at(u, "u_printBox"), print?.box.x ?? 0, print?.box.y ?? 0, print?.box.w ?? 0, print?.box.h ?? 0);
        gl.uniform3fv(this.at(u, "u_printColor"), (print?.color ?? [0, 0, 0]).slice(0, 3));
        gl.drawElements(gl.TRIANGLES, meshes[i]!.count, gl.UNSIGNED_INT, 0);
      });
    }
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }

  dispose() {
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    this.canvas.removeEventListener("webglcontextrestored", this.restored);
    // Frees every buffer and texture now, not when the canvas is collected: browsers cap live contexts.
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.gl = null;
    this.programs = null;
    this.canvas.remove();
  }
}

/** Folds running up to the right, like the ones a veil rests in, in plain CSS. */
export const FOLDS_CSS = [
  "linear-gradient(139deg, transparent 3%, rgb(255 255 255 / .2) 9%, rgb(0 0 0 / .2) 15%, transparent 22%, rgb(255 255 255 / .1) 29%, transparent 34%, rgb(0 0 0 / .13) 39%, rgb(255 255 255 / .24) 46%, rgb(0 0 0 / .27) 51%, transparent 58%, rgb(255 255 255 / .13) 66%, rgb(0 0 0 / .17) 72%, transparent 78%, rgb(255 255 255 / .18) 85%, rgb(0 0 0 / .18) 91%, transparent 97%)",
  "linear-gradient(127deg, rgb(0 0 0 / .08), transparent 18%, rgb(255 255 255 / .1) 33%, rgb(0 0 0 / .1) 44%, transparent 60%, rgb(255 255 255 / .1) 74%, rgb(0 0 0 / .12) 88%, transparent)",
].join(", ");

/** The look of the weave in plain CSS, over a background colour: for the first paint and where there is no WebGL2. */
export const CLOTH_CSS = "repeating-linear-gradient(0deg, rgb(0 0 0 / .07) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgb(255 255 255 / .06) 0 1px, transparent 1px 3px)";

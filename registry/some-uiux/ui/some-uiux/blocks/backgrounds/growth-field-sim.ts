/** @registry part-of="growth-field" */

/**
 * The growth under Growth Field: a Gray-Scott reaction on WebGL2. Two substances spread and feed on each other on a
 * coarse grid; where the second one gathers, a pattern stands. A soil map says where it may live: nowhere under the
 * content, and elsewhere only as far as the chosen places reach. Painted strokes bring their own soil. No React here.
 */

export type GrowthPattern = "coral" | "worms" | "spots";

/** Feed, kill, and how much more kill is death: each pattern stops at a different edge. */
const PATTERNS: Record<GrowthPattern, [number, number, number]> = {
  coral: [0.029, 0.057, 0.014],
  worms: [0.046, 0.0635, 0.01],
  spots: [0.03, 0.0615, 0.01],
};

export interface GrowthLook {
  /** 0 to 1 RGB. */
  color: [number, number, number];
  /** Highest opacity. */
  alpha: number;
  /** 1 on a dark page, 0 on a light one: where the rim light sits. */
  dark: number;
}

export interface GrowthSim {
  readonly width: number;
  readonly height: number;
  /** Sizes the canvas (px) and the grid (cells). A pattern that is already there keeps its place. */
  resize(width: number, height: number, cols: number, rows: number, zoom: number): void;
  /** One byte pair per soil cell: how free of content, how fertile. */
  soil(data: Uint8Array, cols: number, rows: number): void;
  seed(points: readonly (readonly [x: number, y: number, r: number])[]): void;
  /** A stroke in cells, y up. */
  stroke(ax: number, ay: number, bx: number, by: number, r: number): void;
  step(count: number, pattern: GrowthPattern): void;
  draw(look: GrowthLook): void;
  clear(): void;
  dispose(): void;
}

const VERT = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 o;
uniform sampler2D uState;
float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p)) + 32768) * uvec2(1664525u, 22695477u);
  uint h = (q.x ^ (q.y >> 3u)) * 1103515245u;
  return float((h ^ (h >> 16u)) >> 8u) / 16777216.0;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
`;

// Adapted from spimi1/spimi-ui (MIT, Copyright (c) 2026 Spimi) registry/turing-bloom/turing-bloom.tsx at e058f7b.

// x: 1 - the first substance (0 where nothing happens, where half floats are finest), y: the second, z: painted soil.
const SIM = `${HEAD}
uniform sampler2D uSoil;
uniform vec2 uSize;
uniform vec3 uRate;
vec4 at(ivec2 c) { return texelFetch(uState, clamp(c, ivec2(0), ivec2(uSize) - 1), 0); }
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 s = at(c);
  vec4 l = -s + 0.2 * (at(c + ivec2(1, 0)) + at(c - ivec2(1, 0)) + at(c + ivec2(0, 1)) + at(c - ivec2(0, 1)))
         + 0.05 * (at(c + ivec2(1, 1)) + at(c + ivec2(-1, 1)) + at(c + ivec2(1, -1)) + at(c - ivec2(1, 1)));
  vec2 soil = texture(uSoil, gl_FragCoord.xy / uSize).rg;
  float home = min(soil.r, max(soil.g, s.z));
  float kill = uRate.y + (1.0 - home) * uRate.z;
  float r = (1.0 - s.x) * s.y * s.y;
  o = vec4(clamp(s.x + l.x + r - uRate.x * s.x, 0.0, 1.0), clamp(s.y + 0.5 * l.y + r - (uRate.x + kill) * s.y, 0.0, 1.0), s.z, 1.0);
}`;

const PAINT = `${HEAD}
uniform vec2 uSize;
uniform vec4 uSeg;
uniform float uRadius;
uniform float uTrail;
void main() {
  vec4 s = texelFetch(uState, ivec2(gl_FragCoord.xy), 0);
  vec2 q = gl_FragCoord.xy, ab = uSeg.zw - uSeg.xy;
  float t = clamp(dot(q - uSeg.xy, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
  float d = length(q - uSeg.xy - ab * t);
  // An uneven edge and a little grain: growth from a perfect circle would stay a set of rings.
  if (d < uRadius * (0.6 + 0.8 * noise(q * 0.23 + uSeg.xy))) s.xy = vec2(0.5, 0.25 + 0.08 * (hash(q) - 0.5));
  s.z = max(s.z, uTrail * smoothstep(uRadius * 6.0, uRadius * 2.5, d + 5.0 * noise(q * 0.09)));
  o = s;
}`;

const COPY = `${HEAD}
uniform vec2 uSize;
uniform vec2 uOld;
uniform float uZoom;
void main() {
  vec2 c = (gl_FragCoord.xy - 0.5 * uSize) * uZoom + 0.5 * uOld;
  o = all(greaterThan(c, vec2(0.5))) && all(lessThan(c, uOld - 0.5)) ? texture(uState, c / uOld) : vec4(0.0);
}`;

const SHOW = `${HEAD}
uniform sampler2D uSoil;
uniform vec2 uCanvas;
uniform vec2 uSize;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uDark;
float v(vec2 uv) { return texture(uState, uv).y; }
// A smooth cubic read, so the outline of a coarse grid is a curve.
float cubic(vec2 uv) {
  vec2 t = uv * uSize - 0.5, f = fract(t), i = floor(t);
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (w1 / g0 - 0.5 + i) / uSize, h1 = (w3 / g1 + 1.5 + i) / uSize;
  return g0.y * (g0.x * v(h0) + g1.x * v(vec2(h1.x, h0.y))) + g1.y * (g0.x * v(vec2(h0.x, h1.y)) + g1.x * v(h1));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uCanvas, px = 1.0 / uSize;
  float c = cubic(uv);
  float edge = max(fwidth(c), 0.004);
  float body = smoothstep(0.17 - edge, 0.17 + edge, c);
  // The slope catches a soft light from the upper left: each branch gets a lit side and a shaded one.
  vec2 slope = vec2(cubic(uv + vec2(px.x, 0.0)) - cubic(uv - vec2(px.x, 0.0)), cubic(uv + vec2(0.0, px.y)) - cubic(uv - vec2(0.0, px.y)));
  float light = clamp(dot(slope, vec2(0.7, -0.7)) * 6.0, -1.0, 1.0);
  // Drawn as more or less opacity: the shaded side is stronger on a light page, the lit side on a dark one.
  float a = body * (0.66 + 0.34 * mix(-light, light, uDark)) * uAlpha;
  // Nothing at all under the words, whatever the simulation still holds there.
  a *= smoothstep(0.25, 0.9, texture(uSoil, uv).r);
  vec3 color = mix(uColor, vec3(1.0), max(0.0, light) * 0.25 * uDark);
  o = vec4(color * a, a);
}`;

interface Target {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
}

/** null when WebGL2 or a half-float target to draw into is missing. */
export function createGrowthSim(canvas: HTMLCanvasElement): GrowthSim | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const vert = shader(gl.VERTEX_SHADER, VERT);
  const programs: WebGLProgram[] = [];
  const build = (src: string) => {
    const p = gl.createProgram();
    const frag = shader(gl.FRAGMENT_SHADER, src);
    if (!p || !vert || !frag) return null;
    gl.attachShader(p, vert);
    gl.attachShader(p, frag);
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    gl.deleteShader(frag);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.error(`GrowthField: ${gl.getProgramInfoLog(p) ?? "link"}`);
      return null;
    }
    programs.push(p);
    const known = new Map<string, WebGLUniformLocation | null>();
    return {
      p,
      u: (name: string) => {
        if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name));
        return known.get(name) ?? null;
      },
    };
  };
  const sim = build(SIM);
  const paint = build(PAINT);
  const copy = build(COPY);
  const show = build(SHOW);
  if (!sim || !paint || !copy || !show) return null;

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const { p, u } of [sim, paint, copy, show]) {
    gl.useProgram(p);
    gl.uniform1i(u("uState"), 0);
    gl.uniform1i(u("uSoil"), 1);
  }

  const texture = () => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex;
  };
  gl.activeTexture(gl.TEXTURE1);
  const ground = texture();
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 1, 1, 0, gl.RG, gl.UNSIGNED_BYTE, new Uint8Array([255, 255]));
  gl.activeTexture(gl.TEXTURE0);

  const target = (w: number, h: number): Target | null => {
    const tex = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      return null;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fbo };
  };
  if (!((t) => t && (gl.deleteFramebuffer(t.fbo), gl.deleteTexture(t.tex), true))(target(4, 4))) return null;

  let from: Target | null = null;
  let to: Target | null = null;
  let w = 0;
  let h = 0;
  const free = (t: Target | null) => {
    if (!t) return;
    gl.deleteFramebuffer(t.fbo);
    gl.deleteTexture(t.tex);
  };
  const pass = (p: WebGLProgram, out: Target) => {
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, from!.tex);
  };
  const swap = () => {
    [from, to] = [to, from];
  };
  const mark = (ax: number, ay: number, bx: number, by: number, r: number, trail: number) => {
    if (!from || !to) return;
    pass(paint.p, to);
    gl.uniform2f(paint.u("uSize"), w, h);
    gl.uniform4f(paint.u("uSeg"), ax, ay, bx, by);
    gl.uniform1f(paint.u("uRadius"), r);
    gl.uniform1f(paint.u("uTrail"), trail);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    swap();
  };

  return {
    get width() {
      return w;
    },
    get height() {
      return h;
    },
    resize(width, height, cols, rows, zoom) {
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      if (from && cols === w && rows === h) return;
      const a = target(cols, rows);
      const b = target(cols, rows);
      if (!a || !b) return;
      const old = [w, h];
      const last = from;
      free(to);
      w = cols;
      h = rows;
      if (last) {
        from = last;
        pass(copy.p, a);
        gl.uniform2f(copy.u("uSize"), w, h);
        gl.uniform2f(copy.u("uOld"), old[0] ?? 1, old[1] ?? 1);
        gl.uniform1f(copy.u("uZoom"), zoom);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        free(last);
      }
      from = a;
      to = b;
    },
    soil(data, cols, rows) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, ground);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, cols, rows, 0, gl.RG, gl.UNSIGNED_BYTE, data);
      gl.activeTexture(gl.TEXTURE0);
    },
    seed(points) {
      for (const [x, y, r] of points) mark(x, y, x, y, r, 0);
    },
    stroke(ax, ay, bx, by, r) {
      mark(ax, ay, bx, by, r, 1);
    },
    step(count, pattern) {
      if (!from || !to) return;
      gl.useProgram(sim.p);
      gl.uniform2f(sim.u("uSize"), w, h);
      gl.uniform3f(sim.u("uRate"), ...PATTERNS[pattern]);
      for (let i = 0; i < count; i++) {
        pass(sim.p, to);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        swap();
      }
    },
    draw(look) {
      if (!from) return;
      gl.useProgram(show.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.bindTexture(gl.TEXTURE_2D, from.tex);
      gl.uniform2f(show.u("uCanvas"), canvas.width, canvas.height);
      gl.uniform2f(show.u("uSize"), w, h);
      gl.uniform3f(show.u("uColor"), ...look.color);
      gl.uniform1f(show.u("uAlpha"), look.alpha);
      gl.uniform1f(show.u("uDark"), look.dark);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    clear() {
      for (const t of [from, to]) {
        if (!t) continue;
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
    },
    dispose() {
      free(from);
      free(to);
      from = to = null;
      for (const p of programs) gl.deleteProgram(p);
      gl.deleteShader(vert);
      gl.deleteTexture(ground);
      gl.deleteBuffer(quad);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

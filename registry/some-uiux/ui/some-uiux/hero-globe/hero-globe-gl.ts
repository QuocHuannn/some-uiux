/** @registry part-of="hero-globe" */

/**
 * Adapted from shuding/cobe (MIT, © 2021 Shu Ding) src/index.js, src/webgl.js, src/globe.frag.glslx,
 * src/globe.vert.glslx, src/marker.glslx @6ae5cfb.
 *
 * The globe's WebGL2 renderer, with no dependency. Two passes on one canvas:
 * 1. A full-screen quad ray-casts a sphere. Each pixel finds the nearest point of a Fibonacci lattice on the sphere
 *    (thousands of evenly spaced dots), looks the dot up in a one-bit land map, and paints it in the dot colour with
 *    a diffuse falloff towards the rim. A rim glow sits on the edge and a halo just outside it.
 * 2. Markers are instanced quads placed on the sphere and drawn as crisp discs that dim towards the rim, with an
 *    optional ring that pulses outwards. Markers on the far side are culled in the vertex shader.
 * The flat style (`shading` below 1, `dotFade`) follows upstream's shading and mapFade options (src/globe.frag.glslx,
 * src/index.js @53b0ba6): unlit, the body is one flat colour, the dots keep their brightness up to the rim, and there is
 * no rim glow, halo or marker dimming; the fade thins the dots towards the rim instead.
 * Changed from upstream: GLSL ES 3.00 (WebGL2 only; the component shows a CSS fallback without it), the flat-map
 * morph, arcs, elevated markers and DOM anchors are dropped, colours are straight RGBA from theme tokens drawn
 * premultiplied (a transparent body works), the land map is inlined, and `projectLocation` mirrors the marker
 * shader so DOM labels line up with the discs.
 */

/** Sphere radius in clip units (the canvas half-height is 1). */
export const GLOBE_R = 0.8;

const { PI, sin, cos } = Math;

/** [lat, lon] in degrees → a point on the unit sphere, in the lattice's frame (upstream latLonTo3D). */
export function latLonTo3D([lat, lon]: [number, number]): [number, number, number] {
  const la = (lat * PI) / 180;
  const lo = (lon * PI) / 180 - PI;
  const c = cos(la);
  return [-c * cos(lo), sin(la), c * sin(lo)];
}

/** The yaw that puts longitude `lon` (degrees) at the centre of the view. */
export function phiForLongitude(lon: number): number {
  return wrapAngle(1.5 * PI - (lon * PI) / 180);
}

/** The longitude (degrees, -180..180) at the centre of the view for yaw `phi`. */
export function longitudeForPhi(phi: number): number {
  const deg = (((1.5 * PI - phi) * 180) / PI) % 360;
  const n = deg > 180 ? deg - 360 : deg <= -180 ? deg + 360 : deg;
  return Math.round(n * 10) / 10;
}

/** An angle folded into [0, 2π). */
export function wrapAngle(a: number): number {
  const t = a % (2 * PI);
  return t < 0 ? t + 2 * PI : t;
}

/**
 * Where a location sits on the canvas for yaw `phi` and tilt `theta`: x and y as fractions of the canvas (0..1 from
 * the top left) and `facing`, the cosine between the point's normal and the viewer (above 0 on the near side).
 * Mirrors the marker vertex shader, so a DOM label placed here sits on its disc.
 */
export function projectLocation(location: [number, number], phi: number, theta: number, aspect = 1, scale = 1): { x: number; y: number; facing: number } {
  const [px, py, pz] = latLonTo3D(location);
  const cy = cos(phi);
  const sy = sin(phi);
  const x = cy * px + sy * pz;
  const z = cy * pz - sy * px;
  const cT = cos(theta);
  const sT = sin(theta);
  const ny = cT * py - sT * z;
  const nz = sT * py + cT * z;
  return {
    x: ((x * GLOBE_R * scale) / aspect + 1) / 2,
    y: (-ny * GLOBE_R * scale + 1) / 2,
    facing: nz,
  };
}

const GLOBE_VERT = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const GLOBE_FRAG = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform vec2 uRotation;   // (phi, theta)
uniform float uDots;
uniform float uScale;
uniform vec4 uSurface;    // body colour, straight alpha
uniform vec4 uDot;        // dot colour, straight alpha
uniform vec4 uGlow;       // rim and halo colour, straight alpha
uniform vec3 uParams;     // (dot brightness, diffuse, ocean dot brightness)
uniform vec2 uStyle;      // (shading: 1 lit, 0 flat; dot fade: share of the radius, from the rim in)
uniform sampler2D uMap;

out vec4 outColor;

const float sqrt5 = 2.236068;
const float PI = 3.141593;
const float kTau = 6.283185;
const float kPhi = 1.618034;
const float R = ${GLOBE_R.toFixed(1)};

float byDots;

mat3 rotate(float theta, float phi) {
  float cx = cos(theta);
  float cy = cos(phi);
  float sx = sin(theta);
  float sy = sin(phi);
  return mat3(
    cy, sy * sx, -sy * cx,
    0.0, cx, sx,
    sy, cy * -sx, cy * cx
  );
}

// Nearest lattice dot to the surface point with unit normal n (untilted) at lattice longitude lon. Returns the
// dot's (longitude, latitude) and its distance in m. The lattice index is turned into a longitude through the
// golden ratio's binary expansion, a branch per bit, which stays exact in 32-bit floats.
vec2 nearestFibonacciLattice(vec3 n, float lon, out float m) {
  float k = max(2.0, floor(log2(sqrt5 * uDots * PI * (1.0 - n.y * n.y)) * 0.72021));
  vec2 f = floor(pow(kPhi, k) / sqrt5 * vec2(1.0, kPhi) + 0.5);
  vec2 br1 = fract((f + 1.0) * (kPhi - 1.0)) * kTau - 3.883222;
  vec2 br2 = -2.0 * f;
  vec2 sp = vec2(lon, n.y - 1.0);
  vec2 c = floor(vec2(br2.y * sp.x - br1.y * (sp.y * uDots + 1.0), -br2.x * sp.x + br1.x * (sp.y * uDots + 1.0)) / (br1.x * br2.y - br2.x * br1.y));

  float mindist = 9.0;
  vec2 nearest = vec2(0.0);
  for (float i = 0.0; i < 4.0; i += 1.0) {
    vec2 o = vec2(mod(i, 2.0), floor(i * 0.5));
    float idx = dot(f, c + o);
    float sinA = 1.0 - 2.0 * idx * byDots;
    if (abs(sinA) > 1.0) continue;
    float a = abs(idx);
    float b = 0.0;
    if (a >= 16384.0) { a -= 16384.0; b += 0.868872; }
    if (a >= 8192.0) { a -= 8192.0; b += 0.934436; }
    if (a >= 4096.0) { a -= 4096.0; b += 0.467218; }
    if (a >= 2048.0) { a -= 2048.0; b += 0.733609; }
    if (a >= 1024.0) { a -= 1024.0; b += 0.866804; }
    if (a >= 512.0) { a -= 512.0; b += 0.433402; }
    if (a >= 256.0) { a -= 256.0; b += 0.216701; }
    if (a >= 128.0) { a -= 128.0; b += 0.108351; }
    if (a >= 64.0) { a -= 64.0; b += 0.554175; }
    if (a >= 32.0) { a -= 32.0; b += 0.777088; }
    if (a >= 16.0) { a -= 16.0; b += 0.888544; }
    if (a >= 8.0) { a -= 8.0; b += 0.944272; }
    if (a >= 4.0) { a -= 4.0; b += 0.472136; }
    if (a >= 2.0) { a -= 2.0; b += 0.236068; }
    if (a >= 1.0) { a -= 1.0; b += 0.618034; }
    float cosA = sqrt(1.0 - sinA * sinA);
    float dotLon = fract(b) * sign(idx) * kTau;
    float bb = atan(n.x, n.z) + (mod(dotLon - lon + PI, kTau) - PI);
    float dist = length(n - vec3(cosA * sin(bb), sinA, cosA * cos(bb)));
    if (dist < mindist) {
      mindist = dist;
      nearest = vec2(dotLon, asin(sinA));
    }
  }
  m = mindist;
  return nearest;
}

void main() {
  byDots = 1.0 / uDots;
  vec2 uv = ((gl_FragCoord.xy / uResolution) * 2.0 - 1.0) / uScale;
  uv.x *= uResolution.x / uResolution.y;
  float l = dot(uv, uv);
  float dist = sqrt(l);
  // One device pixel in uv units, for anti-aliased edges.
  float px = 2.0 / (uResolution.y * uScale);
  vec4 color = vec4(0.0);

  if (dist < R + px) {
    vec2 d = uv / R;
    float disc = max(1.0 - dot(d, d), 0.0);
    vec3 n = vec3(d, sqrt(disc));
    float dotNL = n.z;
    n = n * rotate(uRotation.y, 0.0);
    float b = atan(n.x, n.z);
    float dis;
    vec2 g = nearestFibonacciLattice(n, mod(uRotation.x - b + PI * 1.5, kTau) - PI, dis);
    float land = max(texture(uMap, vec2(0.5 - g.x / kTau, -(g.y / PI + 0.5))).x, uParams.z);
    float edge = clamp((R - dist) / px + 0.5, 0.0, 1.0);
    // The lit look computes exactly what it did before the flat style; only a styled globe takes the other branch.
    bool styled = uStyle.x < 1.0 || uStyle.y > 0.0;
    float lit;
    vec3 body;
    if (styled) {
      // pow(0, 0) is undefined in GLSL, and the rim is where dotNL reaches 0: flat dots skip the falloff instead.
      float falloff = uStyle.x > 0.0 ? pow(dotNL, uParams.y * uStyle.x) : 1.0;
      lit = clamp(land * smoothstep(0.008, 0.0, dis) * falloff * uParams.x, 0.0, 1.0);
      if (uStyle.y > 0.0) lit *= smoothstep(0.0, uStyle.y, 1.0 - dist / R);
      body = uSurface.rgb * mix(1.0, 0.86 + 0.14 * pow(dotNL, 0.4), uStyle.x);
    } else {
      lit = clamp(land * smoothstep(0.008, 0.0, dis) * pow(dotNL, uParams.y) * uParams.x, 0.0, 1.0);
      body = uSurface.rgb * (0.86 + 0.14 * pow(dotNL, 0.4));
    }

    // Body shaded a little towards the rim, dots over it, both premultiplied; the rim glow adds light.
    float bodyA = uSurface.a * edge;
    float dotA = uDot.a * lit * edge;
    color = vec4(body * bodyA, bodyA) * (1.0 - dotA) + vec4(uDot.rgb * dotA, dotA);
    float rim = pow(1.0 - dotNL, 4.0) * uGlow.a * edge * uStyle.x;
    color.rgb += uGlow.rgb * rim;
    color.a = max(color.a, rim);
  }
  if (l > R * R) {
    float outD = sqrt(0.2 / (l - R * R));
    float halo = smoothstep(0.5, 1.0, outD / (outD + 1.0)) * uGlow.a * uStyle.x;
    color += vec4(uGlow.rgb * halo, halo) * (1.0 - color.a);
  }
  outColor = color;
}`;

const MARKER_VERT = `#version 300 es
in vec2 aPosition;
in vec3 aMarkerPos;
in float aMarkerSize;

uniform vec2 uRotation;
uniform vec2 uResolution;
uniform float uScale;

out vec4 vCoords; // (uv.xy, centre.xy)
out vec4 vMarker; // (normal.xyz, size)
out float vPhase;

const float R = ${GLOBE_R.toFixed(1)};

void main() {
  // Yaw, then tilt, the same rotation the globe pass applies.
  float cy = cos(uRotation.x), sy = sin(uRotation.x), cT = cos(uRotation.y), sT = sin(uRotation.y);
  vec3 p = aMarkerPos;
  vec3 n0 = vec3(cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x);
  vec3 N = vec3(n0.x, cT * n0.y - sT * n0.z, sT * n0.y + cT * n0.z);
  vec2 xy = N.xy * R;
  // The quad reaches past the disc so the pulse ring fits.
  float rUv = aMarkerSize * 1.05;
  vPhase = fract(float(gl_InstanceID) * 0.381966);
  if (N.z < -aMarkerSize * 0.5) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    vCoords = vec4(0.0);
    vMarker = vec4(0.0);
    return;
  }
  vec2 uv = xy + aPosition * rUv;
  gl_Position = vec4(uv * vec2(uResolution.y / uResolution.x, 1.0) * uScale, 0.0, 1.0);
  vCoords = vec4(uv, xy);
  vMarker = vec4(N, aMarkerSize);
}`;

const MARKER_FRAG = `#version 300 es
precision highp float;

uniform vec4 uMarker;    // marker colour, straight alpha
uniform float uPulse;    // 0..1 position in the pulse cycle, below 0 for no ring
uniform float uShading;  // 1 lit (discs dim towards the rim), 0 flat

in vec4 vCoords;
in vec4 vMarker;
in float vPhase;
out vec4 outColor;

const float R = ${GLOBE_R.toFixed(1)};

void main() {
  float halfSize = vMarker.w * 0.5;
  if (halfSize <= 0.0) discard;
  vec2 q = vCoords.xy / R;
  float q2 = dot(q, q);
  if (q2 > 1.0) discard;
  // Distance measured over the curved surface, so discs foreshorten towards the rim.
  float dotNL = sqrt(1.0 - q2);
  float dis = length(vec3(q, dotNL) - vMarker.xyz);
  float aa = max(fwidth(dis), 1e-4);
  float disc = clamp((halfSize - dis) / aa + 0.5, 0.0, 1.0);
  float ring = 0.0;
  if (uPulse >= 0.0) {
    float t = fract(uPulse + vPhase);
    float r = halfSize * (1.0 + 1.0 * t);
    ring = (1.0 - t) * 0.7 * clamp(1.0 - abs(dis - r) / (aa * 1.5 + halfSize * 0.12), 0.0, 1.0);
  }
  float light = mix(1.0, mix(0.5, 1.0, pow(dotNL, 0.6)), uShading);
  float a = max(disc, ring) * uMarker.a * light;
  if (a <= 0.0) discard;
  outColor = vec4(uMarker.rgb * a, a);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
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

function program(gl: WebGL2RenderingContext, vert: string, frag: string): WebGLProgram | null {
  const v = compile(gl, gl.VERTEX_SHADER, vert);
  const f = compile(gl, gl.FRAGMENT_SHADER, frag);
  const p = v && f ? gl.createProgram() : null;
  if (p && v && f) {
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
  }
  if (v) gl.deleteShader(v);
  if (f) gl.deleteShader(f);
  if (p && !gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

/** Colours as straight [r, g, b, a] in 0..1. */
export type Rgba = [number, number, number, number];

export interface GlobeFrame {
  phi: number;
  theta: number;
  /** Lattice dots on the whole sphere. */
  dots: number;
  /** Globe size in the canvas, 1 = the sphere's diameter is 80% of the canvas height. */
  scale: number;
  surface: Rgba;
  dot: Rgba;
  glow: Rgba;
  marker: Rgba;
  /** Dot brightness (the land mask times this, clamped). */
  brightness: number;
  /** Falloff of dot brightness towards the rim; higher is a stronger falloff. */
  diffuse: number;
  /** Brightness of ocean dots, 0 for none. */
  ocean: number;
  /** 0..1 in the marker pulse cycle, or -1 for no ring. */
  pulse: number;
  /** 1 lit (the default look), 0 flat: no shading on the body, dots or markers, no rim glow or halo. */
  shading: number;
  /** Thins the dots towards the rim over this share of the radius (0..1); 0 for none. */
  dotFade: number;
}

export interface GlobeMarkerInput {
  location: [number, number];
  /** Diameter in sphere radii (0.04 is a small dot). */
  size: number;
}

export interface GlobeRenderer {
  setMarkers(markers: GlobeMarkerInput[]): void;
  draw(frame: GlobeFrame): void;
  destroy(): void;
}

/**
 * A renderer on `canvas`, or null without WebGL2 (the caller shows its fallback). `onReady` fires once the land map
 * has decoded, so the caller can draw again with land in place. The canvas backing store is sized by the caller.
 */
export function createGlobeRenderer(canvas: HTMLCanvasElement, mapUrl: string, onReady: () => void): GlobeRenderer | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false });
  if (!gl) return null;
  const globe = program(gl, GLOBE_VERT, GLOBE_FRAG);
  const marker = program(gl, MARKER_VERT, MARKER_FRAG);
  if (!globe || !marker) return null;

  const uniforms = (p: WebGLProgram, names: string[]) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));
  const gu = uniforms(globe, ["uResolution", "uRotation", "uDots", "uScale", "uSurface", "uDot", "uGlow", "uParams", "uStyle", "uMap"]);
  const mu = uniforms(marker, ["uRotation", "uResolution", "uScale", "uMarker", "uPulse", "uShading"]);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const instances = gl.createBuffer();
  let markerCount = 0;

  // Globe pass: one vertex array with the quad.
  const globeVao = gl.createVertexArray();
  gl.bindVertexArray(globeVao);
  const gPos = gl.getAttribLocation(globe, "aPosition");
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(gPos);
  gl.vertexAttribPointer(gPos, 2, gl.FLOAT, false, 0, 0);

  // Marker pass: the quad per vertex, position and size per instance (4 floats).
  const markerVao = gl.createVertexArray();
  gl.bindVertexArray(markerVao);
  const mPos = gl.getAttribLocation(marker, "aPosition");
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(mPos);
  gl.vertexAttribPointer(mPos, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  const mAt = gl.getAttribLocation(marker, "aMarkerPos");
  const mSize = gl.getAttribLocation(marker, "aMarkerSize");
  gl.enableVertexAttribArray(mAt);
  gl.vertexAttribPointer(mAt, 3, gl.FLOAT, false, 16, 0);
  gl.vertexAttribDivisor(mAt, 1);
  gl.enableVertexAttribArray(mSize);
  gl.vertexAttribPointer(mSize, 1, gl.FLOAT, false, 16, 12);
  gl.vertexAttribDivisor(mSize, 1);
  gl.bindVertexArray(null);

  // A black 1×1 map until the land mask decodes (no land: only ocean dots, if any).
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  let alive = true;
  const image = new Image();
  image.onload = () => {
    if (!alive || gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    onReady();
  };
  image.src = mapUrl;

  return {
    setMarkers(markers) {
      const data = new Float32Array(markers.length * 4);
      markers.forEach((m, i) => data.set([...latLonTo3D(m.location), m.size], i * 4));
      gl.bindBuffer(gl.ARRAY_BUFFER, instances);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      markerCount = markers.length;
    },
    draw(f) {
      if (gl.isContextLost()) return;
      const { width: W, height: H } = canvas;
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(globe);
      gl.bindVertexArray(globeVao);
      gl.uniform2f(gu.uResolution, W, H);
      gl.uniform2f(gu.uRotation, f.phi, f.theta);
      gl.uniform1f(gu.uDots, f.dots);
      gl.uniform1f(gu.uScale, f.scale);
      gl.uniform4fv(gu.uSurface, f.surface);
      gl.uniform4fv(gu.uDot, f.dot);
      gl.uniform4fv(gu.uGlow, f.glow);
      gl.uniform3f(gu.uParams, f.brightness, f.diffuse, f.ocean);
      gl.uniform2f(gu.uStyle, f.shading, f.dotFade);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(gu.uMap, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (markerCount > 0) {
        gl.useProgram(marker);
        gl.bindVertexArray(markerVao);
        gl.uniform2f(mu.uRotation, f.phi, f.theta);
        gl.uniform2f(mu.uResolution, W, H);
        gl.uniform1f(mu.uScale, f.scale);
        gl.uniform4fv(mu.uMarker, f.marker);
        gl.uniform1f(mu.uPulse, f.pulse);
        gl.uniform1f(mu.uShading, f.shading);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, markerCount);
      }
      gl.bindVertexArray(null);
    },
    destroy() {
      alive = false;
      image.onload = null;
      if (gl.isContextLost()) return;
      gl.deleteTexture(texture);
      gl.deleteBuffer(quad);
      gl.deleteBuffer(instances);
      gl.deleteVertexArray(globeVao);
      gl.deleteVertexArray(markerVao);
      gl.deleteProgram(globe);
      gl.deleteProgram(marker);
    },
  };
}

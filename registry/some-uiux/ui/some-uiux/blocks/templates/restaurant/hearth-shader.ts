/** @registry part-of="template-restaurant" */
/* The bed of fire drawn under the curve: logs in flame where the curve is high, glowing coals where it falls, grey ash at the end. WebGL2, one quad. */

/** How many points of the curve the shader reads, left to right. */
export const SAMPLES = 33;

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_px;
uniform float u_t;
uniform float u_x;
uniform float u_h[${SAMPLES}];
out vec4 o;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { float n = hash(p); return vec2(n, hash(p + n + 7.7)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = .5, s = 0.;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; }
  return s;
}
/* Distance to the gap between lumps (x), how far from a lump's middle (y) and the lump's own random (z). */
vec3 lumps(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float a = 8., b = 8., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec2 h = hash2(i + g);
    float d = length(g + .15 + .7 * h - f);
    if (d < a) { b = a; a = d; id = h.x; } else if (d < b) b = d;
  }
  return vec3(b - a, a, id);
}
/* Black, blood red, orange, straw. */
vec3 glow(float k) {
  return vec3(smoothstep(0., .5, k), .82 * smoothstep(.22, 1., k) * smoothstep(.12, .7, k), .5 * smoothstep(.72, 1.25, k));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 q = gl_FragCoord.xy / u_px;            /* one unit is about a hand's width of fire */
  float f = uv.x * float(${SAMPLES - 1});
  int i = int(min(f, float(${SAMPLES - 2})));
  float temp = mix(u_h[i], u_h[i + 1], f - float(i));
  float top = max(temp, .02) * u_res.y / u_px;
  /* Above the curve the page clips the picture: nothing to work out there. */
  if (uv.y > temp + .03) { o = vec4(.052, .034, .028, 1.); return; }
  float hot = smoothstep(.2, .66, temp);
  float ash = 1. - smoothstep(.18, .52, temp);
  float near = exp(-pow((uv.x - u_x) * 7., 2.));  /* someone blows on the coals under the knob */

  float heap = .72 + .5 * fbm(vec2(q.x * .8, 3.)) + .16 * noise(vec2(q.x * 3., 1.));
  float inBed = smoothstep(.05, -.05, q.y - heap);

  vec3 col = vec3(.052, .034, .028);
  col += vec3(.42, .11, .022) * exp(-max(q.y - heap, 0.) * 1.15) * hot * .8;

  /* Coals: two sizes of lump, their edges broken by noise; heat shows in the gaps and in patches where the ash is off. */
  vec2 w = q + .26 * (vec2(fbm(q * 2.6), fbm(q * 2.6 + 9.)) - .5) + .05 * (vec2(noise(q * 13.), noise(q * 13. + 5.)) - .5);
  vec3 A = lumps(w * vec2(2.3, 3.3));
  vec3 B = lumps(w * vec2(5.6, 7.) + 4.);
  float patchy = smoothstep(.25, .8, fbm(q * vec2(.9, 1.3) + vec2(0., u_t * .035)));
  float breathe = .7 + .5 * noise(vec2(A.z * 40., u_t * .5)) + .14 * sin(u_t * .9 + A.z * 30.);
  float gap = smoothstep(.34, .0, A.x) * (.35 + .65 * noise(q * 5.)) + .35 * smoothstep(.22, 0., B.x);
  float deep = smoothstep(heap * 1.05, heap * .15, q.y);
  float power = (.1 + 1.05 * hot) * mix(.8, 1.3, near) * breathe * (.35 + .9 * patchy);
  float grain = fbm(w * 12.);
  float k = gap * power * (.4 + .8 * deep) + power * .62 * smoothstep(.42, .9, patchy * (.55 + .7 * grain)) * hot * deep;
  vec3 lump = mix(vec3(.05, .037, .033), vec3(.15, .108, .09), grain * grain * 1.7) * (.6 + .6 * A.z);
  /* Ash settles on the tops of the lumps, then on everything. */
  float dust = smoothstep(.12, .6, A.x + .5 * grain - .22 + ash * .5) * mix(.26, 1., ash) * (1. - .55 * clamp(k, 0., 1.));
  vec3 ashCol = mix(vec3(.30, .28, .265), vec3(.80, .775, .75), grain * .8 + .28 * A.z) * (.5 + .62 * smoothstep(0., heap, q.y)) * mix(.55, 1., smoothstep(0., .22, A.x));
  vec3 bed = mix(lump, ashCol, clamp(dust, 0., 1.)) + glow(k) * mix(1.05, .8, ash);
  col = mix(col, bed, inBed);

  /* Flame: warped noise climbing from the bed to the curve, in tongues with dark between them. */
  float foot = heap * .42;
  float rise = clamp((q.y - foot) / max(top - foot, .1), 0., 1.6);
  float amount = smoothstep(.54, .86, temp + .16 * (fbm(vec2(q.x * 1.4, u_t * .3)) - .5));
  vec2 s = vec2(q.x * 1.25, q.y * .5 - u_t * 1.05);
  float warp = fbm(s * 1.5 + vec2(3., -u_t * .3)) - .5;
  float sway = warp * (.35 + 1.5 * rise);
  float body = fbm(vec2((s.x + sway) * 1.75, s.y * 1.25));
  float lick = 1. - abs(2. * fbm(vec2((s.x + sway) * 2.9 + 7., s.y * 1.5)) - 1.);
  float flame = body * 1.3 + .3 * lick * lick - .43 - rise * (.6 - .2 * amount);
  flame = clamp(flame * 1.9, 0., 1.) * amount * smoothstep(-.12, .5, q.y - foot);
  vec3 fire = glow(pow(flame, 1.25) * 1.05 + .06 * flame) * (.45 + .75 * flame);
  col = col * (1. - .8 * smoothstep(0., .6, flame)) + fire * 1.15;

  /* Sparks. */
  vec2 sp = vec2(q.x * 1.6 + .25 * sin(q.y * 2. + u_t), q.y * 1.1 - u_t * .9);
  vec2 c = floor(sp);
  vec2 h = hash2(c);
  float d = length((fract(sp) - .2 - .6 * h) * vec2(1., 1.5));
  col += vec3(1., .55, .18) * smoothstep(.035, 0., d) * step(.72, h.x) * smoothstep(.4, .75, temp) * smoothstep(1.5, .5, rise);

  col *= mix(.93, 1.08, near);
  col = 1. - exp(-col * 1.35);
  o = vec4(pow(col, vec3(.93)) + (hash(gl_FragCoord.xy) - .5) / 180., 1.);
}`;

export interface HearthRenderer {
  /** `x` is where the knob stands, 0 to 1. */
  draw: (seconds: number, x: number) => void;
  /** Curve heights, 0 to 1 of the canvas, left to right; SAMPLES long. */
  heights: (h: Float32Array) => void;
  dispose: () => void;
}

/** Null where WebGL2 is missing or refuses to compile: the page then shows HearthStill. */
export function createHearth(canvas: HTMLCanvasElement): HearthRenderer | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const [res, px, t, x, h] = [u("u_res"), u("u_px"), u("u_t"), u("u_x"), u("u_h")];
  return {
    heights: (v) => gl.uniform1fv(h, v),
    draw: (seconds, knob) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(res, canvas.width, canvas.height);
      // One unit is 100 CSS px on a wide page and less on a phone, so a small fire has as many flames, not two big ones.
      gl.uniform1f(px, (canvas.width / Math.max(1, canvas.clientWidth)) * Math.min(100, Math.max(52, canvas.clientWidth / 11)));
      gl.uniform1f(t, seconds);
      gl.uniform1f(x, knob);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose: () => {
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    },
  };
}

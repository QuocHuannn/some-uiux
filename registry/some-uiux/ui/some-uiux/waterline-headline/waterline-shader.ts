/** @registry part-of="waterline-headline" */

export const RIPPLES = 6;

// Adapted from spimi1/spimi-ui (MIT, Copyright (c) 2026 Spimi) registry/submerged/submerged.tsx at e058f7b.

/**
 * Everything is in CSS px with y down. Above the surface the letters are plain ink on a clear canvas. Below it they are
 * bent by the water, take on its colour, and the letters above are mirrored faintly just under the surface. The surface is
 * three slow sines, a tilt from the pointer's movement, a small climb at both walls, and up to six ripples.
 */
export const WATERLINE_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform sampler2D u_text;
uniform float u_level;
uniform float u_size;
uniform float u_tilt;
uniform float u_calm;
uniform vec2 u_glint;
uniform vec4 u_ripples[${RIPPLES}];
uniform vec4 u_water;
uniform float u_strength;
/** How far the canvas reaches past the box, above and below, for letters that stand out of it. */
uniform vec2 u_over;
/** The corners of the box, from the top left on clockwise. */
uniform vec4 u_corners;

out vec4 fragColor;

float surface(float x, float width) {
  float t = u_time;
  float swell = clamp(u_size / 90.0, 0.35, 1.3) * u_calm;
  float h = u_level + swell * (sin(x * 0.0061 + t * 0.7) * 4.2 + sin(x * 0.0147 - t * 1.15) * 2.0 + sin(x * 0.031 + t * 1.9) * 0.8);
  h += u_tilt * (x - width * 0.5);
  h -= 7.0 * (exp(-x / 14.0) + exp(-(width - x) / 14.0));
  for (int i = 0; i < ${RIPPLES}; i++) {
    vec4 r = u_ripples[i];
    float age = t - r.y;
    if (r.z <= 0.0 || age < 0.0 || age > 4.0) continue;
    float d = abs(x - r.x);
    float front = age * 300.0 + 20.0;
    h += sin(d * 0.045 - age * 9.0) * r.z * 9.0 * exp(-age * 1.5) * exp(-d / 320.0) * (1.0 - smoothstep(front - 50.0, front + 40.0, d));
  }
  return h;
}

// The water stays in the box, whose corners can be round.
float inside(vec2 p, vec2 box) {
  if (u_over.x + u_over.y <= 0.0) return 1.0;
  bool left = p.x < box.x * 0.5;
  float r = p.y < box.y * 0.5 ? (left ? u_corners.x : u_corners.y) : (left ? u_corners.w : u_corners.z);
  vec2 q = abs(p - box * 0.5) - box * 0.5 + r;
  float d = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  return clamp(0.5 - d * u_pixelRatio, 0.0, 1.0);
}

vec4 over(vec4 base, vec3 color, float a) { return vec4(color * a, a) + base * (1.0 - a); }
// The painted letters carry their own colours, times their opacity.
vec3 ink(vec4 t) { return t.rgb / max(t.a, 0.004); }

void main() {
  vec2 full = u_resolution / u_pixelRatio;
  vec2 size = full - vec2(0.0, u_over.x + u_over.y);
  vec2 top = vec2(0.0, u_over.x);
  vec2 p = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_pixelRatio - top;
  float box = inside(p, size);
  float line = surface(p.x, size.x);
  float below = p.y - line;
  float wet = smoothstep(-0.75, 0.75, below);

  vec4 dry = vec4(0.0);
  if (wet < 1.0) dry = texture(u_text, (p + top) / full);

  vec4 deep = vec4(0.0);
  if (wet > 0.0) {
    float d = max(0.0, below);
    float g = clamp(d / max(1.0, size.y - u_level), 0.0, 1.0);
    // The bend starts at the surface with a small sideways step, like a straw in a glass, and grows with depth.
    float k = clamp(u_size / 110.0, 0.2, 1.4) * (0.45 + min(1.2, d / 90.0));
    vec2 bend = vec2(
      sin(p.y * 0.052 + u_time * 1.5) * 3.6 + sin(p.x * 0.019 - u_time * 0.9) * 2.4 + 2.0,
      cos(p.x * 0.031 + u_time * 1.2) * 2.6
    ) * k * u_calm;
    deep = vec4(u_water.rgb, 1.0) * mix(0.5, 1.0, pow(g, 0.6)) * u_strength * box;

    // Light through the surface: a loose moving net, strongest just under it.
    vec2 q = p * vec2(0.011, 0.019);
    q += 0.55 * vec2(sin(q.y * 1.7 + u_time * 0.45), sin(q.x * 1.9 - u_time * 0.38));
    float web = abs(sin(q.x * 1.5 + q.y * 0.7 + u_time * 0.3) + sin(q.x * -0.9 + q.y * 1.8 - u_time * 0.26));
    deep = over(deep, mix(u_water.rgb, vec3(1.0), 0.8), exp(-web * 7.0) * 0.26 * exp(-d / 150.0) * smoothstep(0.0, 14.0, d) * box);

    vec4 letters = texture(u_text, (p + bend + top) / full);
    deep = over(deep, mix(ink(letters), u_water.rgb, 0.3), letters.a * mix(0.86, 0.6, g));

    vec2 mirror = vec2(p.x + bend.x * 1.5, line - d * 1.15 + bend.y);
    vec4 above = texture(u_text, (mirror + top) / full);
    if (mirror.y > -u_over.x) deep = over(deep, ink(above), above.a * box * 0.18 * exp(-d / (0.2 * u_size)));
  }

  vec4 color = mix(dry, deep, wet);
  // The rim, and a glint that sits under the pointer.
  color = over(color, u_water.rgb, exp(-abs(below) / 0.9) * 0.75 * box);
  float glint = exp(-pow((p.x - u_glint.x) / 120.0, 2.0)) * u_glint.y;
  color = over(color, mix(u_water.rgb, vec3(1.0), 0.88), exp(-abs(below - 1.8) / 1.3) * (0.3 + 0.7 * glint) * box);
  fragColor = color;
}`;

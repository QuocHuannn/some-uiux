/** @registry part-of="selection-glow" */
import { MAX_LINES } from "./selection-lines";

/** How long each effect moves after the last change, in seconds. After that it holds one frame and draws nothing. */
export const SETTLE = { ember: 4.4, frost: 1.8, glint: 1.7 } as const;
export const EFFECT_ID = { ember: 0, frost: 1, glint: 2 } as const;

/**
 * One pass over the selected lines finds the distance to the nearest one; the effect is a function of that distance, the
 * line's age and some noise. Positions are CSS px with y down. The canvas lies behind the text, so opacity is capped:
 * inside a line it stays low, because the letters have to be read over it.
 */
export const SELECTION_FRAGMENT = `#version 300 es
precision highp float;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform vec4 u_lines[${MAX_LINES}];
uniform vec4 u_state[${MAX_LINES}];
uniform float u_count;
uniform float u_effect;
uniform vec4 u_color;
uniform vec4 u_page;
uniform float u_power;
uniform float u_fill;

out vec4 fragColor;

vec2 hash2(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p)) + 32768) * uvec2(1664525u, 22695477u) + 1013904223u;
  q.x += q.y * 1664525u; q.y += q.x * 22695477u;
  q ^= q >> 16u;
  q.x += q.y * 1664525u; q.y += q.x * 22695477u;
  return vec2(q >> 8u) / 16777216.0;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i).x, hash2(i + vec2(1, 0)).x, f.x), mix(hash2(i + vec2(0, 1)).x, hash2(i + vec2(1, 1)).x, f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 3.1) * 0.15; }
float box(vec2 p, vec4 r) {
  vec2 q = abs(p - r.xy - r.zw * 0.5) - r.zw * 0.5 + 3.0;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 3.0;
}
vec4 over(vec4 base, vec3 c, float a) { a = clamp(a, 0.0, 1.0); return vec4(c * a, a) + base * (1.0 - a); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_pixelRatio;
  float dark = 1.0 - smoothstep(0.35, 0.65, dot(u_page.rgb, vec3(0.299, 0.587, 0.114)));
  int count = int(u_count);
  float d = 1e4, age = 0.0, seed = 0.0, first = 1e4;
  vec4 line = vec4(0.0);
  float flame = 0.0, heat = 0.0, sweep = 0.0;
  for (int i = 0; i < count; i++) {
    vec4 r = u_lines[i];
    // Nothing reaches further than this.
    if (abs(p.y - r.y - r.w * 0.5) > r.w * 0.5 + 60.0) continue;
    float a = u_time - u_state[i].x;
    float k = box(p, r);
    if (k < d) { d = k; age = a; seed = u_state[i].y; line = r; }
    if (u_effect < 0.5) {
      // Flames stand on the top edge of a line and lean with the noise. They flare up, then burn down to a glow.
      float up = r.y + 3.0 - p.y;
      if (up > -4.0 && up < 50.0) {
        float burn = smoothstep(0.0, 0.18, a) * (0.35 + 0.65 * exp(-max(0.0, a - 0.5) * 1.1)) * (1.0 - smoothstep(2.6, 4.2, a));
        float sway = (noise(vec2(p.x * 0.03, up * 0.05 - u_time * 1.7) + u_state[i].y) - 0.5) * up * 0.7;
        float x = p.x + sway;
        float tongue = fbm(vec2(x * 0.085, up * 0.028 - u_time * 1.5) + u_state[i].y * 3.0);
        float reach = (7.0 + 62.0 * tongue * tongue) * burn;
        float sides = smoothstep(r.x - 2.0, r.x + 7.0, x) * smoothstep(r.x + r.z + 2.0, r.x + r.z - 7.0, x);
        float f = smoothstep(reach, reach * 0.25, max(up, 0.0)) * sides * smoothstep(0.0, 0.25, burn) * smoothstep(-4.0, 0.0, up);
        if (f > flame) { flame = f; heat = 1.0 - clamp(up / max(reach, 1.0), 0.0, 1.0); }
      }
    } else if (u_effect > 1.5) {
      // Light runs along the line, a little later on each line below.
      float at = r.x - 60.0 + (a - float(i) * 0.09) * (r.z + 160.0) / 0.75;
      float s = exp(-pow((p.x - at + (p.y - r.y) * 0.35) / 26.0, 2.0)) * exp(-max(k, 0.0) / 7.0);
      sweep = max(sweep, s * (1.0 - smoothstep(0.9, 1.3, a - float(i) * 0.09)));
    }
  }
  vec4 c = vec4(0.0);
  float lit = smoothstep(0.0, 0.3, age);
  float inside = smoothstep(0.75, -0.75, d);
  vec3 hot = mix(u_color.rgb, vec3(1.0, 0.86, 0.45), 0.6);

  // A passage lit without being selected has no tint from the browser: it gets the same one here.
  c = over(c, u_color.rgb, inside * 0.3 * u_fill * lit);

  if (u_effect < 0.5) {
    float ember = 0.75 + 0.25 * fbm(p * 0.05 + vec2(seed, -u_time * 0.35));
    c = over(c, u_color.rgb, exp(-max(d, 0.0) / 9.0) * mix(0.34, 0.42, dark) * ember * lit);
    vec3 fire = mix(u_color.rgb, hot, smoothstep(0.35, 1.0, heat) * mix(0.75, 1.0, dark));
    c = over(c, fire, flame * mix(0.62, 0.72, dark) * (0.35 + 0.65 * heat) * (1.0 - inside));
    // A few sparks climb out of the flames and go out.
    vec2 cell = vec2(floor(p.x / 26.0), 0.0);
    vec2 h = hash2(cell + floor(seed * 9.0));
    float cycle = u_time * (0.45 + 0.35 * h.y) + h.x * 5.0;
    float life = fract(cycle);
    vec2 spark = vec2((cell.x + 0.25 + 0.5 * h.x) * 26.0 + sin(cycle * 7.0) * 3.0, line.y - 4.0 - life * 44.0);
    float on = step(h.y, 0.55) * step(line.x, spark.x) * step(spark.x, line.x + line.z) * (1.0 - smoothstep(1.6, 3.2, age)) * lit;
    c = over(c, hot, smoothstep(1.5, 0.5, length(p - spark)) * (1.0 - life) * on);
  } else if (u_effect < 1.5) {
    // Ice creeps outwards in needles: cell borders of a jittered grid, stretched away from the line.
    float creep = 1.0 - exp(-age * 2.6);
    float ragged = fbm(p * 0.11 + seed) * 13.0 + noise(p * 0.4) * 3.0;
    float reach = creep * 17.0;
    float ice = smoothstep(reach, reach - 5.0, max(d, 0.0) + ragged * 0.75) * step(0.001, creep);
    vec2 q = p / vec2(7.0, 11.0) + seed;
    vec2 g = floor(q), f = fract(q);
    float f1 = 9.0, f2 = 9.0, id = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 h = hash2(g + o);
      float m = length(o + h - f);
      if (m < f1) { f2 = f1; f1 = m; id = h.x; } else if (m < f2) f2 = m;
    }
    float vein = smoothstep(0.13, 0.02, f2 - f1);
    vec3 pale = mix(u_color.rgb, vec3(1.0), mix(0.25, 0.7, dark));
    float shard = 0.45 + 0.55 * id;
    float cap = mix(1.0, 0.3, inside);
    c = over(c, u_color.rgb, ice * shard * mix(0.42, 0.36, dark) * cap);
    c = over(c, mix(u_color.rgb * 0.72, pale, dark), ice * vein * 0.6 * cap);
    c = over(c, pale, smoothstep(1.6, 0.2, abs(d)) * 0.55 * creep);
    // A wave of light passes once while it freezes.
    c = over(c, mix(vec3(1.0), pale, 0.3), ice * exp(-pow((age * 26.0 - max(d, 0.0) - 4.0) / 4.0, 2.0)) * 0.5 * (1.0 - inside));
  } else {
    float halo = exp(-max(d, 0.0) / 8.0) * (1.0 - inside * 0.55);
    c = over(c, u_color.rgb, halo * mix(0.32, 0.45, dark) * lit);
    c = over(c, u_color.rgb, smoothstep(1.4, 0.3, abs(d)) * 0.5 * lit);
    c = over(c, mix(u_color.rgb, vec3(1.0), mix(0.35, 0.8, dark)), sweep * mix(0.75, 0.5, inside));
  }
  fragColor = c * u_power;
}`;

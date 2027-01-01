/** @registry part-of="goo-share" */
import { MAX_BEADS, MAX_DROPS, MAX_THREADS } from "./goo-sim";

export const MAX_SHAPES = MAX_DROPS + MAX_BEADS;

// Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/gooey-chart/goo-renderer.ts at 00caacd.

/**
 * Every pixel asks for its distance to the melted surface and for the colour there. Inside it is soft gel: light comes
 * in at the top left, draws a fine line along that rim and gathers on the far side in a purer colour. Outside, on a dark
 * page the gel glows; on a light one it throws its colour on the paper like stained glass. The page shows through.
 */
export const GOO_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
/** CSS px to one unit. */
uniform float u_scale;
uniform float u_shapes;
/** How many of them are drops; the rest are beads, which run together more. */
uniform float u_drops;
uniform float u_threads;
/** x, y, radius, how far it is held back. */
uniform vec4 u_body[${MAX_SHAPES}];
/** Stretch x and y, then the two colours as one number (from + 16 * to) and the way between them. */
uniform vec4 u_skin[${MAX_SHAPES}];
uniform vec4 u_line[${MAX_THREADS}];
/** Width, waist, and the two drops it joins: the colour's number, plus half of how far it is held back. */
uniform vec4 u_cord[${MAX_THREADS}];
uniform vec4 u_color[${MAX_DROPS}];
uniform vec4 u_page;

out vec4 fragColor;

const float MELT = 0.085;
const vec2 SUN = vec2(-0.5, 0.866);

// Joins one more shape to what is there: xy the way out, z the distance.
void melt(inout vec3 field, vec3 next, float k) {
  float h = clamp(0.5 + 0.5 * (next.z - field.z) / k, 0.0, 1.0);
  field = vec3(mix(next.xy, field.xy, h), mix(next.z, field.z, h) - k * h * (1.0 - h));
}

vec3 mixed(float a, float b, float t) {
  vec3 x = u_color[int(a + 0.5)].rgb;
  vec3 y = u_color[int(b + 0.5)].rgb;
  return mix(x * x, y * y, t);
}

void main() {
  float unit = u_scale * u_pixelRatio;
  vec2 p = (gl_FragCoord.xy - u_resolution * 0.5) / unit;
  float night = 1.0 - smoothstep(0.25, 0.6, dot(u_page.rgb, vec3(0.3, 0.59, 0.11)));
  // Where the light that lands here came through the gel.
  vec2 lit = p - vec2(0.05, -0.11);

  vec3 field = vec3(0.0, 1.0, 1e3);
  vec3 tint = vec3(0.0);
  vec4 stained = vec4(0.0);
  float sum = 0.0, size = 0.0, back = 0.0, under = 1e3;
  // The way the surface leans: of everything near, so that a bead sinks into a drop without an edge.
  vec3 lean = vec3(0.0);
  int shapes = int(u_shapes + 0.5);
  int threads = int(u_threads + 0.5);

  for (int i = 0; i < shapes; i++) {
    vec4 b = u_body[i];
    if (b.z < 0.0005) continue;
    vec4 s = u_skin[i];
    float bead = step(u_drops, float(i));
    vec2 q = p - b.xy;
    float pull = length(s.xy);
    if (pull > 0.001) {
      vec2 axis = s.xy / pull;
      float along = dot(q, axis);
      q = axis * along / (1.0 + pull) + (q - axis * along) * (1.0 + pull);
    }
    float reach = length(q);
    float d = reach - b.z;
    melt(field, vec3(reach > 1e-4 ? q / reach : vec2(0.0, 1.0), d), min(MELT * (1.0 + bead), b.z * 0.8 + 0.004));
    float w = exp(-d * 30.0);
    vec3 c = mixed(mod(s.z, 16.0), floor(s.z / 16.0 + 0.001), s.w);
    tint += c * w;
    sum += w;
    size += w * b.z;
    lean += vec3(q / b.z, 1.0) * exp(-d * 16.0) * b.z * b.z * (1.0 - 0.75 * bead);
    back += w * b.w;
    float e = length(lit - b.xy) - b.z;
    under = min(under, e);
    stained += vec4(c, 1.0) * exp(-max(e, -0.1) * 16.0) * (1.0 - 0.6 * b.w);
  }

  for (int i = 0; i < threads; i++) {
    vec4 l = u_line[i];
    vec4 k = u_cord[i];
    vec2 span = l.zw - l.xy;
    float run = max(length(span), 0.01);
    float t = clamp(dot(p - l.xy, span) / (run * run), 0.0, 1.0);
    float u = abs(t * 2.0 - 1.0);
    float width = k.x * (k.y + (1.0 - k.y) * u * u);
    vec2 q = p - l.xy - span * t;
    float reach = length(q);
    float taper = k.x * (1.0 - k.y) * 4.0 * u / run;
    float d = (reach - width) / sqrt(1.0 + taper * taper);
    melt(field, vec3(reach > 1e-4 ? q / reach : vec2(0.0, 1.0), d), min(MELT, max(width, 0.004)));
    float w = exp(-d * 30.0) * step(0.0005, width);
    float along = smoothstep(0.2, 0.8, t);
    tint += mixed(floor(k.z), floor(k.w), along) * w;
    back += w * mix(fract(k.z), fract(k.w), along) * 2.0;
    sum += w;
    size += w * max(width, 0.02);
    lean += vec3(q / max(width, 0.01), 1.0) * exp(-d * 16.0) * width * width;
  }

  sum = max(sum, 1e-9);
  vec3 base = sqrt(tint / sum);
  float hold = clamp(back / sum, 0.0, 1.0);
  float d = field.z;
  float cover = clamp(0.5 - d * unit, 0.0, 1.0);

  // Around the gel: a glow at night, coloured light on paper by day.
  float near = max(d, 0.0);
  float glow = (exp(-near * 7.5) * 0.3 + exp(-near * 26.0) * 0.26) * (1.0 - 0.7 * hold);
  vec3 stain = sqrt(stained.rgb / max(stained.a, 1e-9));
  float spill = (1.0 - smoothstep(-0.14, 0.17, under)) * 0.34 * (1.0 - 0.6 * hold);
  vec3 around = mix(stain, base, night);
  // Gone before the edge of the picture, where it would be cut.
  vec2 rim = min(gl_FragCoord.xy, u_resolution - gl_FragCoord.xy) / u_pixelRatio;
  float a = mix(spill, glow, night) * smoothstep(0.0, 26.0, min(rim.x, rim.y));
  vec4 color = vec4(around * a, a * mix(1.0, 0.72, night));

  if (cover > 0.0) {
    float body = max(size / sum, 0.01);
    // 1 at the rim, 0 in the middle. Near the rim the melted surface itself leans, deeper in the drops under it do.
    float rim = clamp(1.0 - max(-d, 0.0) / body, 0.0, 1.0);
    vec2 n = mix(lean.xy / max(lean.z, 1e-9), field.xy, smoothstep(0.55, 1.0, rim) * 0.6);
    n *= min(1.0, 1.0 / max(length(n), 1e-4));
    float bend = length(n);
    float side = dot(n, SUN);
    vec3 deep = base * mix(vec3(1.0), base, 0.5) * mix(0.92, 0.86, night);
    // Purer, not whiter: light that went through the gel.
    vec3 clear = min(base * 1.1 + 0.06, 1.0);
    vec3 gel = mix(base, deep, smoothstep(-0.5, 1.0, side) * 0.5);
    gel = mix(gel, clear, smoothstep(0.05, 0.95, -side) * smoothstep(0.2, 0.95, bend));
    // A little light in the middle too, under the number.
    gel = mix(gel, clear, (1.0 - smoothstep(0.1, 0.75, bend)) * 0.45);
    // The far rim lets most light out, in a soft band.
    gel += clear * smoothstep(0.62, 0.98, bend) * smoothstep(0.35, 1.0, -side / max(bend, 1e-3)) * 0.1;
    // No lamp in it, only the sky: a wide sheen, and a fine line where the rim faces the light.
    float firm = smoothstep(0.03, 0.14, body);
    vec2 w = n - SUN * 0.58;
    vec2 wv = vec2(dot(w, vec2(SUN.y, -SUN.x)), dot(w, SUN));
    gel += exp(-wv.x * wv.x * 3.2 - wv.y * wv.y * 9.0) * mix(0.15, 0.11, night) * firm;
    float line = exp(-pow((rim - 0.92) / 0.045, 2.0)) * smoothstep(0.55, 1.0, dot(field.xy, SUN));
    gel = mix(gel, mix(base, vec3(1.0), 0.62), line * 0.45 * firm);
    float full = mix(1.0, mix(0.6, 0.46, night), hold);
    color = mix(color, vec4(clamp(gel, 0.0, 1.0) * full, full), cover);
  }

  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  color.rgb = clamp(color.rgb + grain / 255.0 * step(0.002, color.a), 0.0, 1.0);
  // Never more colour than cover: Safari lets a channel run over.
  fragColor = vec4(color.rgb, clamp(max(color.a, max(color.r, max(color.g, color.b))), 0.0, 1.0));
}`;

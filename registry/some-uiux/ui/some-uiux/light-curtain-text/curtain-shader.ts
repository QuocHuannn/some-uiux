/** @registry part-of="light-curtain-text" */

/** Steps of a ray on its way down to the letter that throws it. */
const STEPS = 24;

// Adapted from seraui/seraui (MIT, Copyright (c) 2025 Sera UI) src/app/docs/light-curtain-text/light-curtain-text.tsx at 689d07d.

/**
 * The headline as a blind of fine upright slats. Lengths are CSS px with y down. Two fronts of light walk away from each
 * other (or stand on the same spot); where one is, the slats turn edge on, the light behind them comes through and is
 * thrown upwards from the top of every stroke. When the words change, a slat shows the old ones before it has turned and
 * the new ones after. Where no light is, the painted letters are passed on untouched.
 */
export const CURTAIN_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform sampler2D u_text;
uniform sampler2D u_before;
uniform vec2 u_front;
uniform float u_band;
uniform float u_power;
/** 1 while the slats carry other words on their back. */
uniform float u_turn;
uniform vec4 u_pointer;
uniform float u_size;
uniform float u_middle;
uniform float u_slat;
uniform float u_rays;
uniform float u_lean;
uniform vec4 u_near;
uniform vec4 u_far;
uniform vec4 u_ink;

out vec4 fragColor;

float hash(float n) {
  uint h = uint(int(n) + 8192) * 1664525u;
  h = (h ^ (h >> 15u)) * 1103515245u;
  return float((h ^ (h >> 16u)) >> 8u) / 16777216.0;
}
// The same for neighbours, so that rays stand in sheaves and not in a hedge.
float drift(float n) { float i = floor(n); float f = smoothstep(0.0, 1.0, n - i); return mix(hash(i), hash(i + 1.0), f); }
float bump(float x) { float k = max(0.0, 1.0 - x * x); return k * k; }

void main() {
  vec2 size = u_resolution / u_pixelRatio;
  vec2 p = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_pixelRatio;
  float id = floor(p.x / u_slat);
  float x = (id + 0.5) * u_slat;
  float chance = hash(id);

  // The light leans a little, and no two slats open at quite the same moment.
  float at = x + (chance - 0.5) * u_band * 0.3;
  // A slat turns as a whole, or its upper part would still carry other letters than the lower one.
  float turned = min(at - u_front.x, u_front.y - at);
  at += (p.y - u_middle) * u_lean;
  float passed = min(at - u_front.x, u_front.y - at);
  vec2 away = (vec2(x, p.y) - u_pointer.xy) / u_pointer.w;
  float near = u_pointer.z * bump(length(away * vec2(1.0, 0.62)) * 0.8);
  float light = max(u_power * bump(passed / u_band), near);
  bool old = u_turn > 0.0 && turned < 0.0;

  if (light < 0.004) {
    // The level is always named: next to a branch the browser would guess a wrong one and leave specks.
    fragColor = old ? textureLod(u_before, p / size, 0.0) : textureLod(u_text, p / size, 0.0);
    return;
  }

  float open = smoothstep(0.0, 0.85, light);
  float flat_ = abs(cos(clamp(turned / u_band * 0.5 + 0.5, 0.0, 1.0) * 3.14159265));
  float width = mix(1.0 - 0.62 * open, clamp(min(flat_, 1.0 - 0.62 * near), 0.14, 1.0), u_turn);
  float mask = clamp((u_slat * 0.5 * width - abs(p.x - x)) * u_pixelRatio + 0.5, 0.0, 1.0);
  mask = mix(1.0, mask, smoothstep(0.0, 0.12, open));
  float lift = u_size * open * (0.02 + 0.06 * chance);

  // A turned slat still carries its whole strip of the letter, only narrower.
  vec2 q = vec2(x + clamp((p.x - x) / width, -0.5 * u_slat, 0.5 * u_slat), p.y + lift) / size;
  vec4 strip = old ? textureLod(u_before, q, 0.0) : textureLod(u_text, q, 0.0);
  float body = strip.a * mask;
  #define LETTER(Y, LEVEL) (old ? textureLod(u_before, vec2(x, Y) / size, LEVEL).a : textureLod(u_text, vec2(x, Y) / size, LEVEL).a)

  float night = smoothstep(0.35, 0.65, dot(u_ink.rgb, vec3(0.3, 0.59, 0.11)));
  float ray = 0.0;
  float high = 0.0;
  if (u_rays > 0.0 && body < 0.99) {
    // Down to the first stroke under this point, then half the last step a few times, so the fade has no steps.
    float reach = u_size * u_rays * open * (0.3 + 0.62 * drift(id * 0.21 + 400.0) + 0.16 * hash(id + 71.0));
    // Read at the level where a hairline cannot slip between two steps.
    float level = max(0.0, log2(reach / ${STEPS}.0 * u_pixelRatio));
    float miss = 0.0, hit = 2.0;
    for (int i = 1; i <= ${STEPS}; i++) {
      float k = float(i) / ${STEPS}.0;
      if (LETTER(p.y + lift + reach * k, level) > 0.2) { hit = k; break; }
      miss = k;
    }
    if (hit <= 1.0) {
      for (int i = 0; i < 4; i++) {
        float k = (miss + hit) * 0.5;
        if (LETTER(p.y + lift + reach * k, level) > 0.2) hit = k; else miss = k;
      }
      // Inside a letter, as in an o, the light is weaker so that the shape stays open.
      float roof = 0.0;
      float wide = max(0.0, log2(u_size * 0.09 * u_pixelRatio));
      for (int i = 1; i <= 5; i++) roof = max(roof, LETTER(p.y + lift - u_size * 0.09 * float(i), wide) * 3.0);
      float thin = (p.x - x) / (u_slat * 0.3);
      high = hit;
      ray = pow(1.0 - hit, mix(1.35, 1.5, night)) * (1.0 - 0.88 * min(1.0, roof)) * mix(0.35, 1.0, exp(-thin * thin)) * open;
    }
  }

  vec3 own = strip.rgb / max(strip.a, 0.004);
  vec3 hot = mix(u_near.rgb, vec3(1.0), 0.72 * night);
  vec3 slat = mix(own, mix(u_near.rgb, hot, 0.55 + 0.45 * chance), open * 0.94);
  // Through the gaps between the slats the light itself is seen, in the shape of the letter.
  float gap = LETTER(p.y, 0.0) * (1.0 - mask) * open * mix(0.3, 0.8, night);
  vec3 beam = mix(hot, mix(u_near.rgb, u_far.rgb, smoothstep(0.15, 0.7, high)), smoothstep(0.0, mix(0.2, 0.4, night), high));
  float shine = min(1.0, ray * mix(0.9, 1.25, night)) * (1.0 - body);
  vec4 color = vec4(slat * body, body);
  color += vec4(mix(u_near.rgb, hot, 0.5) * gap, gap * mix(1.0, 0.7, night)) * (1.0 - color.a);
  color += vec4(beam * shine, shine * mix(1.0, 0.6, night)) * (1.0 - color.a);
  // And what hangs in the air around it: the headline out of focus, a little above itself.
  vec2 behind = vec2(p.x, p.y + u_size * 0.14) / size;
  float blur = log2(u_size * u_pixelRatio * 0.34);
  float haze = old ? textureLod(u_before, behind, blur).a : textureLod(u_text, behind, blur).a;
  haze *= light * light * mix(0.34, 0.6, night);
  color += vec4(mix(u_near.rgb, u_far.rgb, 0.25) * haze, haze * mix(1.0, 0.5, night)) * (1.0 - color.a);
  // Never more colour than cover: Safari lets a channel run over and shows yellow.
  color = clamp(color, 0.0, 1.0);
  fragColor = vec4(color.rgb, max(color.a, max(color.r, max(color.g, color.b))));
}`;

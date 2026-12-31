/** @registry part-of="water-search" */
/**
 * The water of Water Search: the words float in it, waves push them aside, and drops of clear water lie on top. All
 * lengths are CSS px with y down. The words are printed once; every word then moves, dims and sinks by itself.
 */

/** The most words on the water, waves at once, and drops drawn (the search bar is the first of them). */
export const WORDS = 64;
export const WAVES = 8;
export const DROPS = 22;

export const WATER_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform sampler2D u_print, u_ids;
uniform vec4 u_words[${WORDS}];  // middle and half size
uniform vec2 u_moods[${WORDS}];  // how bright, how deep
uniform vec4 u_waves[${WAVES}];  // where, how old, how strong
uniform vec4 u_drops[${DROPS}];  // middle, half its straight part, radius
uniform vec2 u_kinds[${DROPS}];  // its own shape, and how uneven it is
uniform float u_count, u_flow, u_goo, u_texel, u_web, u_milk;
uniform vec4 u_pale, u_deep, u_ink, u_shade;
out vec4 color;
vec2 box;
vec3 ground;

/** The net of light on the floor of a pool. */
float net(vec2 p) {
  vec2 q = mod(p, 6.2832) - 250., i = q;
  float c = 1.;
  for (int n = 0; n < 4; n++) {
    float t = u_flow * .5 * (1. - 3.5 / float(n + 1));
    i = q + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1. / length(vec2(q.x / (sin(i.x + t) / .005), q.y / (cos(i.y + t) / .005)));
  }
  c = 1.17 - pow(c / 4., 1.4);
  return clamp(pow(abs(c), 8.), 0., 1.);
}
/** The water with its words at p. px: how much of it one pixel sees. */
vec3 page(vec2 p, float px, float much) {
  if (much <= .003 || p.x < 0. || p.y < 0. || p.x > box.x || p.y > box.y) return ground;
  int id = int(texelFetch(u_ids, ivec2(p / 4.), 0).r * 255. + .5) - 1;
  if (id < 0 || id >= ${WORDS}) return ground;
  vec4 me = u_words[id];
  vec2 mood = u_moods[id];
  float small = 1. - mood.y * .3;
  vec2 drift = vec2(sin(u_flow * 1.1 + float(id) * 2.1), cos(u_flow * 1.4 + float(id) * 1.3)) * 1.4;
  vec2 at = me.xy + (p - me.xy - drift) / small;
  vec2 off = abs(at - me.xy) - me.zw;
  if (off.x > 5. || off.y > 5.) return ground;
  float t = textureLod(u_print, at / box, log2(max(px * u_texel / small, 1.)) + mood.y * 1.9).a;
  return mix(ground, u_ink.rgb, t * mood.x * much);
}
/** No drop is quite round, and each has a shape of its own. */
float uneven(int i, vec2 to, float r) {
  float n = u_kinds[i].x;
  return u_kinds[i].y * min(r, 70.) * (sin(to.x / r * 1.25 + n + u_flow) * cos(to.y / r * 1.5 - n * 1.7) + .5 * sin(to.x / r * 2.6 - to.y / r * 1.9 + n * 2.3 + u_flow * 1.4));
}
vec3 clear(int i, vec2 p, float d) {
  vec4 me = u_drops[i];
  vec2 to = p - me.xy;
  vec2 v = vec2(to.x - clamp(to.x, -me.z, me.z), to.y);
  vec2 n = v / max(length(v), .0001);
  float q = clamp(1. + d / me.w, 0., .999);
  float bend = pow(q, 7.) * .95;
  // The rim gathers what lies around it; the middle is clear, so the words on the drop can be read.
  float rim = smoothstep(.5, .95, q);
  float px = 1. + pow(q, 6.) * 4.;
  vec3 c;
  for (int k = 0; k < 3; k++) {
    float g = bend * (1. + (float(k) - 1.) * .12);
    c[k] = page(p - n * me.w * g * .9, px, rim)[k];
  }
  c = mix(c, mix(u_pale.rgb, vec3(1.), .5 * u_milk), .3 + .42 * u_milk * (1. - pow(q, 5.)));
  // Light from the top left goes in, and comes out on the other side.
  float side = dot(n, normalize(vec2(-.62, -.78)));
  c = mix(c, u_shade.rgb, .4 * pow(q, 6.) * smoothstep(-.3, 1., side) + .34 * pow(q, 24.));
  c = mix(c, vec3(1.), .8 * pow(q, 4.5) * pow(max(-side, 0.), 1.4) * (1. - pow(q, 30.)));
  float arc = smoothstep(.8, .97, side) * smoothstep(.07, .02, abs(q - .82));
  float line = me.z > 2. ? smoothstep(.98, 1., -n.y) * smoothstep(.05, .012, abs(q - .82)) * smoothstep(me.z, me.z * .3, abs(to.x + me.z * .35)) * step(abs(to.x), me.z) : 0.;
  return mix(c, vec3(1.), max(arc, line * .8) * .92);
}
void main() {
  box = u_resolution / u_pixelRatio;
  vec2 p = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_pixelRatio;
  float one = 1. / u_pixelRatio;
  vec2 real = p;
  vec2 push = vec2(0.);
  float glint = 0.;
  for (int i = 0; i < ${WAVES}; i++) {
    if (u_waves[i].w <= 0.) continue;
    vec2 to = p - u_waves[i].xy;
    float far = length(to) + .001;
    float x = (far - u_waves[i].z * 460.) / 44.;
    if (abs(x) > 3.) continue;
    float much = u_waves[i].w * exp(-x * x * .7) * exp(-u_waves[i].z * 1.6);
    push += to / far * sin(x * 2.2) * much;
    glint += dot(to / far, vec2(-.62, -.78)) * cos(x * 2.2) * much;
  }
  p += push * 15.;
  float tall = clamp(real.y / box.y, 0., 1.);
  float web = net(p / 170.) * .6 + net(p.yx / 105. + 3.) * .25;
  ground = mix(u_pale.rgb, u_deep.rgb, tall * tall * .35 + tall * .65);
  ground = mix(ground, vec3(1.), web * u_web);
  vec3 c = page(p, one, 1.);
  c = mix(c, vec3(1.), clamp(glint, 0., 1.) * .5);
  c = mix(c, u_shade.rgb, clamp(-glint, 0., 1.) * .2);
  p = real + push * 5.;
  float total = 0., dark = 0., glow = 0., da = 1e9, db = 1e9;
  int a = 0, b = 0;
  for (int i = 0; i < int(u_count + .5); i++) {
    vec4 me = u_drops[i];
    vec2 to = p - me.xy;
    vec2 v = vec2(to.x - clamp(to.x, -me.z, me.z), to.y);
    float far = length(v);
    float d = far - me.w + uneven(i, to, me.w);
    float side = dot(v / max(far, .001), vec2(.62, .78));
    float o = max(d, 0.), r = min(me.w, 80.);
    dark = max(dark, exp(-o / (r * .32)) * .4 * smoothstep(-.35, 1., side) + exp(-o / (r * .06)) * .16);
    glow = max(glow, exp(-pow((o - r * .1) / (r * .11), 2.)) * pow(max(side, 0.), 6.) * .6);
    total += exp(clamp(-d / u_goo, -80., 80.));
    if (d < da) { db = da; b = a; da = d; a = i; }
    else if (d < db) { db = d; b = i; }
  }
  c = mix(c, u_shade.rgb, dark * .7);
  c = mix(c, vec3(1.), glow);
  // Where two drops touch they are one surface.
  float d = da < -60. ? da : -u_goo * log(max(total, 1e-34));
  float in_ = clamp(.5 - d * u_pixelRatio, 0., 1.);
  if (in_ > 0.) {
    vec3 g = clear(a, p, d);
    float close = clamp(1. - (db - da) / u_goo, 0., 1.);
    if (close > 0. && b != a) g = mix(g, clear(b, p, d), close * .5);
    c = mix(c, g, in_);
  }
  color = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255., 1.);
}`;

// Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/drop-search.tsx at f353814.
// Rewritten for some-uiux: theme colours in light and dark, clear drops that carry real text, no full-page takeover.

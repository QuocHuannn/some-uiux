/** @registry part-of="glass-ball-gallery" */
/**
 * The glass of Glass Ball Gallery. There is no 3D model: the pictures lie on one flat wall without an end, in rows of
 * three widths, and the shader looks at it through a ball. The wall is measured in cards: a card is 1 high.
 */

/** Space between cards, the height of a row, and the length after which the widths of a row repeat. */
export const GAP = 0.085;
export const ROW = 1 + GAP;
export const LONG = 3.75 + 3 * GAP;
/** The widths of the cards in each kind of row, and how far the row is moved. */
export const WIDE = [
  [1.5, 1, 1.25],
  [1.25, 1.5, 1],
  [1, 1.25, 1.5],
] as const;
export const SHIFT = [0, -1.02, 0.62] as const;
/** The part of the wall the shader knows: rows, and cards in a row. */
export const SEEN = { rows: 6, cols: 9 } as const;
/** The sheet the pictures are kept on. */
export const SHEET = { cols: 4, rows: 6, w: 640, h: 427 } as const;
export const WAVES = 3;

const f = (n: number) => n.toFixed(4);

export const BALL_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform sampler2D u_sheet;
uniform vec2 u_cards[${SEEN.rows * SEEN.cols}]; // place on the sheet, and how much of the picture is there
uniform vec2 u_first;  // the row and the block of three that u_cards starts with
uniform vec2 u_cam, u_pull, u_middle;
uniform float u_radius, u_card, u_side, u_dark, u_turn;
uniform vec4 u_waves[${WAVES}]; // where, how old, how large
uniform vec4 u_back, u_empty, u_light, u_shade;
out vec4 color;

float corner(vec2 p, vec2 half_, float r) {
  vec2 q = abs(p) - half_ + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
/** The flat wall at q. px is how much of it one pixel sees. */
vec3 wall(vec2 q, float px) {
  float j = floor(q.y / ${f(ROW)});
  float y = q.y - (j + .5) * ${f(ROW)};
  int kind = int(mod(j, 3.) + .5);
  float shift = kind == 0 ? ${f(SHIFT[0])} : kind == 1 ? ${f(SHIFT[1])} : ${f(SHIFT[2])};
  vec3 wide = kind == 0 ? vec3(${WIDE[0].map(f).join(", ")}) : kind == 1 ? vec3(${WIDE[1].map(f).join(", ")}) : vec3(${WIDE[2].map(f).join(", ")});
  float x = q.x - shift;
  float c = floor(x / ${f(LONG)});
  x -= c * ${f(LONG)};
  int k = 0;
  float left = 0.;
  if (x > wide.x + ${f(GAP / 2)}) { k = 1; left = wide.x + ${f(GAP)}; }
  if (k == 1 && x > left + wide.y + ${f(GAP / 2)}) { k = 2; left += wide.y + ${f(GAP)}; }
  float w = k == 0 ? wide.x : k == 1 ? wide.y : wide.z;
  vec2 p = vec2(x - left - w * .5, y);
  float d = corner(p, vec2(w * .5, .5), .085);
  float a = clamp(.5 - d / px, 0., 1.);
  int row = int(j - u_first.x + .5), col = int((c - u_first.y) * 3. + .5) + k;
  if (a <= 0. || row < 0 || row >= ${SEEN.rows} || col < 0 || col >= ${SEEN.cols}) return u_back.rgb;
  vec2 card = u_cards[row * ${SEEN.cols} + col];
  vec3 c0 = u_empty.rgb;
  if (card.y > 0.) {
    // Each picture lies a little behind the glass, so it slides against its frame.
    vec2 lean = clamp((q - p - u_cam) * -.02, -.04, .04);
    float lod = clamp(log2(max(px * ${f(SHEET.h)} * .92, .01)), 0., 4.);
    vec2 edge = exp2(lod) / vec2(${SHEET.w}., ${SHEET.h}.);
    vec2 uv = .5 + vec2(p.x / 1.5 * u_side, p.y) * .92 + lean;
    uv = clamp(uv, edge, 1. - edge);
    vec2 cell = vec2(mod(card.x, ${SHEET.cols}.), floor(card.x / ${SHEET.cols}.));
    vec4 t = textureLod(u_sheet, (cell + uv) / vec2(${SHEET.cols}., ${SHEET.rows}.), lod);
    c0 = mix(c0, c0 * (1. - t.a) + t.rgb, card.y);
  }
  return mix(u_back.rgb, c0, a);
}
/** What the ball shows at q of its radius, towards n. */
vec3 look(vec2 n, float q) {
  float px = pow(1. / (1. - q * q), .36);
  vec2 at = n * asin(q) * u_radius / u_card;
  return wall(u_cam + vec2(at.x * u_side, at.y), px / (u_card * u_pixelRatio));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_pixelRatio;
  vec2 real = p;
  float crest = 0.;
  for (int i = 0; i < ${WAVES}; i++) {
    if (u_waves[i].w <= 0.) continue;
    vec2 to = p - u_waves[i].xy;
    float far = length(to) + .001, size = u_waves[i].w;
    float x = (far - u_waves[i].z * size * 2.6) / (size * .17);
    float much = exp(-x * x) * exp(-u_waves[i].z * 2.6);
    p += to / far * sin(x * 2.4) * much * size * .07;
    crest += much * max(0., cos(x * 2.4));
  }
  // Soft glass: it gets longer where it is pulled.
  float s = length(u_pull);
  vec2 to = p - u_middle;
  if (s > .0001) {
    vec2 n = u_pull / s;
    float along = dot(to, n);
    to += n * along * (1. / (1. + s) - 1.) + (to - n * along) * s * .5;
  }
  float far = length(to), d = far - u_radius;
  // Around it: a shadow under the ball with the light it gathers in the middle, or a glow in the dark.
  float o = max(d, 0.);
  vec2 low = (real - u_middle - vec2(0., u_radius * 1.02)) / (u_radius * vec2(.66, .12));
  float shadow = exp(-dot(low, low) * 1.5) * .46;
  float caustic = exp(-dot(low * vec2(2.3, 1.7), low * vec2(2.3, 1.7))) * .7;
  float halo = exp(-o / (u_radius * .15)) * .3 + exp(-o / (u_radius * .03)) * .4;
  vec4 around = mix(vec4(mix(u_shade.rgb, u_light.rgb, caustic), 1.) * max(shadow, 0.), vec4(u_light.rgb, 1.) * halo, u_dark);
  color = around;
  float in_ = clamp(.5 - d * u_pixelRatio, 0., 1.);
  if (in_ > 0.) {
    vec2 n = to / max(far, .0001);
    float q = clamp(1. + d / u_radius, 0., .9985), angle = atan(n.y, n.x);
    float split = .06 * pow(q, 6.);
    vec3 c;
    if (split < .0016) c = look(n, q);
    else {
      vec3 sum = vec3(0.);
      c = vec3(0.);
      for (int k = 0; k < 7; k++) {
        float x = float(k) / 3. - 1.;
        vec3 w = max(vec3(0.), 1. - abs(x - vec3(-.7, 0., .7)));
        c += w * look(n, min(q * (1. + x * split), .9985));
        sum += w;
      }
      c /= sum;
    }
    // The rim takes on the light of the picture in front, with a breath of rainbow.
    vec3 light = mix(.68 + .32 * cos(angle + u_turn + vec3(0., 2.2, 4.3)), mix(u_light.rgb, vec3(1.), .35), .62);
    c = mix(c, c * mix(u_shade.rgb, vec3(0.), u_dark), mix(.62, .66, u_dark) * pow(q, 9.));
    c += light * (.5 * pow(q, 26.) + .09 * pow(q, 5.));
    float up = smoothstep(.62, 0., abs(angle + 2.25)) * smoothstep(.045, 0., abs(q - .885));
    float down = smoothstep(.34, 0., abs(angle - .85)) * smoothstep(.03, 0., abs(q - .905));
    c += up * .5 + down * .26 + crest * .16;
    float edge = max(u_radius * .008, 1.2);
    c = mix(c, mix(light, vec3(1.), .5), clamp(edge + d + .5, 0., 1.) * .85);
    color = mix(color, vec4(min(c, 1.), 1.), in_);
  }
  color.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255. * color.a;
}`;

// Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/peek-ball.tsx at f353814.
// Rewritten for some-uiux: any number of pictures on one sheet, theme colours in light and dark, right-to-left walls.

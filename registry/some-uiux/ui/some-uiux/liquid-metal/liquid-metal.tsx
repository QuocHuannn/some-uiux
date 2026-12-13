"use client";
/** @registry name="liquid-metal" type="ui" title="Liquid Metal" description="A chrome, liquid-metal material poured over a mark (any SVG or PNG with transparency) or a built-in shape: stripes flow and bend along the edges with a touch of colour dispersion. GPU-drawn, still under reduced motion, a CSS fallback." */

// Adapted from paper-design/shaders (Apache-2.0, © Paper Shaders) packages/shaders/src/shaders/liquid-metal.ts @0b37965.
// Modified by some-uiux.

/**
 * LiquidMetal: a mark is pre-processed once into an "edge distance" texture (see liquid-metal-process.ts); the shader
 * then draws bands of light and dark that flow across the surface, warp along the edges (as liquid would pool) and
 * split slightly into red and blue at the rims. Built-in shapes need no texture. Until the texture is ready, and
 * wherever WebGL is missing, a CSS metal gradient masked by the same mark stands in.
 */

import { useEffect, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { GLSL_DEBAND, GLSL_PI, GLSL_ROTATE, GLSL_SIMPLEX, ShaderCanvas, sizingUniforms, type ShaderCanvasHandle, type ShaderPixels } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { processMark } from "./liquid-metal-process";

export type LiquidMetalShape = "stack" | "circle" | "daisy" | "diamond" | "metaballs" | "fill";

export const LIQUID_METAL_SHAPES: LiquidMetalShape[] = ["stack", "circle", "daisy", "diamond", "metaballs", "fill"];

/** The shader's built-in shapes; "stack" is an image (the circle id is only its fallback until the mark is ready). */
const SHAPE_ID: Record<LiquidMetalShape, number> = { fill: 0, circle: 1, daisy: 2, diamond: 3, metaballs: 4, stack: 1 };

/** Original some-uiux design: three stacked rounded tiles with a four-point spark cut from the front one (the kit's abstract mark). */
export const STACK_MARK =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512"><defs><mask id="m"><rect width="64" height="64" fill="#fff"/><path d="M40 31Q41.6 38.4 49 40Q41.6 41.6 40 49Q38.4 41.6 31 40Q38.4 38.4 40 31Z" fill="#000"/></mask></defs><g mask="url(#m)"><rect x="8.5" y="8.5" width="26" height="26" rx="7" fill="none" stroke="#000" stroke-width="4"/><rect x="16.5" y="16.5" width="26" height="26" rx="7" fill="none" stroke="#000" stroke-width="4"/><rect x="25" y="25" width="30" height="30" rx="8.5"/></g></svg>`,
  );

const CIRCLE = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50"/></svg>`);
const DIAMOND = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 0 100 50 50 100 0 50z"/></svg>`);

/** Polished-metal stand-in for the fallback: bright and dark bands at the shader's default angle. */
const METAL = "linear-gradient(160deg, #f5f5f7 0%, #a4a4ad 28%, #fbfbfd 46%, #4a4a52 62%, #c9c9cf 80%, #f2f2f5 100%)";

/** A 1 px transparent texture, bound when no mark is used, so the sampler always has a texture. */
const PIXEL: ShaderPixels = { data: new Uint8Array(4), width: 1, height: 1 };

// language=GLSL
const FRAGMENT = `#version 300 es
precision mediump float;

uniform sampler2D u_image;
uniform vec2 u_resolution;
uniform float u_time;

uniform vec4 u_colorBack;
uniform vec4 u_colorTint;
uniform float u_softness;
uniform float u_repetition;
uniform float u_shiftRed;
uniform float u_shiftBlue;
uniform float u_distortion;
uniform float u_contour;
uniform float u_angle;
uniform float u_shape;
uniform bool u_isImage;

in vec2 v_objectUV;
in vec2 v_responsiveUV;
in vec2 v_responsiveBoxGivenSize;
in vec2 v_imageUV;

out vec4 fragColor;

${GLSL_PI}
${GLSL_ROTATE}
${GLSL_SIMPLEX}

// One colour channel across the stripe cycle: thin bright and dark lines, then a wide gradient band.
float getColorChanges(float c1, float c2, float stripe_p, vec3 w, float blur, float bump, float tint) {
  float ch = mix(c2, c1, smoothstep(.0, 2. * blur, stripe_p));
  float border = w[0];
  ch = mix(ch, c2, smoothstep(border, border + 2. * blur, stripe_p));
  if (u_isImage == true) {
    bump = smoothstep(.2, .8, bump);
  }
  border = w[0] + .4 * (1. - bump) * w[1];
  ch = mix(ch, c1, smoothstep(border, border + 2. * blur, stripe_p));
  border = w[0] + .5 * (1. - bump) * w[1];
  ch = mix(ch, c2, smoothstep(border, border + 2. * blur, stripe_p));
  border = w[0] + w[1];
  ch = mix(ch, c1, smoothstep(border, border + 2. * blur, stripe_p));
  float gradient_t = (stripe_p - w[0] - w[1]) / w[2];
  float gradient = mix(c1, c2, smoothstep(0., 1., gradient_t));
  ch = mix(ch, gradient, smoothstep(border, border + .5 * blur, stripe_p));
  // Tint with colour-burn blending.
  ch = mix(ch, 1. - min(1., (1. - ch) / max(tint, 0.0001)), u_colorTint.a);
  return ch;
}

float getImgFrame(vec2 uv, float th) {
  float frame = 1.;
  frame *= smoothstep(0., th, uv.y);
  frame *= 1.0 - smoothstep(1. - th, 1., uv.y);
  frame *= smoothstep(0., th, uv.x);
  frame *= 1.0 - smoothstep(1. - th, 1., uv.x);
  return frame;
}

float blurEdge3x3(sampler2D tex, vec2 uv, vec2 dudx, vec2 dudy, float radius, float centerSample) {
  vec2 texel = 1.0 / vec2(textureSize(tex, 0));
  vec2 r = radius * texel;
  float sum = 4. * centerSample;
  sum += 2. * textureGrad(tex, uv + vec2(0.0, -r.y), dudx, dudy).r;
  sum += 2. * textureGrad(tex, uv + vec2(0.0, r.y), dudx, dudy).r;
  sum += 2. * textureGrad(tex, uv + vec2(-r.x, 0.0), dudx, dudy).r;
  sum += 2. * textureGrad(tex, uv + vec2(r.x, 0.0), dudx, dudy).r;
  sum += textureGrad(tex, uv + vec2(-r.x, -r.y), dudx, dudy).r;
  sum += textureGrad(tex, uv + vec2(r.x, -r.y), dudx, dudy).r;
  sum += textureGrad(tex, uv + vec2(-r.x, r.y), dudx, dudy).r;
  sum += textureGrad(tex, uv + vec2(r.x, r.y), dudx, dudy).r;
  return sum / 16.;
}

void main() {
  float t = .3 * (u_time + 2.8);

  vec2 uv = v_imageUV;
  vec2 dudx = dFdx(v_imageUV);
  vec2 dudy = dFdy(v_imageUV);
  vec4 img = textureGrad(u_image, uv, dudx, dudy);

  if (u_isImage == false) {
    uv = v_objectUV + .5;
    uv.y = 1. - uv.y;
  }

  float cycleWidth = u_repetition;
  float edge = 0.;

  vec2 rotatedUV = uv - vec2(.5);
  float angle = (-u_angle + 70.) * PI / 180.;
  float cosA = cos(angle);
  float sinA = sin(angle);
  rotatedUV = vec2(rotatedUV.x * cosA - rotatedUV.y * sinA, rotatedUV.x * sinA + rotatedUV.y * cosA) + vec2(.5);

  // u_contour: 0 to .4 sets how hard the edge is; .5 to 1 bends the stripes along the edges.
  if (u_isImage == true) {
    edge = blurEdge3x3(u_image, uv, dudx, dudy, 6., img.r);
    edge = pow(edge, 1.6);
    edge *= smoothstep(0.0, 0.4, u_contour);
  } else {
    if (u_shape < 1.) {
      // Fill the whole canvas.
      vec2 borderUV = v_responsiveUV + .5;
      float ratio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
      vec2 mask = min(borderUV, 1. - borderUV);
      vec2 pixel_thickness = min(250. / v_responsiveBoxGivenSize, vec2(.5));
      float maskX = pow(smoothstep(0.0, pixel_thickness.x, mask.x), .25);
      float maskY = pow(smoothstep(0.0, pixel_thickness.y, mask.y), .25);
      edge = clamp(1. - maskX * maskY, 0., 1.);
      uv = v_responsiveUV;
      if (ratio > 1.) {
        uv.y /= ratio;
      } else {
        uv.x *= ratio;
      }
      uv += .5;
      uv.y = 1. - uv.y;
      cycleWidth *= 2.;
    } else if (u_shape < 2.) {
      // Circle
      vec2 shapeUV = (uv - .5) * .67;
      edge = pow(clamp(3. * length(shapeUV), 0., 1.), 18.);
    } else if (u_shape < 3.) {
      // Daisy
      vec2 shapeUV = (uv - .5) * 1.68;
      float r = length(shapeUV) * 2.;
      float a = atan(shapeUV.y, shapeUV.x) + .2;
      r *= (1. + .05 * sin(3. * a + 2. * t));
      float f = abs(cos(a * 3.));
      edge = smoothstep(f, f + .7, r);
      edge *= edge;
      uv *= .8;
      cycleWidth *= 1.6;
    } else if (u_shape < 4.) {
      // Diamond
      vec2 shapeUV = rotate(uv - .5, .25 * PI) * 1.42 + .5;
      vec2 mask = min(shapeUV, 1. - shapeUV);
      float maskX = pow(smoothstep(0.0, .15, mask.x), .25);
      float maskY = pow(smoothstep(0.0, .15, mask.y), .25);
      edge = clamp(1. - maskX * maskY, 0., 1.);
    } else if (u_shape < 5.) {
      // Metaballs
      vec2 shapeUV = (uv - .5) * 1.3;
      for (int i = 0; i < 5; i++) {
        float fi = float(i);
        float speed = 1.5 + 2. / 3. * sin(fi * 12.345);
        float ang = -fi * 1.5;
        vec2 dir1 = vec2(cos(ang), sin(ang));
        vec2 dir2 = vec2(cos(ang + 1.57), sin(ang + 1.));
        vec2 traj = .4 * (dir1 * sin(t * speed + fi * 1.23) + dir2 * cos(t * (speed * 0.7) + fi * 2.17));
        edge += pow(1.0 - clamp(length(shapeUV + traj), 0.0, 1.0), 4.0);
      }
      edge = pow(1. - smoothstep(.65, .9, edge), 4.);
    }
    edge = mix(smoothstep(.9 - 2. * fwidth(edge), .9, edge), edge, smoothstep(0.0, 0.4, u_contour));
  }

  float opacity = 0.;
  if (u_isImage == true) {
    opacity = img.g * getImgFrame(v_imageUV, 0.);
  } else {
    opacity = 1. - smoothstep(.9 - 2. * fwidth(edge), .9, edge);
    if (u_shape < 2.) {
      edge = 1.2 * edge;
    } else if (u_shape < 5.) {
      edge = 1.8 * pow(edge, 1.5);
    }
  }

  float diagBLtoTR = rotatedUV.x - rotatedUV.y;
  float diagTLtoBR = rotatedUV.x + rotatedUV.y;

  vec3 color1 = vec3(.98, 0.98, 1.);
  vec3 color2 = vec3(.1, .1, .1 + .1 * smoothstep(.7, 1.3, diagTLtoBR));

  vec2 grad_uv = uv - .5;
  float dist = length(grad_uv + vec2(0., .2 * diagBLtoTR));
  grad_uv = rotate(grad_uv, (.25 - .2 * diagBLtoTR) * PI);
  float direction = grad_uv.x;

  float bump = 1. - pow(1.8 * dist, 1.2);
  bump *= pow(uv.y, .3);

  float thin_strip_1_ratio = .12 / cycleWidth * (1. - .4 * bump);
  float thin_strip_2_ratio = .07 / cycleWidth * (1. + .4 * bump);
  float wide_strip_ratio = (1. - thin_strip_1_ratio - thin_strip_2_ratio);
  float thin_strip_1_width = cycleWidth * thin_strip_1_ratio;
  float thin_strip_2_width = cycleWidth * thin_strip_2_ratio;

  float noise = snoise(uv - t);
  edge += (1. - edge) * u_distortion * noise;

  direction += diagBLtoTR;
  direction -= 2. * noise * diagBLtoTR * (smoothstep(0., 1., edge) * (1.0 - smoothstep(0., 1., edge)));
  direction *= mix(1., 1. - edge, smoothstep(.5, 1., u_contour));
  direction -= 1.7 * edge * smoothstep(.5, 1., u_contour);
  direction += .2 * pow(u_contour, 4.) * (1.0 - smoothstep(0., 1., edge));

  bump *= clamp(pow(uv.y, .1), .3, 1.);
  direction *= (.1 + (1.1 - edge) * bump);
  direction *= (.4 + .6 * (1.0 - smoothstep(.5, 1., edge)));
  direction += .18 * (smoothstep(.1, .2, uv.y) * (1.0 - smoothstep(.2, .4, uv.y)));
  direction += .03 * (smoothstep(.1, .2, 1. - uv.y) * (1.0 - smoothstep(.2, .4, 1. - uv.y)));
  direction *= (.5 + .5 * pow(uv.y, 2.));
  direction *= cycleWidth;
  direction -= t;

  float colorDispersion = clamp(1. - bump, 0., 1.);
  float dispersionRed = colorDispersion;
  dispersionRed += .03 * bump * noise;
  dispersionRed += 5. * (smoothstep(-.1, .2, uv.y) * (1.0 - smoothstep(.1, .5, uv.y))) * (smoothstep(.4, .6, bump) * (1.0 - smoothstep(.4, 1., bump)));
  dispersionRed -= diagBLtoTR;

  float dispersionBlue = colorDispersion * 1.3;
  dispersionBlue += (smoothstep(0., .4, uv.y) * (1.0 - smoothstep(.1, .8, uv.y))) * (smoothstep(.4, .6, bump) * (1.0 - smoothstep(.4, .8, bump)));
  dispersionBlue -= .2 * edge;

  dispersionRed *= (u_shiftRed / 20.);
  dispersionBlue *= (u_shiftBlue / 20.);

  float blur = 0.;
  float rExtraBlur = 0.;
  float gExtraBlur = 0.;
  if (u_isImage == true) {
    float softness = 0.05 * u_softness;
    blur = softness + .5 * smoothstep(1., 10., u_repetition) * smoothstep(.0, 1., edge);
    float smallCanvasT = 1.0 - smoothstep(100., 500., min(u_resolution.x, u_resolution.y));
    blur += smallCanvasT * smoothstep(.0, 1., edge);
    rExtraBlur = softness * (0.05 + .1 * (u_shiftRed / 20.) * bump);
    gExtraBlur = softness * 0.05 / max(0.001, abs(1. - diagBLtoTR));
  } else {
    blur = u_softness / 15.;
  }

  vec3 w = vec3(thin_strip_1_width, thin_strip_2_width, wide_strip_ratio);
  w[1] -= .02 * smoothstep(.0, 1., edge + bump);
  float stripe_r = fract(direction + dispersionRed);
  float r = getColorChanges(color1.r, color2.r, stripe_r, w, blur + fwidth(stripe_r) + rExtraBlur, bump, u_colorTint.r);
  float stripe_g = fract(direction);
  float g = getColorChanges(color1.g, color2.g, stripe_g, w, blur + fwidth(stripe_g) + gExtraBlur, bump, u_colorTint.g);
  float stripe_b = fract(direction - dispersionBlue);
  float b = getColorChanges(color1.b, color2.b, stripe_b, w, blur + fwidth(stripe_b), bump, u_colorTint.b);

  vec3 color = vec3(r, g, b) * opacity;
  vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
  color = color + bgColor * (1. - opacity);
  opacity = opacity + u_colorBack.a * (1. - opacity);

  ${GLSL_DEBAND}

  fragColor = vec4(color, opacity);
}
`;

export interface LiquidMetalProps {
  /** Built-in shape, used when no `image` is given. "stack" is the kit's abstract mark; "fill" covers the whole box. Default "stack". */
  shape?: LiquidMetalShape;
  /** URL of your own mark (SVG or PNG with a transparent background; data URLs work). Replaces `shape`. */
  image?: string;
  /** Colour around the shape. Default "transparent" (the page shows through). */
  colorBack?: string;
  /** Tint of the metal (colour-burn): "#ffffff" is plain chrome; a theme token gives tinted metal. Default "#ffffff". */
  tint?: string;
  /** Density of the stripes, 1 to 10. Default 2. */
  repetition?: number;
  /** Edge softness between stripes, 0 to 1. Default 0.1. */
  softness?: number;
  /** Red/blue split at the rims, 0 to 1 each (negative swaps sides). Default 0.3. */
  dispersion?: number;
  /** Noise in the stripes, 0 to 1. Default 0.07. */
  distortion?: number;
  /** How strongly the edges bend the flow, 0 to 1. Default 0.4. */
  contour?: number;
  /** Direction of the flow in degrees. Default 70. */
  angle?: number;
  /** Time multiplier; 0 holds a still frame. Default 1. */
  speed?: number;
  /** Time in ms for a still frame or the start. */
  frame?: number;
  /** Holds the flow (it also holds offscreen, in hidden tabs and with prefers-reduced-motion). */
  paused?: boolean;
  /** Size of the shape in the box, 0 to 1. Default 0.7 ("fill" always covers). */
  scale?: number;
  /** Accessible name when the mark stands for something (a product name). Otherwise decorative. */
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Content drawn above the metal. */
  children?: ReactNode;
  ref?: Ref<ShaderCanvasHandle>;
}

export function LiquidMetal({
  shape = "stack",
  image,
  colorBack = "transparent",
  tint = "#ffffff",
  repetition = 2,
  softness = 0.1,
  dispersion = 0.3,
  distortion = 0.07,
  contour = 0.4,
  angle = 70,
  speed = 1,
  frame = 0,
  paused,
  scale = 0.7,
  label,
  className,
  style,
  children,
  ref,
}: LiquidMetalProps) {
  const url = image ?? (shape === "stack" ? STACK_MARK : undefined);
  const [mark, setMark] = useState<{ url: string; data: ImageData } | null>(null);

  useEffect(() => {
    if (!url) return;
    let live = true;
    processMark(url).then(
      (data) => live && setMark({ url, data }),
      // An unreadable image keeps the CSS stand-in.
      () => {},
    );
    return () => {
      live = false;
    };
  }, [url]);

  const fill = !url && shape === "fill";
  // While a new mark is processed the previous one stays on screen, rather than flashing an empty canvas.
  const texture = url && mark ? mark.data : null;
  const s = fill ? 1 : Math.min(1, Math.max(0.1, scale));
  const maskUrl = url ?? (shape === "diamond" ? DIAMOND : CIRCLE);

  const fallback = fill ? (
    <div className="absolute inset-0" style={{ background: METAL }} />
  ) : (
    <div className="absolute inset-0 grid place-items-center">
      <div
        style={{
          width: `${s * 100}%`,
          height: `${s * 100}%`,
          background: METAL,
          maskImage: `url("${maskUrl}")`,
          WebkitMaskImage: `url("${maskUrl}")`,
          maskSize: "contain",
          WebkitMaskSize: "contain",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskPosition: "center",
          WebkitMaskPosition: "center",
        }}
      />
    </div>
  );

  return (
    <ShaderCanvas
      ref={ref}
      fragment={FRAGMENT}
      label={label}
      speed={speed}
      frame={frame}
      paused={paused}
      // A mark is never painted empty: the canvas waits for its first texture.
      disabled={!!url && !mark}
      mipmaps={["u_image"]}
      fallback={fallback}
      className={className}
      style={style}
      uniforms={{
        ...sizingUniforms({ fit: "contain", scale: s }),
        u_image: texture ?? PIXEL,
        u_isImage: !!texture,
        u_shape: url ? 1 : SHAPE_ID[shape],
        u_colorBack: colorBack,
        u_colorTint: tint,
        u_repetition: repetition,
        u_softness: softness,
        u_shiftRed: dispersion,
        u_shiftBlue: dispersion,
        u_distortion: distortion,
        u_contour: contour,
        u_angle: angle,
      }}
    >
      {children}
    </ShaderCanvas>
  );
}

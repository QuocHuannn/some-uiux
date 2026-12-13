"use client";

import { useRef, type FocusEvent, type PointerEvent } from "react";
import { ShaderCanvas, type ShaderCanvasHandle } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Pointer light";

// Original some-uiux shader: a dot grid that swells and warms near a light. The light follows the pointer, or the
// focused button, through the imperative handle (no React render per move); with neither, it drifts on its own.
// language=GLSL
const DOTS = `#version 300 es
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform vec2 u_light;
uniform float u_hasLight;
uniform vec4 u_dot;
uniform vec4 u_hot;

in vec2 v_uv;
out vec4 fragColor;

void main() {
  vec2 css = vec2(v_uv.x, 1. - v_uv.y) * u_resolution / u_pixelRatio;
  vec2 size = u_resolution / u_pixelRatio;
  vec2 drift = size * vec2(.5 + .32 * sin(u_time * .5), .5 + .28 * sin(u_time * .37 + 1.));
  vec2 light = mix(drift, u_light, u_hasLight);

  float pitch = 14.;
  vec2 cell = fract(css / pitch) - .5;
  vec2 center = (floor(css / pitch) + .5) * pitch;
  float near = smoothstep(220., 0., length(center - light));
  float r = (.09 + .22 * near) * pitch;
  float aa = 1. / u_pixelRatio;
  float dotMask = smoothstep(r + aa, r - aa, length(cell) * pitch);
  vec4 ink = mix(u_dot, u_hot, near);
  float a = dotMask * mix(.35, 1., near) * ink.a;
  fragColor = vec4(ink.rgb * a, a);
}
`;

const PLANS = [
  { name: "Evaluate", detail: "Run 500 test prompts against two models and compare the scores." },
  { name: "Deploy", detail: "Ship the winning prompt behind a flag to 5% of traffic." },
];

export default function PointerLightExample() {
  const shader = useRef<ShaderCanvasHandle>(null);
  const box = useRef<HTMLDivElement>(null);

  const lightAt = (x: number, y: number) => shader.current?.setUniforms({ u_light: [x, y], u_hasLight: 1 });
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    lightAt(e.clientX - r.left, e.clientY - r.top);
  };
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const root = box.current;
    if (!root || !(e.target instanceof HTMLElement)) return;
    const r = root.getBoundingClientRect();
    const t = e.target.getBoundingClientRect();
    lightAt(t.left + t.width / 2 - r.left, t.top + t.height / 2 - r.top);
  };
  const release = () => shader.current?.setUniforms({ u_hasLight: 0 });

  return (
    <div className="flex justify-center py-6">
      <div ref={box} onPointerMove={onMove} onPointerLeave={release} onFocus={onFocus} onBlur={release} className="w-full max-w-md">
        <ShaderCanvas
          ref={shader}
          fragment={DOTS}
          uniforms={{ u_dot: "muted-foreground", u_hot: "chart-1", u_light: [0, 0], u_hasLight: 0 }}
          speed={1}
          fallback="radial-gradient(circle at 30% 20%, color-mix(in oklab, var(--chart-1) 18%, transparent), transparent 60%)"
          className="rounded-xl border bg-card shadow-sm"
        >
          <div className="grid gap-4 p-5 sm:p-6">
            <div>
              <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Next step</p>
              <h3 className="mt-1 text-[18px] font-semibold tracking-[-0.01em]">Pick what the agent does next</h3>
            </div>
            <ul className="grid gap-2">
              {PLANS.map((p) => (
                <li key={p.name} className="rounded-lg border bg-card/85 p-3 backdrop-blur-[2px]">
                  <p className="text-[14px] font-medium">{p.name}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{p.detail}</p>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button>Evaluate first</Button>
              <Button variant="secondary">Deploy now</Button>
            </div>
          </div>
        </ShaderCanvas>
      </div>
    </div>
  );
}

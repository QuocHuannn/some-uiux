"use client";

import { useState } from "react";
import { GLSL_DEBAND, ShaderCanvas, type ShaderStatus } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { Button } from "@/components/ui/some-uiux/button";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Custom shader";
export const flush = true;

// Original some-uiux shader: soft ribbons of light drifting over the page colour. Each ribbon is a slow sine whose
// phase and thickness wander, lit between two theme colours, with a little dither against banding.
// language=GLSL
const RIBBONS = `#version 300 es
precision mediump float;

uniform float u_time;
uniform vec4 u_back;
uniform vec4 u_from;
uniform vec4 u_to;
uniform float u_ribbons;

in vec2 v_responsiveUV;
out vec4 fragColor;

void main() {
  vec2 p = v_responsiveUV;
  float t = u_time * .35;
  vec3 color = u_back.rgb;
  // Quieter behind the centred copy.
  float quiet = mix(.35, 1., smoothstep(.12, .42, length(p * vec2(.9, 1.6))));
  for (int i = 0; i < 8; i++) {
    if (float(i) >= u_ribbons) break;
    float k = float(i) / max(1., u_ribbons - 1.);
    // A bundle sweeping up from bottom left to top right, each strand on its own slow wave.
    float y = -.08 + (k - .5) * .32 + .34 * p.x + .07 * sin(p.x * (2.2 + k) + t * (1. + .6 * k) + k * 6.);
    y += .04 * sin(p.x * 5.3 - t * 1.4 + k * 3.);
    float width = .01 + .007 * sin(t + k * 9.);
    float d = abs(p.y - y);
    float line = smoothstep(width * 7., 0., d);
    float core = smoothstep(width, 0., d);
    vec3 ink = mix(u_from.rgb, u_to.rgb, k);
    color = mix(color, ink, (.3 * line + .7 * core) * quiet);
  }
  ${GLSL_DEBAND}
  fragColor = vec4(color, 1.);
}
`;

const FALLBACK =
  "radial-gradient(120% 60% at 50% 50%, color-mix(in oklab, var(--chart-1) 22%, transparent), transparent 70%), linear-gradient(180deg, transparent 47%, color-mix(in oklab, var(--chart-5) 35%, transparent) 50%, transparent 53%), var(--background)";

const STATUS: Record<ShaderStatus | "fallback", string> = {
  idle: "Starting…",
  ready: "WebGL2, drawing",
  unsupported: "No WebGL2: CSS fallback",
  error: "Shader error: CSS fallback",
  lost: "GPU context lost, waiting to restore",
  fallback: "CSS fallback (WebGL off)",
};

export default function CustomShaderExample() {
  const [speed, setSpeed] = useState(1);
  const [ribbons, setRibbons] = useState(5);
  const [paused, setPaused] = useState(false);
  const [cssOnly, setCssOnly] = useState(false);
  const [status, setStatus] = useState<ShaderStatus>("idle");

  return (
    <>
      <ShaderCanvas
        fragment={RIBBONS}
        uniforms={{ u_back: "background", u_from: "chart-1", u_to: "chart-5", u_ribbons: ribbons }}
        speed={speed}
        paused={paused}
        disabled={cssOnly}
        fallback={FALLBACK}
        onStatus={setStatus}
        className="w-full"
      >
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
          <p className="rounded-full border border-foreground/15 bg-background/80 px-2.5 py-0.5 font-mono text-[12px] tracking-wide" role="status">
            {cssOnly ? STATUS.fallback : STATUS[status]}
          </p>
          <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Your fragment shader, in theme colours</h3>
          <p className="max-w-[46ch] text-pretty rounded-md bg-background/70 px-2 text-[14.5px] leading-relaxed text-muted-foreground">
            Forty lines of GLSL. The mount handles sizing, pausing, reduced motion and the fallback.
          </p>
        </div>
      </ShaderCanvas>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <div className="w-48">
              <Slider aria-label="Speed" value={speed} onValueChange={setSpeed} min={0} max={2} step={0.1} formatValue={(v) => `${v.toFixed(1)}×`} />
            </div>
          </PanelRow>
          <PanelRow label="Ribbons">
            <div className="w-48">
              <Slider aria-label="Ribbons" value={ribbons} onValueChange={setRibbons} min={1} max={8} step={1} />
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={cssOnly} className={cssOnly ? PRESSED : UNPRESSED} onClick={() => setCssOnly((c) => !c)}>
            CSS fallback only
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

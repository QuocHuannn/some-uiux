---
name: some-uiux-shader-backgrounds
description: Put animated backgrounds behind content with some-uiux - GPU shaders on the shared ShaderCanvas (MeshGradient, GrainGradient, CausticsBackground, LiquidMetal, or your own GLSL) and the light canvas/CSS backgrounds (FlickeringGrid, DotSpotlight, Aurora, NodeField, GridPattern…), all theme-coloured, paused offscreen and still under reduced motion. Use for hero sections, empty states and decorative fields, or when writing a custom fragment shader.
---

# Shader and canvas backgrounds

Pick the lightest background that gives the look. Every one of them takes theme colours, renders your content above it as `children`, keeps copy readable with `mask` / `focus`, pauses offscreen and in hidden tabs, and holds a still frame under reduced motion.

## Choose

| Look | Item | Drawn with |
| --- | --- | --- |
| Soft flowing colour field | `MeshGradient` (`@some-uiux/mesh-gradient`) | WebGL2 |
| Grainy print-like gradient (wave, dots, truchet, corners, ripple, blob, sphere) | `GrainGradient` (`@some-uiux/grain-gradient`) | WebGL2 |
| Pool-floor light with ripples and cast shadows | `CausticsBackground` (`@some-uiux/caustics-background`) | WebGL2 |
| Chrome poured over a logo | `LiquidMetal` (`@some-uiux/liquid-metal`) | WebGL2 |
| Your own fragment shader | `ShaderCanvas` (`@some-uiux/shader-canvas`) | WebGL2 |
| Twinkling square grid | `FlickeringGrid` (`@some-uiux/flickering-grid`) | Canvas 2D |
| Dot grid lit under the pointer | `DotSpotlight` (`@some-uiux/dot-spotlight`) | Canvas 2D |
| Northern-lights glow | `Aurora` (`@some-uiux/aurora`) | CSS |
| Beams from above | `LightRays` (`@some-uiux/light-rays`) | CSS |
| Network of nodes, signals on lines, rain, cubes, perspective floor | `NodeField`, `SignalLines`, `RainField`, `CubeField`, `PerspectiveGrid`, `GradientFloor` | Canvas 2D |
| Static texture: grid, topography, halftone, grain | `GridPattern`, `TopoBackground`, `HalftoneBackground`, `GrainTexture` | CSS / Canvas |

The canvas and CSS backgrounds live in `components/ui/some-uiux/blocks/backgrounds/` and share these props: `color` (a theme token such as `"primary"`, `"chart-1"`, `"muted-foreground"`, a `--variable` or any CSS colour), `density`, `speed` (0 holds still), `intensity`, `mask` (`"none" | "radial" | "top" | "bottom" | "edges"`), `focus` (`"none" | "center" | "band"`: a quiet zone behind your copy), `paused`, `className`, `children`.

## A hero on a shader

```tsx
import { MeshGradient } from "@/components/ui/some-uiux/mesh-gradient/mesh-gradient";
import { Button } from "@/components/ui/some-uiux/button";

export function ShaderHero() {
  return (
    <MeshGradient colors={["chart-1", "background", "chart-5", "chart-4"]} strength={0.6} focus="center" className="w-full bg-background">
      <div className="mx-auto flex min-h-[28rem] max-w-2xl flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <h1 className="text-balance text-4xl font-semibold tracking-tight">Ship the agent you tested</h1>
        <p className="text-pretty text-foreground/90">Every run is traced, scored and replayable.</p>
        <Button size="lg">Start free</Button>
      </div>
    </MeshGradient>
  );
}
```

`strength` below 1 mixes the colours into the page background (pastel in light, deep in dark), which keeps text readable in both modes. A canvas background is used the same way:

```tsx
import { FlickeringGrid } from "@/components/ui/some-uiux/blocks/backgrounds/flickering-grid";

export function EmptyRuns() {
  return (
    <FlickeringGrid color="muted-foreground" mask="radial" focus="center" className="rounded-xl border">
      <div className="grid min-h-64 place-items-center p-8 text-center text-sm text-muted-foreground">No runs yet. Start one from the composer.</div>
    </FlickeringGrid>
  );
}
```

## Your own shader

`ShaderCanvas` takes a GLSL ES 3.00 fragment shader and does the rest: a capped pixel ratio and pixel budget, theme colours as uniforms (they follow light/dark), pause offscreen and in hidden tabs, a still frame under reduced motion, recovery from a lost GPU context, and a CSS `fallback` without WebGL2.

```tsx
"use client";
import { GLSL_DEBAND, ShaderCanvas } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";

// Built-ins: u_time (s), u_resolution (px), u_pixelRatio; varyings v_uv, v_responsiveUV, v_objectUV, v_patternUV…
const BANDS = `#version 300 es
precision mediump float;
uniform float u_time;
uniform vec4 u_back;
uniform vec4 u_ink;
in vec2 v_responsiveUV;
out vec4 fragColor;

void main() {
  vec2 p = v_responsiveUV;
  float wave = sin(p.x * 6.0 + u_time * 0.6) * 0.08;
  float band = smoothstep(0.02, 0.0, abs(p.y - wave));
  vec3 color = mix(u_back.rgb, u_ink.rgb, band * 0.8);
  ${GLSL_DEBAND}
  fragColor = vec4(color, 1.0);
}
`;

export function Bands() {
  return (
    <ShaderCanvas
      fragment={BANDS}
      uniforms={{ u_back: "background", u_ink: "chart-1" }}
      speed={1}
      fallback="linear-gradient(180deg, var(--background), color-mix(in oklab, var(--chart-1) 20%, var(--background)))"
      className="h-72 w-full rounded-xl"
    />
  );
}
```

- Colour uniforms: pass a token name (`"chart-1"`, `"background"`), a `--variable`, `"#7c5cff"` or `oklch(…)`; it arrives as a `vec4` and updates with the theme.
- Animate other uniforms per frame in `onFrame={(f) => f.setUniforms({ u_mix: Math.sin(f.time) })}`, not with React state.
- `onStatus` reports `idle`, `ready`, `unsupported`, `error` or `lost`; the `fallback` shows for all but `ready`.
- `label` gives the canvas an accessible name when the picture carries meaning; otherwise it is `aria-hidden`.

## Pitfalls

- One or two GPU backgrounds per page. Each WebGL2 canvas is a context; browsers drop the oldest past a limit (often 16).
- Keep the defaults for `maxDpr` (2) and the pixel budget (`maxPixelCount`): a full-screen shader at a higher pixel ratio costs more than it shows.
- Always give `ShaderCanvas` a `fallback` that looks intentional: some devices have no WebGL2. For a low-power or data-saver setting, pass `disabled` to draw only the fallback.
- Body copy on a background must pass WCAG AA. Use `focus="center"` / `"band"`, a lower `strength` or `intensity`, or a solid panel behind the text.
- Do not pin backgrounds with `position: fixed` behind the whole page; mount them in the section that uses them so they pause when it scrolls away.
- `speed={0}` or `paused` gives a still frame for screenshots; `frame` picks which one.
- `assistant-edge-glow` uses the same shader canvas for a glowing assistant edge.

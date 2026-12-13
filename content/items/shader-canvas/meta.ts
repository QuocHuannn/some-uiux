import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "shader-canvas",
  title: "Shader Canvas",
  description:
    "One WebGL2 mount for fragment shaders, the base of every shader item in the kit. Give it GLSL and uniforms; it sizes the canvas to its box with a capped pixel ratio and a pixel budget, passes theme colours as vec4 uniforms (and re-reads them when the theme changes), pauses offscreen and in hidden tabs, holds a still frame with reduced motion, rebuilds after a lost GPU context, and shows a CSS fallback where WebGL2 is missing.",
  section: "Components",
  category: "Effects",
  usedFor: ["Custom hero or section backgrounds", "Pointer- or audio-reactive surfaces", "A base for gradient, noise and material shaders", "Animated card or panel fills"],
  examples: [
    {
      title: "Custom shader",
      controls: ["Speed", "Ribbons", "Pause", "CSS fallback only"],
      registry: ["shader-canvas"],
    },
    {
      title: "Pointer light",
      controls: [],
      registry: ["shader-canvas"],
    },
  ],
  registry: ["shader-canvas"],
  props: [
    {
      rows: [
        { name: "fragment", type: "string", description: "GLSL ES 3.00 fragment source (\"#version 300 es\"). Built-in uniforms: u_time (seconds), u_resolution (rendered px), u_pixelRatio. Vertex outputs: v_uv (0 to 1), v_objectUV, v_responsiveUV, v_patternUV, v_imageUV and their box sizes. Changing it rebuilds the program." },
        { name: "uniforms", type: "Record<string, ShaderUniformValue>", description: "number → float, boolean → bool, number[] of 2/3/4/9/16 → vecN or matrix, number[][] → vecN array, a colour string (\"chart-1\", \"--brand\", \"#7c5cff\", \"oklch(…)\", color-mix) → vec4 that follows the theme, string[] → vec4 array, an image, canvas, ImageBitmap, ImageData or raw pixels → sampler2D. Only changed keys reach the GPU." },
        { name: "speed", type: "number", default: "1", description: "Time multiplier. 0 draws one still frame and stops the loop; negative plays backwards." },
        { name: "frame", type: "number", default: "0", description: "Start time in ms, for a deterministic picture; changing it seeks." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the animation. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "fallback", type: "string | ReactNode", description: "A CSS background (or a node) shown before the first frame and wherever WebGL cannot draw. It fades out once the shader draws." },
        { name: "disabled", type: "boolean", default: "false", description: "Draws only the fallback, for a low-power or data-saver setting." },
        { name: "maxDpr", type: "number", default: "2", description: "Highest pixel ratio drawn. Smooth fields look the same at 1." },
        { name: "minPixelRatio", type: "number", default: "1", description: "Lowest pixel ratio drawn; above 1 supersamples low-density screens." },
        { name: "maxPixelCount", type: "number", default: "2,500,000", description: "Pixel budget per frame. A bigger canvas is drawn smaller and scaled up by the browser." },
        { name: "mipmaps", type: "string[]", description: "Texture uniforms that get mipmaps." },
        { name: "onFrame", type: "(frame: ShaderFrame) => void", description: "Runs before each draw with time, dt, size and pixel ratio; set time- or size-based uniforms with frame.setUniforms." },
        { name: "onStatus", type: "(status) => void", description: "\"ready\" after the first frame, \"unsupported\" without WebGL2, \"error\" when the shader fails to compile, \"lost\" while the GPU context is gone." },
        { name: "label", type: "string", description: "Accessible name when the picture carries meaning (role img). Without it the layer is aria-hidden." },
        { name: "ref", type: "Ref<ShaderCanvasHandle>", description: "setUniforms, setFrame, getFrame, render, refreshColors, canvas: for values that change faster than React renders (pointer, audio level)." },
        { name: "children / className / style", type: "-", description: "Content drawn above the shader; the root is relative and isolated." },
      ],
    },
  ],
  handles: [
    "Creates its own canvas inside an aria-hidden layer after mount (never during render), so server and client markup match; the CSS fallback paints first and fades out when the first frame is drawn.",
    "Sizes the backing store from the device-pixel box the browser reports (exact under zoom), caps the pixel ratio at maxDpr and the total pixels at maxPixelCount.",
    "Runs requestAnimationFrame only while speed is not 0, the box is on screen, the tab is visible, nothing paused it and the user has not asked for reduced motion; otherwise it has drawn its last frame and costs nothing.",
    "Resolves colour uniforms (theme tokens, CSS variables, oklch, color-mix) to sRGB vec4 in the element's context and re-reads them when the html class, style or data-theme changes, or the OS scheme flips.",
    "Survives a lost GPU context: stops, waits for the browser to restore it, then rebuilds the program, uniforms and textures and draws again.",
    "Asks for highp where a GPU's mediump is too coarse for time and noise maths, and gives the uniforms the vertex stage shares with your fragment (u_resolution, u_pixelRatio, the sizing ones) the precision your fragment declares, so a highp fragment also links on drivers that demand matching precision (ANGLE on Metal).",
    "Frees the WebGL context on unmount instead of waiting for garbage collection (browsers cap live contexts).",
  ],
  states: [
    { state: "Before the first frame", moves: "The CSS fallback", timing: "one frame" },
    { state: "Drawing", moves: "The shader, time advancing at speed", timing: "per frame" },
    { state: "Offscreen / hidden tab / paused", moves: "The last frame holds; the loop stops", timing: "none" },
    { state: "Reduced motion", moves: "A still frame at `frame`", timing: "0ms" },
    { state: "No WebGL2 / shader error / disabled", moves: "The CSS fallback stays", timing: "none" },
    { state: "GPU context lost", moves: "The last frame or the fallback; redraws when restored", timing: "until restored" },
  ],
  worksWith: [
    { slug: "mesh-gradient", title: "Mesh Gradient", note: "A ready shader on this mount: flowing colour spots for a hero." },
    { slug: "grain-gradient", title: "Grain Gradient", note: "Grainy gradients in seven forms, on this mount." },
    { slug: "liquid-metal", title: "Liquid Metal", note: "A chrome material over a mark, on this mount." },
    { slug: "dither-field", title: "Dither Field", note: "A canvas 2D background; reach for Shader Canvas when the effect needs per-pixel maths at full frame rate." },
  ],
  notes: [
    {
      title: "Writing a shader for it",
      paragraphs: [
        "Start the source with \"#version 300 es\", declare `out vec4 fragColor` and the uniforms you use. `in vec2 v_uv` is 0 to 1 across the canvas; `v_responsiveUV` keeps the canvas's aspect ratio; `v_patternUV` is CSS px / 100, so a pattern keeps its size as the box grows. Write premultiplied colour (rgb × alpha) when the output is not opaque.",
        "Colour strings resolve in the element's own context, so a token set on a wrapper (a themed card) is honoured. Pass the same strings to your CSS fallback through cssColor() so both read the same colour.",
        "Snippets ship with it: GLSL_PI, GLSL_ROTATE, GLSL_HASH11, GLSL_HASH21, GLSL_SIMPLEX, GLSL_NOISE_TEXTURE (with noiseTexture() as u_noiseTexture) and GLSL_DEBAND.",
      ],
    },
    {
      title: "Performance and accessibility",
      paragraphs: [
        "Each canvas is a WebGL context and browsers keep only about sixteen alive; a page of many small shaders should share one large one. Keep maxDpr at 1 for smooth fields and raise it only for crisp detail like grain.",
        "The shader layer is decoration (aria-hidden, pointer events off) unless you give it a label. Text drawn over it must keep AA contrast against every frame; a calm backing (bg-background/70) under body copy is the safe choice.",
      ],
    },
  ],
  whenToUse: [
    "An effect that needs per-pixel maths at full frame rate: gradients, noise, light, materials.",
    "A background or fill that must follow the theme's colours and pause when nobody can see it.",
  ],
  whenNotToUse: [
    "A slow drift of a few soft shapes: CSS transforms are cheaper ([Aurora](/docs/aurora)).",
    "Data visualisation people need to read: use the chart items, which have text alternatives.",
  ],
};

export default meta;

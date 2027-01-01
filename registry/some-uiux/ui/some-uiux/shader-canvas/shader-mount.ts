/** @registry part-of="shader-canvas" */
import { onPaper, paperCopy } from "@/lib/some-uiux/utils";
import { SHADER_VERTEX, cssColor, sizingUniforms, type ShaderPixels } from "./shader-glsl";

/**
 * ShaderMount: the framework-free WebGL2 engine under ShaderCanvas. It owns one canvas inside a host element and
 * draws a fragment shader over a full-canvas quad. It sizes the backing store to the host (device-pixel exact where
 * the browser reports it), caps the pixel ratio and the total pixel count, runs a requestAnimationFrame loop only
 * while the shader moves, is on screen, the tab is visible and the user has not asked for reduced motion, survives
 * a lost GPU context, and resolves CSS colours (theme tokens included) into vec4 uniforms, again when the theme
 * changes.
 */

/** Anything that can be uploaded as a sampler2D. */
export type ShaderTexture = HTMLImageElement | HTMLCanvasElement | ImageBitmap | OffscreenCanvas | ImageData | ShaderPixels;

/**
 * A uniform value. number → float, boolean → int (bool), number[] of 2/3/4/9/16 → vecN / mat3 / mat4, number[][] of
 * equal rows → an array of vecN, a CSS colour string (a theme token like "chart-1", a CSS variable "--brand", or any
 * CSS colour) → vec4 RGBA 0..1, string[] → vec4[], a texture source → sampler2D. undefined / null are skipped.
 */
export type ShaderUniformValue = number | boolean | number[] | number[][] | string | string[] | ShaderTexture | null | undefined;

export type ShaderUniforms = Record<string, ShaderUniformValue>;

/** idle: not drawn yet. ready: drawing. unsupported: no WebGL2. error: the shader did not compile. lost: the GPU context is gone and may come back. */
export type ShaderStatus = "idle" | "ready" | "unsupported" | "error" | "lost";

/** What a per-frame hook receives, just before each draw. */
export interface ShaderFrame {
  /** Animation time in seconds (u_time). */
  time: number;
  /** Animation time in ms, the value `frame` seeks to. */
  frame: number;
  /** Real ms since the previous draw (0 on a still render). */
  dt: number;
  /** Canvas size in rendered pixels (u_resolution). */
  width: number;
  height: number;
  /** Rendered pixels per CSS px (u_pixelRatio). */
  pixelRatio: number;
  /** Sets uniforms for this draw without scheduling another one. */
  setUniforms: (uniforms: ShaderUniforms) => void;
}

export interface ShaderMountOptions {
  /** GLSL ES 3.00 fragment source ("#version 300 es"). It may read the vertex outputs listed in SHADER_VERTEX. */
  fragment: string;
  uniforms?: ShaderUniforms;
  /** Time multiplier; 0 stops the loop (one still frame), negative plays backwards. Default 1. */
  speed?: number;
  /** Start time in ms, for a deterministic picture. Default 0. */
  frame?: number;
  /** Holds the loop without changing speed. */
  paused?: boolean;
  /** Highest pixel ratio drawn, whatever the screen's. Default 2. */
  maxDpr?: number;
  /** Lowest pixel ratio drawn (above 1 supersamples low-density screens). Default 1. */
  minPixelRatio?: number;
  /** Most pixels drawn per frame; a bigger canvas is drawn smaller and scaled up. Default 2,500,000. */
  maxPixelCount?: number;
  /** Texture uniforms that get mipmaps (for shaders that read them with textureGrad at small sizes). */
  mipmaps?: string[];
  /** Still frame under prefers-reduced-motion. Default true. */
  respectReducedMotion?: boolean;
  /** Called before each draw; set uniforms that follow time, size or input here. */
  onFrame?: (frame: ShaderFrame) => void;
  onStatus?: (status: ShaderStatus) => void;
  contextAttributes?: WebGLContextAttributes;
}

// Adapted from paper-design/shaders (Apache-2.0, © Paper Shaders) packages/shaders/src/shader-mount.ts @0b37965.
// Modified by some-uiux.

export const DEFAULT_MAX_PIXEL_COUNT = 2_500_000;

/** True where a WebGL2 context can be created (checked once). */
let support: boolean | null = null;
export function webgl2Supported(): boolean {
  if (support !== null) return support;
  if (typeof document === "undefined") return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    support = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    support = false;
  }
  return support;
}

const REDUCE = "(prefers-reduced-motion: reduce)";

let pixel: CanvasRenderingContext2D | null | undefined;

/** A CSS colour resolved in `el`'s context to RGBA 0..1 (any colour space comes back as sRGB). */
export function resolveShaderColor(el: HTMLElement, value: string): [number, number, number, number] {
  const probe = document.createElement("span");
  probe.style.display = "none";
  probe.style.color = cssColor(value);
  el.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  if (pixel === undefined) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1;
    pixel = cv.getContext("2d", { willReadFrequently: true });
  }
  if (!pixel) return [0.5, 0.5, 0.5, 1];
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = "rgb(0 0 0 / 0)";
  pixel.fillStyle = computed || "rgb(128 128 128)";
  pixel.fillRect(0, 0, 1, 1);
  const d = pixel.getImageData(0, 0, 1, 1).data;
  const a = (d[3] ?? 0) / 255;
  // getImageData un-premultiplies; a fully transparent pixel reads back as black.
  return [(d[0] ?? 0) / 255, (d[1] ?? 0) / 255, (d[2] ?? 0) / 255, a];
}

const isTexture = (v: unknown): v is ShaderTexture =>
  typeof v === "object" &&
  v !== null &&
  !Array.isArray(v) &&
  ((typeof HTMLImageElement !== "undefined" && v instanceof HTMLImageElement) ||
    (typeof HTMLCanvasElement !== "undefined" && v instanceof HTMLCanvasElement) ||
    (typeof ImageBitmap !== "undefined" && v instanceof ImageBitmap) ||
    (typeof OffscreenCanvas !== "undefined" && v instanceof OffscreenCanvas) ||
    (typeof ImageData !== "undefined" && v instanceof ImageData) ||
    ("data" in v && "width" in v && "height" in v));

/** Raw pixels (not ImageData, which texImage2D takes directly). */
const isPixels = (v: ShaderTexture): v is ShaderPixels => "data" in v && !(typeof ImageData !== "undefined" && v instanceof ImageData);

const sameValue = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.every((x, i) => sameValue(x, b[i]));
  return false;
};

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    console.error(`ShaderCanvas: ${type === gl.VERTEX_SHADER ? "vertex" : "fragment"} shader did not compile.\n${gl.getShaderInfoLog(shader) ?? ""}`);
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * A uniform declared in both stages must have the same precision, or the program fails to link on some drivers
 * (ANGLE on Metal, for one). The vertex shader declares its uniforms without a qualifier; give each one the
 * precision the fragment shader uses for it (its explicit qualifier, else the fragment's default float precision).
 */
function matchSharedPrecision(vertex: string, fragment: string): string {
  const fallback = /precision\s+(lowp|mediump|highp)\s+float\s*;/.exec(fragment)?.[1] ?? "mediump";
  return vertex.replace(/uniform\s+(float|vec2)\s+(u_\w+)\s*;/g, (line, type: string, name: string) => {
    const decl = new RegExp(`uniform\\s+(?:(lowp|mediump|highp)\\s+)?${type}\\s+${name}\\b`).exec(fragment);
    return decl ? `uniform ${decl[1] ?? fallback} ${type} ${name};` : line;
  });
}

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram | null {
  // Some mobile GPUs give mediump only 10 or 16 bits, which breaks time and noise maths: ask for highp there.
  const format = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.MEDIUM_FLOAT);
  if (format && format.precision < 23) {
    vertex = vertex.replace(/precision\s+(lowp|mediump)\s+float;/g, "precision highp float;");
    fragment = fragment.replace(/precision\s+(lowp|mediump)\s+float/g, "precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g, "$1 highp $3");
  }
  vertex = matchSharedPrecision(vertex, fragment);
  const vs = compile(gl, gl.VERTEX_SHADER, vertex);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.detachShader(program, vs);
  gl.detachShader(program, fs);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error(`ShaderCanvas: the program did not link.\n${gl.getProgramInfoLog(program) ?? ""}`);
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

export class ShaderMount {
  readonly host: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext | null = null;
  status: ShaderStatus = "idle";

  private o: Required<Omit<ShaderMountOptions, "onFrame" | "onStatus" | "contextAttributes" | "uniforms">> & Pick<ShaderMountOptions, "onFrame" | "onStatus">;
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private locations = new Map<string, WebGLUniformLocation | null>();
  /** Every uniform as given (colours as strings), so a restored context or a theme change can re-apply them. */
  private provided: ShaderUniforms = {};
  /** What was last sent to the GPU, to skip unchanged values. */
  private sent = new Map<string, unknown>();
  private textures = new Map<string, WebGLTexture>();
  private units = new Map<string, number>();
  private colors = new Map<string, [number, number, number, number]>();
  private raf: number | null = null;
  private last = 0;
  private frame: number;
  private resized = true;
  private drawn = false;
  private disposed = false;
  private cssW = 0;
  private cssH = 0;
  private devW = 0;
  private renderScale = 1;
  private inView = true;
  private reduced = false;
  private running = false;
  private ro: ResizeObserver | null = null;
  private io: IntersectionObserver | null = null;
  private mq: MediaQueryList | null = null;
  private themeMo: MutationObserver | null = null;
  private schemeMq: MediaQueryList | null = null;
  /** The plain copy that stands in for the canvas while the page is printed. */
  private paper: ReturnType<typeof paperCopy> | null = null;
  private offPaper: (() => void) | null = null;
  private screen: [number, number, number] | null = null;

  constructor(host: HTMLElement, options: ShaderMountOptions) {
    this.host = host;
    this.o = {
      fragment: options.fragment,
      speed: options.speed ?? 1,
      frame: options.frame ?? 0,
      paused: options.paused ?? false,
      maxDpr: options.maxDpr ?? 2,
      minPixelRatio: options.minPixelRatio ?? 1,
      maxPixelCount: options.maxPixelCount ?? DEFAULT_MAX_PIXEL_COUNT,
      mipmaps: options.mipmaps ?? [],
      respectReducedMotion: options.respectReducedMotion ?? true,
      onFrame: options.onFrame,
      onStatus: options.onStatus,
    };
    this.frame = this.o.frame;
    this.provided = { ...sizingUniforms(), u_imageAspectRatio: 1, ...options.uniforms };

    const canvas = host.ownerDocument.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block", borderRadius: "inherit" });
    this.canvas = canvas;

    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false, premultipliedAlpha: true, ...options.contextAttributes });
    if (!gl) {
      this.setStatus("unsupported");
      return;
    }
    this.gl = gl;
    host.appendChild(canvas);
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);

    if (!this.initGl()) return;

    const view = host.ownerDocument.defaultView ?? window;
    this.ro = new view.ResizeObserver(([entry]) => {
      if (!entry || this.paper) return;
      const box = entry.borderBoxSize?.[0];
      this.cssW = box ? box.inlineSize : entry.contentRect.width;
      this.cssH = box ? box.blockSize : entry.contentRect.height;
      this.devW = entry.devicePixelContentBoxSize?.[0]?.inlineSize ?? 0;
      this.resize();
    });
    try {
      this.ro.observe(canvas, { box: "device-pixel-content-box" });
    } catch {
      this.ro.observe(canvas);
    }
    if (view.IntersectionObserver) {
      this.io = new view.IntersectionObserver(([e]) => {
        this.inView = e?.isIntersecting ?? true;
        this.update();
      });
      this.io.observe(host);
    }
    if (this.o.respectReducedMotion && typeof view.matchMedia === "function") {
      this.mq = view.matchMedia(REDUCE);
      this.reduced = this.mq.matches;
      this.mq.addEventListener("change", this.onReduced);
    }
    host.ownerDocument.addEventListener("visibilitychange", this.update);
    this.offPaper = onPaper(this.onPaper);
    this.watchTheme();
  }

  /* ── Public API ── */

  /** Updates some uniforms (only the ones that changed reach the GPU). Canvas, bitmap and pixel sources are re-uploaded every call. */
  setUniforms = (uniforms: ShaderUniforms): void => {
    Object.assign(this.provided, uniforms);
    if (Object.values(uniforms).some((v) => typeof v === "string" || (Array.isArray(v) && typeof v[0] === "string"))) this.watchTheme();
    this.apply(uniforms, true);
    this.renderIfStill();
  };

  setSpeed = (speed: number): void => {
    this.o.speed = Number.isFinite(speed) ? speed : 0;
    this.update();
  };

  setPaused = (paused: boolean): void => {
    this.o.paused = paused;
    this.update();
  };

  /** Seeks to a time in ms. */
  setFrame = (frame: number): void => {
    this.frame = frame;
    this.last = performance.now();
    this.renderIfStill();
  };

  getFrame = (): number => this.frame;

  /** Changes the pixel budget; the canvas is resized right away. */
  setSizing = (s: Partial<Pick<ShaderMountOptions, "maxDpr" | "minPixelRatio" | "maxPixelCount">>): void => {
    if (s.maxDpr !== undefined) this.o.maxDpr = s.maxDpr;
    if (s.minPixelRatio !== undefined) this.o.minPixelRatio = s.minPixelRatio;
    if (s.maxPixelCount !== undefined) this.o.maxPixelCount = s.maxPixelCount;
    this.resize();
  };

  setHooks = (hooks: Pick<ShaderMountOptions, "onFrame" | "onStatus">): void => {
    this.o.onFrame = hooks.onFrame;
    this.o.onStatus = hooks.onStatus;
  };

  /** Re-reads every colour uniform, e.g. after theme variables changed somewhere the mount does not watch. */
  refreshColors = (): void => {
    this.colors.clear();
    const strings = Object.fromEntries(Object.entries(this.provided).filter(([, v]) => typeof v === "string" || (Array.isArray(v) && typeof v[0] === "string")));
    this.apply(strings, false);
    this.renderIfStill();
  };

  /** Draws one frame now unless the loop will draw one anyway. */
  render = (): void => this.renderIfStill();

  /** True while the requestAnimationFrame loop runs. */
  get isRunning(): boolean {
    return this.running;
  }

  dispose = (): void => {
    this.disposed = true;
    this.offPaper?.();
    this.paper?.remove();
    this.paper = null;
    this.stopLoop();
    this.ro?.disconnect();
    this.io?.disconnect();
    this.mq?.removeEventListener("change", this.onReduced);
    this.themeMo?.disconnect();
    this.schemeMq?.removeEventListener("change", this.refreshColors);
    this.host.ownerDocument.removeEventListener("visibilitychange", this.update);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      this.textures.forEach((t) => gl.deleteTexture(t));
      if (this.program) gl.deleteProgram(this.program);
      if (this.buffer) gl.deleteBuffer(this.buffer);
      // Free the drawing buffer now rather than whenever the canvas is collected (browsers cap live contexts).
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    this.textures.clear();
    this.program = null;
    this.canvas.remove();
  };

  /* ── GL setup ── */

  private initGl(): boolean {
    const gl = this.gl;
    if (!gl) return false;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const program = link(gl, SHADER_VERTEX, this.o.fragment);
    if (!program) {
      if (!gl.isContextLost()) this.setStatus("error");
      return false;
    }
    this.program = program;
    gl.useProgram(program);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.locations.clear();
    this.sent.clear();
    this.textures.clear();
    this.units.clear();
    this.resized = true;
    this.apply(this.provided, false);
    return true;
  }

  private location(name: string): WebGLUniformLocation | null {
    if (!this.locations.has(name)) this.locations.set(name, this.program && this.gl ? this.gl.getUniformLocation(this.program, name) : null);
    return this.locations.get(name) ?? null;
  }

  private color(value: string): [number, number, number, number] {
    let c = this.colors.get(value);
    if (!c) {
      c = resolveShaderColor(this.host, value);
      this.colors.set(value, c);
    }
    return c;
  }

  /** Sends uniforms to the GPU. `force` re-uploads texture sources that can change in place (canvases, pixels). */
  private apply(uniforms: ShaderUniforms, force: boolean): void {
    const gl = this.gl;
    if (!gl || !this.program || gl.isContextLost()) return;
    for (const [name, raw] of Object.entries(uniforms)) {
      if (raw === undefined || raw === null) continue;
      if (isTexture(raw)) {
        this.texture(name, raw, force);
        continue;
      }
      let value: number | boolean | number[] | number[][];
      if (typeof raw === "string") value = this.color(raw);
      else if (Array.isArray(raw) && typeof raw[0] === "string") value = (raw as string[]).map((s) => this.color(s));
      else value = raw as number | boolean | number[] | number[][];
      if (sameValue(this.sent.get(name), value)) continue;
      const loc = this.location(name);
      if (!loc) continue;
      this.sent.set(name, value);
      if (typeof value === "number") gl.uniform1f(loc, value);
      else if (typeof value === "boolean") gl.uniform1i(loc, value ? 1 : 0);
      else {
        const nested = Array.isArray(value[0]);
        const flat = nested ? (value as number[][]).flat() : (value as number[]);
        const n = nested ? ((value as number[][])[0]?.length ?? 0) : flat.length;
        if (n === 1) gl.uniform1fv(loc, flat);
        else if (n === 2) gl.uniform2fv(loc, flat);
        else if (n === 3) gl.uniform3fv(loc, flat);
        else if (n === 4) gl.uniform4fv(loc, flat);
        else if (n === 9) gl.uniformMatrix3fv(loc, false, flat);
        else if (n === 16) gl.uniformMatrix4fv(loc, false, flat);
      }
    }
  }

  private texture(name: string, src: ShaderTexture, force: boolean): void {
    const gl = this.gl;
    if (!gl) return;
    const isImage = src instanceof HTMLImageElement;
    if (isImage && (!src.complete || src.naturalWidth === 0)) {
      src.addEventListener(
        "load",
        () => {
          if (this.provided[name] !== src) return;
          this.texture(name, src, true);
          this.renderIfStill();
        },
        { once: true },
      );
      return;
    }
    const key = isImage ? `${src.src.slice(0, 200)}|${src.naturalWidth}x${src.naturalHeight}` : src;
    if (!force && this.sent.get(name) === key) return;
    const loc = this.location(name);
    if (!loc) return;
    this.sent.set(name, key);
    if (!this.units.has(name)) this.units.set(name, this.units.size);
    const unit = this.units.get(name) ?? 0;
    gl.activeTexture(gl.TEXTURE0 + unit);
    let tex = this.textures.get(name);
    if (!tex) {
      tex = gl.createTexture() ?? undefined;
      if (!tex) return;
      this.textures.set(name, tex);
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (isPixels(src)) {
      const bytes = src.data instanceof Uint8Array ? src.data : new Uint8Array(src.data.buffer, src.data.byteOffset, src.data.byteLength);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, src.width, src.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }
    const w = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
    const h = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
    if (this.o.mipmaps.includes(name)) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    gl.uniform1i(loc, unit);
    const ratio = this.location(`${name}AspectRatio`);
    if (ratio && h > 0) gl.uniform1f(ratio, w / h);
  }

  /* ── Sizing ── */

  private resize(): void {
    const gl = this.gl;
    if (!gl || this.cssW <= 0 || this.cssH <= 0) return;
    const view = this.host.ownerDocument.defaultView ?? window;
    // Device pixels per CSS px as the browser reports them for the box (exact under zoom), or the window's DPR.
    const dpr = this.devW ? this.devW / this.cssW : view.devicePixelRatio || 1;
    const ratio = Math.min(Math.max(dpr, this.o.minPixelRatio), Math.max(0.25, this.o.maxDpr));
    let tw = this.cssW * ratio;
    let th = this.cssH * ratio;
    const budget = Math.min(1, Math.sqrt(Math.max(1, this.o.maxPixelCount) / (tw * th)));
    tw = Math.max(1, Math.round(tw * budget));
    th = Math.max(1, Math.round(th * budget));
    const scale = tw / this.cssW;
    if (this.canvas.width !== tw || this.canvas.height !== th || this.renderScale !== scale) {
      this.canvas.width = tw;
      this.canvas.height = th;
      this.renderScale = scale;
      this.resized = true;
      gl.viewport(0, 0, tw, th);
      // Draw now so the stretched old frame never shows.
      this.draw(performance.now());
    }
  }

  /* ── Loop ── */

  private wantsToRun(): boolean {
    return (
      this.status !== "error" &&
      this.status !== "lost" &&
      !!this.program &&
      this.o.speed !== 0 &&
      !this.o.paused &&
      this.inView &&
      !this.reduced &&
      this.host.ownerDocument.visibilityState !== "hidden"
    );
  }

  private update = (): void => {
    const run = this.wantsToRun();
    if (run && this.raf === null) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    } else if (!run) {
      this.stopLoop();
    }
    this.setRunning(run);
  };

  private stopLoop(): void {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  private setRunning(run: boolean): void {
    if (this.running === run) return;
    this.running = run;
    this.host.dataset.running = String(run);
  }

  private tick = (now: number): void => {
    this.raf = null;
    if (!this.wantsToRun()) {
      this.setRunning(false);
      return;
    }
    this.draw(now);
    this.raf = requestAnimationFrame(this.tick);
  };

  private renderIfStill(): void {
    if (this.raf === null || this.paper) this.draw(performance.now());
  }

  private draw(now: number): void {
    const gl = this.gl;
    if (this.disposed || !gl || !this.program || gl.isContextLost() || this.cssW <= 0) return;
    const dt = this.raf === null && !this.running ? 0 : Math.max(0, now - this.last);
    this.last = now;
    if (this.running) this.frame += dt * this.o.speed;
    if (this.o.onFrame) {
      this.o.onFrame({
        time: this.frame / 1000,
        frame: this.frame,
        dt,
        width: this.canvas.width,
        height: this.canvas.height,
        pixelRatio: this.renderScale,
        setUniforms: (u) => {
          Object.assign(this.provided, u);
          this.apply(u, true);
        },
      });
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const time = this.location("u_time");
    if (time) gl.uniform1f(time, this.frame / 1000);
    if (this.resized) {
      const res = this.location("u_resolution");
      const pr = this.location("u_pixelRatio");
      if (res) gl.uniform2f(res, this.canvas.width, this.canvas.height);
      if (pr) gl.uniform1f(pr, this.renderScale);
      this.resized = false;
    }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    this.paper?.draw();
    if (!this.drawn) {
      this.drawn = true;
      this.setStatus("ready");
      this.update();
    }
  }

  private setStatus(status: ShaderStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.host.dataset.status = status;
    this.o.onStatus?.(status);
  }

  /* ── Events ── */

  private onReduced = (): void => {
    this.reduced = !!this.mq?.matches;
    this.update();
  };

  /** To paper and back: the box has another size there, and no frame follows before the page is printed. */
  private onPaper = (paper: boolean): void => {
    this.paper?.remove();
    this.paper = null;
    if (this.screen) {
      [this.cssW, this.cssH, this.devW] = this.screen;
      this.screen = null;
      this.resize();
      this.draw(performance.now());
      return;
    }
    const { offsetWidth: w, offsetHeight: h } = this.canvas;
    if (!paper || !this.drawn || !w || !h) return;
    this.screen = [this.cssW, this.cssH, this.devW];
    this.devW *= w / this.cssW;
    this.cssW = w;
    this.cssH = h;
    this.resize();
    this.draw(performance.now());
    this.paper = paperCopy(this.canvas);
  };

  private onLost = (e: Event): void => {
    // preventDefault tells the browser we will rebuild, so it may restore the context.
    e.preventDefault();
    this.stopLoop();
    this.setRunning(false);
    this.program = null;
    this.drawn = false;
    this.setStatus("lost");
  };

  private onRestored = (): void => {
    if (this.disposed) return;
    this.status = "idle";
    if (!this.initGl()) return;
    const gl = this.gl;
    if (gl) gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.draw(performance.now());
  };

  private watchTheme(): void {
    if (this.themeMo || typeof MutationObserver === "undefined") return;
    const hasColor = Object.values(this.provided).some((v) => typeof v === "string" || (Array.isArray(v) && typeof v[0] === "string"));
    if (!hasColor) return;
    const doc = this.host.ownerDocument;
    this.themeMo = new MutationObserver(this.refreshColors);
    this.themeMo.observe(doc.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    this.schemeMq = (doc.defaultView ?? window).matchMedia?.("(prefers-color-scheme: dark)") ?? null;
    this.schemeMq?.addEventListener("change", this.refreshColors);
  }
}

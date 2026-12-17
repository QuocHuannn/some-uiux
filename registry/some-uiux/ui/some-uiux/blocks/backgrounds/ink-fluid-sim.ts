/** @registry part-of="ink-fluid" */
/**
 * A small stable-fluids solver on WebGL2 for Ink Fluid. Velocity, pressure, divergence and curl live on a coarse grid;
 * the ink lives on a finer one with two channels: the share that still carries the tint (r) and the share that has
 * gone neutral (g). Each step: vorticity confinement, a pressure solve (Jacobi), projection, then semi-Lagrangian
 * advection of velocity and ink, with the tinted share handing itself over to the neutral one as it ages. No React, no
 * DOM besides the canvas.
 */

export interface InkColors {
  /** Neutral ink, linear-ish 0..1 RGB. */
  ink: [number, number, number];
  /** Fresh ink tint, 0..1 RGB. */
  tint: [number, number, number];
}

export interface InkSim {
  /** Size the canvas backing store and the simulation grids. `grid` is cells on the short side. */
  resize(width: number, height: number, grid: number): void;
  /** Push the fluid at (x, y) in 0..1 (y down) with a velocity in px per second of the element, and drop ink. */
  splat(x: number, y: number, vx: number, vy: number, ink: number, tint: number): void;
  /** Advance by dt seconds. */
  step(dt: number): void;
  /** Draw the ink. `strength` scales how dark it gets, `cap` is the highest opacity. */
  render(colors: InkColors, strength: number, cap: number): void;
  /** Drop all ink and motion. */
  clear(): void;
  dispose(): void;
}

const VERT = `#version 300 es
precision highp float;
in vec2 aPos;
uniform vec2 uTexel;
out vec2 vUv; out vec2 vL; out vec2 vR; out vec2 vT; out vec2 vB;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(uTexel.x, 0.0); vR = vUv + vec2(uTexel.x, 0.0);
  vT = vUv + vec2(0.0, uTexel.y); vB = vUv - vec2(0.0, uTexel.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB;
out vec4 o;
`;

const SPLAT = `${HEAD}
uniform sampler2D uTarget; uniform float uAspect; uniform vec2 uPoint; uniform vec3 uValue; uniform float uRadius;
void main() {
  vec2 p = vUv - uPoint; p.x *= uAspect;
  vec3 add = exp(-dot(p, p) / uRadius) * uValue;
  o = vec4(texture(uTarget, vUv).xyz + add, 1.0);
}`;

const ADVECT = `${HEAD}
uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 uVelTexel; uniform float uDt; uniform float uFade; uniform float uHandoff;
void main() {
  vec2 back = vUv - uDt * texture(uVelocity, vUv).xy * uVelTexel;
  vec4 v = texture(uSource, back) / (1.0 + uFade * uDt);
  float moved = v.x * min(1.0, uHandoff * uDt);
  o = vec4(v.x - moved, v.y + moved, v.z, 1.0);
}`;

const CURL = `${HEAD}
uniform sampler2D uVelocity;
void main() {
  float l = texture(uVelocity, vL).y; float r = texture(uVelocity, vR).y;
  float t = texture(uVelocity, vT).x; float b = texture(uVelocity, vB).x;
  o = vec4(0.5 * (r - l - t + b), 0.0, 0.0, 1.0);
}`;

const VORTICITY = `${HEAD}
uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float uCurlAmount; uniform float uDt;
void main() {
  float l = texture(uCurl, vL).x; float r = texture(uCurl, vR).x;
  float t = texture(uCurl, vT).x; float b = texture(uCurl, vB).x; float c = texture(uCurl, vUv).x;
  vec2 f = 0.5 * vec2(abs(t) - abs(b), abs(r) - abs(l));
  f /= length(f) + 0.0001;
  f *= uCurlAmount * c; f.y *= -1.0;
  vec2 v = texture(uVelocity, vUv).xy + f * uDt;
  o = vec4(clamp(v, -900.0, 900.0), 0.0, 1.0);
}`;

const DIVERGENCE = `${HEAD}
uniform sampler2D uVelocity;
void main() {
  vec2 c = texture(uVelocity, vUv).xy;
  float l = texture(uVelocity, vL).x; float r = texture(uVelocity, vR).x;
  float t = texture(uVelocity, vT).y; float b = texture(uVelocity, vB).y;
  if (vL.x < 0.0) l = -c.x; if (vR.x > 1.0) r = -c.x;
  if (vT.y > 1.0) t = -c.y; if (vB.y < 0.0) b = -c.y;
  o = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`;

const SCALE = `${HEAD}
uniform sampler2D uTarget; uniform float uScale;
void main() { o = vec4(texture(uTarget, vUv).xyz * uScale, 1.0); }`;

const PRESSURE = `${HEAD}
uniform sampler2D uPressure; uniform sampler2D uDivergence;
void main() {
  float l = texture(uPressure, vL).x; float r = texture(uPressure, vR).x;
  float t = texture(uPressure, vT).x; float b = texture(uPressure, vB).x;
  o = vec4((l + r + t + b - texture(uDivergence, vUv).x) * 0.25, 0.0, 0.0, 1.0);
}`;

const GRADIENT = `${HEAD}
uniform sampler2D uPressure; uniform sampler2D uVelocity;
void main() {
  float l = texture(uPressure, vL).x; float r = texture(uPressure, vR).x;
  float t = texture(uPressure, vT).x; float b = texture(uPressure, vB).x;
  vec2 v = texture(uVelocity, vUv).xy - vec2(r - l, t - b);
  o = vec4(v, 0.0, 1.0);
}`;

// Ink to colour: the tinted share picks the tint, the rest the neutral ink. A soft light from the ink's own slope
// (upper left) brightens one side of each wisp and deepens the other, so the smoke reads as silk rather than a blur.
const DISPLAY = `${HEAD}
uniform sampler2D uInk; uniform vec3 uInkColor; uniform vec3 uTintColor; uniform float uStrength; uniform float uCap;
void main() {
  vec4 d = texture(uInk, vUv);
  float amount = max(0.0, d.x) + max(0.0, d.y);
  float share = amount > 0.0001 ? clamp(d.x / amount, 0.0, 1.0) : 0.0;
  float dl = texture(uInk, vL).x + texture(uInk, vL).y; float dr = texture(uInk, vR).x + texture(uInk, vR).y;
  float dt = texture(uInk, vT).x + texture(uInk, vT).y; float db = texture(uInk, vB).x + texture(uInk, vB).y;
  vec3 n = normalize(vec3(dl - dr, db - dt, 0.35));
  float light = clamp(dot(n, normalize(vec3(-0.5, 0.6, 0.62))), 0.0, 1.0);
  vec3 col = mix(uInkColor, uTintColor, smoothstep(0.0, 1.0, share));
  float a = (1.0 - exp(-amount * uStrength)) * uCap * (0.78 + 0.32 * light);
  o = vec4(col * a, a);
}`;

interface Target {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
  w: number;
  h: number;
}
interface Double {
  read: Target;
  write: Target;
  swap(): void;
}

/** null when WebGL2 or a renderable half-float format is missing: the caller shows the plain background. */
export function createInkSim(canvas: HTMLCanvasElement): InkSim | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const vert = compile(gl.VERTEX_SHADER, VERT);
  type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  const program = (frag: string): Prog => {
    const p = gl.createProgram()!;
    gl.attachShader(p, vert);
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(p, 0, "aPos");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    const u: Prog["u"] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i)!.name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  };
  let progs: Record<"splat" | "advect" | "curl" | "vorticity" | "divergence" | "scale" | "pressure" | "gradient" | "display", Prog>;
  try {
    progs = {
      splat: program(SPLAT),
      advect: program(ADVECT),
      curl: program(CURL),
      vorticity: program(VORTICITY),
      divergence: program(DIVERGENCE),
      scale: program(SCALE),
      pressure: program(PRESSURE),
      gradient: program(GRADIENT),
      display: program(DISPLAY),
    };
  } catch {
    return null;
  }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);
  gl.disable(gl.BLEND);

  const target = (w: number, h: number, internal: number, format: number): Target => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fbo, w, h };
  };
  const double = (w: number, h: number, internal: number, format: number): Double => {
    const d = { read: target(w, h, internal, format), write: target(w, h, internal, format), swap: () => {} };
    d.swap = () => {
      const t = d.read;
      d.read = d.write;
      d.write = t;
    };
    return d;
  };
  const free = (t: Target) => {
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fbo);
  };

  let velocity: Double | null = null;
  let ink: Double | null = null;
  let pressure: Double | null = null;
  let divergence: Target | null = null;
  let curl: Target | null = null;
  let aspect = 1;

  const bindTex = (unit: number, t: Target) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    return unit;
  };
  const run = (pr: Prog, out: Target | null, texel: [number, number], set: (u: Prog["u"]) => void) => {
    gl.useProgram(pr.p);
    gl.uniform2f(pr.u.uTexel!, texel[0], texel[1]);
    set(pr.u);
    if (out) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
      gl.viewport(0, 0, out.w, out.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const dispose = () => {
    for (const d of [velocity, ink, pressure]) {
      if (!d) continue;
      free(d.read);
      free(d.write);
    }
    for (const t of [divergence, curl]) if (t) free(t);
    velocity = ink = pressure = null;
    divergence = curl = null;
  };

  return {
    resize(width, height, grid) {
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      aspect = canvas.width / canvas.height;
      const short = Math.max(16, Math.round(grid));
      const sw = aspect >= 1 ? Math.round(short * aspect) : short;
      const sh = aspect >= 1 ? short : Math.round(short / aspect);
      const dyeShort = short * 3;
      const dw = aspect >= 1 ? Math.round(dyeShort * aspect) : dyeShort;
      const dh = aspect >= 1 ? dyeShort : Math.round(dyeShort / aspect);
      dispose();
      velocity = double(sw, sh, gl.RG16F, gl.RG);
      pressure = double(sw, sh, gl.R16F, gl.RED);
      divergence = target(sw, sh, gl.R16F, gl.RED);
      curl = target(sw, sh, gl.R16F, gl.RED);
      ink = double(dw, dh, gl.RG16F, gl.RG);
    },
    splat(x, y, vx, vy, amount, tint) {
      if (!velocity || !ink) return;
      const u = x;
      const v = 1 - y;
      // px per second of the element → grid cells per second.
      const sx = (vx / Math.max(1, canvas.clientWidth || canvas.width)) * velocity.read.w;
      const sy = (-vy / Math.max(1, canvas.clientHeight || canvas.height)) * velocity.read.h;
      const r = 0.0018;
      const vel = velocity;
      run(progs.splat, vel.write, [1 / vel.read.w, 1 / vel.read.h], (un) => {
        gl.uniform1i(un.uTarget!, bindTex(0, vel.read));
        gl.uniform1f(un.uAspect!, aspect);
        gl.uniform2f(un.uPoint!, u, v);
        gl.uniform3f(un.uValue!, sx, sy, 0);
        gl.uniform1f(un.uRadius!, r);
      });
      vel.swap();
      const dye = ink;
      run(progs.splat, dye.write, [1 / dye.read.w, 1 / dye.read.h], (un) => {
        gl.uniform1i(un.uTarget!, bindTex(0, dye.read));
        gl.uniform1f(un.uAspect!, aspect);
        gl.uniform2f(un.uPoint!, u, v);
        gl.uniform3f(un.uValue!, amount * tint, amount * (1 - tint), 0);
        gl.uniform1f(un.uRadius!, r * 0.9);
      });
      dye.swap();
    },
    step(dt) {
      if (!velocity || !ink || !pressure || !divergence || !curl) return;
      const vel = velocity;
      const pre = pressure;
      const dye = ink;
      const div = divergence;
      const cu = curl;
      const tx: [number, number] = [1 / vel.read.w, 1 / vel.read.h];
      run(progs.curl, cu, tx, (u) => gl.uniform1i(u.uVelocity!, bindTex(0, vel.read)));
      run(progs.vorticity, vel.write, tx, (u) => {
        gl.uniform1i(u.uVelocity!, bindTex(0, vel.read));
        gl.uniform1i(u.uCurl!, bindTex(1, cu));
        gl.uniform1f(u.uCurlAmount!, 22);
        gl.uniform1f(u.uDt!, dt);
      });
      vel.swap();
      run(progs.divergence, div, tx, (u) => gl.uniform1i(u.uVelocity!, bindTex(0, vel.read)));
      run(progs.scale, pre.write, tx, (u) => {
        gl.uniform1i(u.uTarget!, bindTex(0, pre.read));
        gl.uniform1f(u.uScale!, 0.75);
      });
      pre.swap();
      for (let i = 0; i < 20; i++) {
        run(progs.pressure, pre.write, tx, (u) => {
          gl.uniform1i(u.uPressure!, bindTex(0, pre.read));
          gl.uniform1i(u.uDivergence!, bindTex(1, div));
        });
        pre.swap();
      }
      run(progs.gradient, vel.write, tx, (u) => {
        gl.uniform1i(u.uPressure!, bindTex(0, pre.read));
        gl.uniform1i(u.uVelocity!, bindTex(1, vel.read));
      });
      vel.swap();
      run(progs.advect, vel.write, tx, (u) => {
        gl.uniform1i(u.uVelocity!, bindTex(0, vel.read));
        gl.uniform1i(u.uSource!, bindTex(1, vel.read));
        gl.uniform2f(u.uVelTexel!, tx[0], tx[1]);
        gl.uniform1f(u.uDt!, dt);
        gl.uniform1f(u.uFade!, 0.35);
        gl.uniform1f(u.uHandoff!, 0);
      });
      vel.swap();
      run(progs.advect, dye.write, [1 / dye.read.w, 1 / dye.read.h], (u) => {
        gl.uniform1i(u.uVelocity!, bindTex(0, vel.read));
        gl.uniform1i(u.uSource!, bindTex(1, dye.read));
        gl.uniform2f(u.uVelTexel!, tx[0], tx[1]);
        gl.uniform1f(u.uDt!, dt);
        gl.uniform1f(u.uFade!, 0.55);
        gl.uniform1f(u.uHandoff!, 0.6);
      });
      dye.swap();
    },
    render(colors, strength, cap) {
      if (!ink) return;
      const dye = ink;
      run(progs.display, null, [1 / dye.read.w, 1 / dye.read.h], (u) => {
        gl.uniform1i(u.uInk!, bindTex(0, dye.read));
        gl.uniform3f(u.uInkColor!, ...colors.ink);
        gl.uniform3f(u.uTintColor!, ...colors.tint);
        gl.uniform1f(u.uStrength!, strength);
        gl.uniform1f(u.uCap!, cap);
      });
    },
    clear() {
      for (const d of [velocity, ink, pressure]) {
        if (!d) continue;
        for (const t of [d.read, d.write]) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
          gl.clearColor(0, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
      }
    },
    dispose() {
      dispose();
      for (const pr of Object.values(progs)) gl.deleteProgram(pr.p);
      gl.deleteShader(vert);
      gl.deleteBuffer(quad);
    },
  };
}

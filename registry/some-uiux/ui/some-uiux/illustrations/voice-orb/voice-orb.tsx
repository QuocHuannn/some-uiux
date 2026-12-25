"use client";
/** @registry name="voice-orb" type="ui" title="Voice Orb" description="An orb for voice agents: a turning sphere of dots (or a fluid glass sphere) that breathes, listens, thinks and speaks." */

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION_GATE, useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { speechEnvelope } from "./amplitude";
import { resolveRgb, rgba, type RGB } from "./color";

export { speechEnvelope, useMicAmplitude, useSimulatedAmplitude, type MicAmplitude } from "./amplitude";

export type VoiceOrbState = "idle" | "listening" | "thinking" | "speaking";
export type VoiceOrbSize = "sm" | "md" | "lg" | number;

export interface VoiceOrbProps {
  /** Particles: a turning sphere of dots on canvas. Fluid: soft colour flowing inside a glass sphere, pure CSS. */
  variant?: "particles" | "fluid";
  state?: VoiceOrbState;
  /** Live loudness 0–1 while listening or speaking. Without it the orb makes its own speech-like motion. */
  amplitude?: number;
  /** 120, 200 or 280 px wide, or a number (works down to ~32 px). */
  size?: VoiceOrbSize;
  /** Fluid: `deep` shades the body toward night (dark pages), `bright` keeps every layer light (light pages). */
  tone?: "deep" | "bright";
  /** Fluid: the orb's colour. */
  hue?: string;
  /** Fluid: the colour flowing inside. Particles: tints the front dots. */
  accent?: string;
  /** Text under the orb; `true` shows the state. */
  caption?: ReactNode | boolean;
  /** Hold the orb at rest. */
  paused?: boolean;
  /** Accessible description (role=img); the state is appended. */
  label?: string;
  className?: string;
}

const SIZES = { sm: 120, md: 200, lg: 280 } as const;
const STATES: readonly VoiceOrbState[] = ["idle", "listening", "thinking", "speaking"];
const WORD: Record<VoiceOrbState, string> = { idle: "ready", listening: "listening", thinking: "thinking", speaking: "speaking" };
const CAPTION: Record<VoiceOrbState, string> = { idle: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };
const DEFAULT_HUE = "#6366f1";
const DEFAULT_ACCENT = "#8b5cf6";

const CSS = `
@keyframes suvo-spin { to { transform: rotate(360deg) } }
@keyframes suvo-drift { 0% { transform: translate(-7%, 5%) scale(1) } 50% { transform: translate(6%, -4%) scale(1.08) } 100% { transform: translate(-7%, 5%) scale(1) } }
@keyframes suvo-breathe { 0%, 100% { transform: scale(1) } 50% { transform: scale(1.02) } }
@keyframes suvo-glow { 0%, 100% { transform: scale(.96); opacity: .82 } 50% { transform: scale(1.04); opacity: 1 } }
@keyframes suvo-out { 0% { transform: scale(1.02); opacity: .9 } 100% { transform: scale(1.58); opacity: 0 } }
@keyframes suvo-in { 0% { transform: scale(1.58); opacity: 0 } 50% { opacity: .85 } 100% { transform: scale(1.04); opacity: 0 } }
[data-su-ill="voice-orb"] [data-amp] { transition: transform 140ms var(--su-ease-out); }
[data-su-ill="voice-orb"] [data-rest] * { animation-play-state: paused; }
${MOTION_GATE}
`;

const sizePx = (size: VoiceOrbSize) => (typeof size === "number" ? size : SIZES[size]);

// ─── Particles ────────────────────────────────────────────────────────────────

interface Dots {
  n: number;
  core: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  th: Float32Array;
  j: Float32Array;
  k: Float32Array;
}

function buildDots(n: number): Dots {
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const z = new Float32Array(n);
  const th = new Float32Array(n);
  const j = new Float32Array(n);
  const k = new Float32Array(n);
  let seed = 7;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const yy = 1 - ((i + 0.5) / n) * 2;
    const r = Math.sqrt(1 - yy * yy);
    const a = i * golden;
    x[i] = Math.cos(a) * r;
    y[i] = yy;
    z[i] = Math.sin(a) * r;
    th[i] = rnd() * Math.PI * 2;
    j[i] = rnd();
    k[i] = 0.55 + rnd() * 0.7;
  }
  return { n, core: Math.round(n * 0.14), x, y, z, th, j, k };
}

interface Live {
  state: VoiceOrbState;
  amplitude?: number;
  accent: string;
}

function ParticlesCanvas({ px, state, amplitude, accent, live, reduced }: { px: number; live: boolean; reduced: boolean } & Live) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef<Live>({ state, amplitude, accent });
  // What the running loop reads: loudness and colour reach it without a restart.
  useEffect(() => {
    props.current = { state, amplitude, accent };
  });
  const motion = useRef({ w: [1, 0, 0, 0], rot: 0, amp: 0, t: 0 });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.max(8, Math.round(px * dpr));
    canvas.width = W;
    canvas.height = W;
    const dots = buildDots(Math.max(70, Math.min(900, Math.round(px * 2.4))));
    const m = motion.current;
    const R = W * 0.352;
    const ringR = R * 1.08;
    const unit = Math.max(W * 0.0075, dpr * 1.15);
    let base: RGB = [99, 102, 241];
    let acc: RGB = [139, 92, 246];
    let baseCss = rgba(base);
    let accCss = rgba(acc);
    const colours = () => {
      base = resolveRgb(canvas, "currentColor", base);
      acc = resolveRgb(canvas, props.current.accent, acc);
      baseCss = rgba(base);
      accCss = rgba(acc);
    };

    const draw = (dt: number, snap: boolean) => {
      const { state: st, amplitude: ampProp } = props.current;
      const tgt = STATES.indexOf(st);
      const kw = snap ? 1 : 1 - Math.exp(-dt / 0.22);
      const w = m.w;
      for (let i = 0; i < 4; i++) w[i] = (w[i] ?? 0) + ((i === tgt ? 1 : 0) - (w[i] ?? 0)) * kw;
      const [wI = 0, wL = 0, wT = 0, wS = 0] = w;
      m.t += dt;
      const t = m.t;
      const raw = ampProp ?? (st === "listening" || st === "speaking" ? speechEnvelope(t) : 0);
      m.amp += (raw - m.amp) * (snap ? 1 : 1 - Math.exp(-dt / (raw > m.amp ? 0.05 : 0.18)));
      const a = m.amp;
      m.rot += dt * (0.2 + 0.08 * wL);
      const headTh = t * 2.6;
      const ringAng = t * 0.35;
      const tilt = 0.36 + wT * 0.5;
      const ct = Math.cos(tilt);
      const st2 = Math.sin(tilt);
      const cr = Math.cos(m.rot);
      const sr = Math.sin(m.rot);
      const cx = W / 2;
      const cy = W / 2;
      ctx.clearRect(0, 0, W, W);
      const breathe = 1 + 0.02 * Math.sin(t * 1.6) * (wI + 0.4);
      for (let i = 0; i < dots.n; i++) {
        const ux = dots.x[i] ?? 0;
        const uy = dots.y[i] ?? 0;
        const uz = dots.z[i] ?? 0;
        const jj = dots.j[i] ?? 0;
        let rad = breathe + wL * a * (0.1 + 0.16 * jj) + wS * (0.025 + a * 0.1) * Math.sin(uy * 7 - t * 5.5);
        const isCore = i < dots.core;
        if (isCore) rad = rad * (1 - wT) + 0.13 * wT;
        const sx = ux * rad;
        const sy = uy * rad;
        const sz = uz * rad;
        let x = sx * cr + sz * sr;
        let z = -sx * sr + sz * cr;
        let y = sy;
        let ringMul = 1;
        let alphaMul = 1;
        let hot = false;
        if (wT > 0.001 && !isCore) {
          const th = (dots.th[i] ?? 0) + ringAng;
          const rr = ringR / R * (1 + 0.03 * (dots.k[i] ?? 1));
          const tx = Math.cos(th) * rr;
          const tz = Math.sin(th) * rr;
          const ty = (jj - 0.5) * 0.035;
          x = x * (1 - wT) + tx * wT;
          y = y * (1 - wT) + ty * wT;
          z = z * (1 - wT) + tz * wT;
          let age = ((headTh - th) % (Math.PI * 2)) / (Math.PI * 2);
          if (age < 0) age += 1;
          const bright = age < 0.3 ? 1 - age / 0.3 : 0;
          ringMul = 1 + wT * (0.15 + 1.7 * bright * bright - 1 + 0.4);
          alphaMul = 1 - wT * (0.5 - 0.5 * bright);
          hot = wT > 0.5 && bright > 0.3;
        }
        const y2 = y * ct - z * st2;
        const z2 = y * st2 + z * ct;
        const zf = Math.min(1, Math.max(0, (z2 / 1.15 + 1) / 2));
        let r = unit * (0.1 + 0.9 * Math.pow(zf, 1.5)) * (dots.k[i] ?? 1) * (1 + wL * (0.25 + a * 0.7) + wS * a * 0.3) * ringMul;
        if (isCore && wT > 0.01) r *= 1 - 0.55 * wT;
        const alpha = (0.22 + 0.78 * zf) * alphaMul;
        ctx.globalAlpha = alpha > 1 ? 1 : alpha;
        ctx.fillStyle = hot || zf > 0.62 ? accCss : baseCss;
        ctx.beginPath();
        ctx.arc(cx + x * R, cy + y2 * R, r < 0.4 ? 0.4 : r, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    colours();
    if (!live) {
      draw(0, true);
      return;
    }
    let raf = 0;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (++frame % 45 === 0) colours();
      draw(dt, false);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [px, live, reduced, state]);

  return <canvas ref={ref} aria-hidden="true" className="aspect-square w-full" style={{ width: "100%" }} />;
}

// ─── Fluid ────────────────────────────────────────────────────────────────────

const EASE = "var(--su-ease-out)";
const T520 = `opacity 520ms ${EASE}`;
const INSET = "pointer-events-none absolute inset-0 rounded-full";

const LAYERS = [
  { spin: "19s", rev: false, pos: "left-[6%] top-[2%] size-[54%]", bg: "color-mix(in srgb, var(--hue) 30%, #fff)", op: 0.9, blend: "screen", drift: "7.5s" },
  { spin: "27s", rev: true, pos: "right-[-4%] bottom-[6%] size-[62%]", bg: "var(--accent)", op: 1, blend: "screen", drift: "9.5s" },
  { spin: "14s", rev: false, pos: "left-[14%] bottom-[-6%] size-[48%]", bg: "color-mix(in srgb, var(--hue) 40%, #7dd3fc)", op: 0.75, blend: "screen", drift: "6.5s" },
  { spin: "23s", rev: true, pos: "left-[30%] top-[30%] size-[44%]", bg: "color-mix(in srgb, var(--hue) 34%, #070614)", op: 0.5, blend: "normal", drift: "8.5s" },
] as const;

const RING = "radial-gradient(closest-side, transparent 72%, color-mix(in srgb, var(--hue) 70%, transparent) 86%, color-mix(in srgb, var(--accent) 40%, transparent) 93%, transparent 100%)";

function Rings({ kind, active }: { kind: "in" | "out"; active: boolean }) {
  return (
    <div data-rest={active ? undefined : ""} className="pointer-events-none absolute inset-[19%]" style={{ opacity: active ? 1 : 0, transition: T520 }}>
      {[0, -0.87, -1.74].map((d, i) => (
        <div
          key={d}
          className={INSET}
          style={{ background: RING, opacity: i === 0 ? 0.55 : 0, transform: `scale(${kind === "in" ? 1.12 : 1.22})`, animation: `suvo-${kind} 2.6s ${EASE} ${d.toFixed(2)}s infinite` }}
        />
      ))}
    </div>
  );
}

function FluidOrb({ state, amplitude, tone, live }: { state: VoiceOrbState; amplitude?: number; tone: "deep" | "bright"; live: boolean }) {
  const glowWrap = useRef<HTMLDivElement>(null);
  const glowOp = useRef<HTMLDivElement>(null);
  const bodyAmp = useRef<HTMLDivElement>(null);
  const blobAmp = useRef<HTMLDivElement>(null);
  const hiOp = useRef<HTMLDivElement>(null);
  const props = useRef({ state, amplitude });
  // What the running loop reads: loudness reaches it without a restart.
  useEffect(() => {
    props.current = { state, amplitude };
  });
  const amp = useRef(0);
  const bright = tone === "bright";

  useEffect(() => {
    const apply = (a: number, st: VoiceOrbState) => {
      const L = st === "listening";
      const S = st === "speaking";
      if (glowWrap.current) glowWrap.current.style.transform = `scale(${1 + (L ? 0.2 : S ? 0.12 : 0) * a})`;
      if (glowOp.current) glowOp.current.style.opacity = String(L ? 0.5 + 0.5 * a : S ? 0.55 + 0.45 * a : st === "thinking" ? 0.4 : 0.5);
      if (bodyAmp.current) bodyAmp.current.style.transform = `scale(${1 + (L ? 0.03 : S ? 0.035 : 0) * a})`;
      if (blobAmp.current) blobAmp.current.style.transform = `scale(${1 + (L ? -0.14 : S ? 0.05 : 0) * a})`;
      if (hiOp.current) hiOp.current.style.opacity = String((L ? 0.45 : S ? 0.6 : 0) * a);
    };
    if (!live) {
      amp.current = 0;
      apply(0, props.current.state);
      return;
    }
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { state: st, amplitude: ap } = props.current;
      const raw = ap ?? (st === "listening" || st === "speaking" ? speechEnvelope(now / 1000) : 0);
      amp.current += (raw - amp.current) * (1 - Math.exp(-dt / (raw > amp.current ? 0.05 : 0.18)));
      apply(amp.current, st);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, state]);

  const body = bright
    ? "radial-gradient(120% 120% at 50% 22%, color-mix(in srgb, var(--hue) 55%, #fff) 0%, color-mix(in srgb, var(--hue) 82%, #fff) 34%, color-mix(in srgb, var(--hue) 62%, #fff) 72%, color-mix(in srgb, var(--hue) 50%, #fff) 100%)"
    : "radial-gradient(120% 120% at 50% 22%, color-mix(in srgb, var(--hue) 70%, #fff) 0%, color-mix(in srgb, var(--hue) 80%, #0c0a24) 34%, color-mix(in srgb, var(--hue) 40%, #0a0820) 72%, color-mix(in srgb, var(--hue) 22%, #05040f) 100%)";
  const L = state === "listening";
  const T = state === "thinking";
  const S = state === "speaking";

  return (
    <div aria-hidden="true" className="relative aspect-square w-full [container-type:inline-size]">
      <div ref={glowWrap} data-amp="" className="pointer-events-none absolute -inset-[6%]">
        <div ref={glowOp} className={INSET} style={{ opacity: 0.5, transition: T520 }}>
          <div
            className={cn(INSET, "opacity-75 dark:opacity-100")}
            style={{
              background: "radial-gradient(closest-side, color-mix(in srgb, var(--hue) 46%, transparent) 30%, color-mix(in srgb, var(--accent) 22%, transparent) 58%, transparent 100%)",
              animation: `suvo-glow 5.2s var(--su-ease-inout, cubic-bezier(.65,0,.35,1)) infinite`,
            }}
          />
        </div>
      </div>
      <Rings kind="in" active={L} />
      <Rings kind="out" active={S} />
      <div className="pointer-events-none absolute inset-[19%]" style={{ animation: "suvo-breathe 5.2s var(--su-ease-inout, cubic-bezier(.65,0,.35,1)) infinite" }}>
        <div ref={bodyAmp} data-amp="" className="size-full">
          <div className="relative size-full overflow-hidden rounded-full [isolation:isolate]" style={{ background: body, boxShadow: "0 1.5cqw 6cqw -2cqw color-mix(in srgb, var(--hue) 55%, transparent)" }}>
            <div className="absolute inset-0">
              <div ref={blobAmp} data-amp="" className="absolute inset-0">
                {LAYERS.map((l, i) => (
                  <div key={i} className="absolute inset-0" style={{ animation: `${l.spin} linear 0s infinite ${l.rev ? "reverse" : "normal"} none running suvo-spin` }}>
                    <div
                      className={cn("absolute rounded-full blur-[7cqw]", l.pos)}
                      style={{
                        background: bright && i === 3 ? "color-mix(in srgb, var(--hue) 50%, #fff)" : l.bg,
                        opacity: l.op,
                        mixBlendMode: l.blend,
                        animation: `suvo-drift ${l.drift} var(--su-ease-inout, cubic-bezier(.65,0,.35,1)) infinite`,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute inset-0" style={{ opacity: T ? 1 : 0, transition: T520 }}>
              <div
                className="absolute -inset-[20%] blur-[6cqw] [mix-blend-mode:screen]"
                style={{
                  background: "conic-gradient(from 0deg, transparent 0 18%, color-mix(in srgb, var(--accent) 70%, #fff) 30%, transparent 46% 62%, color-mix(in srgb, var(--hue) 50%, #fff) 76%, transparent 90%)",
                  animation: "2.6s linear 0s infinite normal none running suvo-spin",
                  opacity: 0.7,
                }}
              />
            </div>
            <div ref={hiOp} className="absolute inset-0" style={{ background: "radial-gradient(closest-side, color-mix(in srgb, var(--hue) 30%, #fff) 0%, transparent 70%)", opacity: 0, transition: T520, mixBlendMode: "screen" }} />
            <div className="absolute inset-0 bg-[#05040f]" style={{ opacity: bright ? 0 : T ? 0.26 : L || S ? 0 : 0.08, transition: T520 }} />
            <div
              className="absolute inset-0 rounded-full shadow-[inset_0_0_2cqw_0.4cqw_color-mix(in_srgb,var(--hue)_35%,#fff),inset_0_0_7cqw_1cqw_color-mix(in_srgb,var(--accent)_45%,transparent)]"
              style={{ opacity: L ? 1 : 0, transition: T520 }}
            />
            <div
              className="absolute inset-0"
              style={{ background: `radial-gradient(90% 60% at 50% -6%, rgba(255,255,255,.3), transparent 62%), radial-gradient(110% 70% at 50% 112%, rgba(4,3,16,${bright ? 0.16 : 0.55}), transparent 60%)` }}
            />
            <div className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgb(255_255_255/.14),inset_0_2cqw_4cqw_rgb(255_255_255/.10),inset_0_-3cqw_6cqw_rgb(0_0_0/.28)]" />
          </div>
        </div>
      </div>
      <div data-rest={T ? undefined : ""} className="pointer-events-none absolute inset-[14%]" style={{ opacity: T ? 1 : 0, transition: T520 }}>
        <div className="absolute inset-0" style={{ transform: "rotate(48deg)", animation: "1.7s linear 0s infinite normal none running suvo-spin" }}>
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: "conic-gradient(from 0deg, transparent 0 66%, color-mix(in srgb, var(--accent) 60%, transparent) 90%, color-mix(in srgb, var(--hue) 30%, #fff) 100%)",
              mask: "radial-gradient(closest-side, transparent calc(100% - 3.2cqw), #000 calc(100% - 2cqw), #000 calc(100% - 1.2cqw), transparent 100%)",
              WebkitMask: "radial-gradient(closest-side, transparent calc(100% - 3.2cqw), #000 calc(100% - 2cqw), #000 calc(100% - 1.2cqw), transparent 100%)",
            }}
          />
          <div
            className="absolute left-1/2 top-[0.6cqw] size-[3.4cqw] -translate-x-1/2 rounded-full blur-[0.6cqw]"
            style={{ background: "color-mix(in srgb, var(--hue) 25%, #fff)", boxShadow: "0 0 3cqw 1cqw color-mix(in srgb, var(--accent) 60%, transparent)" }}
          />
        </div>
      </div>
    </div>
  );
}

// ─── VoiceOrb ─────────────────────────────────────────────────────────────────

export function VoiceOrb({
  variant = "particles",
  state = "idle",
  amplitude,
  size = "md",
  tone = "deep",
  hue,
  accent,
  caption,
  paused,
  label = "Voice assistant",
  className,
}: VoiceOrbProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(rootRef, paused);
  const px = sizePx(size);
  const fluid = variant === "fluid";
  const style = { width: px, "--hue": hue ?? DEFAULT_HUE, "--accent": accent ?? DEFAULT_ACCENT } as CSSProperties;
  const captionText = caption === true ? CAPTION[state] : caption;

  return (
    <div
      ref={rootRef}
      data-su-ill="voice-orb"
      data-variant={variant}
      data-live={live}
      data-state={state}
      role="img"
      aria-label={`${label}, ${WORD[state]}`}
      className={cn("relative mx-auto flex max-w-full select-none flex-col items-center gap-3", !fluid && "text-indigo-600 dark:text-white", className)}
      style={style}
    >
      <style>{CSS}</style>
      {fluid ? (
        <FluidOrb state={state} amplitude={amplitude} tone={tone} live={live} />
      ) : (
        <ParticlesCanvas px={px} state={state} amplitude={amplitude} accent={accent ?? DEFAULT_ACCENT} live={live} reduced={reduced} />
      )}
      {captionText ? (
        <span className="text-[13px] font-medium text-foreground/80" aria-live="polite">
          {captionText}
        </span>
      ) : null}
    </div>
  );
}

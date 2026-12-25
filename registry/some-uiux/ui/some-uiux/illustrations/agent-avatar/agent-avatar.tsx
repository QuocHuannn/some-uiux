"use client";
/** @registry name="agent-avatar" type="ui" title="Agent Avatar" description="A face for your agent: a soft glass head or a cloud with glowing eyes that blinks, follows the pointer and reacts to listening, thinking and speaking." */

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION_GATE, useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { speechEnvelope } from "../voice-orb/amplitude";
import { mixRgb, resolveRgb, rgba, type RGB } from "../voice-orb/color";
import { CLOUDS, DEFAULT_ACCENT, DEFAULT_HUE, EYE_SIZE, SilhouetteLayers, avatarPx, type AvatarCloud, type AvatarEyes, type AvatarShape, type AvatarSize, type AvatarTone } from "./avatar-silhouette";

export { AvatarSilhouette, type AvatarSilhouetteProps } from "./avatar-silhouette";
export { speechEnvelope, useMicAmplitude, useSimulatedAmplitude } from "../voice-orb/amplitude";

export type AgentAvatarState = "idle" | "listening" | "thinking" | "speaking" | "error" | "happy";
export type AvatarRenderer = "auto" | "webgl2" | "2d";

export interface AgentAvatarProps {
  state?: AgentAvatarState;
  /** `head` is the pebble head with a glass visor; `cloud` a soft cloud with two glowing pill eyes. */
  shape?: AvatarShape;
  /** Which cloud when `shape` is "cloud". */
  cloud?: AvatarCloud;
  /** `pill` on a cloud, `round` on the head by default. */
  eyes?: AvatarEyes;
  /** Live loudness 0–1 while listening or speaking. Without it the avatar makes its own speech-like motion. */
  amplitude?: number;
  /** 120, 200 or 300 px wide, or a number. Below 72 px it draws a simplified look with a bigger face. */
  size?: AvatarSize;
  /** Eyes, glow and shell tint. Tokens like var(--primary) work. */
  hue?: string;
  /** Rim light, ring and particles. */
  accent?: string;
  /** The eyes, and a little of the head, follow the pointer anywhere on the page. */
  followPointer?: boolean;
  /** `auto` follows the page theme. */
  tone?: AvatarTone;
  /**
   * `auto` | `webgl2` | `2d`. This port draws every frame with one faithful 2D canvas renderer: `webgl2` falls back to
   * the same 2D drawing and `onReady` always reports `"2d"`.
   */
  renderer?: AvatarRenderer;
  /** The accessible name; the state is appended ("Agent, listening"). */
  label?: string;
  /** Text under the avatar; `true` shows the state. */
  caption?: ReactNode | boolean;
  /** Hold a still pose. */
  paused?: boolean;
  /** Called once the first frame is drawn, with the renderer used. */
  onReady?: (renderer: "webgl2" | "2d") => void;
  /** Shown at the final size until the first frame, then crossfaded out. Default: the silhouette. `false` for none. */
  placeholder?: ReactNode | false;
  className?: string;
}

const STATES: readonly AgentAvatarState[] = ["idle", "listening", "thinking", "speaking", "error", "happy"];
const WORD: Record<AgentAvatarState, string> = { idle: "ready", listening: "listening", thinking: "thinking", speaking: "speaking", error: "error", happy: "happy" };
const CAPTION: Record<AgentAvatarState, string> = { idle: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking", error: "Something went wrong", happy: "Happy" };

const CSS = `
@keyframes suav-fade { from { opacity: 0 } to { opacity: 1 } }
${MOTION_GATE}
`;


interface Motion {
  w: number[];
  t: number;
  amp: number;
  lookX: number;
  lookY: number;
  tgtX: number;
  tgtY: number;
  nextLook: number;
  blink: number;
  nextBlink: number;
  nod: number;
  peakReady: boolean;
  errAt: number;
  prev: AgentAvatarState;
  px: number;
  py: number;
  pt: number;
  rect: DOMRect | null;
  rectAt: number;
}

interface Inputs {
  state: AgentAvatarState;
  shape: AvatarShape;
  cloud: AvatarCloud;
  eyes: AvatarEyes;
  amplitude?: number;
  hue: string;
  accent: string;
  follow: boolean;
  tone: AvatarTone;
}

function newMotion(): Motion {
  return { w: [1, 0, 0, 0, 0, 0], t: 0, amp: 0, lookX: 0, lookY: 0, tgtX: 0, tgtY: 0, nextLook: 0, blink: 0, nextBlink: 2.2, nod: 0, peakReady: true, errAt: -10, prev: "idle", px: 0, py: 0, pt: -10, rect: null, rectAt: -1 };
}

/** One rounded-ends pill, rotated about its own centre. */
function pill(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, rot: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const r = Math.min(w, h) / 2;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + r, -h / 2);
  ctx.lineTo(w / 2 - r, -h / 2);
  ctx.arc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0);
  ctx.lineTo(w / 2, h / 2 - r);
  ctx.arc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2);
  ctx.lineTo(-w / 2 + r, h / 2);
  ctx.arc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI);
  ctx.lineTo(-w / 2, -h / 2 + r);
  ctx.arc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5);
  ctx.closePath();
  ctx.restore();
}

function ellipsePath(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  ctx.moveTo(cx + rx, cy);
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
}

const GRAY: RGB = [150, 150, 160];
const WARM: RGB = [244, 112, 84];

function AgentCanvas({ inputs, px, live, reduced, onFrame }: { inputs: Inputs; px: number; live: boolean; reduced: boolean; onFrame: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cur = useRef(inputs);
  const motion = useRef<Motion>(newMotion());
  const frame = useRef(onFrame);
  // What a running loop reads: new props reach it without a restart.
  useEffect(() => {
    cur.current = inputs;
    frame.current = onFrame;
  });

  // Pointer tracking only while followPointer is on.
  useEffect(() => {
    if (!inputs.follow) return;
    const m = motion.current;
    const move = (e: PointerEvent) => {
      m.px = e.clientX;
      m.py = e.clientY;
      m.pt = m.t;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [inputs.follow]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.max(8, Math.round(px * dpr));
    canvas.width = W;
    canvas.height = W;
    const k = W / 100;
    const off = document.createElement("canvas");
    off.width = W;
    off.height = W;
    const offCtx = off.getContext("2d");
    const small = px < 72;
    const m = motion.current;
    let hueC: RGB = [99, 102, 241];
    let accC: RGB = [139, 92, 246];
    const colours = () => {
      hueC = resolveRgb(canvas, cur.current.hue, hueC);
      accC = resolveRgb(canvas, cur.current.accent, accC);
    };
    const isDark = () => (cur.current.tone === "auto" ? document.documentElement.classList.contains("dark") : cur.current.tone === "dark");

    const drawBody = (dark: boolean, wE: number, hueM: RGB, accM: RGB, t: number, a: number, wL: number, wT: number, wS: number, bodyShape: AvatarShape, cloudKind: AvatarCloud) => {
      if (bodyShape === "head") {
        const rx = small ? 41 : 30.1;
        const ry = small ? 39 : 27.2;
        const g = dark ? ctx.createLinearGradient(0, 50 - ry, 0, 50 + ry) : ctx.createLinearGradient(40, 22, 66, 80);
        if (dark) {
          g.addColorStop(0, rgba(mixRgb([66, 66, 136], hueM, 0.03)));
          g.addColorStop(0.155, rgba(mixRgb([63, 63, 129], hueM, 0.03)));
          g.addColorStop(0.22, rgba(mixRgb([59, 60, 121], hueM, 0.03)));
          g.addColorStop(0.5, rgba(mixRgb([52, 52, 107], hueM, 0.03)));
          g.addColorStop(0.71, rgba(mixRgb([32, 33, 70], hueM, 0.03)));
          g.addColorStop(0.8, rgba(mixRgb([27, 28, 60], hueM, 0.03)));
          g.addColorStop(1, rgba(mixRgb([27, 26, 58], hueM, 0.03)));
        } else {
          const lit = (c: RGB) => rgba(mixRgb(c, hueM, 0.04));
          g.addColorStop(0, lit([255, 254, 255]));
          g.addColorStop(0.2, lit([250, 249, 255]));
          g.addColorStop(0.3, lit([233, 232, 252]));
          g.addColorStop(0.5, lit([192, 192, 214]));
          g.addColorStop(0.65, lit([178, 178, 202]));
          g.addColorStop(1, lit([155, 155, 183]));
        }
        ctx.save();
        if (dark) {
          ctx.shadowColor = rgba(hueM, 0.18);
          ctx.shadowBlur = 3 * k;
        } else {
          ctx.shadowColor = rgba(mixRgb(hueM, [0, 0, 0], 0.3), 0.1);
          ctx.shadowBlur = 4 * k;
          ctx.shadowOffsetY = 1 * k;
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ellipsePath(ctx, 50, 50, rx, ry);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ellipsePath(ctx, 50, 50, rx, ry);
        ctx.clip();
        if (dark) {
          // inner glow, thicker toward the lit top-left and thin at the bottom-right
          const rim = ctx.createRadialGradient(51.5, 52, ry * 0.42, 50, 50, ry * 1.04);
          rim.addColorStop(0, rgba(accM, 0));
          rim.addColorStop(0.55, rgba(accM, 0));
          rim.addColorStop(0.75, rgba(mixRgb(accM, [130, 130, 255], 0.5), 0.1));
          rim.addColorStop(0.92, rgba(mixRgb(accM, [130, 130, 255], 0.5), 0.3));
          rim.addColorStop(1, rgba(mixRgb(accM, [130, 130, 255], 0.5), 0.4));
          ctx.fillStyle = rim;
          ctx.fillRect(0, 0, 100, 100);
          const side = ctx.createLinearGradient(52, 0, 82, 0);
          side.addColorStop(0, "rgba(10,8,40,0)");
          side.addColorStop(1, "rgba(10,8,40,.34)");
          ctx.fillStyle = side;
          ctx.fillRect(0, 0, 100, 100);
          const top = ctx.createLinearGradient(0, 50 - ry, 0, 50 + ry * 0.2);
          top.addColorStop(0, rgba(mixRgb(accM, [150, 150, 255], 0.5), 0.14));
          top.addColorStop(1, rgba(accM, 0));
          ctx.fillStyle = top;
          ctx.fillRect(0, 0, 100, 100);
        }
        // swirl turning in the glass while thinking
        if (wT > 0.01) {
          ctx.lineWidth = 1.6;
          ctx.lineCap = "round";
          for (let i = 0; i < 3; i++) {
            const s = t * 1.4 + (i * Math.PI * 2) / 3;
            ctx.strokeStyle = rgba(dark ? accM : hueM, 0.32 * wT);
            ctx.beginPath();
            ctx.arc(50, 50, 10 + i * 6, s, s + 1.6);
            ctx.stroke();
          }
        }
        ctx.restore();
        const edge = ctx.createLinearGradient(32, 22, 68, 78);
        if (dark) {
          const c = mixRgb(accM, [190, 180, 255], 0.4);
          edge.addColorStop(0, rgba(c, 1));
          edge.addColorStop(1, rgba(c, 0.7));
          ctx.lineWidth = 0.6;
        } else {
          const c = mixRgb(accM, [130, 130, 190], 0.5);
          edge.addColorStop(0, rgba(c, 0));
          edge.addColorStop(0.5, rgba(c, 0.04));
          edge.addColorStop(1, rgba(c, 0.3));
          ctx.lineWidth = 0.5;
        }
        ctx.strokeStyle = edge;
        ctx.beginPath();
        ellipsePath(ctx, 50, 50, rx - 0.75, ry - 0.75);
        ctx.stroke();
        return;
      }
      // cloud
      const { clip, puffs } = CLOUDS[cloudKind];
      const stroke = dark ? rgba(mixRgb(accM, [150, 150, 255], 0.4), 0.75) : rgba(mixRgb(mixRgb([200, 200, 224], hueM, 0.25), GRAY, wE * 0.3), 0.55);
      const n = puffs.length;
      const ox = new Float32Array(n);
      const oy = new Float32Array(n);
      const sc = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const ph = i * 1.1;
        sc[i] = 1 + 0.025 * Math.sin(t * 1.6 + ph) + wL * (0.03 + 0.12 * a) * (0.6 + 0.4 * Math.sin(ph + t * 3)) + wS * a * 0.08;
        ox[i] = wT * 1.6 * Math.cos(t * 1.1 + ph);
        oy[i] = wT * 1.2 * Math.sin(t * 1.3 + ph) - wS * (0.5 + 2.2 * a) * Math.max(0, Math.sin(t * 9 + ph * 0.5));
      }
      const path = () => {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const [cx, cy, rx, ry] = puffs[i] ?? [0, 0, 0, 0];
          const s = sc[i] ?? 1;
          // grow from the base so the cloud swells upward, not through the floor
          ellipsePath(ctx, cx + (ox[i] ?? 0), cy + (oy[i] ?? 0) - (s - 1) * ry * 0.4, rx * s, ry * s);
        }
      };
      const cut = (extra: number) => {
        if (!clip) return;
        ctx.beginPath();
        ctx.rect(0, 0, 100, clip + extra);
        ctx.clip();
      };
      ctx.save();
      cut(1.2);
      if (dark) {
        ctx.shadowColor = rgba(accM, 0.3);
        ctx.shadowBlur = 4 * k;
      }
      ctx.lineJoin = "round";
      ctx.lineWidth = dark ? 2 : 1.2;
      ctx.strokeStyle = stroke;
      path();
      if (dark) ctx.stroke();
      ctx.restore();
      ctx.save();
      cut(0);
      let base: CanvasGradient;
      if (dark) {
        base = ctx.createLinearGradient(0, 20, 0, 68);
        base.addColorStop(0, rgba(mixRgb(mixRgb([66, 66, 136], hueM, 0.1), GRAY, wE * 0.3)));
        base.addColorStop(0.29, rgba(mixRgb(mixRgb([54, 54, 112], hueM, 0.1), GRAY, wE * 0.3)));
        base.addColorStop(1, rgba(mixRgb(mixRgb([26, 25, 58], hueM, 0.1), GRAY, wE * 0.3)));
      } else {
        base = ctx.createLinearGradient(0, 20, 0, 68);
        base.addColorStop(0, rgba(mixRgb([253, 252, 255], GRAY, wE * 0.35)));
        base.addColorStop(0.15, rgba(mixRgb([252, 251, 255], GRAY, wE * 0.35)));
        base.addColorStop(0.3, rgba(mixRgb([230, 230, 254], GRAY, wE * 0.35)));
        base.addColorStop(0.51, rgba(mixRgb([196, 197, 219], GRAY, wE * 0.35)));
        base.addColorStop(0.8, rgba(mixRgb([194, 194, 216], GRAY, wE * 0.35)));
        base.addColorStop(1, rgba(mixRgb([170, 171, 194], GRAY, wE * 0.35)));
      }
      const lobe = (i: number, dx = 0) => {
        const [cx, cy, rx, ry] = puffs[i] ?? [0, 0, 0, 0];
        const s = sc[i] ?? 1;
        ellipsePath(ctx, cx + (ox[i] ?? 0) + dx, cy + (oy[i] ?? 0) - (s - 1) * ry * 0.4, rx * s, ry * s);
      };
      // only the puffs cloud is made of distinct lobes; soft and flat read as one smooth mound
      const bump = cloudKind === "puffs" ? 1 : 0.35;
      // big lobes first so the small ones sit in front of them and read as bumps
      const order = puffs.map((_, i) => i).sort((p, q) => {
        const a = puffs[p] ?? [0, 0, 0, 0];
        const b = puffs[q] ?? [0, 0, 0, 0];
        return b[2] * b[3] - a[2] * a[3];
      });
      const tf = ctx.getTransform();
      for (let j = 0; j < order.length; j++) {
        const i = order[j] ?? 0;
        if (j > 0) {
          // the crease this lobe casts on the lobes behind it, kept inside their outline
          ctx.save();
          ctx.beginPath();
          for (let q = 0; q < j; q++) lobe(order[q] ?? 0);
          ctx.clip();
          const far = 300;
          ctx.shadowColor = dark ? `rgba(6,4,30,${0.4 * bump})` : `rgba(70,70,130,${0.2 * bump})`;
          ctx.shadowBlur = 2.4 * k;
          ctx.shadowOffsetX = -tf.a * far;
          ctx.shadowOffsetY = -tf.b * far + 0.5 * k;
          ctx.fillStyle = "#000";
          ctx.beginPath();
          lobe(i, far);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = base;
        ctx.beginPath();
        lobe(i);
        ctx.fill();
        // a lit top-left and a shaded rim: each lobe reads as its own pillow
        const [cx, cy, rx, ry] = puffs[i] ?? [0, 0, 0, 0];
        const s = sc[i] ?? 1;
        ctx.save();
        ctx.translate(cx + (ox[i] ?? 0), cy + (oy[i] ?? 0) - (s - 1) * ry * 0.4);
        ctx.scale(rx * s, ry * s);
        const g = ctx.createRadialGradient(-0.25, -0.3, 0, -0.25, -0.3, 1.25);
        g.addColorStop(0, dark ? rgba(mixRgb(hueM, [255, 255, 255], 0.45), 0.1) : "rgba(255,255,255,.24)");
        g.addColorStop(0.5, "rgba(255,255,255,0)");
        g.addColorStop(0.6, dark ? "rgba(8,6,36,0)" : "rgba(96,96,150,0)");
        g.addColorStop(1, dark ? `rgba(8,6,36,${0.26 * (0.35 + 0.65 * bump)})` : `rgba(96,96,150,${0.11 * (0.35 + 0.65 * bump)})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      path();
      ctx.clip();
      if (!dark && offCtx) {
        // shaded rim just inside the whole outline: the pale body would otherwise melt into the page
        offCtx.setTransform(1, 0, 0, 1, 0, 0);
        offCtx.globalCompositeOperation = "source-over";
        offCtx.fillStyle = "#000";
        offCtx.fillRect(0, 0, W, W);
        offCtx.globalCompositeOperation = "destination-out";
        offCtx.setTransform(tf);
        offCtx.beginPath();
        for (let i = 0; i < n; i++) {
          const [cx, cy, rx, ry] = puffs[i] ?? [0, 0, 0, 0];
          const s = sc[i] ?? 1;
          ellipsePath(offCtx, cx + (ox[i] ?? 0), cy + (oy[i] ?? 0) - (s - 1) * ry * 0.4, rx * s, ry * s);
        }
        offCtx.fill();
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.shadowColor = "rgba(88,88,150,.36)";
        ctx.shadowBlur = 4.5 * k;
        ctx.shadowOffsetX = -2.2 * k;
        ctx.shadowOffsetY = -1.8 * k;
        ctx.drawImage(off, 0, 0);
        ctx.restore();
      }
      if (cloudKind === "puffs") {
        // glints on the lobes
        for (const [gx, gy] of [[31.5, 37.7], [40.8, 34.6], [48.9, 28.9], [20.8, 53]] as const) {
          const sg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 2.4);
          sg.addColorStop(0, dark ? "rgba(190,185,255,.4)" : "rgba(255,255,255,.7)");
          sg.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = sg;
          ctx.fillRect(gx - 3, gy - 3, 6, 6);
        }
      }
      ctx.restore();
    };

    const draw = (dt: number, snap: boolean) => {
      const inp = cur.current;
      const { state: st, shape, cloud: cloudKind } = inp;
      const eyes = inp.eyes;
      const dark = isDark();
      const tgt = STATES.indexOf(st);
      const kw = snap ? 1 : 1 - Math.exp(-dt / 0.22);
      for (let i = 0; i < 6; i++) m.w[i] = (m.w[i] ?? 0) + ((i === tgt ? 1 : 0) - (m.w[i] ?? 0)) * kw;
      const [wI = 0, wL = 0, wT = 0, wS = 0, wE = 0, wH = 0] = m.w;
      if (st !== m.prev) {
        if (st === "error") m.errAt = m.t;
        m.prev = st;
      }
      m.t += dt;
      const t = m.t;
      const animate = !snap;

      // amplitude: fast attack, slower release
      const raw = inp.amplitude ?? (st === "listening" || st === "speaking" ? speechEnvelope(t) : 0);
      m.amp += (raw - m.amp) * (snap ? 1 : 1 - Math.exp(-dt / (raw > m.amp ? 0.05 : 0.18)));
      const a = m.amp;
      if (animate) {
        if (a > 0.7 && m.peakReady && (st === "listening" || st === "speaking")) {
          m.nod = 1;
          m.peakReady = false;
        } else if (a < 0.45) m.peakReady = true;
        m.nod *= Math.exp(-dt / 0.24);

        // blink
        if (t >= m.nextBlink && m.blink === 0) m.blink = 0.0001;
        if (m.blink > 0) {
          m.blink += dt / 0.17;
          if (m.blink >= 1) {
            m.blink = 0;
            m.nextBlink = t + 2.4 + Math.random() * 3.2;
          }
        }

        // gaze: pointer while it moves, otherwise looks around
        const pointerLive = inp.follow && t - m.pt < 2.5;
        if (pointerLive) {
          if (t - m.rectAt > 0.25) {
            m.rect = canvas.getBoundingClientRect();
            m.rectAt = t;
          }
          const r = m.rect;
          if (r) {
            m.tgtX = Math.tanh((m.px - (r.left + r.width / 2)) / 280) * 0.95;
            m.tgtY = Math.tanh((m.py - (r.top + r.height / 2)) / 280) * 0.8;
          }
        } else if (t >= m.nextLook) {
          m.tgtX = (Math.random() - 0.5) * 1.3;
          m.tgtY = (Math.random() - 0.5) * 0.6;
          m.nextLook = t + 1.8 + Math.random() * 2;
        }
        if (st === "thinking") {
          m.tgtX = 0.75;
          m.tgtY = -0.8;
        } else if (st === "speaking" || st === "happy") {
          if (!pointerLive) {
            m.tgtX *= 0.4;
            m.tgtY *= 0.4;
          }
        }
        const lk = 1 - Math.exp(-dt / (pointerLive ? 0.09 : 0.18));
        m.lookX += (m.tgtX - m.lookX) * lk;
        m.lookY += (m.tgtY - m.lookY) * lk;
      } else {
        m.lookX = st === "thinking" ? 0.75 : 0;
        m.lookY = st === "thinking" ? -0.8 : 0;
        m.blink = 0;
      }

      const hueM = mixRgb(hueC, WARM, wE * 0.7);
      const accM = mixRgb(accC, WARM, wE * 0.6);
      const sinceErr = t - m.errAt;
      const shake = animate && sinceErr < 1 ? Math.sin(sinceErr * 38) * Math.exp(-sinceErr * 4.5) * 2.2 : 0;
      const breathe = animate ? Math.sin(t * 1.5) : 0;
      const side = inp.follow ? Math.sign(m.lookX || 1) : Math.sin(t * 0.5) > 0 ? 1 : -1;
      const tilt = wL * 0.075 * side + m.lookX * 0.035 + wT * -0.04;
      const bob = breathe * 0.5 + m.nod * 1.6 + wS * a * -0.5;
      const bodyScale = 1 + breathe * 0.012 + wL * a * 0.04 + wS * a * 0.025;
      const cy0 = 50;

      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, 100, 100);
      ctx.globalAlpha = 1;

      // halo
      const halo = ctx.createRadialGradient(50, 50, 8, 50, 50, 50);
      halo.addColorStop(0, rgba(dark ? accM : hueM, dark ? 0.2 + 0.1 * wL * a + 0.08 * wS * a : 0.08));
      halo.addColorStop(1, rgba(dark ? accM : hueM, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, 100, 100);

      // floor shadow (light tone, large sizes)
      if (!dark && !small) {
        const fs = 1 - (bob > 0 ? 0 : -bob * 0.04);
        const fg = ctx.createRadialGradient(50, 78.5, 0, 50, 78.5, 48);
        fg.addColorStop(0, "rgba(60,60,90,.23)");
        fg.addColorStop(0.55, "rgba(60,60,90,.11)");
        fg.addColorStop(1, "rgba(60,60,90,0)");
        ctx.save();
        ctx.translate(50, 78.5);
        ctx.scale(fs, 0.22);
        ctx.translate(-50, -78.5);
        ctx.fillStyle = fg;
        ctx.fillRect(0, 30, 100, 100);
        ctx.restore();
      }

      // listening rings converging on the head
      if (wL > 0.02 && !small) {
        ctx.lineWidth = 0.45;
        for (let i = 0; i < 3; i++) {
          const p = (((t * 0.55 + i / 3) % 1) + 1) % 1;
          const r = 47 - 18 * p;
          ctx.strokeStyle = rgba(accM, Math.sin(Math.PI * p) * wL * (0.25 + 0.6 * a));
          ctx.beginPath();
          ellipsePath(ctx, 50, 50, r, r * 0.92);
          ctx.stroke();
        }
      }

      // body + face under one pose transform
      ctx.save();
      ctx.translate(50 + shake + m.lookX * 0.9, cy0 + bob);
      ctx.rotate(tilt);
      ctx.scale(bodyScale, bodyScale);
      ctx.translate(-50, -cy0);

      drawBody(dark, wE, hueM, accM, t, a, wL, wT, wS, shape, cloudKind);

      // face
      const cloudFace = shape === "cloud";
      const vx = 50;
      const vy = cloudFace ? 51 : small ? 48.5 : 47.2;
      const vrx = small ? (cloudFace ? 20 : 27) : cloudFace ? 17.1 : 18.3;
      const vry = small ? (cloudFace ? 14 : 13) : cloudFace ? 11.4 : 10.8;
      const faceX = m.lookX * (cloudFace ? 1.6 : 1.3);
      const faceY = m.lookY * (cloudFace ? 0.9 : 0.8);
      ctx.save();
      ctx.translate(faceX * 0.6, faceY * 0.5);
      const visor = ctx.createLinearGradient(0, vy - vry, 0, vy + vry);
      visor.addColorStop(0, "#17182f");
      visor.addColorStop(1, "#0f1021");
      ctx.fillStyle = visor;
      ctx.beginPath();
      if (cloudFace) {
        ctx.ellipse(vx, vy, vrx, vry, 0, 0, Math.PI * 2);
      } else {
        const rr = vry * (small ? 0.75 : 0.8);
        ctx.moveTo(vx - vrx + rr, vy - vry);
        ctx.lineTo(vx + vrx - rr, vy - vry);
        ctx.ellipse(vx + vrx - rr, vy - vry + rr, rr, rr, 0, -Math.PI / 2, 0);
        ctx.lineTo(vx + vrx, vy + vry - rr);
        ctx.ellipse(vx + vrx - rr, vy + vry - rr, rr, rr, 0, 0, Math.PI / 2);
        ctx.lineTo(vx - vrx + rr, vy + vry);
        ctx.ellipse(vx - vrx + rr, vy + vry - rr, rr, rr, 0, Math.PI / 2, Math.PI);
        ctx.lineTo(vx - vrx, vy - vry + rr);
        ctx.ellipse(vx - vrx + rr, vy - vry + rr, rr, rr, 0, Math.PI, Math.PI * 1.5);
      }
      ctx.closePath();
      if (cloudFace && !small) {
        ctx.shadowColor = "rgba(14,15,38,.55)";
        ctx.shadowBlur = 1.8 * k;
      }
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      if (!cloudFace) {
        const rimW = small ? 0.9 : 1.2;
        ctx.lineWidth = rimW;
        ctx.strokeStyle = dark ? "rgb(36,34,76)" : "rgb(98,98,116)";
        ctx.stroke();
        ctx.lineWidth = rimW * 0.36;
        ctx.strokeStyle = dark ? "rgb(72,68,142)" : "rgb(168,168,183)";
        ctx.stroke();
        const hx = vx - vrx * 0.57;
        const hy = vy - vry * 0.7;
        const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 3.2);
        hg.addColorStop(0, dark ? "rgba(255,255,255,.4)" : "rgba(255,255,255,.28)");
        hg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = hg;
        ctx.fillRect(hx - 4, hy - 4, 8, 8);
      }

      // eyes
      const [bw, bh] = EYE_SIZE[eyes];
      const sizeBoost = small ? 1.2 : 1;
      const tall = 1 + wL * 0.22 - wT * 0.3 - wE * 0.05;
      const wide = 1 - wT * 0.1 + wS * a * 0.1;
      const squint = 1 - 0.9 * Math.sin(Math.PI * m.blink) * (animate ? 1 : 0) - m.nod * (st === "listening" ? 0.3 : 0.15);
      const eh = bh * sizeBoost * tall * Math.max(0.06, squint) * (1 + wS * a * 0.08) * (cloudFace ? 1.1 : 1);
      const ew = bw * sizeBoost * wide * (cloudFace ? 1.35 : 1);
      const gap = cloudFace ? 11.2 : 14.5;
      const eyeLook = faceX * 0.5;
      const eyeLookY = faceY * 0.7 + wT * -0.6;
      const cyEye = cloudFace ? 49.5 : small ? vy : vy - 1.86;
      const glowC = rgba(hueM, 0.85);
      const eyeFill = mixRgb(hueM, [255, 255, 255], 0.97);
      ctx.save();
      ctx.shadowColor = glowC;
      ctx.shadowBlur = (small ? 2.4 : 4) * k * (1 + wS * a);
      for (const dir of [-1, 1]) {
        const ex = vx + dir * (gap / 2) + eyeLook;
        const ey = cyEye + eyeLookY;
        const rot = dir * -wE * 0.38 - dir * wT * 0.06;
        if (wH < 0.98) {
          ctx.globalAlpha = 1 - wH;
          ctx.fillStyle = rgba(eyeFill);
          pill(ctx, ex, ey, ew, eh, rot);
          ctx.fill();
        }
        if (wH > 0.02) {
          ctx.globalAlpha = wH;
          ctx.strokeStyle = rgba(eyeFill);
          ctx.lineWidth = ew * 0.85;
          ctx.lineCap = "round";
          ctx.beginPath();
          const aw = ew * 1.05 + 1.2;
          ctx.moveTo(ex - aw, ey + 1.6);
          ctx.quadraticCurveTo(ex, ey - 3.4, ex + aw, ey + 1.6);
          ctx.stroke();
        }
      }
      ctx.restore();
      // speaking light bar
      if (wS > 0.02) {
        ctx.globalAlpha = wS * 0.9;
        ctx.fillStyle = rgba(eyeFill);
        ctx.shadowColor = glowC;
        ctx.shadowBlur = 1.4 * k;
        const bwid = 3 + a * (small ? 12 : 18);
        pill(ctx, vx + Math.sin(t * 5) * a * 3, vy + vry - 2.1, bwid, 0.9, 0);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      ctx.restore();

      // thinking: lights orbiting the head
      if (wT > 0.02 && !small) {
        for (let i = 0; i < 3; i++) {
          const ang = t * 1.7 + (i * Math.PI * 2) / 3;
          const ox = 50 + Math.cos(ang) * 40;
          const oy = 50 + Math.sin(ang) * 17;
          const back = Math.sin(ang) < 0 ? 0.55 : 1;
          const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, 3.4);
          g.addColorStop(0, rgba(mixRgb(accM, [255, 255, 255], 0.7), 0.95 * wT * back));
          g.addColorStop(1, rgba(accM, 0));
          ctx.fillStyle = g;
          ctx.fillRect(ox - 4, oy - 4, 8, 8);
        }
      }
      void wI;
    };

    colours();
    const unwatch = new MutationObserver(() => draw(0, true));
    if (!live || reduced) {
      draw(0, true);
      frame.current();
      if (cur.current.tone === "auto") unwatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      return () => unwatch.disconnect();
    }
    let raf = 0;
    let last = performance.now();
    let n = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (++n % 60 === 0) colours();
      draw(dt, false);
      if (n === 1) frame.current();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [px, live, reduced, inputs.state, inputs.shape, inputs.cloud, inputs.eyes, inputs.hue, inputs.accent, inputs.tone]);

  return <canvas ref={ref} className="relative block aspect-square w-full" style={{ width: "100%" }} />;
}

// ─── AgentAvatar ──────────────────────────────────────────────────────────────

export function AgentAvatar({
  state = "idle",
  shape = "head",
  cloud = "puffs",
  eyes,
  amplitude,
  size = "md",
  hue = DEFAULT_HUE,
  accent = DEFAULT_ACCENT,
  followPointer = false,
  tone = "auto",
  renderer = "auto",
  label = "Agent",
  caption,
  paused,
  onReady,
  placeholder,
  className,
}: AgentAvatarProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(rootRef, paused);
  const px = avatarPx(size);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [ready, setReady] = useState(false);
  const eyeKind = eyes ?? (shape === "cloud" ? "pill" : "round");
  const name = `${label}, ${WORD[state]}`;
  const captionText = caption === true ? CAPTION[state] : caption;
  void renderer; // "webgl2" and "auto" both draw with the 2D renderer in this port.

  const onFrame = () => {
    if (ready) return;
    setReady(true);
    try {
      performance.mark("agent-avatar:first-frame:2d");
    } catch {}
    onReady?.("2d");
  };

  const inputs: Inputs = { state, shape, cloud, eyes: eyeKind, amplitude, hue, accent, follow: followPointer, tone };
  const poster =
    placeholder === false ? null : placeholder !== undefined ? placeholder : <SilhouetteLayers shape={shape} cloud={cloud} eyes={eyeKind} tone={tone} uid={`su-av${uid}`} />;

  return (
    <div
      ref={rootRef}
      data-su-ill="agent-avatar"
      data-live={live}
      data-state={state}
      data-renderer="2d"
      className={cn("relative mx-auto flex max-w-full select-none flex-col items-center gap-2", className)}
      style={{ width: px, "--av-hue": hue, "--av-accent": accent } as CSSProperties}
    >
      <style>{CSS}</style>
      <div className="relative aspect-square w-full">
        {poster ? (
          <span data-slot="avatar-placeholder" aria-hidden="true" className={cn("absolute inset-0 transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", ready ? "opacity-0" : "opacity-100")} style={{ transitionDuration: reduced ? "0ms" : "200ms" }}>
            {poster}
          </span>
        ) : null}
        <div role="img" aria-label={name} className={cn("absolute inset-0 transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", ready || !poster ? "opacity-100" : "opacity-0")}>
          <AgentCanvas inputs={inputs} px={px} live={live} reduced={reduced} onFrame={onFrame} />
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {name}
      </span>
      {captionText ? <span className="text-center text-[13px] font-medium text-foreground/80">{captionText}</span> : null}
    </div>
  );
}


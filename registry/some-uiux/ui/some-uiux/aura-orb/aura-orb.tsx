"use client";
/** @registry name="aura-orb" type="ui" title="Aura Orb" description="A soft, colour-led orb for voice mode: seven conic gradients turning at different rates under a blur, a drifting sheen and a lit rim. It breathes when idle, turns faster while thinking, and swells and sharpens with a live audio level while listening or speaking. CSS gradients and one rAF loop, no motion library; pauses offscreen; a still orb with a stepped level under reduced motion." */

// Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/siri-orb/index.tsx @e56c572.

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION_GATE, useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type AuraOrbState = "idle" | "listening" | "thinking" | "speaking";
export type AuraOrbSize = "sm" | "md" | "lg" | number;

export interface AuraOrbProps {
  state?: AuraOrbState;
  /**
   * Live audio level, 0 to 1, while listening (the microphone) or speaking (the voice output). The orb swells by up to
   * 12% and its colours sharpen as the level rises. Without it, speaking pulses gently on its own.
   */
  amplitude?: number;
  /** 96, 160 or 240 px wide, or a number (works down to about 24 px). Default "md". */
  size?: AuraOrbSize;
  /** Four colours for the gradients, any CSS colours or tokens. Default a theme-aware indigo, sky, violet and teal set. */
  colors?: [string, string, string, string];
  /** The body colour under the gradients. Default a pale indigo in light mode and a deep one in dark. */
  base?: string;
  /** Seconds for one turn at rest; busier states turn faster. Default 20. */
  period?: number;
  /** Text under the orb; `true` shows the state ("Listening"). */
  caption?: ReactNode | boolean;
  /** Holds the orb still. It also holds offscreen, in hidden tabs and with prefers-reduced-motion. */
  paused?: boolean;
  /** Accessible name (role="img"); the state is appended: "Voice assistant, listening". Default "Voice assistant". */
  label?: string;
  className?: string;
}

const SIZES = { sm: 96, md: 160, lg: 240 } as const;
const WORD: Record<AuraOrbState, string> = { idle: "ready", listening: "listening", thinking: "thinking", speaking: "speaking" };
const CAPTION: Record<AuraOrbState, string> = { idle: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };
/** Per state: turn speed (× rest), how much the audio level moves it, the colour saturation and the bloom. */
const MOTION: Record<AuraOrbState, { speed: number; react: number; saturate: number; glow: number }> = {
  idle: { speed: 1, react: 0, saturate: 0.85, glow: 0.3 },
  listening: { speed: 1.4, react: 1, saturate: 1, glow: 0.55 },
  thinking: { speed: 2.2, react: 0.15, saturate: 1.15, glow: 0.45 },
  speaking: { speed: 1.2, react: 1, saturate: 1.05, glow: 0.55 },
};
/** The audio level adds at most this much size; a loud level also tightens the blur by up to 45% (the orb "focuses"). */
const AMP_SCALE = 0.12;
const AMP_FOCUS = 0.45;
/** Idle breathing: a slow, shallow scale cycle that never draws the eye. */
const BREATHE = 0.035;
const BREATHE_S = 5.5;
/** Seconds for the sheen to drift across and back, at rest. */
const DRIFT_S = 12;

/**
 * Seven conic gradients on one layer, each turning at its own multiple of one angle (×2, ×-3, ×1.5…), so the mesh
 * churns without visibly repeating. The angle wraps at 720° (where every multiple is a whole turn), so it never jumps.
 * The loop writes the angle, the sheen and two "live" variables (size, blur) that override the stepped values React
 * sets; with no loop (reduced motion, paused) the live ones are removed and the stepped ones show.
 */
const CSS = `
[data-su-ill="aura-orb"] { --su-aura-c1: oklch(0.6 0.21 277); --su-aura-c2: oklch(0.74 0.13 230); --su-aura-c3: oklch(0.56 0.23 305); --su-aura-c4: oklch(0.76 0.12 185); --su-aura-base: oklch(0.95 0.03 277); }
.dark [data-su-ill="aura-orb"] { --su-aura-c1: oklch(0.66 0.2 277); --su-aura-c2: oklch(0.72 0.13 230); --su-aura-c3: oklch(0.62 0.22 305); --su-aura-c4: oklch(0.74 0.12 185); --su-aura-base: oklch(0.26 0.07 280); }
[data-su-ill="aura-orb"] .su-aura-clip { position: absolute; inset: 0; border-radius: 50%; overflow: hidden; clip-path: circle(50% at 50% 50%); isolation: isolate; transform: scale(var(--su-aura-live-scale, var(--su-aura-step, 1))); transition: transform 160ms var(--su-ease-out, ease-out); }
[data-su-ill="aura-orb"][data-loop="true"] .su-aura-clip { transition: none; }
[data-su-ill="aura-orb"] .su-aura-orb { --su-aura-angle: 30deg; position: relative; display: grid; grid-template-areas: "stack"; width: 100%; height: 100%; overflow: hidden; border-radius: 50%; background: var(--su-aura-o-base); isolation: isolate; transition: filter 400ms var(--su-ease-out, ease-out); }
[data-su-ill="aura-orb"] .su-aura-orb::before, [data-su-ill="aura-orb"] .su-aura-orb::after, [data-su-ill="aura-orb"] .su-aura-layer { content: ""; display: block; grid-area: stack; width: 100%; height: 100%; border-radius: 50%; }
[data-su-ill="aura-orb"] .su-aura-orb::before {
  background:
    conic-gradient(from calc(var(--su-aura-angle) * 2) at 25% 70%, var(--su-aura-o3), transparent 20% 80%, var(--su-aura-o3)),
    conic-gradient(from calc(var(--su-aura-angle) * 2) at 45% 75%, var(--su-aura-o2), transparent 30% 60%, var(--su-aura-o2)),
    conic-gradient(from calc(var(--su-aura-angle) * -3) at 80% 20%, var(--su-aura-o1), transparent 40% 60%, var(--su-aura-o1)),
    conic-gradient(from calc(var(--su-aura-angle) * 1.5) at 60% 35%, var(--su-aura-o4), transparent 25% 75%, var(--su-aura-o4)),
    conic-gradient(from calc(var(--su-aura-angle) * 2) at 15% 5%, var(--su-aura-o2), transparent 10% 90%, var(--su-aura-o2)),
    conic-gradient(from calc(var(--su-aura-angle) * 1) at 20% 80%, var(--su-aura-o1), transparent 10% 90%, var(--su-aura-o1)),
    conic-gradient(from calc(var(--su-aura-angle) * -2) at 85% 10%, var(--su-aura-o3), transparent 20% 80%, var(--su-aura-o3));
  box-shadow: inset var(--su-aura-o-base) 0 0 var(--su-aura-shadow) calc(var(--su-aura-shadow) * 0.2);
  filter: blur(var(--su-aura-live-blur, var(--su-aura-blur))) contrast(var(--su-aura-contrast)) saturate(1.4);
}
[data-su-ill="aura-orb"] .su-aura-orb::after { background-image: radial-gradient(circle at center, var(--su-aura-o-base) var(--su-aura-dot), transparent var(--su-aura-dot)); background-size: calc(var(--su-aura-dot) * 2) calc(var(--su-aura-dot) * 2); opacity: 0.22; pointer-events: none; mask-image: var(--su-aura-dot-mask); }
[data-su-ill="aura-orb"] .su-aura-sheen { background: radial-gradient(circle at 30% 24%, rgb(255 255 255 / 0.32), transparent 34%), radial-gradient(circle at 72% 80%, rgb(255 255 255 / 0.07), transparent 48%); mix-blend-mode: screen; transform: translate(0, 0) scale(1.08); }
[data-su-ill="aura-orb"] .su-aura-rim { pointer-events: none; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.16), inset 0 var(--su-aura-rim) calc(var(--su-aura-rim) * 2) rgb(255 255 255 / 0.22), inset 0 calc(var(--su-aura-rim) * -1.2) calc(var(--su-aura-rim) * 2.4) rgb(0 0 0 / 0.36); }
[data-su-ill="aura-orb"] .su-aura-glow { position: absolute; inset: -24%; border-radius: 50%; pointer-events: none; background: radial-gradient(circle closest-side, var(--su-aura-o2) 0%, color-mix(in oklab, var(--su-aura-o2) 20%, transparent) 58%, transparent 100%); transition: opacity 400ms var(--su-ease-out, ease-out); }
@media (forced-colors: active) { [data-su-ill="aura-orb"] .su-aura-orb { forced-color-adjust: none; } }
${MOTION_GATE}
`;

const sizePx = (size: AuraOrbSize) => (typeof size === "number" ? Math.max(16, size) : SIZES[size]);

/** Blur, contrast, dot size, inner shadow, dot mask and rim for a diameter: small orbs get less blur and no dot pattern centre. */
function look(px: number) {
  const small = px < 50;
  return {
    blur: small ? Math.max(px * 0.008, 1) : Math.max(px * 0.015, 4),
    contrast: px < 30 ? 1.1 : small ? Math.max(px * 0.0048, 1.3) : Math.max(px * 0.008, 1.5),
    dot: small ? Math.max(px * 0.004, 0.05) : Math.max(px * 0.008, 0.1),
    shadow: small ? Math.max(px * 0.004, 0.5) : Math.max(px * 0.008, 2),
    mask: px < 30 ? "none" : `radial-gradient(black ${px < 50 ? "5%" : px < 100 ? "15%" : "25%"}, transparent 75%)`,
    rim: Math.max(px * 0.06, 1.5),
  };
}

/** Under reduced motion the level shows as a step in size, not a continuous swell. */
const levelStep = (amp: number) => (amp >= 0.55 ? 0.08 : amp >= 0.18 ? 0.04 : 0);

/**
 * A soft orb for voice mode, built from layered conic gradients under a blur, a drifting sheen and a lit rim (pure
 * CSS paint). One requestAnimationFrame loop turns the gradients, eases between state speeds, breathes when idle and
 * follows the audio level with a fast attack and a slower release, writing a few CSS variables and one transform. The
 * loop stops offscreen, in hidden tabs, when paused and with reduced motion, where the orb holds still and the level
 * shows as a size step.
 */
export function AuraOrb({ state = "idle", amplitude, size = "md", colors, base, period = 20, caption, paused, label = "Voice assistant", className }: AuraOrbProps) {
  const root = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLDivElement>(null);
  const orb = useRef<HTMLDivElement>(null);
  const sheen = useRef<HTMLSpanElement>(null);
  const { live, reduced } = useLive(root, paused);
  const px = sizePx(size);
  const l = look(px);
  const m = MOTION[state];
  // The loop reads the latest props through a ref, so a 30–60 Hz level never restarts it.
  const input = useRef({ state, amplitude, period, blur: l.blur });
  useEffect(() => {
    input.current = { state, amplitude, period, blur: l.blur };
  });

  useEffect(() => {
    const o = orb.current;
    const c = clip.current;
    const sh = sheen.current;
    if (!live || !o || !c || !sh) return;
    const start = performance.now();
    let last = start;
    let raf = 0;
    // Resume from where the angle was left, so pausing and resuming never snaps the colours.
    let angle = Number.parseFloat(o.style.getPropertyValue("--su-aura-angle")) || 30;
    let speed = 0;
    let level = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = (now - start) / 1000;
      const { state: s, amplitude: a, period: p, blur } = input.current;
      const mo = MOTION[s];
      // Ease into the state's turn speed instead of jumping (an animation-duration change would snap the angle).
      const target = (360 / Math.max(2, p)) * mo.speed;
      speed += (target - speed) * (1 - Math.exp(-dt * 3));
      angle = (angle + speed * dt) % 720;
      // Speaking with no level of its own gets a gentle phrase-like pulse.
      const raw = a ?? (s === "speaking" ? 0.2 + 0.16 * Math.sin(t * 5.3) * Math.sin(t * 1.4) : 0);
      const want = Math.min(1, Math.max(0, raw)) * mo.react;
      // Fast attack, slower release: a syllable lands at once and fades out.
      level += (want - level) * (1 - Math.exp(-dt * (want > level ? 18 : 6)));
      const breathe = s === "idle" ? (BREATHE / 2) * (1 - Math.cos((t * Math.PI * 2) / BREATHE_S)) : 0;
      const drift = Math.sin((t * Math.PI * 2) / (DRIFT_S / (1 + mo.speed) * 2));
      o.style.setProperty("--su-aura-angle", `${angle.toFixed(2)}deg`);
      o.style.setProperty("--su-aura-live-blur", `${(blur * (1 - level * AMP_FOCUS)).toFixed(2)}px`);
      c.style.setProperty("--su-aura-live-scale", (1 + breathe + level * AMP_SCALE).toFixed(4));
      sh.style.transform = `translate(${(drift * 6.5).toFixed(2)}%, ${(drift * 5).toFixed(2)}%) scale(${(1.08 + drift * 0.03).toFixed(3)})`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      // Hand size and blur back to the stepped values so a paused orb does not freeze mid-swell.
      c.style.removeProperty("--su-aura-live-scale");
      o.style.removeProperty("--su-aura-live-blur");
    };
  }, [live]);

  const [c1, c2, c3, c4] = colors ?? ["var(--su-aura-c1)", "var(--su-aura-c2)", "var(--su-aura-c3)", "var(--su-aura-c4)"];
  const step = state === "listening" || state === "speaking" ? levelStep(amplitude ?? 0) : 0;
  const captionText = caption === true ? CAPTION[state] : caption || null;

  return (
    <div className={cn("inline-grid justify-items-center gap-3", className)}>
      <div
        ref={root}
        data-su-ill="aura-orb"
        data-live={live}
        data-loop={live}
        data-state={state}
        role="img"
        aria-label={`${label}, ${WORD[state]}`}
        className="relative shrink-0"
        style={{ width: px, height: px }}
      >
        <style href="su-aura-orb" precedence="default">
          {CSS}
        </style>
        <div aria-hidden="true" className="su-aura-glow" style={{ opacity: m.glow * (reduced ? 0.8 : 1) }} />
        <div ref={clip} aria-hidden="true" className="su-aura-clip" style={{ "--su-aura-step": 1 + step } as CSSProperties}>
          <div
            ref={orb}
            className="su-aura-orb"
            style={
              {
                "--su-aura-o1": c1,
                "--su-aura-o2": c2,
                "--su-aura-o3": c3,
                "--su-aura-o4": c4,
                "--su-aura-o-base": base ?? "var(--su-aura-base)",
                "--su-aura-blur": `${(reduced ? l.blur * (1 - (step / 0.08) * AMP_FOCUS * 0.6) : l.blur).toFixed(2)}px`,
                "--su-aura-contrast": l.contrast,
                "--su-aura-dot": `${l.dot}px`,
                "--su-aura-dot-mask": l.mask,
                "--su-aura-shadow": `${l.shadow}px`,
                "--su-aura-rim": `${l.rim}px`,
                filter: `saturate(${m.saturate})`,
              } as CSSProperties
            }
          >
            <span ref={sheen} className="su-aura-layer su-aura-sheen" />
            <span className="su-aura-layer su-aura-rim" />
          </div>
        </div>
      </div>
      {captionText ? <div className="text-[13.5px] font-medium text-muted-foreground">{captionText}</div> : null}
    </div>
  );
}

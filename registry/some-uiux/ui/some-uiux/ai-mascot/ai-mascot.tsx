"use client";
/** @registry name="ai-mascot" type="ui" title="AI Mascot" description="A little character for an assistant's status: a potted sprout, an owl or a pixel slime, each with idle, listening, thinking, writing, done and error states that blend into each other." */

/**
 * AiMascot: an SVG character for an assistant's status, from 24px in a message header to 160px in an empty state.
 *
 * - sprout: a pot with a face and a two-leaf sprout. Leaves sway at rest, perk up to listen, turn like a seed rotor while
 *   thinking, nod while it writes a line on the ground, and a flower opens when it is done. On an error they droop.
 * - owl: tufts, a face disc and wings. It sways and blinks, tilts and perks its tufts to listen, turns its head with one
 *   eye narrowed while thinking, writes with a wing, flaps and hoots when done, and ruffles with a frown on an error.
 * - pixel: a slime on a 16 by 16 grid that steps on a 90ms clock; it snaps to whole multiples of 16px.
 *
 * Each mascot has its own requestAnimationFrame loop that sets SVG attributes itself, with no React render per frame. Every status change blends from the frame
 * on screen over 360ms (pixel: the eyes close for two steps first). The loop stops offscreen, in a hidden tab and while
 * paused; time only counts while it runs, so coming back picks up exactly where it stopped. Reduced motion: a still pose per status.
 */
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "../illustrations/use-in-view";
import { MASCOT_STATUS_WORD, POSE_KEYS, easeInOut, gazeFor, hash01, poseFor, type MascotCharacter, type MascotStatus, type Pose } from "./ai-mascot-poses";
import { PIXEL_GRID, PIXEL_STEP_MS, cellsPath, pixelFrame } from "./ai-mascot-pixel";

export { MASCOT_STATUSES, MASCOT_STATUS_WORD, type MascotCharacter, type MascotStatus } from "./ai-mascot-poses";

export type MascotTone = "color" | "accent" | "neutral";

export interface AiMascotProps {
  /** Which character. Default "sprout". */
  character?: MascotCharacter;
  /** What the assistant is doing. Default "idle". */
  status?: MascotStatus;
  /** Width and height in px. Default 96. Under 48 the vector characters frame tighter with bigger eyes. The pixel slime snaps to a multiple of 16 (32 at least). */
  size?: number;
  /** "color": the character's own colours from the chart tokens. "accent": the theme primary. "neutral": a muted body with a hairline. Default "color". */
  tone?: MascotTone;
  /** Any CSS colour for the body; overrides tone. */
  color?: string;
  /** Sprout and owl: the eyes follow a mouse or pen anywhere on the page while idle or listening. Default false. */
  followPointer?: boolean;
  /** Hold the current frame. */
  paused?: boolean;
  /** The assistant's name, first in the accessible name: "Assistant, thinking". Default "Assistant". */
  label?: string;
  /** Speak each new status to screen readers (politely). Only one mascot per view should do this. Default false. */
  announce?: boolean;
  /** Hide the mascot from assistive tech, for when a visible name and status line beside it already say the same. Default false. */
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** CSS variables per character and tone; every one can be overridden from className. */
function palette(character: MascotCharacter, tone: MascotTone, color?: string): Record<string, string> {
  const dark = (c: string, k = 30) => `color-mix(in oklab, ${c} ${k}%, black)`;
  const light = (c: string, k = 22) => `color-mix(in oklab, ${c} ${k}%, white)`;
  if (color)
    return { "--su-mascot-body": color, "--su-mascot-face": dark(color), "--su-mascot-soft": light(color), "--su-mascot-leaf": light(color, 70), "--su-mascot-mark": dark(color, 70), "--su-mascot-line": "transparent" };
  if (tone === "accent")
    return {
      "--su-mascot-body": "var(--primary)",
      "--su-mascot-face": "var(--primary-foreground)",
      "--su-mascot-soft": "var(--primary-foreground)",
      "--su-mascot-leaf": "color-mix(in oklab, var(--primary) 62%, var(--background))",
      "--su-mascot-mark": "color-mix(in oklab, var(--primary) 70%, var(--background))",
      "--su-mascot-line": "transparent",
    };
  if (tone === "neutral")
    return {
      "--su-mascot-body": "var(--muted)",
      "--su-mascot-face": "var(--foreground)",
      "--su-mascot-soft": "var(--background)",
      "--su-mascot-leaf": "color-mix(in oklab, var(--muted-foreground) 55%, var(--background))",
      "--su-mascot-mark": "var(--muted-foreground)",
      "--su-mascot-line": "var(--border)",
    };
  const own = { sprout: "var(--chart-5)", owl: "var(--chart-1)", pixel: "var(--chart-3)" }[character];
  return {
    "--su-mascot-body": own,
    "--su-mascot-face": dark(own),
    "--su-mascot-soft": light(own),
    "--su-mascot-leaf": "var(--chart-3)",
    "--su-mascot-mark": "var(--chart-4)",
    "--su-mascot-line": "transparent",
  };
}

const V = (name: string) => `var(--su-mascot-${name})`;
const n2 = (v: number) => (Math.round(v * 100) / 100).toString();

type Attrs = Record<string, Record<string, string>>;

/** SVG attributes for one vector frame, keyed by part. The first render and the frame loop both use it. */
function vectorAttrs(character: "sprout" | "owl", p: Pose, gx: number, gy: number, compact: boolean): Attrs {
  const body = `translate(${n2(p.shake)} ${n2(-p.lift)}) rotate(${n2(p.lean)} 50 90) translate(50 90) scale(${n2(p.sx)} ${n2(p.sy)}) translate(-50 -90)`;
  const shadowK = Math.max(0.4, 1 - Math.max(0, p.lift) / 18);
  const span = Math.max(0, p.lineB - p.lineA);
  const a: Attrs = {
    body: { transform: body },
    shadow: { rx: n2(19 * shadowK), opacity: compact ? "0" : n2(0.13 * shadowK) },
    line: { "stroke-dasharray": `${n2(span * 100)} 200`, "stroke-dashoffset": n2(-p.lineA * 100), opacity: span > 0.004 ? "1" : "0" },
  };
  const grow = compact ? 1.3 : 1;
  const open = Math.max(0.08, 1 - p.lid) * (1 - p.happy);
  if (character === "sprout") {
    const tipX = 50 + p.bend;
    const tipY = 32;
    a.stem = { d: `M50 53 Q${n2(50 + p.bend * 0.35)} 43 ${n2(tipX)} ${tipY}` };
    a.leaves = { transform: `translate(${n2(tipX)} ${tipY}) scale(${n2(p.spin)} 1)` };
    a.leafR = { transform: `rotate(${n2(-p.leafR)})` };
    a.leafL = { transform: `scale(-1 1) rotate(${n2(-p.leafL)})` };
    a.flower = { transform: `translate(0 -1.5) scale(${n2(p.bloom)})`, opacity: p.bloom > 0.01 ? "1" : "0" };
    for (const [key, cx] of [["eyeL", 42], ["eyeR", 58]] as const) {
      const x = cx + gx * 2.2;
      const y = 70 + gy * 1.8;
      const e = p.eye * grow;
      a[key] = { transform: `translate(${n2(x)} ${n2(y)}) scale(${n2(e)} ${n2(e * open)})`, opacity: n2(1 - p.happy) };
      a[`${key}Happy`] = { transform: `translate(${cx} 70) scale(${n2(grow)})`, opacity: n2(p.happy) };
    }
    a.brows = { opacity: n2(p.worry) };
    a.mouth = { d: `M45.5 78.5 Q50 ${n2(78.5 + 4.5 * p.smile)} 54.5 78.5` };
    return a;
  }
  a.tuftL = { transform: `rotate(${n2(-p.tuft)} 33 36)` };
  a.tuftR = { transform: `rotate(${n2(p.tuft)} 67 36)` };
  a.wingL = { transform: `rotate(${n2(p.wingL)} 26 52)` };
  a.wingR = { transform: `rotate(${n2(-p.wingR)} 74 52)` };
  a.head = { transform: `translate(${n2(p.turn)} 0)` };
  for (const [key, cx, squint] of [["eyeL", 39, 0], ["eyeR", 61, p.squint]] as const) {
    const x = cx + gx * 3.6;
    const y = 50 + gy * 3.2;
    const e = p.eye * p.pupil * grow;
    a[key] = { transform: `translate(${n2(x)} ${n2(y)}) scale(${n2(e)} ${n2(e * open * (1 - squint))})`, opacity: n2(1 - p.happy) };
    a[`${key}Happy`] = { transform: `translate(${cx} 50) scale(${n2(grow)})`, opacity: n2(p.happy) };
  }
  a.brows = { opacity: n2(p.worry) };
  a.hoot = { opacity: n2(p.mark) };
  return a;
}

const lerpPose = (a: Pose, b: Pose, k: number): Pose => {
  const out = { ...b };
  for (const key of POSE_KEYS) out[key] = a[key] + (b[key] - a[key]) * k;
  return out;
};

interface ArtProps {
  status: MascotStatus;
  compact: boolean;
  running: boolean;
  still: boolean;
  followPointer: boolean;
  root: RefObject<HTMLSpanElement | null>;
}

/** Sprout and owl: the SVG structure, painted by the frame loop. `still` is reduced motion. */
function VectorArt({ character, status, compact, running, still, followPointer, root }: ArtProps & { character: "sprout" | "owl" }) {
  const svg = useRef<SVGSVGElement>(null);
  // The first frame is the still pose; React never touches these attributes again.
  const [first] = useState(() => {
    const gaze = gazeFor(status, 0, true) ?? { x: 0, y: 0 };
    const pose = poseFor(character, status, 0, 0, true);
    return { pose, gaze, attrs: vectorAttrs(character, pose, gaze.x, gaze.y, compact) };
  });
  // JSX wants camelCase names for the two dash attributes.
  const at = (name: string) => Object.fromEntries(Object.entries(first.attrs[name] ?? {}).map(([k, v]) => [k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v]));

  const sim = useRef({
    clock: 0,
    dt: 1 / 60,
    since: 0,
    status,
    from: first.pose,
    shown: first.pose,
    blendAt: 0,
    gaze: { x: first.gaze.x, y: first.gaze.y, vx: 0, vy: 0 },
    blinkAt: -1,
    nextBlink: 2.2,
    blinks: 0,
    glance: { x: 0, y: 0 },
    nextGlance: 1.8,
    glances: 0,
    pointer: null as null | { x: number; y: number; at: number },
    written: {} as Record<string, string>,
    compact,
    still,
    paint: (() => {}) as (force?: boolean) => void,
  });

  useEffect(() => {
    const s = sim.current;
    const els: Record<string, Element> = {};
    svg.current?.querySelectorAll("[data-part]").forEach((el) => (els[el.getAttribute("data-part")!] = el));
    const set = (part: string, attrs: Record<string, string>) => {
      const el = els[part];
      if (!el) return;
      for (const name in attrs) {
        const key = `${part}.${name}`;
        const v = attrs[name]!;
        if (s.written[key] !== v) {
          s.written[key] = v;
          el.setAttribute(name, v);
        }
      }
    };
    s.paint = (force = false) => {
      const still = s.still || force;
      const t = s.clock;
      const target = poseFor(character, s.status, t, t - s.since, still);
      const k = still ? 1 : easeInOut(Math.min(1, (t - s.blendAt) / 0.36));
      const pose = k >= 1 ? target : lerpPose(s.from, target, k);
      s.shown = pose;
      let gx: number;
      let gy: number;
      const wanted = gazeFor(s.status, t, still);
      if (still) {
        gx = wanted?.x ?? 0;
        gy = wanted?.y ?? 0;
        s.gaze = { x: gx, y: gy, vx: 0, vy: 0 };
      } else {
        // Blinks every 2.1 to 4.9s, now and then twice; none while the eyes are happy arcs.
        if (t >= s.nextBlink) {
          s.blinkAt = t;
          const h = hash01(s.blinks++, 3);
          s.nextBlink = h < 0.2 ? t + 0.3 : t + 2.1 + 2.8 * hash01(s.blinks, 5);
        }
        const b = t - s.blinkAt;
        if (b >= 0 && b < 0.16 && s.status !== "done") pose.lid = Math.max(pose.lid, Math.sin((b / 0.16) * Math.PI));
        // Gaze: the status's own target, else the pointer, else glances around.
        let goal = wanted;
        if (!goal && s.pointer && t - s.pointer.at < 2.5) goal = s.pointer;
        if (!goal) {
          if (t >= s.nextGlance) {
            const h = hash01(s.glances++, 7);
            s.glance = h < 0.4 ? { x: 0, y: 0 } : { x: (hash01(s.glances, 9) * 2 - 1) * 0.7, y: (hash01(s.glances, 13) * 2 - 1) * 0.35 };
            s.nextGlance = t + 1.5 + 2 * hash01(s.glances, 17);
          }
          goal = s.glance;
        }
        // Critically damped: quick saccades at rest, a slower drift while thinking.
        const w = s.status === "thinking" ? 7 : s.status === "writing" ? 22 : 26;
        const dt = s.dt;
        const g = s.gaze;
        for (const [p, v, target2] of [["x", "vx", goal.x], ["y", "vy", goal.y]] as const) {
          const acc = w * w * (target2 - g[p]) - 2 * w * g[v];
          g[v] += acc * dt;
          g[p] += g[v] * dt;
        }
        gx = g.x;
        gy = g.y;
      }
      const attrs = vectorAttrs(character, pose, gx, gy, s.compact);
      for (const part in attrs) set(part, attrs[part]!);
    };
  }, [character]);

  // A status change blends from the frame on screen.
  useEffect(() => {
    const s = sim.current;
    if (s.status === status) return;
    s.from = s.shown;
    s.status = status;
    s.since = s.clock;
    s.blendAt = s.clock;
    // Paused or offscreen: show the new status at once, as a still pose.
    if (!running) s.paint(true);
  }, [status, running]);

  // Reduced motion or a size change outside the loop: paint the current state once. A pause keeps the frame.
  useEffect(() => {
    const s = sim.current;
    const sized = s.compact !== compact;
    s.compact = compact;
    s.still = still;
    if (!running && (still || sized)) s.paint(true);
  }, [still, compact, running]);

  useEffect(() => {
    if (!running) return;
    const s = sim.current;
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      // Capped step: a tab coming back does not jump the pose.
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      s.dt = dt / 1000;
      s.clock += s.dt;
      s.paint();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  // The eyes follow a mouse or pen (never touch) while idle or listening.
  useEffect(() => {
    if (!followPointer || still) return;
    const s = sim.current;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = root.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const reach = Math.max(160, r.width * 2);
      s.pointer = { x: Math.max(-1, Math.min(1, dx / reach)), y: Math.max(-1, Math.min(1, dy / reach)), at: s.clock };
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [followPointer, still, root]);

  const eyePair = (shape: "sprout" | "owl") =>
    (["eyeL", "eyeR"] as const).map((key) => (
      <g key={key}>
        <g data-part={key} {...at(key)}>
          {shape === "sprout" ? <ellipse rx={3.3} ry={4.3} fill={V("face")} /> : (
            <>
              <circle r={5} fill={V("body")} />
              <circle cx={-1.6} cy={-1.7} r={1.4} fill={V("soft")} />
            </>
          )}
        </g>
        <g data-part={`${key}Happy`} {...at(`${key}Happy`)}>
          <path d={shape === "sprout" ? "M-3.6 1.2 Q0 -3.4 3.6 1.2" : "M-5.5 1.8 Q0 -4.5 5.5 1.8"} fill="none" stroke={shape === "sprout" ? V("face") : V("body")} strokeWidth={shape === "sprout" ? 2 : 2.4} strokeLinecap="round" />
        </g>
      </g>
    ));

  const view = compact ? "14 20 72 72" : "0 0 100 100";
  return (
    <svg ref={svg} viewBox={view} width="100%" height="100%" className="block overflow-visible" aria-hidden="true">
      <ellipse data-part="shadow" cx={50} cy={93.5} ry={2.4} fill="currentColor" {...at("shadow")} />
      <path data-part="line" d="M28 96.5 H72" pathLength={100} fill="none" stroke={V("mark")} strokeWidth={compact ? 3 : 2} strokeLinecap="round" {...at("line")} />
      <g data-part="body" {...at("body")}>
        {character === "sprout" ? (
          <>
            <path data-part="stem" fill="none" stroke={V("leaf")} strokeWidth={3} strokeLinecap="round" {...at("stem")} />
            <g data-part="leaves" {...at("leaves")}>
              <path data-part="leafR" d="M0 0 C5 -7 14 -9 21 -6 C16 1 8 3.5 0 0 Z" fill={V("leaf")} {...at("leafR")} />
              <path data-part="leafL" d="M0 0 C5 -7 14 -9 21 -6 C16 1 8 3.5 0 0 Z" fill={V("leaf")} {...at("leafL")} />
              <g data-part="flower" {...at("flower")}>
                {[0, 72, 144, 216, 288].map((r) => (
                  <ellipse key={r} cx={0} cy={-5} rx={3} ry={4.4} transform={`rotate(${r})`} fill={V("soft")} stroke={V("body")} strokeWidth={0.8} />
                ))}
                <circle r={2.8} fill={V("mark")} />
              </g>
            </g>
            <path d="M29.5 58 H70.5 L66.6 84 Q65.6 90 59.6 90 H40.4 Q34.4 90 33.4 84 Z" fill={V("body")} stroke={V("line")} strokeWidth={1} />
            <path d="M58 58 H70.5 L66.6 84 Q65.6 90 59.6 90 H56 Q61 76 58 58 Z" fill="black" opacity={0.08} />
            <rect x={25} y={49} width={50} height={11} rx={4} fill={V("body")} stroke={V("line")} strokeWidth={1} />
            <rect x={25} y={56} width={50} height={4} rx={2} fill="black" opacity={0.08} />
            <ellipse cx={36.5} cy={76} rx={3.4} ry={2} fill={V("soft")} opacity={0.55} />
            <ellipse cx={63.5} cy={76} rx={3.4} ry={2} fill={V("soft")} opacity={0.55} />
            {eyePair("sprout")}
            <g data-part="brows" {...at("brows")} stroke={V("face")} strokeWidth={1.8} strokeLinecap="round">
              <path d="M38 63.5 L45 62" />
              <path d="M62 63.5 L55 62" />
            </g>
            <path data-part="mouth" fill="none" stroke={V("face")} strokeWidth={1.8} strokeLinecap="round" {...at("mouth")} />
          </>
        ) : (
          <>
            <path data-part="tuftL" d="M27.5 40 L25.5 23.5 L41 31.5 Z" fill={V("body")} strokeLinejoin="round" stroke={V("body")} strokeWidth={2} {...at("tuftL")} />
            <path data-part="tuftR" d="M72.5 40 L74.5 23.5 L59 31.5 Z" fill={V("body")} strokeLinejoin="round" stroke={V("body")} strokeWidth={2} {...at("tuftR")} />
            <path d="M50 28 C69 28 79 44 79 62 C79 80 67 90 50 90 C33 90 21 80 21 62 C21 44 31 28 50 28 Z" fill={V("body")} stroke={V("line")} strokeWidth={1} />
            <ellipse cx={50} cy={75} rx={15} ry={11.5} fill={V("soft")} opacity={0.35} />
            <g fill="none" stroke={V("soft")} strokeWidth={1.3} strokeLinecap="round" opacity={0.7}>
              <path d="M44 72 L46 74 L48 72" />
              <path d="M52 72 L54 74 L56 72" />
              <path d="M48 78 L50 80 L52 78" />
            </g>
            <g data-part="wingL" {...at("wingL")}>
              <path d="M26 50 C17 57 16 72 22.5 81 C27.5 74 29 62 26 50 Z" fill="color-mix(in oklab, var(--su-mascot-body) 80%, black)" stroke={V("line")} strokeWidth={1} />
            </g>
            <g data-part="wingR" {...at("wingR")}>
              <path d="M74 50 C83 57 84 72 77.5 81 C72.5 74 71 62 74 50 Z" fill="color-mix(in oklab, var(--su-mascot-body) 80%, black)" stroke={V("line")} strokeWidth={1} />
            </g>
            <ellipse cx={43} cy={90} rx={3.6} ry={2} fill={V("mark")} />
            <ellipse cx={57} cy={90} rx={3.6} ry={2} fill={V("mark")} />
            <g data-part="head" {...at("head")}>
              <circle cx={39} cy={50} r={11.5} fill={V("soft")} />
              <circle cx={61} cy={50} r={11.5} fill={V("soft")} />
              {eyePair("owl")}
              <g data-part="brows" {...at("brows")} stroke={V("soft")} strokeWidth={2} strokeLinecap="round">
                <path d="M31 35.5 L42 37.5" />
                <path d="M69 35.5 L58 37.5" />
              </g>
              <path d="M50 57 L46.4 61.2 L50 66.5 L53.6 61.2 Z" fill={V("mark")} />
            </g>
          </>
        )}
      </g>
      {character === "owl" && (
        <g data-part="hoot" {...at("hoot")} fill="none" stroke={V("mark")} strokeWidth={2} strokeLinecap="round">
          <path d="M83 36 Q86.5 40 83 44" />
          <path d="M88 32 Q93.5 40 88 48" />
        </g>
      )}
    </svg>
  );
}

/** The pixel slime: four paths of whole cells, stepped on a fixed clock. */
function PixelArt({ status, running, still }: Omit<ArtProps, "followPointer" | "root" | "compact">) {
  const svg = useRef<SVGSVGElement>(null);
  const [first] = useState(() => pixelFrame(status, null, 0, 0, true));
  const sim = useRef({ step: 0, since: 0, status, prev: null as MascotStatus | null, still, paint: (() => {}) as (force?: boolean) => void, written: {} as Record<string, string> });

  useEffect(() => {
    const s = sim.current;
    const paths: Record<string, Element> = {};
    svg.current?.querySelectorAll("[data-part]").forEach((el) => (paths[el.getAttribute("data-part")!] = el));
    s.paint = (force = false) => {
      const f = pixelFrame(s.status, s.prev, s.step - s.since, s.step, s.still || force);
      for (const key of ["body", "under", "shade", "face", "mark"] as const) {
        const d = cellsPath(f[key]);
        if (s.written[key] !== d) {
          s.written[key] = d;
          paths[key]?.setAttribute("d", d);
        }
      }
    };
  }, []);

  useEffect(() => {
    const s = sim.current;
    if (s.status === status) return;
    s.prev = s.status;
    s.status = status;
    s.since = s.step;
    if (!running) s.paint(true);
  }, [status, running]);

  useEffect(() => {
    const s = sim.current;
    s.still = still;
    if (!running && still) s.paint(true);
  }, [still, running]);

  useEffect(() => {
    if (!running) return;
    const s = sim.current;
    let raf = 0;
    let last = 0;
    let acc = 0;
    const frame = (now: number) => {
      acc += last ? Math.min(64, now - last) : 0;
      last = now;
      if (acc >= PIXEL_STEP_MS) {
        acc %= PIXEL_STEP_MS;
        s.step += 1;
        s.paint();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  return (
    <svg ref={svg} viewBox={`0 0 ${PIXEL_GRID} ${PIXEL_GRID}`} width="100%" height="100%" shapeRendering="crispEdges" className="block" aria-hidden="true">
      <path data-part="shade" d={cellsPath(first.shade)} fill="currentColor" opacity={0.14} />
      <path data-part="body" d={cellsPath(first.body)} fill={V("body")} />
      <path data-part="under" d={cellsPath(first.under)} fill="black" opacity={0.14} />
      <path data-part="face" d={cellsPath(first.face)} fill={V("face")} />
      <path data-part="mark" d={cellsPath(first.mark)} fill={V("mark")} />
    </svg>
  );
}

/** An assistant's status as a little character. It is an image and takes no focus. */
export function AiMascot({ character = "sprout", status = "idle", size = 96, tone = "color", color, followPointer = false, paused = false, label = "Assistant", announce = false, decorative = false, className, style }: AiMascotProps) {
  const root = useRef<HTMLSpanElement>(null);
  const inView = useInView(root);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const running = inView && visible && !paused && !reduced;
  const px = character === "pixel" ? Math.max(2, Math.round(size / PIXEL_GRID)) * PIXEL_GRID : size;
  const name = `${label}, ${MASCOT_STATUS_WORD[status]}`;

  return (
    <span
      ref={root}
      data-slot="ai-mascot"
      data-character={character}
      data-status={status}
      className={cn("relative inline-block shrink-0 align-middle text-foreground", className)}
      style={{ width: px, height: px, ...palette(character, tone, color), ...style } as CSSProperties}
      aria-hidden={decorative || undefined}
    >
      <span role={decorative ? undefined : "img"} aria-label={decorative ? undefined : name} className="block size-full">
        {character === "pixel" ? (
          <PixelArt status={status} running={running} still={reduced} />
        ) : (
          <VectorArt key={character} character={character} status={status} compact={px < 48} running={running} still={reduced} followPointer={followPointer} root={root} />
        )}
      </span>
      {announce && !decorative && (
        <span role="status" className="sr-only">
          {name}
        </span>
      )}
    </span>
  );
}

export default AiMascot;

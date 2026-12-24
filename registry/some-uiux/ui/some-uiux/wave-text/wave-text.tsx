"use client";
/** @registry name="wave-text" type="ui" title="Wave Text" description="Letters that ride a springy travelling wave: hovering sends a ripple out from the letter under the pointer and a sweep runs when the text scrolls into view. Wave, bounce, scatter and flip variants; every letter is its own small spring, so motion overlaps and follows through." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/wave-text/wave-text.tsx via https://uiarc.dev/r/wave-text.json (fetched 2026-12-15).
// The flip variant is adapted from danielpetho/fancy (MIT, © 2024 Daniel Petho) src/fancy/components/text/letter-3d-swap.tsx @adde0de.

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, type CSSProperties, type PointerEvent, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { TEXT_GATE, hash01, useLive } from "@/components/ui/some-uiux/text-animation/text-core";

export type WaveTextVariant = "wave" | "bounce" | "scatter" | "flip";

export interface WaveTextHandle {
  /** Sends a wave through the text from a letter index (default 0), travelling outward. */
  play: (from?: number) => void;
}

export interface WaveTextProps {
  text: string;
  /** Element to render. Default "span". */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  /** "wave" rises and settles, "bounce" hops and lands with a squash, "scatter" knocks letters loose and pulls them home, "flip" rolls each letter over like a small cube and lands it in place. */
  variant?: WaveTextVariant;
  /** What starts it. "both" (default) sweeps once in view and ripples on hover; "manual" only runs `play()`. */
  trigger?: "hover" | "in-view" | "both" | "manual";
  /** Peak lift as a share of the font size. Default 0.4. */
  amplitude?: number;
  /** Ms between neighbouring letters. Default 32. */
  stagger?: number;
  /** The colour a letter takes at the top of its travel, fading back as it settles. Default the accent; "currentColor" keeps one colour. */
  color?: string;
  /** Stops all motion and puts every letter home. Offscreen and hidden tabs do the same. */
  paused?: boolean;
  ref?: Ref<WaveTextHandle>;
  className?: string;
  style?: CSSProperties;
}

interface Body {
  y: number;
  vy: number;
  x: number;
  vx: number;
  r: number;
  vr: number;
  s: number;
  vs: number;
  active: boolean;
}
interface Kick {
  at: number;
  i: number;
  strength: number;
  dir: number;
}

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const graphemes = (s: string) => (segmenter ? Array.from(segmenter.segment(s), (g) => g.segment) : Array.from(s));
/**
 * Scripts whose letters join or reorder (Arabic, Hebrew, Syriac, Thaana, N'Ko and the Indic scripts): a word in one of
 * them moves as one piece, because splitting it into boxes would break its shaping or its right-to-left order.
 */
const WHOLE_WORD = /[\u0590-\u08FF\u0900-\u0DFF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const rest = (): Body => ({ y: 0, vy: 0, x: 0, vx: 0, r: 0, vr: 0, s: 0, vs: 0, active: false });
/**
 * The flip cube: each letter turns about an axis half a line behind it, and its ::after is the same letter on the
 * cube's lower face. Both faces hide their backs.
 */
const FLIP_CSS = `
[data-su-text="wave-text"][data-variant="flip"] [data-su-wave-index] { position: relative; transform-style: preserve-3d; transform-origin: 50% 50% -0.55em; backface-visibility: hidden; }
[data-su-text="wave-text"][data-variant="flip"] [data-su-wave-index]::after { content: attr(data-su-wave-char); position: absolute; inset: 0; transform-origin: 50% 50% -0.55em; transform: rotateX(-90deg); backface-visibility: hidden; }
`;
/** A letter in flight tints toward the lift colour; at rest it is plain text. */
const LIFT: CSSProperties = { color: "color-mix(in oklab, var(--su-wave-color, var(--su-accent, var(--su-brand, var(--chart-1)))) calc(var(--su-wave-lift, 0) * 100%), currentColor)" };

/**
 * Text whose letters ride a travelling wave. Entering it with the pointer sends a ripple through the whole line; moving
 * along it pushes a short swell that follows the pointer. Each letter is a small spring stepped on animation frames
 * (three sub-steps per frame, so it is stable at any frame rate); the loop runs only while a letter is moving. Words
 * stay whole when the line wraps. Screen readers get the plain text once; the letters are hidden from them. Reduced
 * motion, `paused`, offscreen and hidden tabs keep every letter at rest.
 */
export function WaveText({ text, as: Tag = "span", variant = "wave", trigger = "both", amplitude = 0.4, stagger = 32, color, paused, ref, className, style }: WaveTextProps) {
  const root = useRef<HTMLElement>(null);
  const { live, reduced } = useLive(root, paused);
  const letters = useRef<(HTMLSpanElement | null)[]>([]);
  const bodies = useRef<Body[]>([]);
  const queue = useRef<Kick[]>([]);
  const frame = useRef({ raf: 0, last: 0, hovered: -1, kicks: 0 });
  const config = useRef({ variant, amplitude, stagger, live });
  // The frame callback, read through a ref so the loop can schedule itself.
  const loop = useRef<FrameRequestCallback>(() => {});
  useEffect(() => {
    config.current = { variant, amplitude, stagger, live };
  }, [variant, amplitude, stagger, live]);

  // Words stay together, so the line wraps between words and never inside one.
  const words = useMemo(() => {
    let index = 0;
    return text
      .split(/(\s+)/)
      .filter(Boolean)
      .map((part) =>
        /^\s+$/.test(part)
          ? { space: true as const, text: part }
          : { space: false as const, chars: (WHOLE_WORD.test(part) ? [part] : graphemes(part)).map((char) => ({ char, index: index++ })) },
      );
  }, [text]);
  const count = words.reduce((n, w) => n + (w.space ? 0 : w.chars.length), 0);

  const paint = (i: number, b: Body) => {
    const el = letters.current[i];
    if (!el) return;
    const { variant: v, amplitude: a } = config.current;
    if (v === "flip") {
      // A quarter turn of a small cube (FLIP_CSS): the kick turns it so its lower face, a copy of the letter, faces you,
      // then the spring rolls the letter back up into place. Two faces, so the letter never goes missing mid-turn.
      el.style.transform = b.active ? `perspective(4em) rotateX(${b.r.toFixed(2)}deg)` : "";
      const turned = Math.min(1, Math.abs(b.r) / 90);
      el.style.setProperty("--su-wave-lift", turned < 0.01 ? "0" : turned.toFixed(3));
      return;
    }
    let sx = 1;
    let sy = 1;
    if (v === "bounce") {
      // Stretch while flying, squash on landing.
      const stretch = Math.min(0.18, Math.abs(b.vy) * 0.012);
      sx = 1 + b.s * 0.55 - stretch * 0.5;
      sy = 1 - b.s + stretch;
    }
    el.style.transform = b.active ? `translate3d(${b.x.toFixed(4)}em, ${b.y.toFixed(4)}em, 0) rotate(${b.r.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` : "";
    // The farther a letter travels from home, the more of the lift colour it takes.
    const lift = Math.min(1, Math.hypot(b.x, b.y) / Math.max(0.05, a * 0.7));
    el.style.setProperty("--su-wave-lift", lift < 0.01 ? "0" : lift.toFixed(3));
  };

  const tick = useCallback((now: number) => {
    const f = frame.current;
    const dt = Math.min(0.032, (now - (f.last || now)) / 1000) || 1 / 60;
    f.last = now;
    const { variant: v, amplitude: a } = config.current;

    const due = queue.current.filter((k) => k.at <= now);
    if (due.length) queue.current = queue.current.filter((k) => k.at > now);
    for (const kick of due) {
      const b = bodies.current[kick.i];
      if (!b) continue;
      const k = kick.strength;
      b.active = true;
      if (v === "wave") {
        // Set rather than add, so a pointer lingering on a letter cannot pump it higher and higher.
        b.vy = Math.min(b.vy, -a * 19 * k);
        b.vr = Math.abs(b.vr) > Math.abs(kick.dir * 90 * k) ? b.vr : kick.dir * 90 * k;
      } else if (v === "flip") {
        // One turn per kick; a letter still turning is left to finish. Jumping to 90° shows the copy face, so nothing moves yet.
        if (Math.abs(b.r) < 8 && Math.abs(b.vr) < 60) {
          b.r = 90;
          b.vr = 0;
        }
      } else if (v === "bounce") {
        if (b.y > -0.04 && b.vy > -1) {
          b.vy = -Math.sqrt(2 * 70 * a * 1.5) * Math.max(0.45, k);
          b.vs -= 4 * k;
        }
      } else {
        const angle = (hash01(kick.i, f.kicks++ % 7) - 0.5) * Math.PI * 0.9 - Math.PI / 2;
        const force = a * 15 * k;
        b.vx = Math.cos(angle) * force;
        b.vy = Math.min(b.vy, Math.sin(angle) * force);
        b.vr = (hash01(kick.i * 3 + 1, f.kicks) - 0.5) * 520 * k;
      }
    }

    let busy = queue.current.length > 0;
    const steps = 3;
    const h = dt / steps;
    bodies.current.forEach((b, i) => {
      if (!b.active) return;
      for (let n = 0; n < steps; n++) {
        if (v === "bounce") {
          b.vy += 70 * h;
          b.y += b.vy * h;
          if (b.y > 0) {
            const impact = b.vy;
            b.y = 0;
            b.vy = impact > 1.4 ? -impact * 0.34 : 0;
            b.vs += impact * 0.55;
          }
          b.vs += (-640 * b.s - 20 * b.vs) * h;
          b.s += b.vs * h;
          b.x = 0;
          b.r = 0;
        } else if (v === "flip") {
          // Close to critically damped: the turn lands without swinging back past upright.
          b.vr += (-220 * b.r - 28 * b.vr) * h;
          b.r += b.vr * h;
          b.x = b.vx = b.y = b.vy = b.s = b.vs = 0;
        } else {
          const k = v === "wave" ? 230 : 150;
          const c = v === "wave" ? 13 : 10.5;
          b.vy += (-k * b.y - c * b.vy) * h;
          b.y += b.vy * h;
          b.vx += (-k * b.x - c * b.vx) * h;
          b.x += b.vx * h;
          b.vr += (-k * b.r - c * b.vr) * h;
          b.r += b.vr * h;
          b.s = 0;
          b.vs = 0;
        }
      }
      const still =
        Math.abs(b.y) < 0.0008 && Math.abs(b.vy) < 0.01 && Math.abs(b.x) < 0.0008 && Math.abs(b.vx) < 0.01 && Math.abs(b.r) < 0.02 && Math.abs(b.vr) < 0.5 && Math.abs(b.s) < 0.0008 && Math.abs(b.vs) < 0.01;
      if (still) Object.assign(b, rest());
      else busy = true;
      paint(i, b);
    });

    if (busy) f.raf = requestAnimationFrame(loop.current);
    else {
      f.raf = 0;
      f.last = 0;
    }
  }, []);
  useEffect(() => {
    loop.current = tick;
  }, [tick]);

  /** Every letter home at once, the queue dropped and the loop stopped. */
  const settleAll = useCallback(() => {
    cancelAnimationFrame(frame.current.raf);
    frame.current.raf = 0;
    frame.current.last = 0;
    queue.current = [];
    bodies.current.forEach((b, i) => {
      Object.assign(b, rest());
      paint(i, b);
    });
  }, []);

  // One body per letter; a new text or variant starts everything at rest.
  useEffect(() => {
    bodies.current = Array.from({ length: count }, rest);
    queue.current = [];
    letters.current.slice(0, count).forEach((el) => {
      if (!el) return;
      el.style.transform = "";
      el.style.removeProperty("--su-wave-lift");
    });
  }, [count, text, variant]);

  // Offscreen, a hidden tab, `paused` or reduced motion: nothing moves.
  useEffect(() => {
    if (!live) settleAll();
  }, [live, settleAll]);
  useEffect(() => () => cancelAnimationFrame(frame.current.raf), []);

  const ripple = useCallback(
    (from: number, reach: number, falloff: number) => {
      if (!config.current.live || !bodies.current.length) return;
      const now = performance.now();
      const gap = config.current.stagger;
      for (let i = 0; i < bodies.current.length; i++) {
        const distance = Math.abs(i - from);
        if (distance > reach) continue;
        queue.current.push({ at: now + distance * gap, i, strength: Math.max(0.25, 1 - distance * falloff), dir: i === from ? 0 : Math.sign(i - from) });
      }
      const f = frame.current;
      if (!f.raf) {
        f.last = 0;
        f.raf = requestAnimationFrame(loop.current);
      }
    },
    [],
  );

  const play = useCallback((from = 0) => ripple(Math.max(0, Math.min(count - 1, from)), Infinity, 0), [ripple, count]);
  useImperativeHandle(ref, () => ({ play }), [play]);

  // Sweep once when the text first scrolls well into view. `live` turns false offscreen and in a hidden tab, so the
  // sweep is remembered: coming back into view or to the tab never replays it.
  const sweep = live && (trigger === "in-view" || trigger === "both");
  const swept = useRef(false);
  useEffect(() => {
    const el = root.current;
    if (swept.current || !sweep || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        swept.current = true;
        play(0);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
    // Only the first view sweeps; a later text or variant change does not re-arm it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sweep]);

  const hover = trigger === "hover" || trigger === "both";
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-su-wave-index]");
    if (!target) return;
    const index = Number(target.dataset.suWaveIndex);
    const f = frame.current;
    if (index === f.hovered) return;
    const entering = f.hovered === -1;
    f.hovered = index;
    // Entering sends a ripple through the whole line; moving along it pushes a short swell that follows the pointer.
    if (entering) ripple(index, Infinity, 0.06);
    // A flip rolls the line once per entry; following the pointer with more turns would never let it read.
    else if (config.current.variant !== "flip") ripple(index, 2, 0.38);
  };

  return (
    <Tag
      ref={root as never}
      data-su-text="wave-text"
      data-live={live}
      data-variant={variant}
      className={cn("relative inline-block", className)}
      style={color ? ({ ...style, "--su-wave-color": color } as CSSProperties) : style}
      onPointerMove={hover && !reduced ? onPointerMove : undefined}
      onPointerLeave={
        hover
          ? () => {
              frame.current.hovered = -1;
            }
          : undefined
      }
    >
      <style href="su-text-core" precedence="default">
        {TEXT_GATE}
      </style>
      {variant === "flip" && (
        <style href="su-wave-flip" precedence="default">
          {FLIP_CSS}
        </style>
      )}
      <span className="sr-only">{text}</span>
      {/* dir=auto isolates the letters, so a right-to-left text keeps its word order in any page direction. */}
      <span aria-hidden="true" dir="auto">
        {words.map((w, wi) =>
          w.space ? (
            <span key={wi}>{w.text}</span>
          ) : (
            <span key={wi} className="inline-block whitespace-nowrap">
              {w.chars.map(({ char, index }) => (
                <span
                  key={index}
                  ref={(el) => void (letters.current[index] = el)}
                  data-su-wave-index={index}
                  data-su-wave-char={variant === "flip" ? char : undefined}
                  className="inline-block origin-[50%_88%] whitespace-pre"
                  style={LIFT}
                >
                  {char}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </Tag>
  );
}

export default WaveText;

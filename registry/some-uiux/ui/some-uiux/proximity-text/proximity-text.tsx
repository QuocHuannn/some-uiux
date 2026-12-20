"use client";
/** @registry name="proximity-text" type="ui" title="Proximity Text" description="A line of type whose letters grow heavier as the pointer comes near and ease back as it moves away, in the app's own font. Any variable axis the font has can follow too. It can also ripple through the letters on hover and focus, or breathe in a slow wave. Every letter keeps its resting width, so nothing reflows; a sweep shows the effect on touch screens." */
/* Adapted from danielpetho/fancy (MIT, © 2024 Daniel Petho) src/fancy/components/text/variable-font-cursor-proximity.tsx, and for the hover and breathe triggers variable-font-hover-by-letter.tsx and breathing-text.tsx, @adde0de. */

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type CSSProperties, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { TEXT_GATE, useLive } from "@/components/ui/some-uiux/text-animation/text-core";

export type ProximityFalloff = "linear" | "exponential" | "gaussian";

/** What moves the letters: the pointer's distance, a hover that ripples through them, or a slow breath that loops. */
export type ProximityTrigger = "pointer" | "hover" | "breathe";

export interface ProximityAxis {
  /** A four-letter variation axis of your font, e.g. "wdth", "slnt", "opsz" or a custom one. */
  axis: string;
  /** Value at rest. */
  from: number;
  /** Value right under the pointer. */
  to: number;
}

export interface ProximityTextHandle {
  /** Runs one pass of the effect across the text, as if a pointer crossed it. */
  sweep: () => void;
}

export interface ProximityTextProps {
  text: string;
  /** Element to render. Default "span". */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  /** Weight at rest. Default 400. */
  from?: number;
  /** Weight right under the pointer. Default 800. Any font interpolates it when it has a weight axis; a static family snaps to its nearest weight. */
  to?: number;
  /** Extra variation axes that follow the pointer too. They only show with a font that has those axes. */
  axes?: ProximityAxis[];
  /** Reach in px. Default 2.4 times the font size. */
  radius?: number;
  /** How the effect fades with distance. "linear" (default) is even, "exponential" stays tight around the pointer, "gaussian" is soft at the edge. */
  falloff?: ProximityFalloff;
  /** A colour the nearest letters lean toward, e.g. "var(--primary)". Default none: one colour. */
  tint?: string;
  /** Pass the effect across the text once the first time it is mostly in view, so touch and keyboard readers see it too. Default true. */
  intro?: boolean;
  /**
   * What moves the letters. "pointer" (default): each letter by its distance from the pointer. "hover": while the
   * pointer is over the text (or the link or button it sits in), or focus is on it, the letters thicken one after
   * another and thin again the same way when it leaves; a touch does it while the finger is down. "breathe": the
   * weight swells and eases through the letters in an endless wave, with no input.
   */
  trigger?: ProximityTrigger;
  /** Ms between one letter and the next for "hover" and "breathe". Default 35 for hover, 110 for breathe. */
  stagger?: number;
  /** Ms for one breath, rest to peak and back, for "breathe". Default 2800. */
  period?: number;
  /** Stops following the pointer and puts every letter at rest. Offscreen and hidden tabs do the same; under reduced motion only `sweep()` (a user's own request) moves the letters. */
  paused?: boolean;
  ref?: Ref<ProximityTextHandle>;
  className?: string;
  style?: CSSProperties;
}

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
/** Scripts whose letters join or reorder (Arabic, Hebrew, the Indic scripts…): such a word changes as one piece so its shaping survives. */
const WHOLE_WORD = /[\u0590-\u08FF\u0900-\u0DFF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
/** How fast a letter follows its target: about 63% of the way in this many ms. */
const FOLLOW_MS = 70;
const SWEEP_MS = 1100;

/**
 * The control the hover trigger listens on: the link or button the text sits in. Not any [tabindex]: a dialog's content
 * or a scroll area is focusable too, and hovering anywhere in it would thicken every line inside.
 */
const HOVER_HOST = "a[href], button, label, summary, [role='button'], [role='link'], [role='menuitem'], [role='tab']";
/**
 * Weight levels between rest and peak. Letters are painted only at these levels and each level's width is measured, so
 * the give-back is exact for any font: a variable family moves through 20 fine levels, and a family with fixed weights
 * (which snaps at a threshold that no interpolation between samples can follow) never slips.
 */
const GROWTH_STEPS = 20;

/** 0 to 1: how strongly a letter `d` px from the pointer takes the effect. */
export function proximity(d: number, radius: number, falloff: ProximityFalloff): number {
  if (radius <= 0 || d >= radius) return 0;
  const near = 1 - d / radius;
  if (falloff === "exponential") return near * near;
  if (falloff === "gaussian") {
    // A bell that reaches 0 at the radius, so letters at the edge do not jump when they enter it.
    const g = Math.exp(-((d / (radius / 2)) ** 2) / 2);
    const edge = Math.exp(-2);
    return Math.max(0, (g - edge) / (1 - edge));
  }
  return near;
}

const settingsAt = (axes: ProximityAxis[], k: number) => axes.map((a) => `"${a.axis}" ${(a.from + (a.to - a.from) * k).toFixed(2)}`).join(", ");

/**
 * Letters that thicken toward the pointer. Every letter is a span whose weight (and any extra axes) eases toward a
 * target set by its distance from the pointer; a frame loop runs only while the pointer is near or a letter is still
 * moving. Letter centres are measured at rest and kept relative to the text, so the effect never feeds back on itself.
 * Each letter's extra width at the peak is measured once (and again on resize or font load), and a heavier letter
 * gives that width back through negative letter spacing in step with its weight: every letter keeps its resting
 * advance, so nothing reflows, the line never rewraps and the text never grows past its box.
 * Screen readers hear the plain text once; the letters are hidden from them and the copy you select is the visible
 * text. Reduced motion, `paused`, offscreen and hidden tabs keep every letter at rest; under reduced motion a sweep you
 * ask for with `sweep()` still plays, because it changes weights only and nothing moves.
 */
export function ProximityText({ text, as: Tag = "span", from = 400, to = 800, axes, radius, falloff = "linear", tint, intro = true, trigger = "pointer", stagger, period = 2800, paused, ref, className, style }: ProximityTextProps) {
  const root = useRef<HTMLElement>(null);
  const { live, reduced } = useLive(root, paused);
  // Reduced motion keeps the pointer and the intro out, but a sweep someone asks for (a button) still plays: it only
  // changes weights, and every letter keeps its place.
  const act = live || (reduced && !paused);
  const layer = useRef<HTMLSpanElement>(null);
  const letters = useRef<(HTMLSpanElement | null)[]>([]);
  const centres = useRef<{ x: number; y: number }[]>([]);
  // How much each letter has widened at GROWTH_STEPS + 1 even steps of k, in px, read back from layout: fonts widen in
  // kinked lines (a variable font changes slope at its named weights), so a table follows them where a formula drifts.
  const growth = useRef<Float32Array>(new Float32Array(0));
  const values = useRef<Float32Array>(new Float32Array(0));
  const state = useRef({ raf: 0, last: 0, pointer: null as { x: number; y: number } | null, sweepT0: -1, reach: 0, track: 0, hoverOn: false, hoverT0: -1e9, breathT0: 0 });
  // Hover: each letter's own target, handed over one letter at a time.
  const targets = useRef<Float32Array>(new Float32Array(0));
  const gap = Math.max(0, stagger ?? (trigger === "breathe" ? 110 : 35));
  const cfg = useRef({ from, to, axes: axes ?? [], radius, falloff, act, live, trigger, gap, period: Math.max(400, period) });
  const loop = useRef<FrameRequestCallback>(() => {});
  useLayoutEffect(() => {
    cfg.current = { from, to, axes: axes ?? [], radius, falloff, act, live, trigger, gap, period: Math.max(400, period) };
  });

  const words = useMemo(() => {
    let index = 0;
    return text
      .split(/(\s+)/)
      .filter(Boolean)
      .map((part) =>
        /^\s+$/.test(part)
          ? { space: true as const, text: part }
          : {
              space: false as const,
              word: part,
              chars: (WHOLE_WORD.test(part) ? [part] : segmenter ? Array.from(segmenter.segment(part), (g) => g.segment) : Array.from(part)).map((char) => ({ char, index: index++ })),
            },
      );
  }, [text]);
  const count = words.reduce((n, w) => n + (w.space ? 0 : w.chars.length), 0);

  const paint = (i: number, k: number) => {
    const el = letters.current[i];
    if (!el) return;
    const c = cfg.current;
    const step = Math.round(k * GROWTH_STEPS);
    if (k < 0.001) el.style.removeProperty("--su-prox");
    // The tint has no width, so it follows k smoothly; weight and axes go by measured level.
    else el.style.setProperty("--su-prox", k.toFixed(3));
    if (step === 0) {
      el.style.fontWeight = "";
      el.style.fontVariationSettings = "";
      el.style.letterSpacing = "";
      return;
    }
    const q = step / GROWTH_STEPS;
    // Same string as measure() writes, so the painted weight is exactly the measured one.
    el.style.fontWeight = (c.from + (c.to - c.from) * q).toFixed(1);
    if (c.axes.length) el.style.fontVariationSettings = settingsAt(c.axes, q);
    // Giving back the growth measured at this level keeps the advance where it was, on top of the tracking the text inherits.
    el.style.letterSpacing = `${(state.current.track - (growth.current[i * (GROWTH_STEPS + 1) + step] ?? 0)).toFixed(2)}px`;
  };

  /**
   * Letter centres relative to the root, and each letter's growth from rest to peak. Both read synchronously before
   * paint: every letter at rest, then at each step of the growth table, then back to where it was.
   */
  const measure = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const c = cfg.current;
    const list = letters.current.slice(0, values.current.length);
    for (const l of list) {
      if (!l) continue;
      l.style.fontWeight = "";
      l.style.fontVariationSettings = "";
      l.style.letterSpacing = "";
    }
    const r = el.getBoundingClientRect();
    const boxes = list.map((l) => l?.getBoundingClientRect() ?? null);
    centres.current = boxes.map((b) => (b ? { x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top } : { x: -1e6, y: -1e6 }));
    const widthsAt = (k: number) => {
      for (const l of list) {
        if (!l) continue;
        l.style.fontWeight = (c.from + (c.to - c.from) * k).toFixed(1);
        if (c.axes.length) l.style.fontVariationSettings = settingsAt(c.axes, k);
      }
      return list.map((l, i) => (l ? l.getBoundingClientRect().width - (boxes[i]?.width ?? 0) : 0));
    };
    const table = new Float32Array(list.length * (GROWTH_STEPS + 1));
    for (let step = 1; step <= GROWTH_STEPS; step++) {
      widthsAt(step / GROWTH_STEPS).forEach((w, i) => (table[i * (GROWTH_STEPS + 1) + step] = w));
    }
    growth.current = table;
    const computed = getComputedStyle(el);
    const size = parseFloat(computed.fontSize) || 16;
    state.current.reach = c.radius ?? size * 2.4;
    state.current.track = parseFloat(computed.letterSpacing) || 0;
    list.forEach((_, i) => paint(i, values.current[i] ?? 0));
  }, []);

  const tick = useCallback((now: number) => {
    const s = state.current;
    const dt = Math.min(64, now - (s.last || now)) || 16;
    s.last = now;
    const el = root.current;
    const c = cfg.current;
    let pointer = s.pointer;
    // The sweep is a pointer of our own crossing the middle of the text from the start to the end.
    if (s.sweepT0 >= 0 && el) {
      const u = (now - s.sweepT0) / SWEEP_MS;
      if (u >= 1) s.sweepT0 = -1;
      else {
        const w = el.offsetWidth;
        const pad = s.reach;
        // The letters' own direction (dir=auto), so a right-to-left line is swept from its start in any page.
        const rtl = getComputedStyle(layer.current ?? el).direction === "rtl";
        const x = -pad + (w + pad * 2) * (rtl ? 1 - u : u);
        pointer = { x, y: el.offsetHeight / 2 };
      }
    }
    const sweeping = s.sweepT0 >= 0;
    // Hover and breath ease more slowly than the pointer, so a letter swells instead of snapping.
    const a = 1 - Math.exp(-dt / (sweeping || c.trigger === "pointer" ? FOLLOW_MS : FOLLOW_MS * 2.2));
    const v = values.current;
    // A parked pointer costs nothing: once every letter has reached its target the loop stops, and the next move wakes it.
    let busy = sweeping;
    const breathing = c.trigger === "breathe" && c.live && !sweeping;
    const hovering = c.trigger === "hover" && !sweeping;
    const since = now - s.hoverT0;
    if (breathing) busy = true;
    // The hover hand-over is still travelling through the letters.
    if (hovering && since < v.length * c.gap) busy = true;
    for (let i = 0; i < v.length; i++) {
      const p = centres.current[i];
      let target: number;
      if (breathing) {
        // Each letter joins the wave on its own beat, from rest, so the first breath does not start mid-swell at the end.
        const t = now - s.breathT0 - i * c.gap;
        target = t <= 0 ? 0 : (1 - Math.cos((2 * Math.PI * t) / c.period)) / 2;
      } else if (hovering) {
        if (since >= i * c.gap) targets.current[i] = s.hoverOn ? 1 : 0;
        target = targets.current[i] ?? 0;
      } else target = pointer && p ? proximity(Math.hypot(p.x - pointer.x, p.y - pointer.y), s.reach, c.falloff) : 0;
      const cur = v[i] ?? 0;
      let next = cur + (target - cur) * a;
      if (Math.abs(next - target) < 0.002) next = target;
      if (next !== cur) {
        v[i] = next;
        paint(i, next);
      }
      if (next !== target) busy = true;
    }
    s.raf = busy && c.act ? requestAnimationFrame(loop.current) : 0;
    if (!s.raf) s.last = 0;
  }, []);
  useEffect(() => {
    loop.current = tick;
  }, [tick]);

  const wake = useCallback(() => {
    const s = state.current;
    if (!s.raf && cfg.current.act) s.raf = requestAnimationFrame(loop.current);
  }, []);

  /** Every letter at rest at once, the loop stopped. */
  const rest = useCallback(() => {
    const s = state.current;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.last = 0;
    s.pointer = null;
    s.sweepT0 = -1;
    s.hoverOn = false;
    s.hoverT0 = -1e9;
    values.current.fill(0);
    targets.current.fill(0);
    for (let i = 0; i < values.current.length; i++) paint(i, 0);
  }, []);

  // One value per letter; a new text measures again.
  useLayoutEffect(() => {
    values.current = new Float32Array(count);
    targets.current = new Float32Array(count);
    letters.current.slice(0, count).forEach((l) => {
      if (!l) return;
      l.style.fontWeight = "";
      l.style.fontVariationSettings = "";
      l.style.removeProperty("--su-prox");
    });
    measure();
  }, [count, text, measure]);

  // Measure again when the box changes size and once the fonts have loaded (glyph widths move the centres).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => measure()) : null;
    ro?.observe(el);
    let gone = false;
    document.fonts?.ready.then(() => !gone && measure()).catch(() => {});
    return () => {
      gone = true;
      ro?.disconnect();
    };
  }, [measure, radius, from, to, axes]);

  // Follow the pointer anywhere on the page while the text is live, so letters start to react before the pointer is on them.
  useEffect(() => {
    if (!live) {
      rest();
      return;
    }
    const el = root.current;
    if (!el) return;
    if (trigger === "breathe") {
      state.current.breathT0 = performance.now();
      wake();
      return rest;
    }
    if (trigger === "hover") {
      // The text, or the link or button it sits in, so the whole row answers and keyboard focus does too.
      const host = (el.closest(HOVER_HOST) as HTMLElement | null) ?? el;
      let pointer = false;
      let focus = false;
      let touch = false;
      const sync = () => {
        const on = pointer || focus || touch;
        const s = state.current;
        if (on === s.hoverOn) return;
        s.hoverOn = on;
        s.hoverT0 = performance.now();
        s.sweepT0 = -1;
        wake();
      };
      const enter = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        pointer = true;
        sync();
      };
      const leave = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        pointer = false;
        sync();
      };
      const down = (e: PointerEvent) => {
        if (e.pointerType !== "touch") return;
        touch = true;
        sync();
      };
      const up = (e: PointerEvent) => {
        if (e.pointerType !== "touch") return;
        touch = false;
        sync();
      };
      const focusIn = () => {
        focus = true;
        sync();
      };
      const focusOut = (e: FocusEvent) => {
        if (host.contains(e.relatedTarget as Node | null)) return;
        focus = false;
        sync();
      };
      host.addEventListener("pointerenter", enter);
      host.addEventListener("pointerleave", leave);
      host.addEventListener("pointerdown", down, { passive: true });
      window.addEventListener("pointerup", up, { passive: true });
      window.addEventListener("pointercancel", up, { passive: true });
      host.addEventListener("focusin", focusIn);
      host.addEventListener("focusout", focusOut);
      focus = host.matches(":focus-within");
      sync();
      return () => {
        host.removeEventListener("pointerenter", enter);
        host.removeEventListener("pointerleave", leave);
        host.removeEventListener("pointerdown", down);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        host.removeEventListener("focusin", focusIn);
        host.removeEventListener("focusout", focusOut);
        rest();
      };
    }
    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const move = (e: PointerEvent) => {
      // A touch only counts while the finger is down; hover pointers count whenever they move.
      if (e.pointerType === "touch" && e.buttons === 0) return;
      const p = local(e);
      const s = state.current;
      s.pointer = p;
      // A pointer on the text takes over from a running sweep; one elsewhere (on the button that started it) does not.
      if (p.x >= 0 && p.y >= 0 && p.x <= el.offsetWidth && p.y <= el.offsetHeight) s.sweepT0 = -1;
      wake();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      state.current.pointer = local(e);
      state.current.sweepT0 = -1;
      wake();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerType !== "touch" && e.type !== "pointercancel") return;
      state.current.pointer = null;
      wake();
    };
    const out = (e: PointerEvent) => {
      if (e.relatedTarget) return;
      state.current.pointer = null;
      wake();
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    document.addEventListener("pointerout", out, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.removeEventListener("pointerout", out);
      rest();
    };
  }, [live, rest, wake, trigger]);

  const sweep = useCallback(() => {
    if (!cfg.current.act) return;
    state.current.sweepT0 = performance.now();
    state.current.pointer = null;
    wake();
  }, [wake]);
  useImperativeHandle(ref, () => ({ sweep }), [sweep]);

  // The intro: one pass the first time the text is mostly in view. Remembered, so scrolling back never replays it.
  const swept = useRef(false);
  // A breathing text is already moving, so it has no intro.
  const armed = intro && live && trigger !== "breathe";
  useEffect(() => {
    const el = root.current;
    if (swept.current || !armed || !el || typeof IntersectionObserver === "undefined") return;
    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        swept.current = true;
        timer = window.setTimeout(() => {
          if (!state.current.pointer) sweep();
        }, 250);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [armed, sweep]);

  return (
    <Tag
      ref={root as never}
      data-su-text="proximity-text"
      data-live={live}
      className={cn("relative touch-pan-y", className)}
      style={tint ? ({ ...style, "--su-prox-tint": tint } as CSSProperties) : style}
    >
      <style href="su-text-core" precedence="default">
        {TEXT_GATE}
      </style>
      <span className="sr-only select-none">{text}</span>
      {/*
        dir=auto isolates the letters, so a right-to-left text keeps its word order in any page direction. Kerning and
        ligatures are off: a pair of letters at different weights cannot kern, so a kerned rest would shift as soon as
        one of them changed.
      */}
      <span ref={layer} aria-hidden="true" dir="auto" style={{ fontWeight: from, fontVariationSettings: axes?.length ? settingsAt(axes, 0) : undefined, fontKerning: "none", fontVariantLigatures: "none" }}>
        {words.map((w, wi) =>
          w.space ? (
            <span key={wi}>{w.text}</span>
          ) : (
            // No nowrap: Latin letters have no break between them anyway, and scripts that wrap between characters
            // (Chinese, Japanese, Thai) must keep wrapping like plain text instead of running out of the box.
            <span key={wi}>
              {w.chars.map(({ char, index }) => (
                <span
                  key={index}
                  ref={(el) => void (letters.current[index] = el)}
                  style={tint && !reduced ? { color: "color-mix(in oklab, var(--su-prox-tint) calc(var(--su-prox, 0) * 100%), currentColor)" } : undefined}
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

export default ProximityText;

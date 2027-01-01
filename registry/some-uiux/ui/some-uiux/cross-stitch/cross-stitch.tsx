"use client";
/** @registry name="cross-stitch" type="ui" title="Cross Stitch" description="A cross-stitch picture on woven cloth, sewn from a pattern you give it: rows of letters with a palette, or the colours that come out of Pixel Editor. It sews itself in once when it comes into view. The pointer is the needle: hold it down to unpick, pass over a gap to sew. Arrow keys do the same, and a line of text can be stitched under the picture." */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { drawScale, resolveRgba, watchTheme } from "@/components/ui/some-uiux/blocks/backgrounds/bg-canvas";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Button } from "@/components/ui/some-uiux/button";
import { StitchEngine } from "./stitch-engine";
import { makeChart, patternKey, type StitchPattern } from "./stitch-pattern";
import type { Rgb } from "./thread-art";

export type { StitchPattern, StitchPixels, StitchRows, StitchThread } from "./stitch-pattern";
export { stitchText } from "./stitch-letters";
export { KINGFISHER, LAKE_HOUSE } from "./patterns";

export interface CrossStitchLabels {
  /** Names the needle, the part the keyboard works. */
  needle: string;
  /** Read out with it. */
  help: string;
  /** Under the picture: with a mouse, with a finger, and while the keyboard has the needle. */
  hint: string;
  touchHint: string;
  keyHint: string;
  again: string;
  skip: string;
  place: (row: number, column: number) => string;
  bare: string;
  sewn: (thread: string) => string;
  open: (thread: string) => string;
  /** Said when the whole picture has been sewn again. */
  done: string;
}

export interface CrossStitchProps {
  /**
   * The picture. Either rows of text, one letter for each stitch, with a colour for each letter; or `{ pixels, cols }`, a
   * flat list of colours with null for bare cloth, which is what Pixel Editor gives.
   */
  pattern: StitchPattern;
  /** Describes the picture. */
  alt: string;
  /** A line stitched under the picture. Latin letters with all Vietnamese marks, digits and common signs. */
  text?: string;
  /** Its thread: a letter of `threads`, or a colour. Default the first thread. */
  textThread?: string;
  /** Any CSS colour. Default undyed linen, a little darker on dark pages. */
  cloth?: string;
  /** Bare cloth around the picture, in stitches. Default 4. */
  margin?: number;
  /** The least width in stitches, so the cloth keeps its size while `text` changes. */
  minCols?: number;
  /** A frayed edge, or cloth up to the edge of the box. Default "frayed". */
  edge?: "frayed" | "none";
  /** How much of the picture is sewn, 0 to 1. The needle sews on, or unpicks, when it changes. Default 1. */
  progress?: number;
  /** Sews itself in when it first comes into view. Default true. */
  sewIn?: boolean;
  /** Seconds that takes. Default 6. */
  seconds?: number;
  /** Seconds after which the needle sews what was unpicked by hand. 0 leaves it open. Default 1.6. */
  mend?: number;
  /** The needle can be used. Default true. */
  interactive?: boolean;
  /** The line under the picture: a hint, and the button that sews it again or skips to the end. Default true. */
  controls?: boolean;
  /** Called when the number of whole stitches in the cloth changes, at most ten times a second. */
  onSewnChange?: (sewn: number, total: number) => void;
  /** Every word, for another language. */
  labels?: Partial<CrossStitchLabels>;
  className?: string;
  /** Classes for the cloth: its size. Without a height it takes the shape of the picture. */
  clothClassName?: string;
}

// Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/cross-stitch-floral/cross-stitch-floral.tsx at 00caacd.

const LABELS: CrossStitchLabels = {
  needle: "Needle",
  help: "Arrow keys move the needle and sew what is open. Hold Shift to unpick on the way. Space turns one stitch over.",
  hint: "Hold to unpick, pass over a gap to sew",
  touchHint: "Drag sideways to unpick, or over a gap to sew",
  keyHint: "Arrows sew, Shift and arrows unpick, Space turns one",
  again: "Sew it again",
  skip: "Skip",
  place: (row, column) => `Row ${row}, column ${column}`,
  bare: "bare cloth",
  sewn: (thread) => `${thread}, sewn`,
  open: (thread) => `${thread}, open`,
  done: "Sewn",
};

const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;
function rgbOf(el: HTMLElement, css: string): Rgb {
  if (HEX.test(css)) {
    const h = css.length === 4 ? css.replace(/[\da-f]/gi, "$&$&") : css;
    return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as Rgb;
  }
  const [r, g, b] = resolveRgba(el, css);
  return [r, g, b];
}

interface Paints {
  colors: Rgb[];
  cloth: Rgb;
  key: string;
}

/** A finger has to move this far sideways before it is sewing and not scrolling, px. */
const SLOP = 7;

/**
 * CrossStitch: a picture made of thread. What is sewn is data, so a changed pattern only sews the stitches that changed.
 * The picture has its own text description; the needle over it is one stop for the keyboard.
 */
export function CrossStitch({
  pattern,
  alt,
  text = "",
  textThread,
  cloth,
  margin = 4,
  minCols = 0,
  edge = "frayed",
  progress = 1,
  sewIn = true,
  seconds = 6,
  mend = 1.6,
  interactive = true,
  controls = true,
  onSewnChange,
  labels,
  className,
  clothClassName,
}: CrossStitchProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const clothCanvas = useRef<HTMLCanvasElement>(null);
  const sheetCanvas = useRef<HTMLCanvasElement>(null);
  const topCanvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<StitchEngine | null>(null);
  const reduced = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const [keys, setKeys] = useState(false);
  const [said, setSaid] = useState("");
  const [paints, setPaints] = useState<Paints | null>(null);

  const key = patternKey(pattern);
  // An equal pattern in a new object is the same picture.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chart = useMemo(() => makeChart(pattern, text, textThread, minCols), [key, text, textThread, minCols]);
  const bare = Math.min(40, Math.max(1, Math.round(Number.isFinite(margin) ? margin : 4)));
  const share = Number.isFinite(progress) ? progress : 1;

  // The newest callbacks and choices, for listeners that are set once.
  const latest = useRef({ onSewnChange, sewIn, asked: false, done: words.done });
  useLayoutEffect(() => {
    latest.current = { ...latest.current, onSewnChange, sewIn, done: words.done };
  });

  useLayoutEffect(() => {
    const [a, b, c] = [clothCanvas.current, sheetCanvas.current, topCanvas.current];
    if (!a || !b || !c) return;
    const made = new StitchEngine(a, b, c, {
      onBusy: (on) => {
        setBusy(on);
        if (!on && latest.current.asked) {
          latest.current.asked = false;
          setSaid(latest.current.done);
        }
      },
      onSewn: (n, total) => latest.current.onSewnChange?.(n, total),
    });
    engine.current = made;
    return () => {
      made.destroy();
      engine.current = null;
    };
  }, []);

  // Colours as numbers: read again when the theme changes.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => {
      const colors = chart.threads.map((t) => rgbOf(el, t.color));
      const ground = rgbOf(el, "currentColor");
      const next = JSON.stringify([colors, ground]);
      setPaints((was) => (was?.key === next ? was : { colors, cloth: ground, key: next }));
    };
    read();
    return watchTheme(read);
  }, [chart, cloth]);

  // Colours of an earlier chart may be fewer than this one has threads; the next pass brings the right ones.
  const ready = paints !== null && paints.colors.length === chart.threads.length;
  useLayoutEffect(() => {
    if (!paints || !ready) return;
    engine.current?.configure({ chart, colors: paints.colors, cloth: paints.cloth, margin: bare, fray: edge === "frayed", progress: share, seconds, mend, still: reduced });
  }, [chart, paints, ready, bare, edge, share, seconds, mend, reduced]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    // The pixels the box really covers on the screen: a width of 400.5 would blur every stitch a little.
    const fit = () => {
      // Paper gets the picture as it was drawn, scaled.
      if (window.matchMedia("print").matches) return;
      const r = el.getBoundingClientRect();
      const d = window.devicePixelRatio || 1;
      engine.current?.resize(Math.round(r.right * d) - Math.round(r.left * d), Math.round(r.bottom * d) - Math.round(r.top * d), d * drawScale(el));
    };
    fit();
    const ro = new ResizeObserver(fit);
    try {
      ro.observe(el, { box: "device-pixel-content-box" });
    } catch {
      ro.observe(el);
    }
    window.addEventListener("resize", fit);
    // A window moved to a screen of another density keeps its size.
    let screenOf: MediaQueryList | null = null;
    const follow = () => {
      screenOf?.removeEventListener("change", follow);
      screenOf = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      screenOf.addEventListener("change", follow);
      fit();
    };
    follow();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
      screenOf?.removeEventListener("change", follow);
    };
  }, []);

  // It starts when a good part of it is on screen, and stands still while none of it is.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let on = false;
    const apply = () => engine.current?.show(on && document.visibilityState !== "hidden");
    const begin = () => engine.current?.start(!latest.current.sewIn);
    if (!latest.current.sewIn || typeof IntersectionObserver === "undefined") engine.current?.start(true);
    if (typeof IntersectionObserver === "undefined") {
      on = true;
      apply();
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        on = e.isIntersecting;
        apply();
        if (on && (e.intersectionRatio >= 0.4 || e.intersectionRect.height >= window.innerHeight * 0.4) && document.visibilityState !== "hidden") begin();
      },
      { threshold: [0, 0.2, 0.4, 0.6] },
    );
    io.observe(el);
    const seen = () => {
      apply();
      // A tab opened in the background starts when it is looked at.
      if (document.visibilityState !== "hidden") {
        io.unobserve(el);
        io.observe(el);
      }
    };
    // Paper gets the whole picture.
    const print = () => engine.current?.print();
    const printed = () => engine.current?.printed();
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("beforeprint", print);
    window.addEventListener("afterprint", printed);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("beforeprint", print);
      window.removeEventListener("afterprint", printed);
    };
  }, []);

  /* ── The pointer is the needle ── */
  const press = useRef<{ id: number; touch: boolean; x: number; y: number; on: boolean } | null>(null);
  const at = (e: { clientX: number; clientY: number }) => {
    const r = box.current?.getBoundingClientRect();
    const cv = sheetCanvas.current;
    if (!r || !cv || !r.width || !r.height) return null;
    return { x: ((e.clientX - r.left) / r.width) * cv.width, y: ((e.clientY - r.top) / r.height) * cv.height };
  };
  const drop = () => {
    const p = press.current;
    if (!p) return;
    press.current = null;
    if (p.on) engine.current?.cancel();
    if (p.touch) engine.current?.point(null);
  };
  useEffect(() => {
    const away = () => {
      const p = press.current;
      press.current = null;
      if (p?.on) engine.current?.cancel();
      engine.current?.point(null);
    };
    window.addEventListener("blur", away);
    return () => window.removeEventListener("blur", away);
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const p = at(e);
    if (!p || e.button !== 0 || !e.isPrimary || press.current) return;
    setKeys(false);
    engine.current?.keys(false);
    const touch = e.pointerType !== "mouse";
    if (touch) {
      // It may be the start of a scroll: nothing happens until the finger goes sideways or lifts.
      press.current = { id: e.pointerId, touch, x: e.clientX, y: e.clientY, on: false };
      return;
    }
    if (!engine.current?.press()) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { id: e.pointerId, touch, x: e.clientX, y: e.clientY, on: true };
    engine.current.point(p, "unpick");
  };
  const begin = (p: { x: number; y: number }, held: NonNullable<typeof press.current>) => {
    const e = engine.current;
    if (!e) return false;
    if (!e.press()) {
      press.current = null;
      return false;
    }
    held.on = true;
    e.point(p, "either");
    return true;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = at(e);
    const held = press.current;
    if (!p || !e.isPrimary) return;
    if (held && held.id === e.pointerId) {
      if (!held.on) {
        if (Math.abs(e.clientX - held.x) < SLOP || Math.abs(e.clientX - held.x) < Math.abs(e.clientY - held.y)) return;
        const from = at({ clientX: held.x, clientY: held.y });
        if (from && !begin(from, held)) return;
      }
      // Every point the browser has, so a quick stroke is a line.
      const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const c of all.length ? all : [e.nativeEvent]) {
        const q = at(c);
        if (q) engine.current?.point(q, held.touch ? "either" : "unpick");
      }
      return;
    }
    if (e.pointerType === "mouse" && e.buttons === 0) engine.current?.point(p, "sew");
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const held = press.current;
    if (!held || held.id !== e.pointerId) return;
    const p = at(e);
    if (!held.on && p && !begin(p, held)) return;
    press.current = null;
    engine.current?.release();
    if (held.touch) engine.current?.point(null);
  };

  /* ── The keyboard is the needle ── */
  const read = () => {
    const w = engine.current?.where();
    if (!w) return;
    setSaid(`${words.place(w.y + 1, w.x + 1)}, ${w.thread === null ? words.bare : w.sewn ? words.sewn(w.thread) : words.open(w.thread)}`);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && press.current) {
      e.preventDefault();
      e.stopPropagation();
      return drop();
    }
    if (e.metaKey || e.ctrlKey || e.altKey || press.current) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step && e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (busy) return engine.current?.skip();
    setKeys(true);
    engine.current?.keys(true);
    if (step) engine.current?.step(step[0] ?? 0, step[1] ?? 0, e.shiftKey);
    else if (!e.repeat) engine.current?.flip();
    read();
  };

  return (
    <figure data-su-cross-stitch="" data-state={busy ? "sewing" : "rest"} className={cn("m-0 w-full min-w-0", className)}>
      {/* A picture is not mirrored on a right-to-left page. */}
      <div
        ref={box}
        dir="ltr"
        className={cn("relative isolate w-full overflow-clip forced-color-adjust-none text-[#f4efe5] dark:text-[#e2d9c8]", clothClassName)}
        style={{ aspectRatio: `${chart.cols + bare * 2} / ${chart.rows + bare * 2}`, color: cloth } as CSSProperties}
      >
        {paints ? null : <div aria-hidden="true" className={cn("absolute bg-current", edge === "frayed" ? "inset-2" : "inset-0")} />}
        <canvas ref={clothCanvas} role="img" aria-label={alt} width={1} height={1} className="absolute inset-0 block size-full" />
        <canvas ref={sheetCanvas} aria-hidden="true" width={1} height={1} className="absolute inset-0 block size-full print:hidden" />
        <canvas ref={topCanvas} aria-hidden="true" width={1} height={1} className="pointer-events-none absolute start-0 top-0 block print:hidden" />
        {interactive ? (
          <div
            role="application"
            aria-label={words.needle}
            aria-describedby={`${id}-help`}
            tabIndex={0}
            className={cn("absolute inset-0 touch-pan-y touch-pinch-zoom rounded-[3px] outline-offset-[-3px] select-none", focusRing, busy || reduced ? "cursor-default" : "cursor-none")}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={drop}
            onLostPointerCapture={drop}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse" && !press.current) engine.current?.point(null);
            }}
            onKeyDown={onKeyDown}
            onFocus={(e) => {
              if (!e.currentTarget.matches(":focus-visible")) return;
              setKeys(true);
              engine.current?.keys(true);
            }}
            onBlur={() => {
              drop();
              setKeys(false);
              engine.current?.keys(false);
            }}
          />
        ) : null}
      </div>
      {text.trim() ? <p className="sr-only">{text}</p> : null}
      {interactive ? (
        <p id={`${id}-help`} className="sr-only">
          {words.help}
        </p>
      ) : null}
      {controls ? (
        <div className="mt-2 flex min-h-8 items-center justify-between gap-3 text-[12.5px] leading-snug text-muted-foreground pointer-coarse:min-h-10 print:hidden">
          <p aria-hidden="true" className="m-0 min-w-0 text-pretty">
            {!interactive ? null : keys ? (
              words.keyHint
            ) : (
              <>
                <span className="pointer-coarse:hidden">{words.hint}</span>
                <span className="hidden pointer-coarse:inline">{words.touchHint}</span>
              </>
            )}
          </p>
          {reduced ? null : (
            <Button
              variant="ghost"
              size="sm"
              className="-me-2 flex-none"
              onClick={() => {
                setSaid("");
                if (busy) engine.current?.skip();
                else {
                  latest.current.asked = true;
                  engine.current?.again();
                }
              }}
            >
              {busy ? words.skip : words.again}
            </Button>
          )}
        </div>
      ) : null}
      <p role="status" className="sr-only">
        {said}
      </p>
    </figure>
  );
}

export default CrossStitch;

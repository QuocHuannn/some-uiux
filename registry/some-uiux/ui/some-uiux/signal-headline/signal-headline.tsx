"use client";
/** @registry name="signal-headline" type="ui" title="Signal Headline" description="A headline that comes in like a weak signal: coarse dither blocks that split into finer ones, letter by letter, until the real type stands there. The pointer scrambles it again where it passes, and it heals. The headline is real text in any language, and once it is clear nothing runs." */

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ShaderCanvas, type ShaderCanvasHandle, type ShaderFrame, type ShaderStatus } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { HEADLINE, HEADLINE_DRAWN, headlineFrame, headlineInk, headlineScale, measureHeadline, paintHeadline, watchHeadline } from "@/components/ui/some-uiux/headline-core/headline-canvas";
import { SIGNAL_FRAGMENT, WAVES } from "./signal-shader";

export interface SignalHeadlineHandle {
  /** Plays the arrival again. A clear headline breaks up first. */
  play: () => void;
}

export interface SignalHeadlineProps {
  /** The headline: text, or text with simple inline tags. When a plain text changes, the new one arrives the same way. */
  children: ReactNode;
  /** The heading level. Default "h2". */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  /** Length of the arrival in ms. Default 1700. */
  duration?: number;
  /** `view` (default): once, when it is first on screen. `mount`: at once. `manual`: only through `ref.play()`; until then the headline just stands there. */
  start?: "view" | "mount" | "manual";
  /** How clear the signal is, 0 (only blocks) to 1 (the plain headline), to hold it half way or to drive it from a scroll or a slider. A change glides at the pace of `duration`. Left out, it always becomes clear. */
  progress?: number;
  /** Size of the coarsest blocks in CSS px; rounded to 4, 8, 16 or 32. Left out, they follow the text size. */
  cell?: number;
  /** Colour of the edge that is coming into focus. Default the theme's `--su-brand`, else "chart-1". "transparent" keeps it in the text colour. */
  accent?: string;
  /** The pointer scrambles the letters near it, and a press sends a ring through them. Default true. */
  interactive?: boolean;
  /** Called when the headline is clear after an arrival. Where nothing can be drawn or motion is reduced, it is clear at once. */
  onSettled?: () => void;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<SignalHeadlineHandle>;
}

const MIPMAPS = ["u_text"];
/** Space around the letters for the blocks and the haze, in CSS px. */
const BLEED = 24;
const HEAL_MS = 700;
/** How long clear letters take to break up before they arrive again. */
const DROP_MS = 260;
/** A blurred headline is worse than a slower one: more pixels than a background gets, up to three per CSS px. */
const MAX_DPR = 3;
const MAX_PIXELS = 5_000_000;

/** Where between two px of the screen the corner of `el` is. */
function spotOf(el: HTMLElement): string {
  const r = el.getBoundingClientRect();
  return [r.left, r.top].map((v) => ((((v * devicePixelRatio) % 1) + 1) % 1).toFixed(2)).join();
}

/**
 * SignalHeadline: the heading is ordinary HTML. While something moves (an arrival, the pointer over it) a canvas draws
 * the letters and the HTML ones are transparent; the moment it is clear again the HTML text takes over and the drawing
 * stops. Without WebGL2, or with reduced motion and no `progress`, the text is simply there.
 */
export function SignalHeadline({ children, as: Tag = "h2", duration = 1700, start = "view", progress, cell, accent = "var(--su-brand, var(--chart-1))", interactive = true, onSettled, className, style, ref }: SignalHeadlineProps) {
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const [near, setNear] = useState(false);
  const [mask, setMask] = useState<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<ShaderStatus>("idle");
  const [forced, setForced] = useState(false);
  // `waiting`: hidden until its first arrival starts. `live`: the canvas is drawing. `clear`: plain text.
  const [phase, setPhase] = useState<"waiting" | "live" | "clear">("clear");
  const words = typeof children === "string" || typeof children === "number" ? String(children) : null;
  const block = cell !== undefined && Number.isFinite(cell) && cell > 0 ? cell : null;
  const held = progress !== undefined && Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : null;
  // A held signal is a still picture, so reduced motion keeps it.
  const works = !forced && (!reduced || held !== null);
  // Where nothing can move there is no arrival to wait for.
  const plain = !works || reduced || status === "unsupported" || status === "error";
  const [inset, setInset] = useState("0");
  // The words the drawing is up to: new ones stay hidden until they are painted and arrive.
  const [said, setSaid] = useState(words);

  const sim = useRef({ raf: 0, last: 0, clock: 0, progress: 1, goal: 1, playing: false, drop: false, left: false, pointer: { x: 0, y: 0, k: 0, to: 0, r: 90, at: 0 }, waves: Array.from({ length: WAVES }, () => [0, 0, 0, 0]), next: 0, played: false, size: 80, span: [0, 1] as [number, number], rtl: false, dx: 0, dy: 0, spot: "", read: () => {} });
  const props = useRef({ duration, onSettled, works, plain, ready: false });
  useEffect(() => {
    props.current = { duration: Math.max(200, Number.isFinite(duration) ? duration : 1700), onSettled, works, plain, ready: !!mask && status === "ready" };
  });

  const wake = useCallback(() => {
    const s = sim.current;
    if (s.raf || !props.current.works || !props.current.ready || document.visibilityState === "hidden") return;
    const tick = (now: number) => {
      const p = s.pointer;
      // A frame's time can lie just before the moment it was asked for.
      const dt = Math.min(50, Math.max(0, now - s.last));
      // A pointer that rests lets the letters heal.
      if (p.to && now - p.at > HEAL_MS) p.to = 0;
      s.last = now;
      s.clock += dt / 1000;
      if (s.drop) {
        s.progress = Math.max(0, s.progress - dt / DROP_MS);
        s.drop = s.progress > 0;
      } else if (s.playing) {
        const step = dt / props.current.duration;
        s.progress = s.progress < s.goal ? Math.min(s.goal, s.progress + step) : Math.max(s.goal, s.progress - step);
        if (s.progress === s.goal) {
          s.playing = false;
          if (s.goal === 1) props.current.onSettled?.();
        }
      }
      p.k += (p.to - p.k) * (1 - Math.exp(-dt / (p.to > p.k ? 90 : 320)));
      if (p.to === 0 && p.k < 0.012) p.k = 0;
      let ring = false;
      for (const w of s.waves) {
        if ((w[3] ?? 0) <= 0) continue;
        w[2] = (w[2] ?? 0) + dt * 0.55;
        w[3] = Math.max(0, (w[3] ?? 0) - dt / 900);
        ring = true;
      }
      shader.current?.render();
      if (s.playing || p.to > 0 || p.k > 0 || ring) s.raf = requestAnimationFrame(tick);
      else {
        s.raf = 0;
        setPhase(s.progress < 1 ? "live" : "clear");
      }
    };
    // What stands above may have pushed the headline by part of a px since it was painted.
    if (root.current && spotOf(root.current) !== s.spot) s.read();
    s.last = performance.now();
    s.raf = requestAnimationFrame(tick);
    setPhase("live");
  }, []);

  /** `clear`: the letters are on screen now, so they break up instead of vanishing. */
  const play = useCallback(
    (clear: boolean) => {
      const s = sim.current;
      s.played = true;
      if (props.current.plain) {
        if (s.goal === 1) props.current.onSettled?.();
        return;
      }
      s.drop = clear && props.current.ready;
      if (!s.drop) s.progress = 0;
      s.playing = true;
      wake();
    },
    [wake],
  );
  useImperativeHandle(ref, () => ({ play: () => play(true) }), [play]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mq = matchMedia("(forced-colors: active)");
    const contrast = () => setForced(mq.matches);
    const io = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    contrast();
    mq.addEventListener("change", contrast);
    return () => {
      io.disconnect();
      mq.removeEventListener("change", contrast);
    };
  }, []);

  // Measure and paint the letters while the headline is near the screen.
  useEffect(() => {
    const el = root.current;
    const h = heading.current;
    const s = sim.current;
    if (!near && s.left) {
      s.left = false;
      props.current.onSettled?.();
    }
    if (!el || !h || !near || !works) return;
    const cv = document.createElement("canvas");
    let first = true;
    const measure = () => {
      const zoom = headlineScale(el);
      const box = el.getBoundingClientRect();
      const w = box.width / zoom;
      const height = box.height / zoom;
      if (!w || !height) return;
      const runs = measureHeadline(el, h);
      s.size = Math.max(16, ...runs.map((r) => r.style.size));
      s.span = runs.length ? [Math.min(...runs.map((r) => r.x)), Math.max(...runs.map((r) => r.x + r.width))] : [0, w];
      s.rtl = getComputedStyle(h).direction === "rtl";
      s.pointer.r = Math.min(130, Math.max(34, s.size * 0.8));
      // Never past the edge of the page, where it would make a phone scroll sideways.
      const bleed = Math.floor(Math.max(0, Math.min(BLEED, box.left / zoom, (document.documentElement.clientWidth - box.right) / zoom)));
      const ink = headlineInk(runs);
      const f = headlineFrame(el, { left: bleed, top: Math.max(BLEED, Math.ceil(2 - ink.top)), right: bleed, bottom: Math.max(BLEED, Math.ceil(ink.bottom - height + 2)) });
      s.dx = f.dx;
      s.dy = f.dy;
      s.spot = spotOf(el);
      setInset(f.inset);
      paintHeadline(cv, runs, f.width, f.height, Math.min(MAX_DPR, (devicePixelRatio || 1) * zoom), f.dx, f.dy);
      if (first) setMask(cv);
      else shader.current?.setUniforms({ u_text: cv });
      first = false;
    };
    s.read = measure;
    const stop = watchHeadline(el, h, measure);
    return () => {
      stop();
      s.read = () => {};
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      // Leaving half way counts as arrived: coming back shows the clear headline.
      s.left = s.playing && s.goal === 1;
      s.playing = s.drop = false;
      s.progress = s.goal;
      s.pointer.k = s.pointer.to = 0;
      for (const w of s.waves) w[3] = 0;
      setMask(null);
      setStatus("idle");
      setPhase("clear");
    };
  }, [near, works]);

  const ready = !!mask && status === "ready";
  useEffect(() => shader.current?.render(), [block]);

  // The first arrival, or the way to a new `progress`. Off screen the letters are held back until it begins. Letters that
  // were already read, because the page took long to start, break up first: they never just vanish.
  useEffect(() => {
    const el = root.current;
    const s = sim.current;
    s.goal = held ?? 1;
    if (!el || !works || !ready) return;
    let frame = 0;
    if (reduced || (s.progress === s.goal && (s.played || start === "manual"))) {
      s.progress = s.goal;
      frame = requestAnimationFrame(() => {
        setPhase(s.goal < 1 ? "live" : "clear");
        shader.current?.render();
      });
      return () => cancelAnimationFrame(frame);
    }
    if (s.played || start === "manual") {
      s.playing = true;
      frame = requestAnimationFrame(wake);
      return () => cancelAnimationFrame(frame);
    }
    const seen = !heading.current?.getAnimations?.().some((a) => a.playState === "running");
    if (start === "mount") {
      frame = requestAnimationFrame(() => play(seen));
      return () => cancelAnimationFrame(frame);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (s.played) return;
        if (e?.isIntersecting) play(seen && s.progress > 0);
        else {
          s.progress = 0;
          setPhase("waiting");
          shader.current?.render();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (!s.played) {
        s.progress = s.goal;
        setPhase("clear");
      }
    };
  }, [ready, works, reduced, held, start, play, wake]);

  useEffect(() => {
    if (plain && start !== "manual" && !sim.current.played) play(false);
  }, [plain, start, play]);

  // New words arrive like the first ones did.
  useEffect(() => {
    if (said === words) return;
    const s = sim.current;
    const arrives = s.played && start !== "manual";
    if (arrives && !props.current.plain) {
      s.playing = s.drop = false;
      s.progress = props.current.ready ? 0 : s.goal;
    }
    // After the new text has been measured and painted.
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        if (arrives) play(false);
        setSaid(words);
      });
    });
    return () => cancelAnimationFrame(id);
  }, [words, said, start, play]);

  useEffect(() => {
    const s = sim.current;
    if (visible) {
      if (s.playing || s.pointer.k > 0) wake();
    } else {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    }
  }, [visible, wake]);

  const onFrame = (f: ShaderFrame) => {
    const s = sim.current;
    f.setUniforms({
      u_clock: s.clock,
      u_progress: s.progress,
      u_size: s.size,
      // The coarsest blocks as a power of two: by default about seven to the height of the text.
      u_levels: Math.round(Math.min(5, Math.max(2, Math.log2(block ?? s.size / 7)))),
      u_span: [s.span[0] + s.dx, s.span[1] + s.dx],
      u_side: s.rtl ? 1 : 0,
      u_pointer: [s.pointer.x + s.dx, s.pointer.y + s.dy, s.pointer.k, s.pointer.r],
      u_waves: s.waves.map((w) => [(w[0] ?? 0) + s.dx, (w[1] ?? 0) + s.dy, w[2] ?? 0, w[3] ?? 0]),
    });
  };

  const place = (e: PointerEvent<HTMLDivElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const k = e.currentTarget.offsetWidth ? r.width / e.currentTarget.offsetWidth : 1;
    return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    // While text is being selected it holds still.
    if (!interactive || reduced || !ready || phase === "waiting" || (e.pointerType === "mouse" && e.buttons)) return;
    const p = sim.current.pointer;
    [p.x, p.y] = place(e);
    p.to = 1;
    p.at = performance.now();
    wake();
  };
  const calm = () => {
    sim.current.pointer.to = 0;
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    calm();
    if (!interactive || reduced || !ready || phase === "waiting" || e.button !== 0) return;
    const s = sim.current;
    const [x, y] = place(e);
    s.waves[s.next] = [x, y, 0, 0.9];
    s.next = (s.next + 1) % WAVES;
    wake();
  };

  const uniforms = useMemo(() => mask && { u_text: mask, u_ink: "currentcolor", u_accent: accent }, [mask, accent]);
  const drawing = ready && (phase !== "clear" || (said !== words && start !== "manual"));

  return (
    <div ref={root} data-su-signal="" data-state={drawing ? (phase === "clear" ? "waiting" : phase) : "clear"} onPointerMove={onPointerMove} onPointerLeave={calm} onPointerCancel={calm} onPointerDown={onPointerDown} className={cn("relative isolate", className)} style={style}>
      {uniforms ? (
        <div aria-hidden="true" className={cn("pointer-events-none absolute -z-10 print:hidden", !drawing && "invisible")} style={{ inset }}>
          <ShaderCanvas ref={shader} fragment={SIGNAL_FRAGMENT} uniforms={uniforms} mipmaps={MIPMAPS} maxDpr={MAX_DPR} maxPixelCount={MAX_PIXELS} speed={0} onFrame={onFrame} onStatus={setStatus} className="size-full [&>div]:!transition-none" />
        </div>
      ) : null}
      <Tag
        ref={heading}
        className={cn(
          HEADLINE,
          // Above the fold the text is in the page before the drawing is ready: held back for a moment, by CSS alone.
          start !== "manual" && "motion-safe:animate-[su-signal-hold_550ms_step-end]",
          drawing && HEADLINE_DRAWN,
        )}
      >
        {children}
      </Tag>
    </div>
  );
}

export default SignalHeadline;

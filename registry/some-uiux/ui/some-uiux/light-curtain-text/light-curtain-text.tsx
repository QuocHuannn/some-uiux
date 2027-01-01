"use client";
/** @registry name="light-curtain-text" type="ui" title="Light Curtain Text" description="A headline cut into fine upright slats. When its words change, light passes through: the slats turn, throw rays upwards and close again on the new words. It also opens under the pointer, on keyboard focus and once when it is first seen. Between those moments it is ordinary type, and nothing runs." */

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { HEADLINE, HEADLINE_DRAWN, headlineFrame, headlineInk, headlineScale, measureHeadline, paintHeadline, watchHeadline, type HeadlineFrame, type HeadlineRun } from "@/components/ui/some-uiux/headline-core/headline-canvas";
import { ShaderCanvas, type ShaderCanvasHandle, type ShaderFrame, type ShaderStatus } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { CURTAIN_FRAGMENT } from "./curtain-shader";

export interface LightCurtainTextHandle {
  /** Lets the light pass once. */
  play: () => void;
}

export interface LightCurtainTextProps {
  /** The headline: text, or text with simple inline tags. When its words change, the light passes and the new ones stand behind it. */
  children: ReactNode;
  /** The heading level, or a plain element. Default "h2". */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "div";
  /** `view` (default): the light passes once when the headline is first on screen. `manual`: only through `ref.play()`, a change of words, the pointer or focus. */
  start?: "view" | "manual";
  /** Holds the light still at a place across the headline, 0 (where reading starts) to 1, as a still picture. Left out again, it goes on from there. */
  hold?: number;
  /** Time for the light to cross the headline, in ms. Default 1500. */
  duration?: number;
  /** How far the rays rise over the letters, 0 (none) to 2. Default 1. */
  rays?: number;
  /** Width of a slat in CSS px, 2 to 24. Left out, it follows the text size. */
  slat?: number;
  /** The light at the letters, and at the ends of the rays. Theme tokens, CSS variables or any CSS colours. */
  colors?: readonly [near: string, far: string];
  /** The slats open under the pointer, and where a finger taps. Default true. */
  interactive?: boolean;
  /** Called when the light has passed and the type is solid again. At once where nothing can move. */
  onSettled?: () => void;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<LightCurtainTextHandle>;
}

const LIGHT = ["var(--su-brand, var(--chart-1, oklch(0.585 0.2 277)))", "var(--chart-5, oklch(0.62 0.19 20))"] as const;
/** Space beside and under the letters, in CSS px: marks below the line and slanted strokes reach there. */
const BLEED = 24;
/** The longest ray at `rays` 1, with what a slat rises itself, in text sizes. */
const REACH = 1.2;
/** Half the width of the light, in text sizes. */
const BAND = 1.5;
const HEAL_MS = 650;
/** How long what stands below takes to make room for more lines, or to close up after fewer. */
const ROOM_MS = 320;
const MIPMAPS = ["u_text", "u_before"];
/** A blurred headline is worse than a slower one: more pixels than a background gets, up to three per CSS px. */
const MAX_DPR = 3;
const MAX_PIXELS = 5_000_000;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const given = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v);

/**
 * LightCurtainText: the heading is ordinary HTML. Only while light is in it does a canvas draw the letters and are the
 * HTML ones transparent; then the HTML text takes over again and the drawing stops. Without WebGL2, with forced colours
 * and with reduced motion the text is simply there.
 */
export function LightCurtainText({ children, as: Tag = "h2", start = "view", hold, duration = 1500, rays = 1, slat, colors = LIGHT, interactive = true, onSettled, className, style, ref }: LightCurtainTextProps) {
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement & HTMLParagraphElement & HTMLDivElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const [near, setNear] = useState(false);
  const [mask, setMask] = useState<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<ShaderStatus>("idle");
  const [forced, setForced] = useState(false);
  const [lit, setLit] = useState(false);
  const [frame, setFrame] = useState<HeadlineFrame | null>(null);
  const held = given(hold) ? clamp(hold, 0, 1) : null;
  const length = given(rays) ? clamp(rays, 0, 2) : 1;
  const pitch = given(slat) && slat > 0 ? clamp(slat, 2, 24) : null;
  // Light that stands still is a still picture, so reduced motion keeps it.
  const works = !forced && (!reduced || held !== null);
  const plain = !works || reduced || status === "unsupported" || status === "error";

  const sim = useRef({
    raf: 0,
    last: 0,
    /** The two fronts leave `from` together; `way` is how far they got, 0 to 1. */
    from: 0,
    way: 0,
    playing: false,
    hurry: 1,
    /** The light that is held: its place and how bright it is. */
    at: NaN,
    power: 0,
    /** The slats carry other words on their back. */
    turn: false,
    turned: 0,
    queued: false,
    pointer: { x: 0, y: 0, k: 0, to: 0, at: 0 },
    played: false,
    /** What is painted as the words of now, and as the ones before. */
    words: "",
    runs: [] as HeadlineRun[],
    old: [] as HeadlineRun[],
    /** How tall the words of now are on their own. */
    height: 0,
    /** Holds the height of the headline, or moves it, while it is not the one of the words in the page. */
    room: null as Animation | null,
    /** Where that height goes, and whether it is still growing. */
    tall: 0,
    opening: false,
    own: 0,
    width: 0,
    ink: "",
    size: 80,
    middle: 0,
    span: [0, 1] as [number, number],
    rtl: false,
    side: 0,
    top: 0,
    text: null as HTMLCanvasElement | null,
    before: null as HTMLCanvasElement | null,
  });
  const props = useRef({ duration: 1500, onSettled, works, plain, held, rays: length, ready: false });
  const ready = !!mask && status === "ready";
  useLayoutEffect(() => {
    props.current = { duration: Math.max(300, given(duration) ? duration : 1500), onSettled, works, plain, held, rays: length, ready };
  });

  /** Called when the heading may have other words than the picture. */
  const change = useRef(() => {});
  /** Called when there is room for the new words. */
  const settle = useRef(() => {});

  const free = useCallback(() => {
    const s = sim.current;
    s.room?.cancel();
    s.room = null;
    s.opening = false;
    s.tall = 0;
  }, []);

  /**
   * The new words can need more lines or fewer. What stands below makes room before the light gets there, and closes up
   * once it has passed: no line, old or new, ever lies across it. `pass`: the light takes new words now; `hold`: it is
   * still busy with others; `done`: it has passed. An animation leaves the heights alone that a parent has set.
   */
  const fit = useCallback(
    (step: "pass" | "hold" | "done") => {
      const el = root.current;
      const s = sim.current;
      if (!el) return;
      const high = () => el.getBoundingClientRect().height / headlineScale(el);
      const now = s.room ? high() : s.height;
      const before = s.tall;
      free();
      const own = (s.own = high());
      const tall = step === "done" ? own : step === "hold" ? Math.max(before, now) : Math.max(s.height, own, now);
      // Words that are there already cannot wait for their room.
      if ((Math.abs(tall - now) <= 1 && Math.abs(tall - own) <= 1) || (step === "done" && own > now)) return;
      const range = [`${now}px`, `${tall}px`];
      const room = el.animate({ minHeight: range, maxHeight: range }, { duration: Math.abs(tall - now) > 1 ? ROOM_MS : 0, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
      s.room = room;
      s.tall = tall;
      s.opening = tall > now + 1;
      room.onfinish = () => {
        if (s.room !== room) return;
        s.opening = false;
        if (Math.abs(tall - own) <= 1) free();
        if (step !== "done") settle.current();
      };
    },
    [free],
  );

  /** Reads the headline and paints it, and the words before it while they are still on the slats. */
  const paint = useCallback((read: boolean) => {
    const el = root.current;
    const h = heading.current;
    const s = sim.current;
    if (!el || !h || !s.text || !s.before) return false;
    const zoom = headlineScale(el);
    const r = el.getBoundingClientRect();
    const w = r.width / zoom;
    // While there is still room to be made, the picture is already as tall as it will be.
    const height = Math.max(r.height / zoom, s.opening ? s.tall : 0);
    if (!w || !height) return false;
    if (s.turn && s.width && Math.abs(w - s.width) > 1) {
      // Another width sets the text anew, and the old words cannot be set again: the light is done.
      s.turn = false;
      s.way = 1;
    }
    s.width = w;
    // A theme that changes on the way recolours the old words too.
    const ink = getComputedStyle(h).color;
    if (s.turn && ink !== s.ink) s.old = s.old.map((q) => (q.style.color === s.ink ? { ...q, style: { ...q.style, color: ink } } : q));
    s.ink = ink;
    const runs = measureHeadline(el, h);
    if (read) {
      s.runs = runs;
      s.words = h.textContent ?? "";
      s.height = s.room ? s.own : height;
    }
    s.size = Math.max(12, ...runs.map((q) => q.style.size));
    // The light has to pass the old words too, which can stand on the other side.
    const all = s.turn ? [...runs, ...s.old] : runs;
    s.span = all.length ? [Math.min(...all.map((q) => q.x)), Math.max(...all.map((q) => q.x + q.width))] : [0, w];
    s.middle = height / 2;
    s.rtl = getComputedStyle(h).direction === "rtl";
    // Never past the edge of the page, where it would make a phone scroll sideways.
    const side = Math.floor(Math.max(0, Math.min(BLEED, r.left / zoom, (document.documentElement.clientWidth - r.right) / zoom)));
    const reach = headlineInk(all);
    // The light lifts the letters a little.
    const top = Math.ceil(Math.max(s.size * REACH * Math.max(0.2, props.current.rays), s.size * 0.08 + 2 - reach.top));
    const f = headlineFrame(el, { left: side, top, right: side, bottom: Math.max(BLEED, Math.ceil(reach.bottom - height + 2)) + height - r.height / zoom });
    s.side = f.dx;
    s.top = f.dy;
    setFrame((b) => (b && b.inset === f.inset && b.width === f.width && b.height === f.height ? b : f));
    const { width: wide, height: high } = f;
    // No finer than it is drawn: a long text on a dense screen would be a picture too large for some phones.
    const scale = Math.min(MAX_DPR, (devicePixelRatio || 1) * zoom, Math.sqrt(MAX_PIXELS / (wide * high)));
    paintHeadline(s.text, s.runs, wide, high, scale, s.side, s.top);
    if (s.turn) paintHeadline(s.before, s.old, wide, high, scale, s.side, s.top);
    shader.current?.setUniforms(s.turn ? { u_text: s.text, u_before: s.before } : { u_text: s.text });
    return true;
  }, []);

  const wake = useCallback(() => {
    const s = sim.current;
    if (s.raf || !props.current.works || !props.current.ready || document.visibilityState === "hidden") return;
    const tick = (now: number) => {
      const p = s.pointer;
      const o = props.current;
      const dt = Math.min(50, Math.max(0, now - s.last));
      s.last = now;
      if (s.playing) {
        // The same speed wherever it starts: from the middle it has half the way.
        const reach = s.size * BAND;
        const full = s.span[1] - s.span[0] + 2 * reach;
        const most = Math.max(s.from - s.span[0], s.span[1] - s.from) + reach;
        const way = Math.min(1, s.way + ((dt * s.hurry) / o.duration) * clamp(full / most, 1, 1.7));
        // It waits at the first letter until there is room for the new words.
        if (!s.opening || !reached(s, way)) s.way = way;
        s.turned = s.turn ? Math.min(1, s.turned + dt / 140) : 0;
        if (s.way === 1) {
          s.playing = s.turn = false;
          s.way = s.power = s.turned = 0;
          s.hurry = 1;
          s.at = NaN;
          if (s.queued) {
            s.queued = false;
            change.current();
          } else {
            fit("done");
            paint(true);
            o.onSettled?.();
          }
        }
      } else {
        const goal = o.held === null ? 0 : 1;
        s.power += (goal - s.power) * (1 - Math.exp(-dt / 160));
        if (Math.abs(goal - s.power) < 0.004) s.power = goal;
        if (o.held !== null) {
          const to = place(s, o.held);
          s.at = Number.isNaN(s.at) ? to : s.at + (to - s.at) * (1 - Math.exp(-dt / 110));
          if (Math.abs(to - s.at) < 0.1) s.at = to;
        }
      }
      // A pointer that rests lets the slats close.
      if (p.to && now - p.at > HEAL_MS) p.to = 0;
      p.k += (p.to - p.k) * (1 - Math.exp(-dt / (p.to > p.k ? 90 : 260)));
      if (p.to === 0 && p.k < 0.01) p.k = 0;
      if (p.to === 1 && p.k > 0.995) p.k = 1;
      shader.current?.render();
      const held = o.held;
      const gliding = held !== null && !s.playing && (s.power < 1 || s.at !== place(s, held));
      if (s.playing || gliding || (held === null && s.power > 0) || p.to > 0 || p.k > 0) s.raf = requestAnimationFrame(tick);
      else {
        s.raf = 0;
        setLit(held !== null);
      }
    };
    s.last = performance.now();
    s.raf = requestAnimationFrame(tick);
    setLit(true);
  }, [paint, fit]);

  /** Sends the light through: from where it stands, or from where reading starts. */
  const send = useCallback(() => {
    const s = sim.current;
    s.played = true;
    const edge = s.size * BAND;
    s.from = s.power > 0.15 && !Number.isNaN(s.at) ? s.at : s.rtl ? s.span[1] + edge : s.span[0] - edge;
    s.way = 0;
    s.power = 1;
    s.playing = true;
    wake();
  }, [wake]);

  const play = useCallback(() => {
    const s = sim.current;
    s.played = true;
    if (props.current.plain) props.current.onSettled?.();
    else if (props.current.ready && !s.playing) {
      // What a parent changed since, such as a colour or a weight, is not told to anyone: look again.
      paint(true);
      send();
    }
  }, [paint, send]);
  useImperativeHandle(ref, () => ({ play }), [play]);

  useLayoutEffect(() => {
    change.current = () => {
      const s = sim.current;
      const h = heading.current;
      if (!h || h.textContent === s.words) return;
      if (!props.current.ready || props.current.plain) {
        if (paint(true)) shader.current?.render();
        return;
      }
      if (s.playing) {
        // The light is on its way with other words: it hurries up, and comes back for these.
        s.queued = true;
        s.hurry = 2.6;
        fit("hold");
        paint(false);
        return;
      }
      s.old = s.runs;
      s.turn = true;
      s.turned = 0;
      s.width = 0;
      fit("pass");
      if (!paint(true)) return;
      send();
      shader.current?.render();
    };
    settle.current = () => {
      if (paint(!sim.current.queued)) shader.current?.render();
    };
  }, [paint, send, fit]);
  // After every render and before it is painted, so that the new words never show in full first.
  useLayoutEffect(() => change.current());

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
    if (!el || !h || !near || !works) return;
    s.text = document.createElement("canvas");
    s.before = document.createElement("canvas");
    let first = true;
    const measure = () => {
      if (!first && h.textContent !== s.words) {
        change.current();
        if (s.queued || s.turn) return;
      }
      // Every frame of the room that opens would paint the same letters again.
      if (s.opening && Math.abs(el.getBoundingClientRect().width / headlineScale(el) - s.width) <= 1) return;
      if (!paint(!s.queued)) return;
      if (first) setMask(s.text);
      first = false;
    };
    const stop = watchHeadline(el, h, measure);
    return () => {
      stop();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      // Leaving half way counts as passed: coming back shows solid type.
      if (s.playing) props.current.onSettled?.();
      free();
      s.playing = s.turn = s.queued = false;
      s.way = s.turned = s.power = 0;
      s.hurry = 1;
      s.at = NaN;
      s.pointer.k = s.pointer.to = 0;
      s.text = s.before = null;
      setMask(null);
      setStatus("idle");
      setLit(false);
    };
  }, [near, works, paint, free]);

  // Light that is held, moved or let go.
  useEffect(() => {
    const s = sim.current;
    if (!ready) return;
    let frame = 0;
    if (reduced) {
      free();
      s.playing = s.turn = s.queued = false;
      s.power = held === null ? 0 : 1;
      frame = requestAnimationFrame(() => {
        if (held !== null) s.at = place(s, held);
        setLit(held !== null);
        shader.current?.render();
      });
    } else if (held !== null) {
      s.played = true;
      frame = requestAnimationFrame(wake);
    } else if (s.power > 0 && !s.playing) frame = requestAnimationFrame(send);
    return () => cancelAnimationFrame(frame);
  }, [held, ready, reduced, wake, send, free]);

  // The first pass, once.
  useEffect(() => {
    const el = root.current;
    const s = sim.current;
    if (!el || !ready || start !== "view" || held !== null || s.played) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting || s.played) return;
        io.disconnect();
        play();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready, start, held, play]);
  useEffect(() => {
    if (plain && start === "view" && held === null && !sim.current.played) play();
  }, [plain, start, held, play]);

  useEffect(() => {
    const s = sim.current;
    if (visible) {
      if (s.playing || s.pointer.k > 0 || s.power > 0) wake();
    } else {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    }
  }, [visible, wake]);

  useEffect(() => {
    if (ready) paint(!sim.current.queued);
    else free();
    shader.current?.render();
  }, [ready, length, pitch, className, paint, free]);

  // A headline inside a link or a button lights up when that gets the keyboard's focus.
  useEffect(() => {
    const host = root.current?.parentElement?.closest("a, button");
    if (!host) return;
    const focus = () => {
      if (host.matches(":focus-visible")) play();
    };
    host.addEventListener("focus", focus);
    return () => host.removeEventListener("focus", focus);
  }, [play]);

  const onFrame = (f: ShaderFrame) => {
    const s = sim.current;
    const edge = s.size * BAND;
    const held = Number.isNaN(s.at) ? 0 : s.at;
    const fronts = s.playing ? frontsOf(s, s.way) : [held, held];
    // Whole canvas px, so that every slat is equally wide.
    const px = Math.max(2, Math.round((pitch ?? clamp(s.size * 0.046, 2.5, 7)) * f.pixelRatio)) / f.pixelRatio;
    f.setUniforms({
      u_front: fronts.map((x) => x + s.side),
      u_band: edge,
      u_power: s.playing ? 1 : s.power,
      // Never 0 on the way, or the first frame would show the new words in full.
      u_turn: s.turn ? Math.max(0.001, s.turned) : 0,
      u_pointer: [s.pointer.x + s.side, s.pointer.y + s.top, s.pointer.k, clamp(s.size * 1.05, 40, 130)],
      u_size: s.size,
      u_middle: s.middle + s.top,
      u_slat: px,
      u_rays: length,
      u_lean: s.rtl ? -0.14 : 0.14,
    });
  };

  const touch = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const k = e.currentTarget.offsetWidth ? r.width / e.currentTarget.offsetWidth : 1;
    const p = sim.current.pointer;
    p.x = (e.clientX - r.left) / k;
    p.y = (e.clientY - r.top) / k;
    p.to = 1;
    p.at = performance.now();
    if (!sim.current.raf) paint(true);
    wake();
  };
  const able = interactive && !reduced && ready;
  const close = () => {
    sim.current.pointer.to = 0;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    // While text is being selected it holds still. A finger that moves is scrolling.
    if (able && e.pointerType === "mouse" && !e.buttons) touch(e);
  };
  const onPointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    // A finger leaves as soon as it is lifted: what it opened closes by itself.
    if (e.pointerType === "mouse") close();
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (able && e.pointerType !== "mouse" && e.isPrimary) touch(e);
    else close();
  };
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    if (e.target.matches(":focus-visible")) play();
  };

  const [nearColor, farColor] = colors;
  const uniforms = useMemo(() => mask && { u_text: mask, u_ink: "currentcolor", u_near: nearColor, u_far: farColor }, [mask, nearColor, farColor]);
  const drawing = ready && lit;

  return (
    <div ref={root} data-su-curtain="" data-state={drawing ? "light" : "solid"} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} onPointerCancel={close} onPointerDown={onPointerDown} onFocus={onFocus} className={cn("relative isolate", className)} style={style}>
      {uniforms ? (
        <div aria-hidden="true" className={cn("pointer-events-none absolute -z-10 print:hidden", !drawing && "invisible")} style={frame ? { left: -frame.dx, top: -frame.dy, width: frame.width, height: frame.height } : undefined}>
          <ShaderCanvas ref={shader} fragment={CURTAIN_FRAGMENT} uniforms={uniforms} mipmaps={MIPMAPS} maxDpr={MAX_DPR} maxPixelCount={MAX_PIXELS} speed={0} onFrame={onFrame} onStatus={setStatus} className="size-full [&>div]:!transition-none" />
        </div>
      ) : null}
      <Tag ref={heading} className={cn(HEADLINE, drawing && HEADLINE_DRAWN)}>
        {children}
      </Tag>
    </div>
  );
}

/** Where the two fronts of the light are after this much of their way. */
function frontsOf(s: { from: number; span: [number, number]; size: number }, way: number): [number, number] {
  const edge = s.size * BAND;
  const e = 0.45 * way + 0.55 * way * way * (3 - 2 * way);
  return [s.from + (Math.min(s.from, s.span[0] - edge) - s.from) * e, s.from + (Math.max(s.from, s.span[1] + edge) - s.from) * e];
}

/** Would the first new letter show by then? No two slats turn at quite the same moment. */
function reached(s: { from: number; span: [number, number]; size: number }, way: number): boolean {
  const [a, b] = frontsOf(s, way);
  const early = s.size * BAND * 0.2;
  return b > s.span[0] - early && a < s.span[1] + early;
}

/** Where a share of the way across the headline is, in the host's CSS px, from the side reading starts on. */
function place(s: { span: [number, number]; rtl: boolean }, share: number): number {
  const k = s.rtl ? 1 - share : share;
  return s.span[0] + (s.span[1] - s.span[0]) * k;
}

export default LightCurtainText;

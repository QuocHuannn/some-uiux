"use client";
/** @registry name="prowling-letters" type="ui" title="Prowling Letters" description="A headline cut out of paper with a heron standing behind it. It follows the pointer with its eye and head, looks through the gaps between the letters, stalks along the line and strikes a letter, which rocks and settles. Any text in your own font, marks included; it stays a real heading." */

/**
 * ProwlingLetters: the heading is ordinary HTML and lays out as always. Its letters are measured, cut out of paper from
 * the page's own font and drawn on a canvas in the same places, with a heron between them and the page. The HTML text
 * stays on top, transparent, to be read, selected and copied. Frames run only while something moves.
 */
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { HEADLINE, HEADLINE_DRAWN, headlineFrame, headlineScale, measureHeadline, watchHeadline } from "@/components/ui/some-uiux/headline-core/headline-canvas";
import { drawHeronBody, drawHeronHead, drawHeronLegs, type HeronColors } from "./heron-draw";
import { HeronRig, type RigPointer } from "./heron-rig";
import { cutHeadline, findPeepholes, type PaperLetter } from "./paper-letters";

export interface ProwlingLettersHandle {
  /** Calls the heron: it goes to this word and strikes it, or to a letter of its own choice. */
  call: (word?: string) => void;
}

export interface ProwlingColors {
  /** The paper of the letters. Default: the colour of the text, inline tags included. */
  letters?: string;
  /** Back and wings; the darker feathers are mixed from it. */
  plumage?: string;
  /** Neck, face and breast. */
  pale?: string;
  beak?: string;
  eye?: string;
}

export interface ProwlingLettersProps {
  /** The headline: text, or text with simple inline tags such as em. */
  children: ReactNode;
  /** The heading level. Default "h2". */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p";
  /** The side of the first line where it waits. Default "end". */
  side?: "start" | "center" | "end";
  /** A word it likes best: it waits behind this one instead. */
  word?: string;
  colors?: ProwlingColors;
  /** false: the letters and the heron as a still picture. Default true. */
  active?: boolean;
  /** Once, when it is first on screen, it wakes, looks round and tries a letter. Default true. */
  greet?: boolean;
  /** Called when its beak meets a letter. */
  onStrike?: (letter: string, index: number) => void;
  /** Name of the button on the heron that calls it. null leaves the button out. Default "Call the heron". */
  callLabel?: string | null;
  /** On the root. Set size, weight, line height and alignment here; the heading takes them over. */
  className?: string;
  style?: CSSProperties;
  ref?: Ref<ProwlingLettersHandle>;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** Room beside the headline for beak and tail, in em. */
const ROOM = 0.95;
/** From the first baseline up to the tip of the raised crest, and from the last one down to the toes, in em. */
const TALL = 2.2;
const DEEP = 0.27;
const MAX_PIXELS = 7_000_000;
const DOZE_MS = 7000;
const ROLES = ["back", "wing", "quill", "pale", "paleShade", "dark", "beak", "beakShade", "eye", "leg", "letters"] as const;
const mix = (a: string, share: number, b: string) => `color-mix(in oklab, ${a} ${share}%, ${b})`;

/** The colours of every sheet of paper, as CSS. The browser works them out, so tokens and themes count. */
function palette(c: ProwlingColors | undefined): Record<(typeof ROLES)[number], string> {
  const back = c?.plumage ?? mix("var(--su-brand, var(--chart-1))", 30, "var(--muted-foreground)");
  const pale = c?.pale ?? mix(back, 15, "white");
  const beak = c?.beak ?? "var(--chart-4)";
  return { back, wing: mix(back, 84, "black"), quill: mix(back, 62, "black"), pale, paleShade: mix(pale, 72, back), dark: mix(back, 60, "black"), beak, beakShade: mix(beak, 78, "black"), eye: c?.eye ?? mix(beak, 45, "yellow"), leg: mix(beak, 88, "black"), letters: c?.letters ?? "transparent" };
}

interface Stage {
  ctx: CanvasRenderingContext2D;
  /** Canvas px per CSS px, and the size of an em. */
  scale: number;
  em: number;
  left: number;
  top: number;
  width: number;
  letters: PaperLetter[];
  colors: HeronColors;
}

export function ProwlingLetters({ children, as: Tag = "h2", side = "end", word, colors, active = true, greet = true, onStrike, callLabel = "Call the heron", className, style, ref }: ProwlingLettersProps) {
  const host = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const swatches = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const [drawn, setDrawn] = useState(false);
  const [forced, setForced] = useState(false);
  const moves = active && !reduced && !forced;

  const stage = useRef<Stage | null>(null);
  const sim = useRef({ raf: 0, last: 0, doze: 0, seen: false, inView: false, greeted: false, pointer: null as (RigPointer & { at: number }) | null });
  const props = useRef({ moves, visible, greet, onStrike, side, word });
  useIsoLayoutEffect(() => {
    props.current = { moves, visible, greet, onStrike, side, word };
  });
  const rig = useRef<HeronRig | null>(null);

  const draw = useCallback(() => {
    const s = stage.current;
    const bird = rig.current;
    if (!s || !bird) return;
    const { ctx, scale, em, left, top, letters } = s;
    const pose = bird.pose();
    const birds = () => ctx.setTransform(em * scale, 0, 0, em * scale, left * scale, top * scale);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    if (!letters.length) return;
    birds();
    drawHeronBody(ctx, pose, s.colors);
    if (!bird.front) drawHeronHead(ctx, pose, s.colors);
    /** Lays the pen where a letter stands now, moved by `off`. */
    const at = (l: PaperLetter, off: number) => {
      const lean = bird.lean[l.index] ?? 0;
      // A letter that leans stands on the corner it leans over.
      const px = lean > 0 ? l.right : l.left;
      const py = Math.max(l.y, l.bottom > l.y + em * 0.1 ? l.y : l.bottom);
      const c = Math.cos(lean + l.tilt);
      const n = Math.sin(lean + l.tilt);
      const mx = (l.left + l.right) / 2;
      // Turned about the corner by `lean`, about its middle by `tilt`; the two angles are small enough to add.
      const ax = px + (mx - px) * Math.cos(lean) - (l.y - py) * Math.sin(lean);
      const ay = py + (mx - px) * Math.sin(lean) + (l.y - py) * Math.cos(lean);
      const far = off * (1 + Math.min(1, Math.abs(lean) * 5));
      ctx.setTransform(c * scale, n * scale, -n * scale, c * scale, (ax + left + far * 0.7) * scale, (ay + top + far) * scale);
      ctx.translate(l.x - mx, 0);
    };
    // The bird stands back a little from the edge of every letter, so that white on white and black on black stay readable.
    const near = letters.filter((l) => Math.abs((l.left + l.right) / 2 / em - pose.x) < 1.9 + (l.right - l.left) / 2 / em);
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = em * 0.044;
    ctx.lineJoin = "round";
    for (const l of near) {
      at(l, 0);
      ctx.strokeStyle = l.cut.light ? s.colors.dark : s.colors.pale;
      ctx.stroke(l.cut.outline);
    }
    ctx.globalAlpha = 1;
    birds();
    drawHeronLegs(ctx, pose, s.colors);
    // Behind a colour that lets something through there is the page, not the bird.
    ctx.globalCompositeOperation = "destination-out";
    for (const l of near) {
      if (!l.cut.thin) continue;
      at(l, 0);
      ctx.fill(l.cut.outline, "evenodd");
    }
    ctx.globalCompositeOperation = "source-over";
    for (const pass of ["shadow", "sheet"] as const) {
      ctx.globalAlpha = pass === "shadow" ? 0.2 : 1;
      for (const l of letters) {
        at(l, pass === "shadow" ? em * 0.022 : 0);
        ctx.drawImage(l.cut[pass], -l.cut.ox, -l.cut.oy, l.cut.w, l.cut.h);
      }
    }
    ctx.globalAlpha = 1;
    if (bird.front) {
      birds();
      drawHeronHead(ctx, pose, s.colors);
    }
    const b = button.current;
    if (b) {
      // It stays inside the picture, or it would make the page scroll sideways.
      const half = Math.max(16, em * 0.58);
      const x = Math.max(half - left, Math.min(s.width - left - half, (pose.x * 0.6 + pose.head.x * 0.4) * em));
      b.style.transform = `translate(${x}px, ${(pose.y - 0.38) * em}px) translate(-50%, -50%)`;
    }
  }, []);

  const wake = useCallback(() => {
    const s = sim.current;
    const start = () => {
      if (s.raf || !stage.current || !s.inView || !props.current.moves || !props.current.visible) return;
      clearTimeout(s.doze);
      s.last = performance.now();
      s.raf = requestAnimationFrame(tick);
    };
    const tick = (now: number) => {
      const bird = rig.current as HeronRig;
      const dt = Math.min(0.05, Math.max(0, (now - s.last) / 1000));
      s.last = now;
      const p = s.pointer;
      if (p) {
        p.idle = Math.max(0, (now - p.at) / 1000);
        if (p.idle > 0.07) p.speed = 0;
      }
      const alive = bird.step(dt, p);
      draw();
      if (alive) s.raf = requestAnimationFrame(tick);
      else {
        s.raf = 0;
        if (bird.mood !== "sleeping")
          s.doze = window.setTimeout(() => {
            bird.doze();
            start();
          }, DOZE_MS);
      }
    };
    start();
  }, [draw]);

  const halt = useCallback(() => {
    const s = sim.current;
    cancelAnimationFrame(s.raf);
    clearTimeout(s.doze);
    s.raf = 0;
  }, []);

  /** Reads the headline, cuts its letters and tells the heron where they are. */
  const measure = useCallback(() => {
    const el = host.current;
    const h = heading.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !h || !cv || !ctx) return;
    // A word wider than the box makes the headline smaller; it is never broken.
    el.style.fontSize = el.style.letterSpacing = "";
    const spacing = parseFloat(getComputedStyle(el).letterSpacing) || 0;
    for (let i = 0, k = 1; i < 2 && h.scrollWidth > h.clientWidth + 1 && h.clientWidth; i++) {
      k *= (h.clientWidth * 0.985) / h.scrollWidth;
      el.style.fontSize = `${k}em`;
      // It is inherited in px, so it would stay as wide as for the large letters.
      el.style.letterSpacing = `${spacing * k}px`;
    }
    const zoom = headlineScale(el);
    const box = el.getBoundingClientRect();
    const w = box.width / zoom;
    const height = box.height / zoom;
    if (!w || !height) return;
    const runs = measureHeadline(el, h);
    const first = runs[0];
    const em = first ? Math.max(...runs.filter((r) => Math.abs(r.baseline - first.baseline) < r.style.size * 0.5).map((r) => r.style.size)) : 16;
    // Never past the edge of the page or of a box that scrolls or clips: there it would be cut, or make it scroll sideways.
    const room = (space: number) => Math.floor(Math.max(0, Math.min(ROOM * em, space / zoom)));
    const edge = edges(el);
    const last = Math.max(0, ...runs.map((r) => r.baseline));
    const { dx: left, dy: top, width: cw, height: ch } = headlineFrame(el, {
      left: room(box.left - edge.left),
      right: room(edge.right - box.right),
      top: Math.max(0, Math.ceil(TALL * em - (first?.baseline ?? 0))),
      bottom: Math.max(0, Math.ceil(DEEP * em - (height - last))),
    });
    const right = cw - w - left;
    const scale = Math.min(3, (devicePixelRatio || 1) * zoom, Math.sqrt(MAX_PIXELS / (cw * ch)));
    const px = [Math.round(cw * scale), Math.round(ch * scale)] as const;
    if (cv.width !== px[0] || cv.height !== px[1]) [cv.width, cv.height] = px;
    Object.assign(cv.style, { left: `${-left}px`, top: `${-top}px`, width: `${cw}px`, height: `${ch}px` });
    const css = Array.from(swatches.current?.children ?? [], (s) => getComputedStyle(s).color);
    const paint = Object.fromEntries(ROLES.map((r, i) => [r, css[i] ?? "gray"])) as Record<(typeof ROLES)[number], string>;
    const own = swatches.current?.dataset.letters === "own" ? paint.letters : null;
    const letters = cutHeadline(runs, Math.max(2, scale), own);
    const was = stage.current;
    stage.current = { ctx, scale, em, left, top, width: cw, letters, colors: { ...paint, shadow: "rgb(0 0 0 / 0.12)" } };

    const rows: { left: number; right: number; top: number; base: number }[] = [];
    for (const l of letters) {
      const r = (rows[l.row] ??= { left: Infinity, right: -Infinity, top: Infinity, base: l.y / em });
      r.left = Math.min(r.left, l.left / em);
      r.right = Math.max(r.right, l.right / em);
      r.top = Math.min(r.top, l.top / em);
    }
    const bird = (rig.current ??= new HeronRig((i) => {
      const l = stage.current?.letters[i];
      if (l) props.current.onStrike?.(l.text, i);
    }));
    const line = rows[0];
    let home = 0;
    let homeDir: 1 | -1 = 1;
    const min = -left / em;
    const max = (w + right) / em;
    if (line) {
      const { side: where } = props.current;
      const liked = props.current.word?.trim().toLocaleLowerCase();
      const run = liked ? runs.findIndex((r) => r.text.toLocaleLowerCase().includes(liked)) : -1;
      const mid = (line.left + line.right) / 2;
      const own = letters.filter((l) => l.word === run);
      const rtl = getComputedStyle(h).direction === "rtl";
      const atStart = (where === "start") !== rtl;
      if (own.length) home = (Math.min(...own.map((l) => l.left)) + Math.max(...own.map((l) => l.right))) / 2 / em;
      else home = where === "center" ? mid - 0.25 : atStart ? line.left + 0.3 : line.right - 0.3;
      homeDir = own.length || where === "center" ? (home > mid + 0.05 ? -1 : 1) : atStart ? 1 : -1;
      home = Math.min(Math.max(home, line.left), line.right);
      // The whole bird in the picture, where there is room for it: the beak reaches further than the tail.
      const [front, back] = homeDir > 0 ? [1.02, 0.84] : [0.84, 1.02];
      home = max - min > front + back ? Math.min(Math.max(home, min + back), max - front) : (min + max) / 2;
    }
    bird.place({ letters: letters.map((l) => ({ index: l.index, row: l.row, left: l.left / em, right: l.right / em, top: l.top / em, bottom: l.bottom / em, base: l.y / em })), rows, holes: findPeepholes(letters, w, height, em, em * 0.062).map((o) => ({ x: o.x / em, y: o.y / em, r: o.r / em, row: o.row })), home, homeDir, min, max }, !!was);
    if (!props.current.moves) bird.still();
    draw();
    setDrawn(true);
    wake();
  }, [draw, wake]);

  const key = JSON.stringify([side, word, colors, className, style]);
  useIsoLayoutEffect(() => {
    if (!forced) measure();
  }, [key, forced, measure]);

  useEffect(() => {
    const el = host.current;
    const h = heading.current;
    if (!el || !h || forced) return;
    const stop = watchHeadline(el, h, measure);
    // A headline that keeps its width can still get less room beside it, or a sharper screen.
    let raf = 0;
    let wide = innerWidth;
    let dpr = devicePixelRatio;
    const resize = () => {
      if (wide === innerWidth && dpr === devicePixelRatio) return;
      [wide, dpr] = [innerWidth, devicePixelRatio];
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    window.addEventListener("resize", resize);
    return () => {
      stop();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [forced, measure, Tag]);

  useEffect(() => {
    const mq = matchMedia("(forced-colors: active)");
    const read = () => setForced(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);

  // On screen, off screen.
  useEffect(() => {
    const el = host.current;
    const s = sim.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        s.inView = !!e?.isIntersecting;
        if (!s.inView) {
          halt();
          s.pointer = null;
          rig.current?.calm();
          return;
        }
        if (!s.greeted && props.current.moves && (e?.intersectionRatio ?? 0) >= 0.6) {
          s.greeted = true;
          if (props.current.greet) rig.current?.greet();
        }
        wake();
      },
      { threshold: [0, 0.6] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      s.inView = false;
      halt();
    };
  }, [halt, wake]);

  useEffect(() => {
    const s = sim.current;
    if (moves && visible) {
      if (!s.greeted && s.inView) {
        s.greeted = true;
        if (props.current.greet) rig.current?.greet();
      }
      wake();
      return;
    }
    halt();
    s.pointer = null;
    rig.current?.calm();
    if (!moves) {
      rig.current?.still();
      draw();
    }
  }, [moves, visible, wake, halt, draw]);

  // The pointer, also a little beside the headline.
  useEffect(() => {
    if (!moves) return;
    const s = sim.current;
    const gone = () => {
      s.pointer = null;
    };
    const move = (e: PointerEvent) => {
      const el = host.current;
      const st = stage.current;
      if (!el || !st || !s.inView || e.pointerType === "touch") return;
      const at = place(el, e);
      const x = at.x / st.em;
      const y = at.y / st.em;
      // While text is being selected it keeps out of the way.
      if (e.buttons) rig.current?.calm();
      if (e.buttons || x < -0.8 || x > at.w / st.em + 0.8 || y < -0.4 || y > at.h / st.em + 0.5) return gone();
      const now = performance.now();
      const p = s.pointer;
      const dt = p ? Math.max(4, now - p.at) / 1000 : 1;
      const speed = p ? Math.hypot(x - p.x, y - p.y) / dt : 0;
      s.pointer = { x, y, speed: p && dt < 0.1 ? p.speed + (speed - p.speed) * 0.4 : speed, idle: 0, at: now };
      wake();
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", gone);
    window.addEventListener("blur", gone);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", gone);
      window.removeEventListener("blur", gone);
      gone();
    };
  }, [moves, wake]);

  const send = useCallback(
    (letter: number) => {
      if (letter < 0 || !props.current.moves) return;
      rig.current?.call(letter);
      wake();
    },
    [wake],
  );

  useImperativeHandle(
    ref,
    () => ({
      call: (wanted) => {
        const letters = stage.current?.letters ?? [];
        const bird = rig.current;
        if (!bird || !letters.length) return;
        const name = wanted?.trim().toLocaleLowerCase();
        if (name) {
          const words = new Map<number, PaperLetter[]>();
          for (const l of letters) words.set(l.word, [...(words.get(l.word) ?? []), l]);
          for (const w of words.values()) if (w.map((l) => l.text).join("").toLocaleLowerCase().includes(name)) return send((w[Math.floor((w.length - 1) / 2)] as PaperLetter).index);
        }
        send(bird.next());
      },
    }),
    [send],
  );

  /** When the button goes while it has the focus, as with reduced motion switched on, the heading takes it over. */
  const holdButton = useCallback((node: HTMLButtonElement) => {
    button.current = node;
    return () => {
      button.current = null;
      const h = heading.current;
      if (!h || document.activeElement !== node) return;
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
      h.addEventListener("blur", () => h.removeAttribute("tabindex"), { once: true });
    };
  }, []);

  const onClick = (e: MouseEvent<HTMLElement>) => {
    const el = host.current;
    const st = stage.current;
    if (!moves || !el || !st || !rig.current || (e.target as Element).closest("a, button")) return;
    // The end of a selection is not a tap.
    if (getSelection()?.isCollapsed === false) return;
    const at = place(el, e);
    send(rig.current.letterAt({ x: at.x / st.em, y: at.y / st.em }));
  };

  const paint = palette(colors);
  return (
    <div data-su-prowling="" className={cn("relative isolate", className)} style={style}>
      <div ref={host} className="relative pt-[1.1em] pb-[0.17em] forced-colors:py-0 print:py-0">
        {forced ? null : (
          <>
            <canvas ref={canvas} aria-hidden="true" className={cn("pointer-events-none absolute -z-10 max-w-none print:hidden", !drawn && "invisible")} />
            <span ref={swatches} hidden data-letters={colors?.letters ? "own" : undefined}>
              {ROLES.map((r) => (
                <span key={r} style={{ color: paint[r] }} />
              ))}
            </span>
          </>
        )}
        <Tag ref={heading} onClick={onClick} className={cn(HEADLINE, "text-balance outline-none [font-variant-ligatures:none] [hyphens:manual]", drawn && !forced && HEADLINE_DRAWN)}>
          {children}
        </Tag>
        {callLabel !== null && moves && drawn ? (
          <button ref={holdButton} type="button" onClick={() => send(rig.current?.next() ?? -1)} aria-label={callLabel} className="absolute top-0 left-0 h-[1.02em] min-h-8 w-[1.15em] min-w-8 cursor-pointer rounded-[0.16em] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background print:hidden" />
        ) : null}
      </div>
    </div>
  );
}

/** Where the nearest box that scrolls or clips sideways begins and ends, or else the page. */
function edges(el: HTMLElement): { left: number; right: number } {
  const page = document.documentElement;
  // Measured as if nothing were scrolled sideways.
  let left = page.getBoundingClientRect().left;
  let right = left + page.clientWidth;
  for (let p = el.parentElement; p && p !== document.body && p !== page; p = p.parentElement) {
    if (getComputedStyle(p).overflowX === "visible") continue;
    const r = p.getBoundingClientRect();
    left = Math.max(left, r.left - p.scrollLeft);
    right = Math.min(right, r.right - p.scrollLeft);
  }
  return { left: Math.ceil(left - 0.01), right: Math.floor(right + 0.01) };
}

/** A mouse event in px of the host, and the host's size. */
function place(el: HTMLElement, e: { clientX: number; clientY: number }): { x: number; y: number; w: number; h: number } {
  const r = el.getBoundingClientRect();
  const k = headlineScale(el);
  return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, w: r.width / k, h: r.height / k };
}

export default ProwlingLetters;

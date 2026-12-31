"use client";
/** @registry name="threaded-sentence" type="ui" title="Threaded Sentence" description="A headline whose underlines continue as coloured cords into a picture below it. Every marked word has its own cord, which slips through the gaps in the text and becomes one part of the drawing. Point at a word or tap it to set its part in motion, or point at a part to light up its word. Text and drawing are plain data." */
/* Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/words-that-point.tsx at f353814.
   Rewritten for some-uiux: in SVG with the theme's colours; the picture is data, paths and one move per part, with parts
   that ride on others; a word can be held, by touch and keyboard too; new drawings. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { apply, both, ease, moved, readText, rowsOf, routeThreads, STILL, stir, threadPath, type Box, type Matrix, type Move, type Point, type Route, type Stir } from "./threaded-utils";

export type { Move as ThreadedMove } from "./threaded-utils";

export interface ThreadedPath {
  /** SVG path data. Give each stroke its own path: they are drawn one after the other. */
  d: string;
  /** Default 6, in units of the picture. */
  width?: number;
  /** Another colour than the part's. */
  color?: string;
  /** A flat shape instead of a line, this opaque (0 to 1). */
  fill?: number;
}
export interface ThreadedPart {
  id: string;
  /** Any CSS colour: of the part, its thread and the underline of its word. */
  color: string;
  /** The thread arrives where the first path starts. A part that no word names is drawn without one. */
  paths: ThreadedPath[];
  /** What it does while its word is pointed at. */
  move?: Move;
  /** Rides on this part: when that one moves, so does this. */
  follow?: string;
  /** Parts that are stirred along with it. */
  also?: string[];
}
export interface ThreadedPicture {
  width: number;
  height: number;
  /** Later ones lie on top. */
  parts: ThreadedPart[];
}

export interface ThreadedSentenceProps {
  /** "Hoist the [sail] in the [wind|flag]": a word in brackets is the part with that id, or with the id behind the bar. */
  text: string;
  picture: ThreadedPicture;
  /** The part that is held in motion, by id. Pointing at another word goes before it. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Draw it when it comes into view. False: it is there from the start. Default true. */
  draw?: boolean;
  as?: "p" | "h1" | "h2" | "h3";
  /** What the threads and the text lie on. Default `--background`. */
  paper?: string;
  className?: string;
  textClassName?: string;
}

/** Seconds a thread and its part take, and the wait between two of them. */
const DRAW = 1.7;
const WAIT = 0.26;
/** Seconds the message takes along the thread. */
const PULSE = 0.4;
const THREAD = 4.5;

interface Line {
  els: SVGPathElement[];
  length: number;
  fill: number;
}
interface Piece {
  part: ThreadedPart;
  g: SVGGElement;
  lines: Line[];
  thread: SVGGElement | null;
  strands: SVGPathElement[];
  pulse: SVGPathElement | null;
  start: Point;
  way: Point;
  route: Route | null;
  size: number;
  stir: Stir;
  matrix: Matrix;
}

/** A round cord in the light: dark at its edge, a gloss on the upper left. */
function Cord({ d, width, color, className }: { d?: string; width: number; color: string; className?: string }) {
  return (
    <>
      <path data-cord="" d={d} strokeWidth={width} style={{ stroke: `color-mix(in oklab, ${color} 66%, black)` }} className={className} />
      <path data-cord="" d={d} strokeWidth={width * 0.78} style={{ stroke: color }} transform={`translate(${-width * 0.04} ${-width * 0.07})`} className={className} />
      <path data-cord="" d={d} strokeWidth={width * 0.2} style={{ stroke: `color-mix(in oklab, ${color} 45%, white)` }} opacity="0.85" transform={`translate(${-width * 0.13} ${-width * 0.18})`} className={className} />
    </>
  );
}

/** Threads the words to the picture and moves the parts. Writes straight to the SVG. */
function createThreads(root: HTMLElement, picture: ThreadedPicture, ids: string[], fresh: boolean) {
  const text = root.querySelector<HTMLElement>("[data-text]")!;
  const field = root.querySelector<SVGSVGElement>("[data-field]")!;
  const words = [...text.querySelectorAll<HTMLElement>("[data-part]")];
  let k = 1;
  let [ox, oy] = [0, 0];
  let on: string | null = null;
  let from: string | null = null;
  let up = false;
  let since = 9;
  /** Seconds since the drawing began; Infinity once it is there. */
  let clock = fresh ? 0 : Infinity;
  let [raf, last] = [0, 0];
  let seen = false;

  const pieces: Piece[] = picture.parts.map((part) => {
    const g = field.querySelector<SVGGElement>(`[data-piece="${CSS.escape(part.id)}"]`)!;
    const lines = [...g.querySelectorAll<SVGGElement>("[data-line]")].map((one): Line => {
      const els = [...one.querySelectorAll<SVGPathElement>("path")];
      return { els, length: els[0]?.getTotalLength() ?? 0, fill: Number(one.dataset.fill ?? 0) };
    });
    const thread = root.querySelector<SVGGElement>(`[data-thread="${CSS.escape(part.id)}"]`);
    const first = lines.find((l) => !l.fill)?.els[0] ?? lines[0]?.els[0];
    const a = first?.getPointAtLength(0) ?? { x: 0, y: 0 };
    const b = first?.getPointAtLength(3) ?? { x: 0, y: 1 };
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { part, g, lines, thread, strands: thread ? [...thread.querySelectorAll<SVGPathElement>("path:not([data-pulse])")] : [], pulse: thread?.querySelector<SVGPathElement>("[data-pulse]") ?? null, start: [a.x, a.y], way: [(b.x - a.x) / long, (b.y - a.y) / long], route: null, size: 0, stir: { e: 0, phase: 0, turn: 0 }, matrix: STILL };
  });
  const find = (id: string | undefined) => pieces.find((p) => p.part.id === id);

  /** The thread of a piece, with its end where the part is now. */
  const lay = (p: Piece) => {
    if (!p.route) return;
    const [x, y] = apply(p.matrix, p.start);
    const [x1, y1] = apply(p.matrix, [p.start[0] + p.way[0], p.start[1] + p.way[1]]);
    const long = Math.hypot(x1 - x, y1 - y) || 1;
    const d = threadPath(p.route, [x * k + ox, y * k + oy], [(x1 - x) / long, (y1 - y) / long]);
    // The upper lines of words that wrap are underlined too, and belong to the same cord.
    const more = p.route.upper.map(([a, b]) => `M${a.join(" ")}L${b.join(" ")}`).join("");
    for (const el of p.strands) el.setAttribute("d", d + more);
    p.pulse?.setAttribute("d", d);
    p.size = p.pulse?.getTotalLength() ?? 0;
  };
  /** `far` px of a line are there. */
  const show = (els: SVGPathElement[], length: number, far: number) => {
    for (const el of els) {
      const all = far >= length;
      el.style.visibility = far <= 0 ? "hidden" : "";
      el.style.strokeDasharray = all || far <= 0 ? "" : `${far.toFixed(1)} ${(length + 40).toFixed(1)}`;
    }
  };
  const progress = () => {
    let n = 0;
    let busy = false;
    for (const id of [...ids, ...pieces.map((p) => p.part.id).filter((id) => !ids.includes(id))]) {
      const p = find(id);
      if (!p) continue;
      const threaded = !!p.route;
      const t = clock === Infinity ? 1 : ease((clock - 0.15 - (threaded ? n++ * WAIT : 0)) / DRAW);
      if (t < 1) busy = true;
      const rest = p.lines.reduce((sum, l) => sum + (l.fill ? 0 : l.length * k), 0);
      const word = threaded ? Math.abs(p.route!.line[1][0] - p.route!.line[0][0]) : 0;
      let far = threaded ? word + t * (p.size - word + rest) : t * rest;
      if (threaded) {
        show(p.strands, p.size, t === 1 ? Infinity : far);
        far -= p.size;
      }
      for (const l of p.lines) {
        if (l.fill) for (const el of l.els) el.style.opacity = String((el.hasAttribute("data-back") ? 1 : l.fill) * ease(t === 1 ? 1 : far / Math.max(60, rest * 0.5)));
        else {
          show(l.els, l.length, t === 1 ? Infinity : far / k);
          far -= l.length * k;
        }
      }
    }
    if (!busy) clock = Infinity;
    return busy;
  };

  const measure = () => {
    const s = layoutScale(root);
    const R = root.getBoundingClientRect();
    if (!R.width) return;
    const rect = (r: DOMRect): Box => ({ l: (r.left - R.left) / s.x, r: (r.right - R.left) / s.x, t: (r.top - R.top) / s.y, b: (r.bottom - R.top) / s.y });
    const f = rect(field.getBoundingClientRect());
    k = (f.r - f.l) / picture.width || 1;
    [ox, oy] = [f.l, f.t];
    const boxes: Box[] = [];
    const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      for (const word of (node.textContent ?? "").matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        boxes.push(rect(range.getBoundingClientRect()));
      }
    }
    const rows = rowsOf(boxes.filter((b) => b.r > b.l));
    const tall = parseFloat(getComputedStyle(text).lineHeight) || 0;
    const stops = ids.flatMap((id) => {
      const el = words.find((w) => w.dataset.part === id);
      const p = find(id);
      if (!el || !p) return [];
      // As high as a line of the text, whatever the font: the gap for the thread is in there.
      const lines = [...el.getClientRects()]
        .map(rect)
        .filter((b) => b.r - b.l > 2)
        .map((b) => {
          const [mid, half] = [(b.t + b.b) / 2, Math.max(tall, b.b - b.t) / 2];
          return { ...b, t: mid - half, b: mid + half };
        });
      return lines.length ? [{ id, words: lines, goal: [p.start[0] * k + ox, p.start[1] * k + oy] as Point }] : [];
    });
    const routes = routeThreads(stops, rows, root.clientWidth);
    for (const p of pieces) {
      p.route = p.thread ? (routes.get(p.part.id) ?? null) : null;
      p.size = 0;
      lay(p);
    }
    progress();
  };

  const frame = (at: number) => {
    raf = 0;
    const dt = Math.min(0.04, Math.max(0.001, last ? (at - last) / 1000 : 1 / 60));
    last = at;
    let busy = false;
    if (clock !== Infinity) {
      clock += dt;
      busy = progress();
    }
    since += dt;
    // The part moves when the message is there.
    const heard = on && clock === Infinity && (up || since > PULSE * 0.7) ? on : null;
    if (on && !heard) busy = true;
    const also = find(heard ?? undefined)?.part.also;
    for (const p of pieces) if (stir(p.stir, p.part.move, p.part.id === heard || !!also?.includes(p.part.id), dt)) busy = true;
    const matrixOf = (p: Piece, deep = 0): Matrix => {
      const own = moved(p.stir, p.part.move, picture.width, picture.height);
      const below = deep < 5 ? find(p.part.follow) : undefined;
      return below ? both(matrixOf(below, deep + 1), own) : own;
    };
    for (const p of pieces) {
      const m = matrixOf(p);
      if (m.every((n, i) => n === p.matrix[i])) continue;
      p.matrix = m;
      p.g.setAttribute("transform", `matrix(${m.map((n) => n.toFixed(4)).join(" ")})`);
      lay(p);
    }
    for (const p of pieces) {
      if (!p.pulse) continue;
      const t = since / PULSE;
      const runs = p.part.id === from && t < 1 && clock === Infinity;
      p.pulse.style.visibility = runs ? "" : "hidden";
      if (!runs) continue;
      busy = true;
      const far = (up ? 1 - ease(t) : ease(t)) * p.size;
      p.pulse.style.strokeDasharray = `32 ${(p.size + 80).toFixed(1)}`;
      p.pulse.style.strokeDashoffset = (16 - far).toFixed(1);
      p.pulse.style.strokeWidth = String(THREAD * (1 + 1.1 * Math.sin(Math.PI * Math.min(0.98, Math.max(0.05, t)))));
    }
    if (busy && seen) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const wake = () => {
    if (raf || !seen || prefersReducedMotion()) return;
    raf = requestAnimationFrame(frame);
  };
  /** Still and complete. */
  const settle = () => {
    cancelAnimationFrame(raf);
    [raf, last, clock, since] = [0, 0, Infinity, 9];
    for (const p of pieces) {
      p.stir = { e: 0, phase: 0, turn: 0 };
      p.matrix = STILL;
      p.g.removeAttribute("transform");
      if (p.pulse) p.pulse.style.visibility = "hidden";
      lay(p);
    }
    progress();
  };

  if (prefersReducedMotion()) clock = Infinity;
  measure();
  root.setAttribute("data-ready", "");
  const eye = new IntersectionObserver(
    ([entry]) => {
      seen = !!entry?.isIntersecting;
      last = 0;
      if (seen) wake();
    },
    { threshold: 0.15 },
  );
  eye.observe(root);
  const size = new ResizeObserver(() => {
    measure();
    wake();
  });
  size.observe(root);
  size.observe(text);
  let live = true;
  // A late font moves the words even when the text keeps its size.
  const fonts = () => live && measure();
  void document.fonts?.ready.then(fonts);
  document.fonts?.addEventListener("loadingdone", fonts);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => (calm.matches ? settle() : wake());
  calm.addEventListener("change", still);
  return {
    point(id: string | null, byPart: boolean) {
      if (id === on) return;
      on = id;
      if (id) {
        from = id;
        up = byPart;
        since = 0;
      }
      wake();
    },
    drawn: () => clock === Infinity,
    stop() {
      live = false;
      cancelAnimationFrame(raf);
      eye.disconnect();
      size.disconnect();
      calm.removeEventListener("change", still);
      document.fonts?.removeEventListener("loadingdone", fonts);
      // The next picture may use the same elements.
      for (const p of pieces) p.g.removeAttribute("transform");
      root.removeAttribute("data-ready");
    },
  };
}

/** A sentence whose underlines draw the picture under it. */
export function ThreadedSentence({ text, picture, value, defaultValue = null, onValueChange, draw = true, as: Tag = "p", paper = "var(--background)", className, textClassName }: ThreadedSentenceProps) {
  const root = useRef<HTMLDivElement>(null);
  const threads = useRef<ReturnType<typeof createThreads> | null>(null);
  const pieces = useMemo(() => readText(text), [text]);
  const known = useMemo(() => new Map(picture.parts.map((p) => [p.id, p])), [picture]);
  // Each part has one thread, from the first word that names it.
  const ids = useMemo(() => [...new Set(pieces.map((p) => p.part).filter((id): id is string => !!id && known.has(id)))], [pieces, known]);

  const [own, setOwn] = useState<string | null>(defaultValue);
  const held = value === undefined ? own : value;
  const [hover, setHover] = useState<{ id: string; part: boolean } | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const wanted = hover?.id ?? focus ?? held;
  const on = wanted !== null && known.has(wanted) ? wanted : null;

  // A picture made anew on every render is the same picture while its data is.
  const key = JSON.stringify([text, picture]);
  // A word that is gone says no goodbye: whatever was pointed at is let go.
  const [told, setTold] = useState(key);
  if (told !== key) {
    setTold(key);
    setHover(null);
    setFocus(null);
  }
  const drawn = useRef(false);
  useLayoutEffect(() => {
    if (!root.current || !picture.parts.length) return;
    const t = createThreads(root.current, picture, ids, draw && !drawn.current);
    threads.current = t;
    return () => {
      drawn.current ||= t.drawn();
      t.stop();
      threads.current = null;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => threads.current?.point(on, !!hover?.part), [on, hover, key]);

  const away = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(away.current), []);
  const enter = (id: string, part: boolean) => (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    clearTimeout(away.current);
    setHover({ id, part });
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    clearTimeout(away.current);
    // Between two words, and between the lines of a part, it does not let go at once.
    away.current = setTimeout(() => setHover(null), 90);
  };
  const hold = (id: string) => {
    const next = held === id ? null : id;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const letGo = useRef(() => {});
  useEffect(() => {
    letGo.current = () => {
      setFocus(null);
      if (held === null) return;
      if (value === undefined) setOwn(null);
      onValueChange?.(null);
    };
  });
  // A finger gives a word no focus everywhere, so Escape is heard on the page, unless the focus is somewhere else.
  const stirred = focus !== null || held !== null;
  useEffect(() => {
    if (!stirred) return;
    const key = (e: globalThis.KeyboardEvent) => {
      const at = document.activeElement;
      if (e.key !== "Escape" || e.defaultPrevented || (at && at !== document.body && !root.current?.contains(at))) return;
      e.preventDefault();
      letGo.current();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [stirred]);

  // What is stirred along with the part, or rides on it, stays half in the light.
  const moves = (id: string | undefined, deep = 0): boolean => id !== undefined && on !== null && (id === on || !!known.get(on)?.also?.includes(id) || (deep < 5 && moves(known.get(id)?.follow, deep + 1)));
  const pale = (id: string) => (on === null || on === id ? "opacity-100" : moves(id) ? "opacity-60" : "opacity-25");
  const fade = "transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none";
  const halo = [-3, 0, 3].flatMap((x) => [-3, 0, 3].flatMap((y) => (x || y ? [`${x && y ? x * 0.7 : x}px ${x && y ? y * 0.7 : y}px 0 var(--su-thread-paper)`] : []))).join();

  return (
    <div ref={root} data-slot="threaded-sentence" className={cn("group/threads @container relative isolate w-full min-w-0", className)} style={{ "--su-thread-paper": paper } as CSSProperties}>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {ids.map((id) => (
          <g key={id} data-thread={id} className={cn(fade, pale(id))}>
            <path strokeWidth={THREAD + 5} style={{ stroke: "var(--su-thread-paper)" }} />
            <Cord width={THREAD} color={known.get(id)!.color} />
            <path data-pulse="" style={{ stroke: known.get(id)!.color, visibility: "hidden" }} />
          </g>
        ))}
      </svg>
      <Tag data-text="" dir="auto" className={cn("text-[clamp(24px,6.4cqi,46px)] leading-[1.5] font-semibold tracking-[-0.025em] text-pretty [word-spacing:0.07em]", textClassName)} style={{ textShadow: halo }}>
        {pieces.map((piece, i) => {
          const part = piece.part === undefined ? undefined : known.get(piece.part);
          if (!part) return <span key={i}>{piece.text}</span>;
          const is = on === part.id;
          return (
            // Not a <button>: that is one box, and words that wrap would tear a hole into the sentence.
            <span
              key={i}
              role="button"
              tabIndex={0}
              data-part={part.id}
              aria-pressed={held === part.id}
              onPointerEnter={enter(part.id, false)}
              onPointerLeave={leave}
              onClick={() => hold(part.id)}
              onKeyDown={(e: KeyboardEvent<HTMLElement>) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                if (!e.repeat) hold(part.id);
              }}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setFocus(part.id)}
              onBlur={() => setFocus(null)}
              className={cn(
                "cursor-pointer rounded-[0.15em] underline decoration-(color:--su-thread) decoration-[4px] underline-offset-[0.25em] transition-[color] duration-(--su-dur) select-none [-webkit-tap-highlight-color:transparent] motion-reduce:transition-none",
                // From here on the thread is the underline. Not a clear one: its paper-coloured shadow would lie on the thread.
                // Contrast themes put a plate behind the text and hide the thread there, so they keep it.
                ids.includes(part.id) && "group-data-ready/threads:no-underline forced-colors:underline!",
                focusRing,
              )}
              style={{ "--su-thread": part.color, color: is ? `color-mix(in oklab, ${part.color} 62%, var(--foreground))` : undefined } as CSSProperties}
            >
              {piece.text}
            </span>
          );
        })}
      </Tag>
      <svg data-field="" aria-hidden="true" viewBox={`0 0 ${picture.width} ${picture.height}`} className="pointer-events-none relative mx-auto mt-[0.5em] block h-auto w-full max-w-[640px] overflow-visible opacity-0 group-data-ready/threads:opacity-100 [@media(scripting:none)]:opacity-100" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {picture.parts.map((part) => {
          const named = ids.includes(part.id);
          return (
            <g key={part.id} className={cn(fade, pale(part.id))}>
              <g data-piece={part.id} onPointerEnter={named ? enter(part.id, true) : undefined} onPointerLeave={named ? leave : undefined} onClick={named ? () => hold(part.id) : undefined} className={named ? "cursor-pointer" : undefined}>
                {part.paths.map((path, i) =>
                  path.fill ? (
                    <g key={i} data-line="" data-fill={path.fill}>
                      {/* What lies behind a shape is hidden by it, the threads too. */}
                      <path data-back="" d={path.d} style={{ fill: "var(--su-thread-paper)" }} />
                      <path d={path.d} style={{ fill: path.color ?? part.color, opacity: path.fill, pointerEvents: named ? "fill" : undefined }} />
                    </g>
                  ) : (
                    <g key={i} data-line="">
                      <Cord d={path.d} width={path.width ?? 6} color={path.color ?? part.color} />
                    </g>
                  ),
                )}
                {/* A thin line is hard to hit. */}
                {named && part.paths.map((path, i) => !path.fill && <path key={`h${i}`} d={path.d} strokeWidth="24" stroke="transparent" style={{ pointerEvents: "stroke" }} />)}
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default ThreadedSentence;

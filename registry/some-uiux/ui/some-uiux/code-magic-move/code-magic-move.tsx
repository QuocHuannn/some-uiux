"use client";

/**
 * CodeMagicMove: code animating from one version of a snippet to the next. A word present in both slides
 * to its new spot, deleted words rise and fade, fresh code is typed character by character with a caret, and the
 * block's height eases to the new number of lines. Lines a step touched get a tint and a hairline; the header shows
 * how many lines came and went.
 * React renders once per move; one frame loop writes each word's transform, opacity and clip, and every frame is a
 * function of the move's progress, so a move can be scrubbed under a sideways drag, reversed mid-way, or finished
 * early. The loop runs only during a move. Autoplay rests on each step, holds while the pointer or focus is inside,
 * off screen and in a hidden tab, and ends for good on any step, drag or pause. Under reduced motion it waits for
 * Play, and steps swap instantly.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { decideRelease, EASE, MOTION, releaseVelocity, rubberBand } from "@/lib/some-uiux/motion-utils";
import { TOKEN_CLASS } from "../code-block/code-block-utils";
import { caretAt, cleanCode, linesAt, moveMs, planMove, wordAt, type MovePlan } from "./code-magic-move-plan";

export interface CodeStep {
  /** The snippet at this step. Tab characters are expanded to two spaces. */
  code: string;
  /** Short name of the change, under the code. */
  title: string;
  /** A sentence about it. */
  note?: string;
  /** Header name for this step only. */
  filename?: string;
}

export interface CodeMagicMoveProps {
  /** The versions, in order. */
  steps: CodeStep[];
  /** Colours words like Code Block ("ts", "tsx", "py", "bash", "css", "json", "yaml"…). */
  language?: string;
  /** Header name used by steps without their own filename. */
  filename?: string;
  /** The step shown, controlled. A new value moves there. */
  value?: number;
  /** Starting step when uncontrolled. Default 0. */
  defaultValue?: number;
  /** A move toward another step started, or a drag committed to one. */
  onValueChange?: (index: number) => void;
  /** Advance through the steps by itself, wrapping round after the final one. Default true. */
  autoPlay?: boolean;
  /** Seconds each step rests during autoplay. Default 2.8. */
  hold?: number;
  /** Pace multiplier for every move. Default 1. */
  speed?: number;
  /** Accessible name of the walkthrough. Default "Code steps". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const LINE_EM = 1.7;
const MIN_FONT = 10.5;
const MAX_FONT = 13.5;

function subscribeMotion(onChange: () => void) {
  const q = window.matchMedia("(prefers-reduced-motion: reduce)");
  q.addEventListener("change", onChange);
  return () => q.removeEventListener("change", onChange);
}

interface Move {
  from: number;
  to: number;
  plan: MovePlan;
  p: number;
  /** Where p is heading: 1 finishes the move, 0 takes it back. */
  aim: 0 | 1;
  /** Extra pace while finishing early for a queued step. */
  rush: number;
}

export function CodeMagicMove({ steps, language = "ts", filename, value, defaultValue = 0, onValueChange, autoPlay = true, hold = 2.8, speed = 1, label = "Code steps", className, style }: CodeMagicMoveProps) {
  const count = steps.length;
  const clampIndex = useCallback((i: number) => Math.max(0, Math.min(count - 1, Math.round(i))), [count]);
  const [own, setOwn] = useState(() => clampIndex(defaultValue));
  const current = clampIndex(value ?? own);

  // The step at rest, or the two ends of the move in flight. The move itself (progress, aim) lives in a ref the frame
  // loop, drags and key presses all write; React renders when a move starts or ends.
  const [view, setView] = useState<{ from: number; to: number }>({ from: current, to: current });
  const move = useRef<Move | null>(null);
  const queued = useRef<number | null>(null);
  const raf = useRef(0);
  const last = useRef(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [held, setHeld] = useState(false);
  const [asked, setAsked] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [said, setSaid] = useState("");
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const caretRef = useRef<HTMLSpanElement>(null);
  const numberRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [font, setFont] = useState(MAX_FONT);

  const codes = useMemo(() => steps.map((s) => cleanCode(s.code)), [steps]);
  const safeFrom = Math.min(view.from, count - 1);
  const safeTo = Math.min(view.to, count - 1);
  // The plan of the move on screen (a step at rest is a move to itself), with the line diff against the step before.
  const plan = useMemo(() => planMove(codes[safeFrom] ?? "", codes[safeTo] ?? "", language, safeTo > 0 ? codes[safeTo - 1] : codes[safeTo]), [codes, safeFrom, safeTo, language]);
  const counts = useMemo(() => (current > 0 ? planMove(codes[current - 1] ?? "", codes[current] ?? "", language) : null), [codes, current, language]);
  const maxLines = Math.max(plan.fromLines, plan.toLines);

  // Fit the font so the widest line of any step fits without wrapping.
  const widest = useMemo(() => Math.max(1, ...codes.flatMap((c) => c.split("\n").map((l) => l.length))), [codes]);
  const gutter = Math.max(2, String(Math.max(...codes.map((c) => c.split("\n").length))).length) + 1;
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const probe = document.createElement("span");
    probe.textContent = "0".repeat(20);
    probe.style.cssText = "position:absolute;visibility:hidden;font-size:100px;white-space:pre";
    probe.className = "font-mono";
    stage.append(probe);
    const chPerEm = probe.getBoundingClientRect().width / 2000 || 0.6;
    probe.remove();
    const fit = () => {
      const w = stage.clientWidth - 32;
      const px = w / ((widest + gutter + 2) * chPerEm);
      setFont(Math.max(MIN_FONT, Math.min(MAX_FONT, Math.floor(px * 4) / 4)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [widest, gutter]);

  /** Writes every word, the caret, the line numbers and the block height for progress p. */
  const paint = useCallback(
    (p: number, m: MovePlan) => {
      m.words.forEach((w, i) => {
        const el = wordRefs.current[i];
        if (!el) return;
        const f = wordAt(w, p, m.typedTotal);
        el.style.transform = `translate(${f.col}ch, ${f.line * LINE_EM + f.lift}em)`;
        el.style.opacity = String(f.opacity);
        el.style.clipPath = f.shown >= w.text.length ? "" : `inset(0 ${w.text.length - f.shown}ch 0 0)`;
      });
      const c = caretRef.current;
      const spot = caretAt(m, p);
      if (c) {
        c.style.opacity = spot ? "1" : "0";
        if (spot) c.style.transform = `translate(${spot.col}ch, ${spot.line * LINE_EM}em)`;
      }
      const lines = linesAt(m, p);
      if (codeRef.current) codeRef.current.style.height = `${lines * LINE_EM}em`;
      numberRefs.current.forEach((n, i) => {
        if (n) n.style.opacity = String(Math.max(0, Math.min(1, lines - i)));
      });
    },
    [],
  );

  // Every render paints the current progress, so a render in the middle of a move never resets the words.
  useLayoutEffect(() => {
    const m = move.current;
    paint(m && m.from === safeFrom && m.to === safeTo ? m.p : 1, plan);
  });

  // The move engine. Its functions read only refs and the latest render's values, and are rebuilt after every render,
  // so a frame already scheduled always runs with current props.
  const api = useRef<{ run: () => void; start: (from: number, to: number) => void; goTo: (target: number) => void }>({ run() {}, start() {}, goTo() {} });
  useEffect(() => {
    const settle = () => {
      const m = move.current;
      if (!m) return;
      // Clamped: the steps may have shrunk during the move.
      const landed = Math.min(count - 1, m.aim === 1 ? m.to : m.from);
      move.current = null;
      const next = queued.current;
      queued.current = null;
      setView({ from: landed, to: landed });
      if (next !== null && next !== landed && next < count) start(landed, next);
    };
    const frame = (now: number) => {
      raf.current = 0;
      const m = move.current;
      if (!m) return;
      const dt = Math.min(64, now - last.current);
      last.current = now;
      const delta = (dt / moveMs(m.plan)) * speed * m.rush;
      m.p = m.aim === 1 ? Math.min(1, m.p + delta) : Math.max(0, m.p - delta);
      paint(m.p, m.plan);
      if (m.p === m.aim) return settle();
      raf.current = requestAnimationFrame(frame);
    };
    const run = () => {
      if (raf.current || !move.current) return;
      last.current = performance.now();
      raf.current = requestAnimationFrame(frame);
    };
    /** Starts a move. Reduced motion or a hidden tab lands at once. */
    const start = (from: number, to: number) => {
      if (from === to) return;
      if (prefersReducedMotion() || document.hidden) {
        move.current = null;
        setView({ from: to, to });
        return;
      }
      move.current = { from, to, plan: planMove(codes[from] ?? "", codes[to] ?? "", language, to > 0 ? codes[to - 1] : codes[to]), p: 0, aim: 1, rush: 1 };
      setView({ from, to });
      run();
    };
    /** Go to a step: reverse a move heading away from it, or finish the move first and then go. */
    const goTo = (target: number) => {
      const m = move.current;
      if (!m) {
        if (target !== view.to) start(Math.min(view.to, count - 1), target);
        return;
      }
      if (target === m.from) {
        m.aim = 0;
        m.rush = 1;
        queued.current = null;
      } else if (target === m.to) {
        m.aim = 1;
        queued.current = null;
      } else {
        queued.current = target;
        m.rush = 3;
      }
      run();
    };
    api.current = { run, start, goTo };
  });
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // A new value from outside (or our own state) moves there.
  useEffect(() => {
    const m = move.current;
    const heading = m ? (m.aim ? m.to : m.from) : view.to;
    if (current !== heading && queued.current !== current) api.current.goTo(current);
    // Only a change of the wanted step starts a move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const choose = useCallback(
    (i: number, how: "user" | "auto") => {
      const next = clampIndex(i);
      if (how === "user") {
        setPlaying(false);
        const s = steps[next];
        const d = next > 0 ? planMove(codes[next - 1] ?? "", codes[next] ?? "", language) : null;
        setSaid(`Step ${next + 1} of ${count}: ${s?.title ?? ""}.${d ? ` ${d.added} ${d.added === 1 ? "line" : "lines"} added, ${d.removed} removed.` : ""}`);
      }
      if (value === undefined) setOwn(next);
      onValueChange?.(next);
    },
    [clampIndex, codes, count, language, onValueChange, steps, value],
  );

  // Autoplay is off under reduced motion (read after hydration, so the server and the first paint agree).
  const reduced = useSyncExternalStore(subscribeMotion, prefersReducedMotion, () => false);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver((e) => setOnScreen(e.some((x) => x.isIntersecting)));
    io.observe(root);
    const vis = () => {
      const r = root.getBoundingClientRect();
      setOnScreen(!document.hidden && r.bottom > 0 && r.top < window.innerHeight);
    };
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);
  const resting = view.from === view.to;
  // Under reduced motion autoplay starts only when someone presses Play (steps then change in one frame).
  const autoRunning = playing && count > 1 && (!reduced || asked);
  // Hover and focus hold autoplay for reading, except after an explicit Play: the press itself puts pointer and focus inside.
  const autoHeld = (held && !asked) || !onScreen || !resting;

  // Drag sideways to scrub a move.
  const drag = useRef<{ id: number; x: number; y: number; dir: 0 | 1 | -1; samples: { x: number; t: number }[]; edge: boolean } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || move.current || count < 2) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dir: 0, samples: [{ x: e.clientX, t: e.timeStamp }], edge: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.dir === 0) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        drag.current = null;
        return;
      }
      if (Math.abs(dx) < 8) return;
      d.dir = dx < 0 ? 1 : -1;
      e.currentTarget.setPointerCapture(e.pointerId);
      setPlaying(false);
      const target = view.to + d.dir;
      if (target < 0 || target > count - 1) d.edge = true;
      else {
        move.current = { from: view.to, to: target, plan: planMove(codes[view.to] ?? "", codes[target] ?? "", language, target > 0 ? codes[target - 1] : codes[target]), p: 0, aim: 1, rush: 1 };
        setView({ from: view.to, to: target });
      }
    }
    const width = stageRef.current?.clientWidth || 300;
    if (d.edge) {
      if (codeRef.current) codeRef.current.style.translate = `${rubberBand(dx, 40)}px 0`;
      return;
    }
    const m = move.current;
    if (!m) return;
    const along = -dx * d.dir;
    m.p = Math.max(0, Math.min(1, along / (width * 0.5)));
    paint(m.p, m.plan);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.dir === 0) return;
    const code = codeRef.current;
    if (d.edge) {
      if (code) {
        const from = code.style.translate || "0px 0";
        code.style.translate = "";
        if (!prefersReducedMotion()) code.animate([{ translate: from }, { translate: "0px 0" }], { duration: MOTION.glide, easing: EASE.glide });
      }
      return;
    }
    const m = move.current;
    if (!m) return;
    const width = stageRef.current?.clientWidth || 300;
    const v = releaseVelocity(d.samples, e.timeStamp) * -d.dir;
    const commit = e.type !== "pointercancel" && decideRelease({ offset: m.p * width * 0.5, velocity: v, size: width * 0.5, threshold: 0.33 });
    m.aim = commit ? 1 : 0;
    if (commit) choose(m.to, "user");
    api.current.run();
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? current + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? current - 1 : e.key === "Home" ? 0 : e.key === "End" ? count - 1 : null;
    if (to === null) return;
    e.preventDefault();
    if (to >= 0 && to <= count - 1 && to !== current) choose(to, "user");
  };

  const step = steps[current];
  const name = step?.filename ?? filename;
  // Changed lines are marked once a move lands; the tint fades in.
  const bandLines = resting ? plan.changed : new Set<number>();
  const iconBtn = cn(
    "inline-flex size-8 flex-none cursor-pointer items-center justify-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) aria-disabled:cursor-default aria-disabled:opacity-40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-foreground/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground pointer-coarse:size-11",
    focusRing,
  );
  const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4" } as const;

  return (
    <section
      ref={rootRef}
      data-slot="code-magic-move"
      aria-label={label}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false);
      }}
      className={cn("min-w-0 overflow-hidden rounded-[12px] border border-border bg-muted/50 text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:bg-muted/30", className)}
      style={style}
    >
      <header className="flex min-h-10 items-center gap-2 border-b border-border py-1 pr-1.5 pl-3.5">
        <svg {...svg} className="size-3.5 flex-none text-muted-foreground">
          <path d="M9.25 1.75H4.5A1.25 1.25 0 0 0 3.25 3v10a1.25 1.25 0 0 0 1.25 1.25h7A1.25 1.25 0 0 0 12.75 13V5.25Z" />
          <path d="M9.25 1.75v3.5h3.5" />
        </svg>
        <span className="min-w-0 flex-1 truncate font-mono text-[12.5px]">{name ?? "Code"}</span>
        {counts && (
          <span className="flex-none font-mono text-[12px] tabular-nums">
            <span className="text-emerald-700 dark:text-emerald-400">+{counts.added}</span> <span className="text-rose-700 dark:text-rose-300">−{counts.removed}</span>
            <span className="sr-only"> lines changed by this step</span>
          </span>
        )}
        {autoPlay && count > 1 && (
          <button
            type="button"
            onClick={() => {
              const next = !autoRunning;
              setPlaying(next);
              if (next) setAsked(true);
              setSaid(next ? "Playing the steps" : "Paused");
            }}
            aria-label={autoRunning ? "Pause the steps" : "Play the steps"}
            className={iconBtn}
          >
            {autoRunning ? (
              <svg {...svg}>
                <path d="M5.5 3.5v9M10.5 3.5v9" />
              </svg>
            ) : (
              <svg {...svg}>
                <path d="M5 3.25v9.5L12.5 8Z" />
              </svg>
            )}
          </button>
        )}
      </header>
      <div
        ref={stageRef}
        role="group"
        tabIndex={0}
        aria-roledescription="code steps"
        aria-label={`${label}, step ${current + 1} of ${count}`}
        onKeyDown={onKey}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative cursor-grab touch-pan-y overflow-hidden bg-card py-3 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-inset active:cursor-grabbing"
      >
        <pre className="sr-only whitespace-pre">
          {codes[current]}
        </pre>
        <div aria-hidden dir="ltr" className="relative font-mono" style={{ fontSize: font, lineHeight: LINE_EM }}>
          {Array.from({ length: maxLines }, (_, i) => (
            <span
              key={`band-${i}`}
              className={cn("absolute inset-x-0 transition-opacity duration-(--su-dur) ease-(--su-ease-out)", bandLines.has(i) ? "bg-foreground/[0.035] opacity-100 shadow-[inset_2px_0_0_var(--primary)] dark:bg-foreground/[0.06]" : "opacity-0")}
              style={{ top: `calc(${i * LINE_EM}em)`, height: `${LINE_EM}em` }}
            />
          ))}
          <div ref={codeRef} className="relative flex" style={{ height: `${plan.toLines * LINE_EM}em` }}>
            <div className="relative flex-none pr-[1.5ch] pl-4 text-right text-muted-foreground tabular-nums" style={{ width: `${gutter + 4}ch` }}>
              {Array.from({ length: maxLines }, (_, i) => (
                <span
                  key={i}
                  ref={(n) => {
                    numberRefs.current[i] = n;
                  }}
                  className="block"
                >
                  {i + 1}
                </span>
              ))}
            </div>
            <div className="relative min-w-0 flex-1 whitespace-pre">
              {plan.words.map((w, i) => (
                <span
                  key={`${safeFrom}-${safeTo}-${i}`}
                  ref={(n) => {
                    wordRefs.current[i] = n;
                  }}
                  className={cn("absolute top-0 left-0 will-change-transform", w.kind === "plain" || w.kind === "inserted" || w.kind === "deleted" ? undefined : TOKEN_CLASS[w.kind])}
                >
                  {w.text}
                </span>
              ))}
              <span ref={caretRef} className="absolute top-0 left-0 h-[1.25em] w-[2px] translate-y-[0.22em] rounded-full bg-primary opacity-0" />
            </div>
          </div>
        </div>
      </div>
      <footer className="border-t border-border">
        <div className="flex gap-1 px-3.5 pt-2.5" role="group" aria-label="Steps">
          {steps.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => choose(i, "user")}
              aria-label={`Step ${i + 1}: ${s.title}`}
              aria-current={i === current ? "step" : undefined}
              className={cn("group/seg relative flex h-6 min-w-0 flex-1 cursor-pointer items-center rounded-[4px] pointer-coarse:h-11", focusRing)}
            >
              <span className="relative block h-1 w-full overflow-hidden rounded-full bg-foreground/12">
                <span
                  key={i === current && autoRunning ? `run-${current}` : "still"}
                  onAnimationEnd={() => {
                    if (i === current && autoRunning) choose((current + 1) % count, "auto");
                  }}
                  className={cn(
                    "absolute inset-0 origin-left rounded-full",
                    i < current || (i === current && !autoRunning) ? "bg-foreground/55" : i === current ? "bg-foreground/55 animate-[su-code-magic-move-fill_linear_both]" : "bg-transparent",
                  )}
                  style={i === current && autoRunning ? { animationDuration: `${hold}s`, animationPlayState: autoHeld ? "paused" : "running" } : undefined}
                />
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-start gap-3 px-3.5 pt-2 pb-3">
          <div className="min-w-0 flex-1">
            <p className="m-0 text-[13px] font-medium">
              <span className="mr-2 font-mono text-[12px] text-muted-foreground tabular-nums">
                {current + 1}/{count}
              </span>
              {step?.title}
            </p>
            {step?.note && <p className="m-0 mt-0.5 text-[12.5px] text-muted-foreground">{step.note}</p>}
          </div>
          <div className="-mr-1.5 flex flex-none">
            <button type="button" aria-label="Previous step" aria-disabled={current === 0 || undefined} onClick={() => current > 0 && choose(current - 1, "user")} className={iconBtn}>
              <svg {...svg}>
                <path d="M10 3.5 5.5 8l4.5 4.5" />
              </svg>
            </button>
            <button type="button" aria-label="Next step" aria-disabled={current === count - 1 || undefined} onClick={() => current < count - 1 && choose(current + 1, "user")} className={iconBtn}>
              <svg {...svg}>
                <path d="m6 3.5 4.5 4.5L6 12.5" />
              </svg>
            </button>
          </div>
        </div>
      </footer>
      <span role="status" className="sr-only">
        {said}
      </span>
    </section>
  );
}

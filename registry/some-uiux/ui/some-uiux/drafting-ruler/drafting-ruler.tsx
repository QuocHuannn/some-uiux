"use client";
/** @registry name="drafting-ruler" type="ui" title="Drafting Ruler" description="A frosted ruler that lies over any picture, plan or canvas. Slide it, turn it by its hole, and draw a line along either edge while the length counts along; every line keeps its length on it. Position, angle and lines can also be typed, any scale and unit works, and lines are plain data with undo." */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { NumberField } from "../number-field/number-field";
import { clamp, detent, keepOn, lineAngle, lineLength, onDrawing, onRuler, reach, readable, round125, snap, tidy, turn180, type RulerEdge, type RulerLine, type RulerPoint, type RulerPose } from "./ruler-geometry";

export type { RulerLine, RulerPoint, RulerPose } from "./ruler-geometry";

export interface DraftingRulerLabels {
  move: string;
  moveHelp: string;
  turn: string;
  x: string;
  y: string;
  angle: string;
  from: string;
  to: string;
  draw: string;
  undo: string;
  clear: string;
  remove: (length: string) => string;
  drawn: (length: string) => string;
  removed: (length: string) => string;
  undone: string;
  cleared: string;
}

export interface DraftingRulerProps {
  /** What is measured: "Plan of the flat". */
  label: string;
  /** The drawing: an image, an SVG, a canvas. It gives the stage its height; without it, size the stage with `stageClassName`. */
  children?: ReactNode;
  /** How many units the drawing is wide. This is the scale. Default 20. */
  span?: number;
  /** Written after every number. Default "cm". */
  unit?: string;
  /** A second scale along the lower edge: `{ unit: "in", per: 2.54 }`, `per` being its size in the first unit. */
  second?: { unit: string; per: number; divisions?: number };
  /** Marks per unit, and the step lines snap to. Default 10. */
  divisions?: number;
  /** Units on the ruler. Default a good half of `span`. */
  length?: number;
  /** BCP 47. Default "en-US". */
  locale?: string;
  /** Digits after the point. Default 1. */
  digits?: number;
  /** The lines, in units from the top left corner: controlled. */
  value?: readonly RulerLine[];
  defaultValue?: readonly RulerLine[];
  /** A line was drawn or removed, or a change undone. */
  onChange?: (lines: RulerLine[]) => void;
  /** Where the 0 of the upper edge lies, and the turn about it: controlled. */
  pose?: RulerPose;
  defaultPose?: RulerPose;
  /** The ruler was put down somewhere else, turned or typed there. Not called while it is still in the hand. */
  onPoseChange?: (pose: RulerPose) => void;
  /** Printed in the middle of the ruler. */
  engraving?: string;
  /** Any CSS colour. Default `--su-accent`, else `--chart-1`. */
  lineColor?: string;
  /** The ruler can be moved, but no line drawn or removed. */
  readOnly?: boolean;
  /** The fields and buttons under the drawing. They are the way in for the keyboard. Default true. */
  controls?: boolean;
  labels?: Partial<DraftingRulerLabels>;
  /** Classes for the drawing's box: size, corners, border. */
  stageClassName?: string;
  className?: string;
}

const LABELS: DraftingRulerLabels = {
  move: "Move the ruler",
  moveHelp: "Arrow keys move it by one mark, with Shift by one unit.",
  turn: "Turn the ruler",
  x: "From the left",
  y: "From the top",
  angle: "Angle",
  from: "Line from",
  to: "Line to",
  draw: "Draw line",
  undo: "Undo",
  clear: "Remove all lines",
  remove: (l) => `${l}, remove this line`,
  drawn: (l) => `Line of ${l} drawn`,
  removed: (l) => `Line of ${l} removed`,
  undone: "Undone",
  cleared: "All lines removed",
};

/** px: across the ruler, and before the 0 and after the last number. */
const THICK = 80;
const HEAD = 16;
/** Reach of an edge to both sides, px. */
const REACH = 15;
const NO_LINES: readonly RulerLine[] = [];

const same = (a: readonly RulerLine[], b: readonly RulerLine[]) => a === b || (a.length === b.length && a.every((l, i) => l.id === b[i]!.id && l.from.x === b[i]!.from.x && l.from.y === b[i]!.from.y && l.to.x === b[i]!.to.x && l.to.y === b[i]!.to.y));

type Hold = { kind: "slide" | "turn"; pose: RulerPose } | { kind: "draw"; edge: RulerEdge; from: number; to: number };

/** Marks along one edge, as one path per weight, in units along and in shares of the thickness across. `px` is the width of a unit. */
function marks(length: number, step: number, divisions: number, px: number, every: number, flip: boolean) {
  const paths = { minor: "", major: "" };
  const count = Math.floor(length / step + 1e-6);
  const half = divisions % 2 === 0 ? divisions / 2 : 0;
  // Marks closer than 3.4 px run together: first the fine ones go, then the halves, then whole units.
  const whole = round125(4 / (px * step * divisions));
  const by = px * step >= 3.4 ? 1 : half > 0 && px * step * half >= 3.4 ? half : divisions * whole;
  for (let i = 0; i <= count; i += by) {
    const unit = i % divisions === 0;
    const long = unit && (whole === 1 || (i / divisions) % every === 0);
    const d = long ? 0.2 : unit || (half > 0 && i % half === 0) ? 0.14 : 0.085;
    const at = (i * step).toFixed(4);
    paths[long ? "major" : "minor"] += flip ? `M${at} 1V${1 - d}` : `M${at} 0V${d}`;
  }
  return paths;
}

function Scale({ length, step, divisions, px, flip, numbers, unit }: { length: number; step: number; divisions: number; px: number; flip: boolean; numbers: boolean; unit: string }) {
  const one = step * divisions;
  const count = Math.floor(length / one + 1e-6);
  const every = round125(Math.max(20, String(count).length * 6.5 + 8) / (px * one));
  const d = marks(length, step, divisions, px, every, flip);
  return (
    <>
      <svg aria-hidden="true" viewBox={`0 0 ${length} 1`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible fill-none stroke-current">
        <path d={d.minor} strokeWidth="1" vectorEffect="non-scaling-stroke" opacity=".62" />
        <path d={d.major} strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
      </svg>
      {numbers &&
        Array.from({ length: Math.floor(count / every) + 1 }, (_, i) => i * every).map((v) => (
          <span key={v} aria-hidden="true" className={cn("absolute -translate-x-1/2 text-[10.5px] leading-none font-semibold tabular-nums", flip ? "bottom-[19px]" : "top-[19px]")} style={{ left: `${((v * one) / length) * 100}%` }}>
            {v}
            {v === 0 && px * one * every >= 34 && <span className="absolute start-full ps-1 font-medium opacity-60">{unit}</span>}
          </span>
        ))}
    </>
  );
}

export function DraftingRuler({ label, children, span = 20, unit = "cm", second, divisions = 10, length: lengthProp, locale = "en-US", digits = 1, value, defaultValue = NO_LINES, onChange, pose: poseProp, defaultPose, onPoseChange, engraving, lineColor, readOnly, controls = true, labels: words, stageClassName, className }: DraftingRulerProps) {
  const labels = { ...LABELS, ...words };
  const id = useId();
  const length = lengthProp ?? Math.max(1, Math.round(span * 0.56));
  const step = 1 / divisions;
  const lowerStep = second ? second.per / (second.divisions ?? 8) : step;

  const [ownLines, setOwnLines] = useState(defaultValue);
  const lines = value ?? ownLines;
  const [ownPose, setOwnPose] = useState<RulerPose>(defaultPose ?? { x: span * 0.16, y: span * 0.14, angle: 0 });
  const pose = poseProp ?? ownPose;
  const [hold, setHold] = useState<Hold | null>(null);
  const [hover, setHover] = useState<{ edge: RulerEdge; at: number } | null>(null);
  const [typed, setTyped] = useState({ from: 0, to: Math.max(1, Math.floor(length / 2)) });
  const [typing, setTyping] = useState(false);
  const [said, setSaid] = useState("");
  const [size, setSize] = useState({ w: 0, h: 0 });
  /** Before it is measured, on the server too, the marks are those of a drawing 480 px wide. */
  const px = (size.w || 480) / span;
  // It glides to a pose it was given. At rest nothing does, or it would trail behind when the drawing gets another size.
  const [glide, setGlide] = useState(false);
  const place = `${pose.x} ${pose.y} ${pose.angle}`;
  const [seenPlace, setSeenPlace] = useState(place);
  if (seenPlace !== place) {
    setSeenPlace(place);
    setGlide(true);
  }
  // What undo goes back to. Lines changed by the page make it pointless, so then it is empty.
  const [past, setPast] = useState<readonly (readonly RulerLine[])[]>([]);
  const [seenLines, setSeenLines] = useState(lines);
  const [sent, setSent] = useState<readonly RulerLine[] | null>(null);
  if (seenLines !== lines) {
    setSeenLines(lines);
    if (past.length && !(sent && same(lines, sent))) setPast([]);
  }
  // A change the page did not take leaves nothing to go back to.
  const back = past.filter((p) => p !== lines);

  const stage = useRef<HTMLDivElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const letGo = useRef<(() => void) | null>(null);
  const shown = hold && hold.kind !== "draw" ? hold.pose : pose;

  const number = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }), [locale, digits]);
  const degrees = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }), [locale]);
  const say = (v: number) => `${number.format(v)} ${unit}`;
  // The same words twice would not be read out twice.
  const tell = (text: string) => setSaid((old) => (old === text ? `${text}\u00a0` : text));
  const sayBoth = (v: number) => (second ? `${say(v)} · ${number.format(v / second.per)} ${second.unit}` : say(v));

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => {
      ro.disconnect();
      letGo.current?.();
    };
  }, []);

  useEffect(() => {
    if (!glide) return;
    const timer = setTimeout(() => setGlide(false), 260);
    return () => clearTimeout(timer);
  }, [glide, place]);

  const change = (next: readonly RulerLine[], keep = true) => {
    if (keep) setPast([...back.slice(-49), lines]);
    const out = [...next];
    setSent(out);
    if (value === undefined) setOwnLines(out);
    onChange?.(out);
  };
  /** Draws along an edge, as far as the drawing goes. `on` is where the ruler lay when the line was begun. */
  const add = (edge: RulerEdge, a: number, b: number, on = pose) => {
    const ends = within(edge, on);
    if (!ends) return;
    const at = (v: number) => {
      const p = onDrawing(on, clamp(v, ...ends), acrossOf(edge));
      return { x: tidy(p.x), y: tidy(p.y) };
    };
    let n = lines.length + 1;
    while (lines.some((l) => l.id === `line-${n}`)) n++;
    const [low, high] = [at(Math.min(a, b)), at(Math.max(a, b))];
    // Its length stands on the left of its way: that is away from the ruler on both edges.
    const line = edge === "upper" ? { id: `line-${n}`, from: low, to: high } : { id: `line-${n}`, from: high, to: low };
    if (lineLength(line) < 1e-6) return;
    change([...lines, line]);
    tell(labels.drawn(say(lineLength(line))));
  };
  const remove = (line: RulerLine) => {
    change(lines.filter((l) => l !== line));
    tell(labels.removed(say(lineLength(line))));
    // The line took its button with it.
    if (undoButton.current) undoButton.current.focus({ preventScroll: true });
    else stage.current?.focus({ preventScroll: true });
  };
  const undo = () => {
    const last = back.at(-1);
    if (!last) return;
    setPast(back.slice(0, -1));
    change(last, false);
    tell(labels.undone);
  };

  const unitPx = () => (stage.current?.clientWidth || 1) / span;
  const tall = () => (stage.current?.clientHeight ?? 0) / unitPx();
  const acrossOf = (edge: RulerEdge) => (edge === "upper" ? 0 : THICK / unitPx());
  const within = (edge: RulerEdge, on: RulerPose) => reach(on, acrossOf(edge), length, span, tall());
  const lay = (next: RulerPose) => (stage.current ? keepOn(next, length, THICK / unitPx(), span, tall()) : next);
  /** Digits that are about a tenth of a pixel, whatever a unit is. */
  const exact = Math.max(0, 4 - Math.floor(Math.log10(span)));
  const put = (next: RulerPose) => {
    const p = lay(next);
    const out = { x: +p.x.toFixed(exact), y: +p.y.toFixed(exact), angle: tidy(p.angle) };
    if (poseProp === undefined) setOwnPose(out);
    onPoseChange?.(out);
  };

  // A drag ends in the page as it is then: with lines that came in meanwhile, and the handlers of now.
  const now = useRef({ add, put });
  useLayoutEffect(() => {
    now.current = { add, put };
  });

  /** A pointer on the drawing, in units: inside its border, and right under zoom and scale. */
  const spot = (e: { clientX: number; clientY: number }): RulerPoint => {
    const el = stage.current!;
    const box = el.getBoundingClientRect();
    const k = box.width / (el.offsetWidth || 1);
    const one = (el.clientWidth * k) / span;
    return { x: (e.clientX - box.left - el.clientLeft * k) / one, y: (e.clientY - box.top - el.clientTop * k) / one };
  };
  /** The mark a pointer is at; null when that edge is off the drawing. */
  const along = (e: { clientX: number; clientY: number }, edge: RulerEdge) => {
    const ends = within(edge, pose);
    return ends && snap(onRuler(pose, spot(e)).along, edge === "upper" ? step : lowerStep, ends);
  };

  /** Follows one pointer until it lets go; `done` only runs when it did so on purpose. */
  const follow = (e: ReactPointerEvent<HTMLElement>, move: (ev: PointerEvent) => void, done: () => void) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const end = (kept: boolean) => {
      letGo.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", stop);
      window.removeEventListener("keydown", onKey, true);
      setHold(null);
      setHover(null);
      setGlide(true);
      if (kept) done();
    };
    const onMove = (ev: PointerEvent) => ev.pointerId === e.pointerId && move(ev);
    const onUp = (ev: PointerEvent) => ev.pointerId === e.pointerId && end(ev.type === "pointerup");
    const stop = () => end(false);
    const onKey = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      stop();
    };
    letGo.current = stop;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", stop);
    window.addEventListener("keydown", onKey, true);
  };

  const slide = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || letGo.current) return;
    const at = spot(e);
    let next = pose;
    follow(
      e,
      (ev) => {
        const p = spot(ev);
        next = lay({ ...pose, x: pose.x + p.x - at.x, y: pose.y + p.y - at.y });
        setHold({ kind: "slide", pose: next });
      },
      () => next !== pose && now.current.put(next),
    );
    e.currentTarget.focus({ preventScroll: true });
    setHold({ kind: "slide", pose });
  };
  const turn = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || letGo.current) return;
    const bearing = (p: RulerPoint) => (Math.atan2(p.y - pose.y, p.x - pose.x) * 180) / Math.PI;
    const off = pose.angle - bearing(spot(e));
    let next = pose;
    follow(
      e,
      (ev) => {
        next = lay({ ...pose, angle: detent(bearing(spot(ev)) + off) });
        setHold({ kind: "turn", pose: next });
      },
      () => next !== pose && now.current.put(next),
    );
    e.currentTarget.focus({ preventScroll: true });
    setHold({ kind: "turn", pose });
  };
  const draw = (e: ReactPointerEvent<HTMLElement>, edge: RulerEdge) => {
    if (e.button !== 0 || letGo.current || readOnly) return;
    const from = along(e, edge);
    if (from === null) return;
    let to = from;
    follow(
      e,
      (ev) => {
        to = along(ev, edge) ?? to;
        setHold({ kind: "draw", edge, from, to });
      },
      () => {
        if (to === from) return;
        now.current.add(edge, from, to, pose);
        if (edge === "upper") setTyped({ from: Math.min(from, to), to: Math.max(from, to) });
      },
    );
    // For Ctrl and Z.
    stage.current?.focus({ preventScroll: true });
    setHold({ kind: "draw", edge, from, to });
  };

  /** The pencil stands where a mouse is, ready to draw. */
  const point = (e: ReactPointerEvent<HTMLElement> | null, edge: RulerEdge) => {
    if (letGo.current) return;
    const at = e?.pointerType === "mouse" ? along(e, edge) : null;
    setHover(at === null ? null : { edge, at });
  };

  const onMoveKey = (e: KeyboardEvent) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const far = e.shiftKey ? 1 : step;
    put({ ...pose, x: tidy(pose.x + d[0]! * far), y: tidy(pose.y + d[1]! * far) });
  };
  const onTurnKey = (e: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 15, PageDown: -15 }[e.key];
    if (by === undefined && e.key !== "Home") return;
    e.preventDefault();
    put({ ...pose, angle: by === undefined ? 0 : turn180(pose.angle + (e.shiftKey ? Math.sign(by) * 15 : by)) });
  };
  const onRootKey = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== "z" || !(e.metaKey || e.ctrlKey) || e.shiftKey || readOnly) return;
    if (e.target instanceof HTMLInputElement) return;
    e.preventDefault();
    undo();
  };

  /** Units as a share of the drawing's width. */
  const u = (v: number) => `${tidy((v / span) * 100)}%`;
  const gliding = !hold && glide && "transition-transform duration-200 ease-(--su-ease-out) motion-reduce:transition-none";
  const live = hold?.kind === "draw" ? hold : null;
  const flipped = Math.abs(shown.angle) > 90;
  const tip = live ? { edge: live.edge, at: live.to } : hold || readOnly ? null : hover;
  const mark = { from: Math.min(typed.from, length), to: Math.min(typed.to, length) };
  const ghost = typing && !live ? mark : null;
  const hasPast = back.length > 0;
  const chip = "rounded-md bg-foreground px-1.5 py-1 text-[11.5px] leading-none font-medium whitespace-nowrap text-background tabular-nums shadow-sm";
  const field = "w-[98px] flex-none";
  const short = "w-[72px] flex-none";
  const quiet = "aria-disabled:pointer-events-none aria-disabled:opacity-45";

  return (
    <div data-slot="drafting-ruler" className={cn("w-full min-w-0", className)} style={{ "--su-line": lineColor ?? "var(--su-accent, var(--chart-1))" } as CSSProperties} onKeyDown={onRootKey}>
      {/* clip, not hidden: a hidden box would scroll when the ruler takes the focus with an end outside. */}
      <div ref={stage} role="group" aria-label={label} tabIndex={-1} dir="ltr" className={cn("relative isolate w-full overflow-clip rounded-2xl border border-border bg-card outline-none", stageClassName)}>
        <div className="select-none [&_img]:pointer-events-none">{children}</div>

        {/* A square as wide as the drawing: in it one unit is the same share across and down, and no size has to be measured. */}
        <div className="pointer-events-none absolute top-0 left-0 aspect-square w-full">
          {lines.map((l) => {
            const long = lineLength(l);
            const angle = lineAngle(l);
            const tag = tagPlace(l, angle, say(long).length, px, size);
            return (
              <div key={l.id} data-su-line="" className="absolute h-0 origin-left" style={{ left: u(l.from.x), top: u(l.from.y), width: u(long), transform: `rotate(${angle.toFixed(3)}deg)` }}>
                <span aria-hidden="true" className="absolute inset-x-0 -top-px h-0.5 rounded-full bg-(--su-line) forced-colors:bg-[CanvasText]" />
                <span aria-hidden="true" className="absolute -top-[5px] -left-px h-2.5 w-0.5 rounded-full bg-(--su-line) forced-colors:bg-[CanvasText]" />
                <span aria-hidden="true" className="absolute -top-[5px] -right-px h-2.5 w-0.5 rounded-full bg-(--su-line) forced-colors:bg-[CanvasText]" />
                {/* On the left of its way, so a line that was just drawn does not keep its length under the ruler. */}
                <span className="absolute left-1/2 grid w-0 place-content-center justify-items-center" style={{ height: 0, top: tag.side, transform: `rotate(${(-angle).toFixed(3)}deg) translate(${tag.x.toFixed(1)}px, ${tag.y.toFixed(1)}px) rotate(${readable(angle).toFixed(3)}deg)` }}>
                  {readOnly ? (
                    <span className="block rounded-md bg-background px-1.5 py-1 text-[11.5px] leading-none font-medium whitespace-nowrap text-foreground tabular-nums shadow-[0_0_0_1px_var(--border)]">{say(long)}</span>
                  ) : (
                    <button type="button" aria-label={labels.remove(say(long))} onClick={() => remove(l)} className={cn("group pointer-events-auto relative block cursor-pointer rounded-md bg-background px-1.5 py-1 text-[11.5px] leading-none font-medium whitespace-nowrap text-foreground tabular-nums shadow-[0_0_0_1px_var(--border)] before:absolute before:-inset-x-1 before:-inset-y-2", focusRing)}>
                      {say(long)}
                      <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 grid size-3.5 scale-50 place-items-center rounded-full bg-foreground text-background opacity-0 transition-[opacity,scale] duration-(--su-dur-fast) group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100">
                        <svg viewBox="0 0 8 8" className="size-2 fill-none stroke-current" strokeWidth="1.4" strokeLinecap="round">
                          <path d="M2 2l4 4M6 2 2 6" />
                        </svg>
                      </span>
                    </button>
                  )}
                </span>
              </div>
            );
          })}

          <div className={cn("absolute inset-0", gliding)} style={{ transform: `translate(${u(shown.x)}, ${u(shown.y)})` }}>
            <div
              data-su-ruler=""
              data-held={hold ? hold.kind : undefined}
              className={cn("absolute top-0 left-0 origin-top-left", gliding)}
              style={{ height: THICK, width: `calc(${u(length)} + ${HEAD * 2}px)`, transform: `rotate(${tidy(shown.angle)}deg) translateX(${-HEAD}px)` }}
            >
              {/* The plate: what is under it stays in sight, softened. */}
              <div
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 rounded-[7px] forced-colors:border bg-[color-mix(in_oklab,var(--background)_46%,transparent)] backdrop-blur-[5px] backdrop-saturate-150 transition-shadow duration-200 dark:bg-[color-mix(in_oklab,color-mix(in_oklab,var(--foreground)_16%,var(--background))_66%,transparent)]",
                  "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_16%,transparent),inset_0_1.5px_0_1px_rgb(255_255_255/.75),inset_0_-1.5px_0_1px_rgb(255_255_255/.4),0_1px_2px_rgb(0_0_0/.16),0_10px_20px_-8px_rgb(0_0_0/.28)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/.2),inset_0_1.5px_0_1px_rgb(255_255_255/.22),0_1px_2px_rgb(0_0_0/.4),0_10px_20px_-8px_rgb(0_0_0/.6)]",
                  (hold?.kind === "slide" || hold?.kind === "turn") && "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_16%,transparent),inset_0_1.5px_0_1px_rgb(255_255_255/.75),inset_0_-1.5px_0_1px_rgb(255_255_255/.4),0_3px_6px_rgb(0_0_0/.14),0_24px_36px_-12px_rgb(0_0_0/.36)]",
                )}
              >
                <span className="absolute inset-0 rounded-[inherit] bg-[linear-gradient(180deg,rgb(255_255_255/.5),transparent_22%,transparent_78%,rgb(255_255_255/.28)),linear-gradient(104deg,transparent_30%,rgb(255_255_255/.32)_38%,transparent_46%,transparent_60%,rgb(255_255_255/.18)_64%,transparent_69%)] dark:opacity-30" />
              </div>
              <button
                type="button"
                aria-label={labels.move}
                aria-describedby={`${id}-move`}
                onPointerDown={slide}
                onKeyDown={onMoveKey}
                className={cn("pointer-events-auto absolute inset-0 touch-none rounded-[7px]", hold?.kind === "slide" ? "cursor-grabbing" : "cursor-grab", focusRing)}
              />
              <div className="pointer-events-none absolute inset-y-0 text-foreground" style={{ left: HEAD, right: HEAD }}>
                <Scale length={length} step={step} divisions={divisions} px={px} flip={false} numbers unit={unit} />
                <Scale length={length} step={lowerStep} divisions={second ? (second.divisions ?? 8) : divisions} px={px} flip numbers={!!second} unit={second?.unit ?? unit} />
                {engraving && (
                  <span aria-hidden="true" className="absolute top-1/2 left-0 w-1/2 -translate-y-1/2 truncate px-6 text-center text-[10px] font-medium tracking-[0.14em] text-foreground/55">
                    {engraving}
                  </span>
                )}
                {(live ?? ghost) && (
                  <span
                    aria-hidden="true"
                    className={cn("absolute h-0.5 rounded-full bg-(--su-line) forced-colors:bg-[CanvasText]", ghost && "opacity-60", live?.edge === "lower" ? "-bottom-px" : "-top-px")}
                    style={{ left: `${(Math.min((live ?? ghost)!.from, (live ?? ghost)!.to) / length) * 100}%`, width: `${(Math.abs((live ?? ghost)!.to - (live ?? ghost)!.from) / length) * 100}%` }}
                  />
                )}
                {!readOnly && (
                  <>
                    <Edge edge="upper" onDown={draw} onHover={point} />
                    <Edge edge="lower" onDown={draw} onHover={point} />
                  </>
                )}
                {tip && (
                  <div aria-hidden="true" className={cn("absolute w-0", tip.edge === "upper" ? "top-0" : "bottom-0")} style={{ left: `${(tip.at / length) * 100}%` }}>
                    <Pencil down={tip.edge === "lower"} pressed={!!live} />
                  </div>
                )}
                {tip && (
                  <div className="absolute top-1/2 w-0" style={{ left: `${(tip.at / length) * 100}%` }}>
                    <span className={cn("absolute", chip)} style={{ transform: `translate(-50%, -50%) rotate(${flipped ? 180 : 0}deg)` }}>
                      {sayBoth(live ? Math.abs(live.to - live.from) : tip.at)}
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                role="slider"
                aria-label={labels.turn}
                aria-valuemin={-180}
                aria-valuemax={180}
                aria-valuenow={Math.round(shown.angle)}
                aria-valuetext={`${degrees.format(shown.angle)}°`}
                onPointerDown={turn}
                onKeyDown={onTurnKey}
                // In the middle, which is the one place that never leaves the drawing.
                className={cn("pointer-events-auto absolute top-1/2 left-1/2 grid size-[30px] -translate-1/2 pointer-coarse:size-10 touch-none place-items-center rounded-full", hold?.kind === "turn" ? "cursor-grabbing" : "cursor-grab", focusRing, "focus-visible:-outline-offset-2")}
              >
                <span aria-hidden="true" className="grid size-[19px] place-items-center rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)] shadow-[inset_0_1px_3px_rgb(0_0_0/.4),0_1px_0_rgb(255_255_255/.6)] dark:shadow-[inset_0_1px_3px_rgb(0_0_0/.7),0_1px_0_rgb(255_255_255/.2)]">
                  <svg viewBox="0 0 14 14" className="size-[11px] fill-none stroke-foreground/75" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11.5 7A4.5 4.5 0 1 1 9.6 3.300M9.9 1.300v2.300H7.6" />
                  </svg>
                </span>
              </button>
              {hold?.kind === "turn" && (
                <span aria-hidden="true" className={cn("absolute top-1/2 left-[calc(50%+20px)]", chip)} style={{ transform: `translateY(-50%) rotate(${flipped ? 180 : 0}deg)` }}>
                  {degrees.format(shown.angle)}°
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <span id={`${id}-move`} className="sr-only">
        {labels.moveHelp}
      </span>
      {controls && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
          <div className="flex flex-wrap gap-1.5">
            <NumberField size="sm" stepper="none" className={field} aria-label={`${labels.x}, ${unit}`} prefix="X" suffix={unit} locale={locale} step={step} largeStep={1} formatOptions={{ maximumFractionDigits: Math.max(1, exact - 1) }} value={tidy(shown.x)} onValueChange={(v) => v !== null && put({ ...pose, x: v })} />
            <NumberField size="sm" stepper="none" className={field} aria-label={`${labels.y}, ${unit}`} prefix="Y" suffix={unit} locale={locale} step={step} largeStep={1} formatOptions={{ maximumFractionDigits: Math.max(1, exact - 1) }} value={tidy(shown.y)} onValueChange={(v) => v !== null && put({ ...pose, y: v })} />
            <NumberField size="sm" stepper="none" className="w-[84px] flex-none" aria-label={labels.angle} prefix={<span aria-hidden="true" className="block size-3 [&_svg]:size-full">{icon("M13.5 13H2.500L10 3M8.5 13a6 6 0 0 0-2.2-4.8")}</span>} suffix="°" locale={locale} step={1} largeStep={15} formatOptions={{ maximumFractionDigits: 1 }} value={tidy(shown.angle)} onValueChange={(v) => v !== null && put({ ...pose, angle: turn180(v) })} />
          </div>
          {!readOnly && (
            <div className="flex flex-1 items-center gap-1.5">
              <div className="flex items-center gap-1.5" onFocus={() => setTyping(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setTyping(false)}>
                <NumberField size="sm" stepper="none" className={short} aria-label={`${labels.from}, ${unit}`} suffix={unit} locale={locale} min={0} max={length} step={step} largeStep={1} formatOptions={{ maximumFractionDigits: Math.max(1, exact - 1) }} value={mark.from} onValueChange={(v) => v !== null && setTyped((t) => ({ ...t, from: clamp(v, 0, length) }))} />
                <span aria-hidden="true" className="text-[12.5px] text-muted-foreground">
                  –
                </span>
                <NumberField size="sm" stepper="none" className={short} aria-label={`${labels.to}, ${unit}`} suffix={unit} locale={locale} min={0} max={length} step={step} largeStep={1} formatOptions={{ maximumFractionDigits: Math.max(1, exact - 1) }} value={mark.to} onValueChange={(v) => v !== null && setTyped((t) => ({ ...t, to: clamp(v, 0, length) }))} />
                <Button size="sm" variant="secondary" aria-disabled={mark.from === mark.to || undefined} className={quiet} onClick={() => add("upper", mark.from, mark.to)}>
                  {labels.draw}
                </Button>
              </div>
              <div className="ms-auto flex gap-1">
                <Button ref={undoButton} size="sm" variant="ghost" aria-label={labels.undo} title={labels.undo} icon={icon("M6 3 2.5 6.5 6 10M2.5 6.5H10a3.5 3.5 0 0 1 0 7H7")} aria-disabled={!hasPast || undefined} className={quiet} onClick={undo} />
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={labels.clear}
                  title={labels.clear}
                  icon={icon("M2.5 4.500h11M6.5 4.500V3h3v1.500M4 4.500l.6 9h6.800l.6-9M6.8 7.200v3.800M9.2 7.200v3.8")}
                  aria-disabled={lines.length === 0 || undefined}
                  className={quiet}
                  onClick={() => {
                    if (!lines.length) return;
                    change([]);
                    tell(labels.cleared);
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

/**
 * Where a line keeps its length: on the left of its way, 15 px off, or on the right when that is over the rim,
 * and moved in by as much as it still stands out. `x` and `y` are px on the drawing.
 */
function tagPlace(l: RulerLine, angle: number, letters: number, px: number, size: { w: number; h: number }) {
  if (!size.w) return { side: -15, x: 0, y: 0 };
  const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const [half, high] = [letters * 3.2 + 7, 11];
  const [rx, ry] = [Math.abs(c) * half + Math.abs(s) * high, Math.abs(s) * half + Math.abs(c) * high];
  const off = (side: number) => {
    const [x, y] = [((l.from.x + l.to.x) / 2) * px - s * side, ((l.from.y + l.to.y) / 2) * px + c * side];
    return { side, x: clamp(x, rx, Math.max(rx, size.w - rx)) - x, y: clamp(y, ry, Math.max(ry, size.h - ry)) - y };
  };
  const [left, right] = [off(-15), off(15)];
  return Math.hypot(left.x, left.y) <= Math.hypot(right.x, right.y) ? left : right;
}

/** What is taken hold of to draw: a strip over the edge, wider than it looks. */
function Edge({ edge, onDown, onHover }: { edge: RulerEdge; onDown: (e: ReactPointerEvent<HTMLElement>, edge: RulerEdge) => void; onHover: (e: ReactPointerEvent<HTMLElement> | null, edge: RulerEdge) => void }) {
  return <div data-su-edge={edge} onPointerDown={(e) => onDown(e, edge)} onPointerMove={(e) => onHover(e, edge)} onPointerLeave={() => onHover(null, edge)} className="pointer-events-auto absolute -inset-x-2 cursor-crosshair touch-none" style={{ height: REACH * 2, [edge === "upper" ? "top" : "bottom"]: -REACH }} />;
}

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

/** The pencil at the edge: its point is on the line, and it leans over as it draws. */
function Pencil({ down, pressed }: { down: boolean; pressed: boolean }) {
  return (
    <svg viewBox="0 0 14 60" width="14" height="60" className="absolute bottom-0 -left-[7px] overflow-visible transition-transform duration-(--su-dur-fast) motion-reduce:transition-none" style={{ transformOrigin: "7px 60px", transform: `${down ? "scaleY(-1) " : ""}translateY(${pressed ? 0 : -3}px) rotate(${pressed ? 24 : 18}deg)`, filter: "drop-shadow(0 2px 2px rgb(0 0 0 / .22))" }}>
      <path d="M2 40 7 60l5-20Z" fill="oklch(0.86 0.055 75)" />
      <path d="M5.5 54 7 60l1.5-6Z" className="fill-(--su-line)" />
      <path d="M2 6h10v34l-1.7-1.600L8.6 40 7 38.4 5.4 40l-1.7-1.600L2 40Z" className="fill-(--su-line)" />
      <path d="M5.4 6h3.200v32.800L7 38.400l-1.6 1.500Z" className="fill-white/25" />
      <path d="M2 3.500h10V7H2Z" fill="oklch(0.8 0.01 250)" />
      <path d="M2 3.500V2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.500Z" fill="oklch(0.75 0.09 15)" />
    </svg>
  );
}

export default DraftingRuler;

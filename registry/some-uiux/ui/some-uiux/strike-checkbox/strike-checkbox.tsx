"use client";
/** @registry name="strike-checkbox" type="ui" title="Strike Checkbox" description="A checkbox ticked by pen: the tick runs on out of the box and crosses the label out in the same stroke, along every line when it wraps, and the ink runs back when it is unticked. A native checkbox underneath, so forms, keys, links in the label and screen readers work as usual." */
/* Adapted from Killersumit/peel-ui (MIT, Copyright (c) 2026 Sumit Singh (@killersumit)) src/registry/primitives/strike-checkbox.tsx at a4fc0e8.
   Rewritten for some-uiux: tick and line are one stroke, the line follows wrapped, changing and right-to-left labels, the label
   can hold links and code, there is a mixed state, and nothing but the browser is needed to move the pen. */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export type StrikeCheckboxSize = "sm" | "md";

export interface StrikeCheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "checked" | "defaultChecked"> {
  checked?: boolean;
  defaultChecked?: boolean;
  /** Called with the new state on every press, after the native change event, when a form reset changes it, and when the browser's Back restores it. */
  onCheckedChange?: (checked: boolean) => void;
  /** Partly done: a dash in the box and no line through the label. Screen readers hear "mixed". */
  indeterminate?: boolean;
  /** The words that are crossed out. Links, code and emphasis are fine. */
  label?: ReactNode;
  /** A line under the label, announced with it and never crossed out. */
  description?: ReactNode;
  /** 16 or 18px box. Default "md". */
  size?: StrikeCheckboxSize;
  /** Colour of the pen: any CSS colour. Default `--su-brand`, else `--chart-1`. */
  ink?: string;
  ref?: Ref<HTMLInputElement>;
}

const SIZE: Record<StrikeCheckboxSize, { box: string; text: string; desc: string; line: string; pen: number }> = {
  sm: { box: "size-4 rounded-[4.500px] my-0.5", text: "text-[13px] gap-x-2.5", desc: "text-[12px]", line: "leading-5", pen: 1.6 },
  md: { box: "size-[18px] rounded-[5px] my-[2px]", text: "text-[14.500px] gap-x-3", desc: "text-[12.5px]", line: "leading-[22px]", pen: 1.75 },
};

const PEN = "pointer-events-none absolute top-0 overflow-visible fill-none stroke-(--su-strike-ink) peer-disabled/strike:opacity-55 forced-colors:stroke-[CanvasText] forced-colors:peer-disabled/strike:stroke-[GrayText]";

/** The tick in a box of 18 by 18, as the pen draws it. */
const TICK = [[4, 9.4], [5.5, 10.4], [6.9, 12], [7.8, 13.8], [9.2, 10.6], [12.4, 5.2], [16.2, 1.9]] as const;
const DASH = "M4.600 9.300C7 8.600 10.800 9.500 13.400 8.800";

const f = (n: number) => Math.round(n * 10) / 10;
type Line = { x: number; y: number; w: number; h: number };

/** The lines of words in `el`, in the layout px of `root`. Spaces, and what is too small to be words, do not count. */
function linesOf(el: HTMLElement, root: HTMLElement): Line[] {
  const at = root.getBoundingClientRect();
  const k = layoutScale(root);
  const range = document.createRange();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const lines: Line[] = [];
  while (walk.nextNode()) {
    if (!walk.currentNode.textContent?.trim()) continue;
    range.selectNodeContents(walk.currentNode);
    for (const r of range.getClientRects()) {
      const box = { x: (r.left - at.left) / k.x, y: (r.top - at.top) / k.y, w: r.width / k.x, h: r.height / k.y };
      if (box.w < 2 || box.h < 4) continue;
      const line = lines.find((l) => Math.abs(l.y + l.h / 2 - box.y - box.h / 2) < Math.max(l.h, box.h) / 2);
      if (!line) {
        lines.push(box);
        continue;
      }
      const end = Math.max(line.x + line.w, box.x + box.w);
      // The height of the tallest words says where the line runs, not a small bit of code.
      if (box.h > line.h) Object.assign(line, { y: box.y, h: box.h });
      line.x = Math.min(line.x, box.x);
      line.w = end - line.x;
    }
  }
  return lines;
}

/** A line by hand from `a` to `b`: it drifts a little, always the same way for the same line. */
function byHand(a: number, b: number, y: number, seed: number, from = ""): string {
  const parts = Math.max(1, Math.round(Math.abs(b - a) / 96));
  const drift = (i: number) => Math.sin(seed * 12.9 + i * 4.7) * 1.15;
  const at = (i: number): [number, number] => [a + ((b - a) * i) / parts, y + (i ? drift(i) : 0) + (i / parts) * -0.7];
  const slope = (i: number) => (i && i < parts ? (at(i + 1)[1] - at(i - 1)[1]) / 6 : drift(i + 9) * 0.5);
  const step = (b - a) / parts / 3;
  let d = from || `M${f(a)} ${f(y)}`;
  for (let i = 0; i < parts; i++) {
    const [p, q] = [at(i), at(i + 1)];
    d += `C${f(p[0] + step)} ${f(p[1] + (i || !from ? slope(i) : 0))} ${f(q[0] - step)} ${f(q[1] - slope(i + 1))} ${f(q[0])} ${f(q[1])}`;
  }
  return d;
}

const tickPath = (x: number, y: number, s: number, rtl: boolean) => {
  const p = TICK.map(([a, b]) => `${f(x + ((rtl ? 18 - a : a) * s) / 18)} ${f(y + (b * s) / 18)}`);
  return `M${p[0]}C${p.slice(1, 4).join(" ")}C${p.slice(4).join(" ")}`;
};

/** The strokes of the pen: the tick and the first line in one, then one for each further line. */
function strokes(root: HTMLElement, box: HTMLElement, label: HTMLElement | null): { paths: string[]; lined: boolean } {
  const at = root.getBoundingClientRect();
  const k = layoutScale(root);
  const b = box.getBoundingClientRect();
  const s = b.width / k.x;
  const [x, y] = [(b.left - at.left) / k.x, (b.top - at.top) / k.y];
  const rtl = getComputedStyle(root).direction === "rtl";
  const lines = label ? linesOf(label, root) : [];
  const tick = tickPath(x, y, s, rtl);
  if (!lines.length) return { paths: [tick], lined: false };
  const way = rtl ? -1 : 1;
  // Through the middle of the small letters, under the marks above them.
  const mid = (l: Line) => l.y + l.h * 0.575;
  const head = (l: Line) => (rtl ? l.x + l.w + 1.5 : l.x - 1.5);
  const tail = (l: Line) => (rtl ? l.x - 2 : l.x + l.w + 2);
  const first = lines[0]!;
  // Up out of the box, over, and down into the words.
  const into = head(first) + way * Math.min(7, first.w / 3);
  const over = `C${f(x + ((rtl ? 18 - 19.4 : 19.4) * s) / 18)} ${f(y - 0.9 * (s / 18))} ${f(into - way * 9)} ${f(mid(first) + 0.4)} ${f(into)} ${f(mid(first))}`;
  return { paths: [byHand(into, tail(first), mid(first), 1, tick + over), ...lines.slice(1).map((l, i) => byHand(head(l), tail(l), mid(l) + 0.3, i + 2))], lined: true };
}

/* One set of observers for every line on the page. All are measured together, then drawn before the browser paints, so a long
   list is laid out once and the ink never trails behind the words. */
const following = new Map<Element, () => void>();
const again = (measures: Iterable<(() => void) | undefined>) => flushSync(() => new Set(measures).forEach((m) => m?.()));
const everyone = () => again(following.values());
let sizes: ResizeObserver | undefined;
let turns: MutationObserver | undefined;

/** Calls `measure` when the words in `label` may have moved in `root`. */
function follow(root: HTMLElement, label: HTMLElement | null, measure: () => void): () => void {
  if (!sizes || !turns) {
    sizes = new ResizeObserver((all) => again(all.map((e) => following.get(e.target))));
    // Turned to right-to-left: the words move, nothing changes its size.
    turns = new MutationObserver(everyone);
  }
  if (!following.size) {
    turns.observe(document.documentElement, { subtree: true, attributeFilter: ["dir"] });
    document.fonts?.addEventListener("loadingdone", everyone);
  }
  const els = label ? [root, label] : [root];
  for (const el of els) {
    following.set(el, measure);
    sizes.observe(el);
  }
  const words = new MutationObserver(() => again([measure]));
  if (label) words.observe(label, { characterData: true, childList: true, subtree: true });
  return () => {
    words.disconnect();
    for (const el of els) {
      following.delete(el);
      sizes?.unobserve(el);
    }
    if (following.size) return;
    turns?.disconnect();
    document.fonts?.removeEventListener("loadingdone", everyone);
  };
}

/** Share of the time the tick takes; the rest goes to the line. */
const TICK_TIME = 0.34;

export function StrikeCheckbox({ checked, defaultChecked = false, onCheckedChange, onChange, indeterminate = false, label, description, size = "md", ink, disabled, id: idProp, className, style, ref, "aria-describedby": describedBy, "aria-invalid": invalid, ...rest }: StrikeCheckboxProps) {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const inked = on && !indeterminate;
  const auto = useId();
  const id = idProp ?? auto;
  const s = SIZE[size];

  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const words = useRef<HTMLLabelElement>(null);
  const ink2 = useRef<SVGGElement>(null);
  /** How much of the drawing time has passed, 0 to 1. It runs back to untick. */
  const pen = useRef({ at: inked ? 1 : 0, raf: 0, last: 0, to: inked ? 1 : 0, lengths: [] as number[], tick: 1 });
  const [drawing, setDrawing] = useState<{ paths: string[]; lined: boolean }>({ paths: [], lined: false });
  const { paths, lined } = drawing;

  /** Puts the ink where the pen is. */
  const draw = useCallback(() => {
    const p = pen.current;
    const all = p.lengths.reduce((a, b) => a + b, 0);
    const t = p.at;
    const beyond = Math.max(0, (t - TICK_TIME) / (1 - TICK_TIME));
    // Down and up at a steady hand, then away along the words.
    let left = t < TICK_TIME ? p.tick * (t / TICK_TIME) ** 1.25 : p.tick + (all - p.tick) * (1 - (1 - beyond) ** 2);
    Array.from(ink2.current?.children ?? []).forEach((el, i) => {
      const long = p.lengths[i] ?? 0;
      const done = Math.min(long, Math.max(0, left));
      left -= long;
      const line = el as SVGPathElement;
      line.style.strokeDasharray = done >= long ? "" : `${done.toFixed(1)} ${(long + 9).toFixed(1)}`;
      // A round cap would leave a dot where nothing is drawn yet.
      line.style.visibility = done > 0.2 ? "" : "hidden";
    });
  }, []);

  const go = useCallback(() => {
    const p = pen.current;
    const el = root.current;
    if (p.at === p.to) return draw();
    const r = el?.getBoundingClientRect();
    // A box that is not laid out (a closed tab) has no height.
    const away = !r?.height || document.hidden || r.bottom < 0 || r.top > window.innerHeight;
    if (away || prefersReducedMotion()) {
      cancelAnimationFrame(p.raf);
      p.raf = 0;
      p.at = p.to;
      return draw();
    }
    if (p.raf) return;
    p.last = performance.now();
    const frame = (now: number) => {
      const all = p.lengths.reduce((a, b) => a + b, 0);
      const ms = Math.min(920, 330 + all * 0.62) * (p.to ? 1 : 0.55);
      const step = Math.min(50, Math.max(1, now - p.last)) / ms;
      p.last = now;
      if (prefersReducedMotion()) p.at = p.to;
      else p.at = p.to ? Math.min(1, p.at + step) : Math.max(0, p.at - step);
      draw();
      p.raf = p.at === p.to ? 0 : requestAnimationFrame(frame);
    };
    p.raf = requestAnimationFrame(frame);
  }, [draw]);

  const measure = useCallback(() => {
    // Out of the layout there is nothing to measure: what is there stays.
    if (!root.current?.offsetWidth || !input.current) return;
    const next = strokes(root.current, input.current, words.current);
    setDrawing((was) => (was.lined === next.lined && was.paths.join() === next.paths.join() ? was : next));
  }, []);

  // Ticked: find out where the words are, and follow them while the line is there.
  const [shown, setShown] = useState(inked);
  if (inked && !shown) setShown(true);
  useLayoutEffect(() => {
    if (!shown) return;
    measure();
    return follow(root.current!, words.current, measure);
  }, [shown, measure, size, !!label]); // eslint-disable-line react-hooks/exhaustive-deps

  // New strokes: the same share of them is drawn at once.
  useLayoutEffect(() => {
    const p = pen.current;
    const all = Array.from(ink2.current?.children ?? []) as SVGPathElement[];
    p.lengths = all.map((el) => el.getTotalLength());
    const box = input.current ? input.current.offsetWidth : 18;
    p.tick = Math.min(p.lengths[0] ?? 1, box * 1.2);
    p.to = inked ? 1 : 0;
    if (!all.length) {
      // Ticked where it cannot be seen: it is drawn when it is shown.
      if (!root.current?.offsetWidth) p.at = p.to;
      return;
    }
    draw();
    go();
  }, [paths, inked, draw, go]);
  useEffect(() => {
    const p = pen.current;
    return () => {
      cancelAnimationFrame(p.raf);
      p.raf = 0;
    };
  }, []);

  // `indeterminate` is a DOM property, not an attribute.
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate;
  }, [indeterminate, on]);

  // A form reset puts the box back to its default after this event without telling React: follow it, then line the box up
  // with the state again. A page that controls it is told first, so what its own onReset sets is what stays.
  const [resets, setResets] = useState(0);
  useLayoutEffect(() => {
    if (resets && input.current) input.current.checked = on;
  }, [resets, on]);
  // Back from another page, the browser has put the box as it was left: follow that too, unless the page controls it.
  useLayoutEffect(() => {
    const el = input.current;
    if (!el || el.checked === on) return;
    if (checked !== undefined) {
      el.checked = on;
      return;
    }
    pen.current.at = el.checked ? 1 : 0;
    // The browser's own state can only be read here.
    setOwn(el.checked);
    onCheckedChange?.(el.checked);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const latest = useRef({ on, defaultChecked, controlled: checked !== undefined, onCheckedChange });
  useEffect(() => {
    latest.current = { on, defaultChecked, controlled: checked !== undefined, onCheckedChange };
  });
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const onReset = (e: Event) => {
      const back = () => {
        const l = latest.current;
        if (e.defaultPrevented || l.on === l.defaultChecked) return;
        if (!l.controlled) setOwn(l.defaultChecked);
        l.onCheckedChange?.(l.defaultChecked);
      };
      const { controlled } = latest.current;
      if (controlled) back();
      setTimeout(() => {
        if (!controlled) back();
        setResets((n) => n + 1);
      });
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [rest.form]);

  const describe = [description ? `${id}-desc` : null, describedBy].filter(Boolean).join(" ") || undefined;
  const bad = invalid === true || invalid === "true";

  return (
    <div
      ref={root}
      data-slot="strike-checkbox"
      data-state={indeterminate ? "mixed" : on ? "on" : "off"}
      className={cn("relative grid items-start", label || description ? "grid-cols-[auto_minmax(0,1fr)]" : "inline-grid", s.text, className)}
      style={{ "--su-strike-ink": ink ?? "var(--su-brand, var(--chart-1))", ...style } as CSSProperties}
    >
      <input
        {...rest}
        ref={(el) => {
          input.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        id={id}
        type="checkbox"
        checked={on}
        disabled={disabled}
        aria-describedby={describe}
        aria-invalid={invalid}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          onChange?.(e);
          if (checked === undefined) setOwn(e.target.checked);
          onCheckedChange?.(e.target.checked);
          // The press cleared it in the browser. It is for the page to say when it is no longer mixed.
          e.target.indeterminate = indeterminate;
        }}
        className={cn(
          "peer/strike mx-0 flex-none cursor-pointer appearance-none bg-card shadow-[0_0_0_1.250px_color-mix(in_srgb,var(--foreground)_38%,transparent),0_1px_1px_rgb(0_0_0/0.05)] transition-[box-shadow,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-94 motion-reduce:active:scale-100",
          "hover:shadow-[0_0_0_1.250px_color-mix(in_srgb,var(--foreground)_58%,transparent),0_1px_1px_rgb(0_0_0/0.05)]",
          bad && "shadow-[0_0_0_1.250px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.12)] hover:shadow-[0_0_0_1.250px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.18)]",
          "disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 disabled:hover:shadow-[0_0_0_1.250px_color-mix(in_srgb,var(--foreground)_38%,transparent)]",
          // Forced colours drop the shadow that draws the box.
          "forced-colors:outline-1 forced-colors:outline-offset-0 forced-colors:outline-solid forced-colors:outline-[CanvasText] forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:outline-[Highlight] forced-colors:disabled:outline-[GrayText]",
          focusRing,
          s.box,
        )}
      />
      {label && (
        <label
          ref={words}
          htmlFor={id}
          className={cn(
            "col-start-2 min-w-0 justify-self-start font-medium break-words transition-colors duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none",
            s.line,
            "cursor-pointer peer-disabled/strike:cursor-not-allowed peer-disabled/strike:text-muted-foreground",
            // The words pale as the line reaches them.
            inked && "text-muted-foreground delay-150",
            // Until the page runs and the words are measured.
            inked && !lined && "line-through decoration-(--su-strike-ink) decoration-2",
            // The lines break in other places on paper.
            inked && "print:line-through print:decoration-(--su-strike-ink) print:decoration-2",
          )}
        >
          {label}
        </label>
      )}
      {description && (
        <p id={`${id}-desc`} className={cn("col-start-2 mt-0.5 leading-snug text-muted-foreground", s.desc)}>
          {description}
        </p>
      )}
      <svg aria-hidden="true" viewBox="0 0 18 18" className={cn(PEN, "start-0", s.box)} strokeWidth={s.pen + 0.2} strokeLinecap="round">
        <path d={DASH} pathLength={1} strokeDasharray="1 2" className={cn("transition-[stroke-dashoffset,opacity] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", !indeterminate && "opacity-0")} strokeDashoffset={indeterminate ? 0 : 1} />
      </svg>
      {inked && (
        <svg aria-hidden="true" viewBox="0 0 18 18" className={cn(PEN, "start-0 rtl:-scale-x-100", s.box, paths.length && "hidden print:block")} strokeWidth={s.pen} strokeLinecap="round" strokeLinejoin="round">
          <path d={tickPath(0, 0, 18, false)} />
        </svg>
      )}
      <svg aria-hidden="true" className={cn(PEN, "left-0 size-px print:hidden")} strokeWidth={s.pen} strokeLinecap="round" strokeLinejoin="round">
        <g ref={ink2}>
          {paths.map((d, i) => (
            <path key={i} d={d} style={{ visibility: "hidden" }} />
          ))}
        </g>
      </svg>
    </div>
  );
}

export default StrikeCheckbox;

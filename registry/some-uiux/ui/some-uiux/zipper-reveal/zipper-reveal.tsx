"use client";
/** @registry name="zipper-reveal" type="ui" title="Zipper Reveal" description="Two halves of real cloth zipped over your content. Pull the slider down and the teeth part one by one while the cloth folds back; at the bottom the halves slide away. A plain button opens and closes it, and until it is open the content cannot be reached or read out." */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, layoutScale, onPaper } from "@/lib/some-uiux/utils";
import { CLOTH_CSS, onPixelRatio, type ClothPrint } from "@/lib/some-uiux/cloth";
import { Button } from "../button";
import { resolveShaderColor } from "../shader-canvas/shader-mount";
import { HINGE, METALS, PAD, PITCH, STOP, ZipperEngine, type ZipperMetal } from "./zipper-engine";

export type { ZipperMetal } from "./zipper-engine";

export interface ZipperRevealProps {
  /** What is under the cloth. It is inert until opened. */
  children: ReactNode;
  /** What is in there, for the group and for what is read out: "The spring jacket". */
  label: string;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called when the zip is pulled to the bottom, and when the button opens or closes it. */
  onOpenChange?: (open: boolean, by: "drag" | "key" | "button") => void;
  /** The button that opens it without dragging. Default "Unzip". */
  openLabel?: string;
  /** The same button once it is open. Default "Zip it up again"; null leaves it out. */
  closeLabel?: string | null;
  /** Name of the slider. Default "Zipper". */
  sliderLabel?: string;
  /** Beside the button once it is open: a date, a condition. */
  footer?: ReactNode;
  /** Colour of the cloth: any CSS colour. Default a grey of the theme. */
  color?: string;
  /** Words sewn onto the left half, one per line. */
  print?: string;
  /** Colour of those words. Default a strong mix of the text colour and the cloth. */
  printColor?: string;
  /** Colour of the teeth and the slider. Default "silver". */
  metal?: ZipperMetal;
  /** How far down letting go runs on to the bottom, 0 to 1. Default 0.5. */
  finish?: number;
  /** Classes for the panel with the content: give it its height here. */
  panelClassName?: string;
  className?: string;
}

const CLOTH = "color-mix(in oklab, var(--foreground) 20%, var(--card))";

/** The slider and its pull, 48 by 78 px, the seam in the middle. */
function Slider({ id, metal, pull }: { id: string; metal: ZipperMetal; pull: (el: SVGGElement | null) => void }) {
  const m = METALS[metal];
  return (
    <svg aria-hidden="true" viewBox="-24 -26 48 78" className="pointer-events-none absolute inset-0 size-full overflow-visible">
      <defs>
        <linearGradient id={`${id}a`} x1="0" x2="1" y1="0" y2=".25">
          <stop offset="0" stopColor={m.low} />
          <stop offset=".22" stopColor={m.high} />
          <stop offset=".55" stopColor={m.mid} />
          <stop offset=".8" stopColor={m.high} />
          <stop offset="1" stopColor={m.low} />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={m.high} />
          <stop offset=".5" stopColor={m.mid} />
          <stop offset="1" stopColor={m.low} />
        </linearGradient>
      </defs>
      <path d="M-11.500 -15q0 -4 4 -4h15q4 0 4 4l-3 25q-.6 4 -4.500 4h-8q-3.900 0 -4.500 -4z" transform="translate(1 2.500)" fill="black" opacity=".28" />
      <path d="M-11.500 -15q0 -4 4 -4h15q4 0 4 4l-3 25q-.6 4 -4.500 4h-8q-3.900 0 -4.500 -4z" fill={`url(#${id}a)`} stroke={m.edge} strokeOpacity=".7" strokeWidth=".7" />
      <path d="M-8.500 -16.200h17" stroke="white" strokeOpacity=".7" strokeWidth=".9" strokeLinecap="round" />
      {/* The bridge the pull hangs from. */}
      <path d="M-3.600 -12q0 -2.500 3.600 -2.500t3.600 2.500v18q0 3 -3.600 3t-3.600 -3z" fill={`url(#${id}b)`} stroke={m.edge} strokeOpacity=".6" strokeWidth=".6" />
      <g ref={pull} style={{ transformOrigin: `0px ${HINGE}px` }}>
        <g transform={`translate(0 ${HINGE})`}>
          <path d="M-4.500 -4.500q4.500 -3.500 9 0l3 33q.8 9 -7.500 9t-7.500 -9zM-2.600 0v7q0 2 2.600 2t2.600 -2v-7q0 -2 -2.600 -2t-2.600 2zM-3.700 24v5q0 3.600 3.700 3.600t3.700 -3.600v-5q0 -3.600 -3.700 -3.600t-3.700 3.600z" transform="translate(1.500 3)" fill="black" fillRule="evenodd" opacity=".26" />
          <path d="M-4.500 -4.500q4.500 -3.500 9 0l3 33q.8 9 -7.500 9t-7.500 -9zM-2.600 0v7q0 2 2.600 2t2.600 -2v-7q0 -2 -2.600 -2t-2.600 2zM-3.700 24v5q0 3.600 3.700 3.600t3.700 -3.600v-5q0 -3.600 -3.700 -3.600t-3.700 3.600z" fill={`url(#${id}a)`} fillRule="evenodd" stroke={m.edge} strokeOpacity=".7" strokeWidth=".7" />
          <path d="M-4.200 11l-1.200 15" stroke="white" strokeOpacity=".6" strokeWidth=".9" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

export function ZipperReveal({ children, label, open: openProp, defaultOpen = false, onOpenChange, openLabel = "Unzip", closeLabel = "Zip it up again", sliderLabel = "Zipper", footer, color = CLOTH, print, printColor, metal = "silver", finish = 0.5, panelClassName, className }: ZipperRevealProps) {
  const id = useId();
  const svg = id.replace(/\W/g, "");
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  // Whether the cloth has left the box: it stays in view until its last fold is out.
  const [away, setAway] = useState(open);
  const [was, setWas] = useState(open);
  const [asked, setAsked] = useState(0);
  if (was !== open) {
    setWas(open);
    if (!open) setAway(false);
  }
  const ink = printColor ?? `color-mix(in oklab, var(--foreground) 68%, ${color})`;

  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLSpanElement>(null);
  const teeth = useRef<HTMLCanvasElement>(null);
  const slider = useRef<HTMLDivElement>(null);
  const pull = useRef<SVGGElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const engine = useRef<ZipperEngine>(null);
  const grip = useRef<{ id: number; end: (cancel: boolean) => void } | null>(null);
  const by = useRef<"drag" | "key">("drag");
  /** The button was pressed and may leave the page with the focus on it. */
  const pressed = useRef(false);
  const now = useRef({ open, color, ink, metal });
  useLayoutEffect(() => {
    now.current = { open, color, ink, metal };
  });

  const request = (next: boolean, how: "drag" | "key" | "button") => {
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next, how);
    setAsked((n) => n + 1);
  };
  const ask = useRef(request);
  useLayoutEffect(() => {
    ask.current = request;
  });

  /** Colours and the sewn words, read from the page as it is now. */
  const dress = useCallback(() => {
    const e = engine.current;
    const el = cover.current;
    if (!e || !el) return;
    const { color: c, ink: i, metal: m } = now.current;
    const cloth = resolveShaderColor(el, c);
    const bright = cloth[0] * 0.3 + cloth[1] * 0.6 + cloth[2] * 0.1;
    e.dress({ color: cloth, twill: 1, thread: 1.5, gloss: 0.2, shadow: bright > 0.5 ? 0.42 : 0.6 }, m, sew(words.current, resolveShaderColor(el, i)));
  }, []);

  useLayoutEffect(() => {
    const p = panel.current;
    if (!p) return;
    const parts = { panel: p, cover: cover.current!, host: host.current!, flaps: [left.current!, right.current!] as [HTMLElement, HTMLElement], teeth: teeth.current!, slider: slider.current!, pull: pull.current as unknown as HTMLElement };
    const e = new ZipperEngine(
      parts,
      {
        onSlide: (at) => {
          const n = Math.round(at * 100);
          slider.current?.setAttribute("aria-valuenow", String(n));
          slider.current?.setAttribute("aria-valuetext", `${n}% open`);
        },
        onBottom: () => {
          grip.current?.end(false);
          ask.current(true, by.current);
        },
        onRest: (isOpen) => setAway(isOpen),
      },
      now.current.open,
    );
    engine.current = e;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    e.still = still.matches;
    dress();
    e.layout();
    const refit = () => {
      e.layout();
      dress();
    };
    const calm = () => {
      e.still = still.matches;
      e.layout(true);
    };
    const ro = new ResizeObserver(refit);
    ro.observe(p);
    const offPaper = [
      onPaper(
        () => (refit(), e.now()),
        () => e.canvas,
      ),
      // The teeth lie on the cloth, on a canvas of their own.
      onPaper(
        () => {},
        () => teeth.current,
      ),
    ];
    const unwatch = onPixelRatio(refit);
    const io = new IntersectionObserver(([x]) => e.see(!!x?.isIntersecting));
    io.observe(p);
    const mo = new MutationObserver(dress);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", dress);
    still.addEventListener("change", calm);
    void document.fonts?.ready.then(() => engine.current === e && dress());
    return () => {
      grip.current?.end(true);
      ro.disconnect();
      offPaper.forEach((off) => off());
      unwatch();
      io.disconnect();
      mo.disconnect();
      scheme.removeEventListener("change", dress);
      still.removeEventListener("change", calm);
      e.dispose();
      engine.current = null;
    };
  }, [dress]);

  useEffect(dress, [color, ink, metal, print, dress]);

  useLayoutEffect(() => {
    engine.current?.setOpen(open);
    const active = document.activeElement;
    const lost = pressed.current && !toggle.current && (!active || active === document.body);
    pressed.current = false;
    // What had the focus goes away: on to what was opened, or back to the button.
    if (open && (lost || slider.current?.contains(active))) content.current?.focus({ preventScroll: true });
    else if (!open && content.current?.contains(active)) toggle.current?.focus({ preventScroll: true });
  }, [open]);
  // Asked to open and kept closed by the page: it zips up again.
  useEffect(() => {
    if (asked && !now.current.open) engine.current?.back();
  }, [asked]);

  const local = (e: { clientX: number; clientY: number }): [number, number] => {
    const box = panel.current!.getBoundingClientRect();
    const k = layoutScale(panel.current!);
    return [(e.clientX - box.left) / k.x - panel.current!.clientLeft, (e.clientY - box.top) / k.y - panel.current!.clientTop];
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (e.button !== 0 || grip.current || !engine.current?.grab(...local(e))) return;
    by.current = "drag";
    el.setPointerCapture(e.pointerId);
    const move = (ev: globalThis.PointerEvent) => ev.pointerId === grip.current?.id && engine.current?.dragTo(...local(ev));
    const up = (ev: globalThis.PointerEvent) => ev.pointerId === grip.current?.id && grip.current.end(false);
    const cancel = (ev: globalThis.PointerEvent) => ev.pointerId === grip.current?.id && grip.current.end(true);
    const stop = () => grip.current?.end(true);
    const key = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      stop();
    };
    const end = (cancelled: boolean) => {
      const g = grip.current;
      grip.current = null;
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", cancel);
      el.removeEventListener("lostpointercapture", cancel);
      window.removeEventListener("blur", stop);
      window.removeEventListener("keydown", key, true);
      if (g && el.hasPointerCapture(g.id)) el.releasePointerCapture(g.id);
      el.removeAttribute("data-su-held");
      engine.current?.release(cancelled, finish);
    };
    grip.current = { id: e.pointerId, end };
    el.setAttribute("data-su-held", "");
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("lostpointercapture", cancel);
    window.addEventListener("blur", stop);
    window.addEventListener("keydown", key, true);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const z = engine.current;
    if (!z || open) return;
    const step: Record<string, number> = { ArrowDown: 0.1, ArrowRight: 0.1, ArrowUp: -0.1, ArrowLeft: -0.1, PageDown: 0.3, PageUp: -0.3 };
    const to = e.key in step ? z.aim + step[e.key]! : e.key === "Home" ? 0 : e.key === "End" || e.key === "Enter" || e.key === " " ? 1 : null;
    if (to === null) return;
    e.preventDefault();
    by.current = "key";
    z.slideTo(to > 0.99 ? 1 : to);
  };

  const shown = !open || !away;
  const cloth = { backgroundColor: color, backgroundImage: `linear-gradient(100deg, rgb(255 255 255 / .05), transparent 22%, rgb(0 0 0 / .07) 40%, transparent 58%, rgb(255 255 255 / .05) 74%, rgb(0 0 0 / .05)), ${CLOTH_CSS}` };

  return (
    <div role="group" aria-label={label} data-slot="zipper-reveal" data-state={open ? "open" : "closed"} className={cn("w-full min-w-0", className)}>
      <div ref={panel} className={cn("relative isolate overflow-hidden rounded-2xl bg-card text-card-foreground", !open && "select-none", panelClassName)}>
        <div ref={content} id={`${id}-content`} role="group" aria-label={`${label}, opened`} tabIndex={open ? -1 : undefined} inert={!open} className={cn("rounded-[inherit] outline-none transition-transform duration-500 ease-out motion-reduce:transition-none", !open && "scale-[0.97]", focusRing, "focus-visible:-outline-offset-2")}>
          {children}
        </div>
        {/* The edge of the card, under the cloth. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-border ring-inset" />
        <div ref={cover} aria-hidden="true" className={cn("group/zip pointer-events-none absolute inset-0 motion-reduce:transition-[opacity,visibility] motion-reduce:duration-200", !shown && "invisible", open && "motion-reduce:invisible motion-reduce:opacity-0")}>
          {/* The cover before the cloth is drawn, and where it cannot be. */}
          <div className="absolute inset-0 group-data-su-drawn/zip:invisible">
            <div ref={left} className="absolute inset-0" style={{ ...cloth, clipPath: "inset(0 50% 0 0)" }}>
              {print && (
                <span ref={words} className="absolute bottom-6 left-6 flex flex-col items-start text-[clamp(17px,7cqw,30px)] leading-[1.02] font-bold tracking-[-0.02em]" style={{ color: ink }}>
                  {print.split(/\s+/).map((w, i) => (
                    <span key={i}>{w}</span>
                  ))}
                </span>
              )}
            </div>
            <div ref={right} className="absolute inset-0" style={{ ...cloth, clipPath: "inset(0 0 0 50%)" }} />
          </div>
          {/* Hidden while it has no cloth: a canvas that lost the GPU shows a blank box with an error mark. */}
          <div ref={host} className="absolute inset-0 opacity-0 group-data-su-drawn/zip:opacity-100" />
          <span className="absolute inset-y-0 left-1/2 w-[18px] -translate-x-1/2 shadow-[0_0_0_1px_rgb(0_0_0/.25)] group-data-su-live/zip:hidden" style={{ backgroundColor: `color-mix(in oklab, ${color} 52%, black)` }} />
          <svg className="absolute left-1/2 w-9 -translate-x-1/2 group-data-su-live/zip:hidden" style={{ top: STOP, height: `calc(100% - ${2 * STOP}px)` }}>
            <defs>
              <pattern id={`${svg}t`} width="36" height={2 * PITCH} patternUnits="userSpaceOnUse">
                <rect x="12" y=".4" width="8.600" height="3.200" rx="1.200" fill={METALS[metal].mid} />
                <rect x="15.400" y={PITCH + 0.4} width="8.600" height="3.200" rx="1.200" fill={METALS[metal].mid} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${svg}t)`} />
          </svg>
          <canvas ref={teeth} className="absolute inset-0 size-full" />
        </div>
        <div
          ref={slider}
          role="slider"
          tabIndex={open ? -1 : 0}
          aria-label={sliderLabel}
          aria-controls={`${id}-content`}
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={open ? 100 : 0}
          aria-valuetext={open ? "100% open" : "0% open"}
          aria-hidden={open || undefined}
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
          className={cn("absolute top-0 left-1/2 -ml-6 h-[78px] w-12 cursor-grab touch-none rounded-xl data-su-held:cursor-grabbing", focusRing, "focus-visible:-outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-opacity motion-reduce:duration-200", !shown && "invisible", open && "pointer-events-none motion-reduce:invisible motion-reduce:opacity-0")}
          style={{ transformOrigin: `24px ${STOP}px` }}
        >
          <Slider id={`${svg}s`} metal={metal} pull={(el) => void (pull.current = el)} />
        </div>
      </div>
      <div className="mt-2 flex min-h-8 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[12.5px] text-muted-foreground pointer-coarse:min-h-10">
        {open && footer}
        {(!open || closeLabel !== null) && (
          <Button ref={toggle} variant="ghost" aria-expanded={open} aria-controls={`${id}-content`} onClick={() => ((pressed.current = true), request(!open, "button"))}>
            {open ? closeLabel : openLabel}
          </Button>
        )}
      </div>
      <span role="status" className="sr-only">
        {asked ? `${label}: ${open ? "open" : "closed"}.` : ""}
      </span>
    </div>
  );
}

/** The words of the cover drawn to a canvas, to be sewn onto the cloth where they stand. */
function sew(el: HTMLElement | null, color: readonly number[]): ClothPrint | null {
  if (!el || !el.offsetWidth) return null;
  const css = getComputedStyle(el);
  const k = 3;
  const image = document.createElement("canvas");
  const pad = 4;
  image.width = (el.offsetWidth + pad * 2) * k;
  image.height = (el.offsetHeight + pad * 2) * k;
  const g = image.getContext("2d");
  if (!g) return null;
  g.scale(k, k);
  g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  g.letterSpacing = css.letterSpacing === "normal" ? "0px" : css.letterSpacing;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillStyle = "#fff";
  const size = parseFloat(css.fontSize);
  for (const w of el.children as HTMLCollectionOf<HTMLElement>) g.fillText(w.textContent ?? "", pad + w.offsetLeft, pad + w.offsetTop + w.offsetHeight / 2 + size * 0.36);
  return { image, color, box: { x: el.offsetLeft - pad + PAD, y: el.offsetTop - pad + PAD, w: el.offsetWidth + pad * 2, h: el.offsetHeight + pad * 2 } };
}

export default ZipperReveal;

"use client";
/** @registry name="veil-reveal" type="ui" title="Veil Reveal" description="A loose satin cloth lies over your content, creased and with a hem. It comes up under the pointer, folds as you drag it, and flies off when you pull or tap it; it can be laid back. A plain button does the same, and until the veil is off the content cannot be reached or read out." */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, layoutScale, onPaper } from "@/lib/some-uiux/utils";
import { CLOTH_CSS, FOLDS_CSS, onPixelRatio } from "@/lib/some-uiux/cloth";
import { Button } from "../button";
import { resolveShaderColor } from "../shader-canvas/shader-mount";
import { OVER, VeilEngine } from "./veil-engine";

export interface VeilRevealProps {
  /** What is under the veil. It is inert until the veil is off. */
  children: ReactNode;
  /** What is in there, for the group and for what is read out: "Tonight's painting". */
  label: string;
  /** Whether the veil is off. */
  open?: boolean;
  defaultOpen?: boolean;
  /** Called when the veil is pulled off or tapped, and when the button takes it off or lays it back. */
  onOpenChange?: (open: boolean, by: "drag" | "tap" | "button") => void;
  /** The button that takes it off without dragging. Default "Lift the veil". */
  openLabel?: string;
  /** The same button once it is off. Default "Cover it again"; null leaves it out. */
  closeLabel?: string | null;
  /** Beside the button once it is off: a date, a condition. */
  footer?: ReactNode;
  /** Colour of the cloth: any CSS colour. Default a grey of the theme. */
  color?: string;
  /** How much shines through, 0 to 1. Above 0 the content is blurred until the veil is off. Default 0. */
  sheer?: number;
  /** Satin gloss, 0 to 1. Default 0.5. */
  gloss?: number;
  /** Classes for the box with the content: its size and corners. */
  panelClassName?: string;
  className?: string;
}

const CLOTH = "color-mix(in oklab, var(--foreground) 20%, var(--card))";

export function VeilReveal({ children, label, open: openProp, defaultOpen = false, onOpenChange, openLabel = "Lift the veil", closeLabel = "Cover it again", footer, color = CLOTH, sheer: sheerProp = 0, gloss = 0.5, panelClassName, className }: VeilRevealProps) {
  const id = useId();
  const sheer = Math.min(1, Math.max(0, sheerProp));
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  // Whether the cloth has gone: it stays in view until the last of it has.
  const [away, setAway] = useState(open);
  const [drawn, setDrawn] = useState(false);
  const [was, setWas] = useState(open);
  const [asked, setAsked] = useState(0);
  if (was !== open) {
    setWas(open);
    if (!open) setAway(false);
  }

  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const cloth = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const engine = useRef<VeilEngine>(null);
  /** The button was pressed and may leave the page with the focus on it. */
  const pressed = useRef(false);
  const grip = useRef<{ id: number; end: (how: "up" | "cancel", t: number) => void } | null>(null);
  const now = useRef({ open, color, sheer, gloss });
  useLayoutEffect(() => {
    now.current = { open, color, sheer, gloss };
  });

  const request = (next: boolean, how: "drag" | "tap" | "button") => {
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next, how);
    setAsked((n) => n + 1);
  };
  const ask = useRef(request);
  useLayoutEffect(() => {
    ask.current = request;
  });

  const dress = useCallback(() => {
    const el = panel.current;
    if (!el) return;
    const { color: c, sheer: s, gloss: g } = now.current;
    const rgb = resolveShaderColor(el, c);
    // On a dark page a shadow has to be deeper to be seen.
    const dark = resolveShaderColor(el, "var(--background)")[1] < 0.4;
    engine.current?.dress({ color: rgb, cover: 1 - s * 0.7, thread: 1.5, gloss: g, shadow: dark ? 0.62 : 0.34 });
  }, []);

  useLayoutEffect(() => {
    const p = panel.current;
    if (!p) return;
    const e = new VeilEngine(
      { panel: p, host: host.current! },
      {
        onOff: (by) => ask.current(true, by),
        onDrawn: setDrawn,
        onRest: (off) => setAway(off),
      },
      now.current.open,
    );
    engine.current = e;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    e.still = still.matches;
    dress();
    e.layout();
    const refit = () => {
      grip.current?.end("cancel", 0);
      e.layout();
    };
    const calm = () => {
      grip.current?.end("cancel", 0);
      e.still = still.matches;
      e.layout(true);
    };
    const ro = new ResizeObserver(refit);
    ro.observe(p);
    const offPaper = onPaper(
      () => (refit(), e.now()),
      () => e.canvas,
    );
    window.addEventListener("resize", refit);
    const unwatch = onPixelRatio(refit);
    const io = new IntersectionObserver(([x]) => e.see(!!x?.isIntersecting));
    io.observe(p);
    const mo = new MutationObserver(dress);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", dress);
    still.addEventListener("change", calm);
    return () => {
      grip.current?.end("cancel", 0);
      ro.disconnect();
      offPaper();
      window.removeEventListener("resize", refit);
      unwatch();
      io.disconnect();
      mo.disconnect();
      scheme.removeEventListener("change", dress);
      still.removeEventListener("change", calm);
      e.dispose();
      engine.current = null;
    };
  }, [dress]);

  useEffect(dress, [color, sheer, gloss, dress]);

  useLayoutEffect(() => {
    grip.current?.end("cancel", 0);
    engine.current?.setOpen(open);
    const active = document.activeElement;
    const lost = pressed.current && !toggle.current && (!active || active === document.body);
    pressed.current = false;
    if (open && lost) content.current?.focus({ preventScroll: true });
    else if (!open && content.current?.contains(active)) toggle.current?.focus({ preventScroll: true });
  }, [open]);
  // Asked to come off and kept on by the page: it falls back.
  useEffect(() => {
    if (asked && !now.current.open) engine.current?.back();
  }, [asked]);

  const local = (e: { clientX: number; clientY: number }) => {
    const box = panel.current!.getBoundingClientRect();
    const k = layoutScale(panel.current!);
    return { x: (e.clientX - box.left) / k.x, y: (e.clientY - box.top) / k.y };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (e.button !== 0 || grip.current || open) return;
    const from = local(e);
    const held = engine.current?.grab(from.x, from.y, e.timeStamp) ?? false;
    const at = e.timeStamp;
    let moved = false;
    el.setPointerCapture(e.pointerId);
    const mine = (ev: globalThis.PointerEvent) => ev.pointerId === grip.current?.id;
    const move = (ev: globalThis.PointerEvent) => {
      if (!mine(ev)) return;
      const p = local(ev);
      moved ||= Math.hypot(p.x - from.x, p.y - from.y) > 5;
      if (held) engine.current?.dragTo(p.x, p.y, ev.timeStamp);
    };
    const up = (ev: globalThis.PointerEvent) => mine(ev) && grip.current?.end("up", ev.timeStamp);
    const cancel = (ev: globalThis.PointerEvent) => mine(ev) && grip.current?.end("cancel", ev.timeStamp);
    const stop = () => grip.current?.end("cancel", 0);
    const key = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      stop();
    };
    const end = (how: "up" | "cancel", t: number) => {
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
      const tap = how === "up" && !moved && t - at < 500;
      if (held) engine.current?.release(how === "cancel" ? "cancel" : tap ? "tap" : "drop", t);
      else if (tap) ask.current(true, "tap");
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

  const cover = sheer ? `color-mix(in oklab, ${color} ${Math.round((1 - sheer * 0.6) * 100)}%, transparent)` : color;

  return (
    <div role="group" aria-label={label} data-slot="veil-reveal" data-state={open ? "open" : "covered"} className={cn("w-full min-w-0", className)}>
      <div ref={panel} className={cn("relative rounded-2xl bg-card text-card-foreground", !open && "select-none", panelClassName)}>
        <div
          ref={content}
          id={`${id}-content`}
          role="group"
          aria-label={`${label}, shown`}
          tabIndex={open ? -1 : undefined}
          inert={!open}
          className={cn("overflow-hidden rounded-[inherit] transition-[filter] duration-500 ease-out motion-reduce:transition-none", focusRing)}
          style={sheer && !open ? { filter: `blur(${(4 + sheer * 10).toFixed(1)}px)` } : undefined}
        >
          {children}
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-border ring-inset" />
        <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 z-10 motion-reduce:transition-[opacity,visibility] motion-reduce:duration-200", open && away && "invisible", open && "motion-reduce:invisible motion-reduce:opacity-0")}>
          {/* The cover before the cloth is drawn, and where it cannot be. */}
          <div
            className={cn("absolute overflow-hidden rounded-[3px] shadow-[0_2px_10px_rgb(0_0_0/.22)] transition-opacity duration-200", (drawn || (open && !away)) && "opacity-0", open && away && "opacity-0")}
            style={{ inset: -OVER, backgroundColor: cover, backgroundImage: `${FOLDS_CSS}, ${CLOTH_CSS}` }}
          >
            <span className="absolute inset-[5px] border border-dashed border-white/20" />
          </div>
          <div ref={host} className={cn("absolute", !drawn && "opacity-0")} />
        </div>
        <div
          ref={cloth}
          aria-hidden="true"
          onPointerDown={onPointerDown}
          onPointerMove={(e) => {
            if (e.pointerType !== "touch" && !grip.current) engine.current?.point(local(e));
          }}
          onPointerLeave={() => engine.current?.point(null)}
          className={cn("absolute z-10 cursor-grab touch-pan-y data-su-held:cursor-grabbing", open && "hidden")}
          style={{ inset: -OVER }}
        />
      </div>
      <div className="mt-4 flex min-h-8 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[12.5px] text-muted-foreground pointer-coarse:min-h-10">
        {open && footer}
        {(!open || closeLabel !== null) && (
          <Button ref={toggle} variant="ghost" aria-expanded={open} aria-controls={`${id}-content`} onClick={() => ((pressed.current = true), request(!open, "button"))}>
            {open ? closeLabel : openLabel}
          </Button>
        )}
      </div>
      <span role="status" className="sr-only">
        {asked ? `${label}: ${open ? "shown" : "covered"}.` : ""}
      </span>
    </div>
  );
}

export default VeilReveal;

"use client";
/** @registry name="scratch-reveal" type="ui" title="Scratch Reveal" description="A foil you rub off with a finger or the mouse to see what is under it: a code, a name, an answer. A plain button under it opens it without scratching, and until it is open the content cannot be reached, selected or read out." */
/* Adapted from clankclankclankclank/react-juice (MIT, Copyright (c) 2026 React Juice) src/components/juice/scratch-foil.tsx at 61a0bf1.
   Rewritten for some-uiux: the button is always in view, focus moves on to what was opened, the page still scrolls under a
   finger, no loop runs while nothing moves, and the foil covers from the first paint. */

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";

export interface ScratchRevealProps {
  /** What is under the foil. It is inert until opened. */
  children: ReactNode;
  /** What this is, for the group and for what is read out: "Your December coupon". */
  label: string;
  /** Printed on the foil. Default "Scratch here". */
  foilText?: string;
  /** The button that opens it without scratching. Default "Open without scratching". */
  openLabel?: string;
  /** Takes the place of the button once it is open: a date, a condition, a next step. Default "Opened". */
  footer?: ReactNode;
  revealed?: boolean;
  defaultRevealed?: boolean;
  /** Called once, when enough has been scratched or the button was pressed. */
  onReveal?: (by: "scratch" | "button") => void;
  /** Width of the scratch, px. Default 36. */
  brush?: number;
  /** Share of the foil to rub off before the rest falls away, 0 to 1. Default 0.5. */
  finish?: number;
  /** Classes for the panel with the content: give it its height here. */
  panelClassName?: string;
  className?: string;
}

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  size: number;
  life: number;
}

const COLS = 30;
const ROWS = 14;
/** Room above and below the panel for the flakes to fall through, px. None at the sides: it would widen the page on a phone. */
const BLEED = 40;

/** The foil: brushed metal in the theme's greys, fine waves like on a bank note, and the text. */
function print(width: number, height: number, dpr: number, css: CSSStyleDeclaration, text: string, radius: number): HTMLCanvasElement {
  const foil = document.createElement("canvas");
  foil.width = Math.max(1, Math.round(width * dpr));
  foil.height = Math.max(1, Math.round(height * dpr));
  const c = foil.getContext("2d");
  if (!c) return foil;
  c.scale(dpr, dpr);
  c.beginPath();
  c.roundRect(0, 0, width, height, Math.min(radius, height / 2));
  c.clip();
  c.fillStyle = css.outlineColor;
  c.fillRect(0, 0, width, height);
  const metal = c.createLinearGradient(0, 0, width, height);
  [0.28, 0, 0.2, 0.04, 0.24].forEach((a, i) => metal.addColorStop(i / 4, `rgb(${i % 2 ? "0 0 0" : "255 255 255"} / ${a})`));
  c.fillStyle = metal;
  c.fillRect(0, 0, width, height);
  for (let y = 0; y < height; y++) {
    c.fillStyle = `rgb(${y % 2 ? "255 255 255" : "0 0 0"} / ${0.02 + 0.03 * Math.abs(Math.sin(y * 12.9898))})`;
    c.fillRect(0, y, width, 1);
  }
  c.strokeStyle = css.color;
  c.lineWidth = 0.6;
  c.globalAlpha = 0.16;
  for (let row = -4; row < height / 7 + 4; row++) {
    c.beginPath();
    for (let x = 0; x <= width; x += 4) c.lineTo(x, row * 7 + Math.sin(x * 0.045 + row * 0.35) * 9 + Math.sin(x * 0.019 - row * 0.2) * 7);
    c.stroke();
  }
  c.globalAlpha = 1;
  if (text) {
    const size = Math.max(12, Math.min(17, height * 0.2, width * 0.075));
    c.font = `600 ${size}px ${css.fontFamily}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const wide = Math.min(width - 12, c.measureText(text).width + size * 1.9);
    c.fillStyle = css.outlineColor;
    c.beginPath();
    c.roundRect((width - wide) / 2, height / 2 - size, wide, size * 2, size);
    c.fill();
    c.fillStyle = css.color;
    c.fillText(text, width / 2, height / 2 + size * 0.05, width - 24);
  }
  return foil;
}

export function ScratchReveal({ children, label, foilText = "Scratch here", openLabel = "Open without scratching", footer = "Opened", revealed, defaultRevealed = false, onReveal, brush = 36, finish = 0.5, panelClassName, className }: ScratchRevealProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultRevealed);
  const open = revealed ?? own;
  // Set by a press or a scratch here, so a card that was open from the start is not announced and takes no focus.
  const [opened, setOpened] = useState<"scratch" | "button" | null>(null);
  const [was, setWas] = useState(open);
  if (was !== open) {
    setWas(open);
    if (!open) setOpened(null);
  }
  const [painted, setPainted] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ key: "", foil: null as HTMLCanvasElement | null, rubbed: null as HTMLCanvasElement | null, gone: new Uint8Array(COLS * ROWS), flakes: [] as Flake[], light: 0.2, fade: open ? 0 : 1, last: null as { x: number; y: number } | null, pointer: -1, raf: 0, then: 0, open, text: foilText });

  /** Draws one frame and asks for another only while something still moves. */
  const wake = useCallback(() => {
    const s = live.current;
    if (s.raf) return;
    s.then = performance.now();
    const frame = (now: number) => {
      s.raf = 0;
      const root = panel.current;
      const surface = canvas.current;
      const c = surface?.getContext("2d");
      if (!root || !surface || !c) return;
      const dt = Math.min(0.05, (now - s.then) / 1000);
      s.then = now;
      const still = prefersReducedMotion();
      const [width, height] = [root.offsetWidth, root.offsetHeight];
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const css = getComputedStyle(surface);
      const radius = parseFloat(getComputedStyle(root).borderTopLeftRadius) || 0;
      const key = [width, height, dpr, radius, css.color, css.outlineColor, css.fontFamily, s.text, document.fonts?.status].join();
      if (key !== s.key) {
        s.key = key;
        s.foil = print(width, height, dpr, css, s.text, radius);
        surface.width = Math.round(width * dpr);
        surface.height = Math.round((height + BLEED * 2) * dpr);
        setPainted(true);
      }
      s.fade = still ? (s.open ? 0 : 1) : Math.max(0, Math.min(1, s.fade + (s.open ? -dt * 2.8 : dt * 5)));
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, surface.width, surface.height);
      c.setTransform(dpr, 0, 0, dpr, 0, BLEED * dpr);
      if (s.fade > 0) {
        c.globalAlpha = s.fade;
        c.drawImage(s.foil!, 0, 0, width, height);
        c.globalCompositeOperation = "source-atop";
        const shine = c.createLinearGradient(width * (s.light - 0.34), 0, width * (s.light + 0.34), height * 0.7);
        [0, 0.12, 0.42, 0.12, 0].forEach((a, i) => shine.addColorStop([0, 0.42, 0.5, 0.58, 1][i]!, `rgb(255 255 255 / ${a})`));
        c.fillStyle = shine;
        c.fillRect(0, 0, width, height);
        c.globalAlpha = 1;
        if (s.rubbed) {
          c.globalCompositeOperation = "destination-out";
          c.drawImage(s.rubbed, 0, 0, width, height);
        }
        c.globalCompositeOperation = "source-over";
      }
      s.flakes = s.flakes.filter((f) => f.life > 0 && f.y < height + BLEED);
      for (const f of s.flakes) {
        f.life -= dt * 1.2;
        f.vy += 900 * dt;
        f.vx *= Math.exp(-dt * 2);
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.turn += f.spin * dt;
        c.save();
        c.translate(f.x, f.y);
        c.rotate(f.turn);
        c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(f.turn * 1.7)));
        c.globalAlpha = Math.max(0, Math.min(1, f.life * 2.4));
        c.fillStyle = css.outlineColor;
        c.fillRect(-f.size, -f.size * 0.4, f.size * 2, f.size * 0.8);
        c.fillStyle = "rgb(255 255 255 / 0.3)";
        c.fillRect(-f.size, -f.size * 0.4, f.size * 2, f.size * 0.3);
        c.restore();
      }
      c.globalAlpha = 1;
      if ((s.open ? s.fade > 0 : s.fade < 1) || s.flakes.length) s.raf = requestAnimationFrame(frame);
    };
    s.raf = requestAnimationFrame(frame);
  }, []);

  // A new size, theme or font prints the foil again; what was rubbed off stays off.
  useEffect(() => {
    const s = live.current;
    if (s.open && !open) {
      // Closed again from outside: a fresh foil.
      s.rubbed = null;
      s.gone.fill(0);
    }
    s.open = open;
    s.text = foilText;
    wake();
  }, [open, foilText, wake]);
  useEffect(() => {
    const s = live.current;
    const ro = new ResizeObserver(wake);
    if (panel.current) ro.observe(panel.current);
    const mo = new MutationObserver(wake);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", wake);
    void document.fonts?.ready.then(wake);
    return () => {
      ro.disconnect();
      mo.disconnect();
      scheme.removeEventListener("change", wake);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [wake]);

  const reveal = (by: "scratch" | "button") => {
    if (open) return;
    live.current.pointer = -1;
    live.current.last = null;
    setOpened(by);
    if (revealed === undefined) setOwn(true);
    onReveal?.(by);
  };
  // The button is gone after it opened the card, so focus goes on to what it opened.
  useEffect(() => {
    if (open && opened === "button") content.current?.focus({ preventScroll: true });
  }, [open, opened]);

  const rub = (e: PointerEvent<HTMLDivElement>) => {
    const s = live.current;
    const root = panel.current;
    if (!root || !s.foil) return;
    const box = root.getBoundingClientRect();
    // Layout px, so it is right under zoom too.
    const [w, h] = [root.offsetWidth, root.offsetHeight];
    const to = { x: ((e.clientX - box.left) / box.width) * w, y: ((e.clientY - box.top) / box.height) * h };
    const last = s.last ?? to;
    s.last = to;
    s.light = to.x / w;
    s.rubbed ??= Object.assign(document.createElement("canvas"), { width: Math.max(1, w * 2), height: Math.max(1, h * 2) });
    const c = s.rubbed.getContext("2d");
    if (!c) return;
    c.setTransform(s.rubbed.width / w, 0, 0, s.rubbed.height / h, 0, 0);
    c.lineCap = "round";
    // Thin, uneven strokes side by side, for the torn edge a coin leaves.
    const across = Math.atan2(to.y - last.y, to.x - last.x) + Math.PI / 2;
    const jitter = () => (Math.random() - 0.5) * brush * 0.08;
    for (let i = 0; i < 9; i++) {
      const off = ((i + 0.5) / 9 - 0.5) * brush;
      c.lineWidth = brush * (0.13 + Math.random() * 0.12);
      c.beginPath();
      c.moveTo(last.x + Math.cos(across) * off + jitter(), last.y + Math.sin(across) * off + jitter());
      c.lineTo(to.x + Math.cos(across) * off + jitter(), to.y + Math.sin(across) * off + jitter());
      c.stroke();
    }
    const far = Math.hypot(to.x - last.x, to.y - last.y);
    const steps = Math.max(1, Math.ceil(far / 8));
    for (let i = 0; i <= steps; i++) {
      const px = last.x + ((to.x - last.x) * i) / steps;
      const py = last.y + ((to.y - last.y) * i) / steps;
      for (let cell = 0; cell < s.gone.length; cell++) {
        if (Math.hypot((((cell % COLS) + 0.5) / COLS) * w - px, ((Math.floor(cell / COLS) + 0.5) / ROWS) * h - py) < brush * 0.55) s.gone[cell] = 1;
      }
    }
    if (!prefersReducedMotion()) {
      for (let i = 0; i < Math.min(5, far / 5) && s.flakes.length < 120; i++) {
        s.flakes.push({
          x: to.x + (Math.random() - 0.5) * brush,
          y: to.y + (Math.random() - 0.5) * brush * 0.6,
          vx: (to.x - last.x) * 5 + (Math.random() - 0.5) * 120,
          vy: (to.y - last.y) * 3 - 60 - Math.random() * 110,
          turn: Math.random() * 6,
          spin: (Math.random() - 0.5) * 24,
          size: 1.5 + Math.random() * 3,
          life: 1,
        });
      }
    }
    wake();
    if (s.gone.reduce((sum, v) => sum + v, 0) / s.gone.length >= finish) reveal("scratch");
  };
  const stop = (e: PointerEvent<HTMLDivElement>) => {
    if (live.current.pointer !== e.pointerId) return;
    live.current.pointer = -1;
    live.current.last = null;
  };

  return (
    <div role="group" aria-label={label} data-slot="scratch-reveal" data-state={open ? "open" : "covered"} className={cn("w-full min-w-0", className)}>
      <div
        ref={panel}
        onPointerDown={(e) => {
          if (open || live.current.pointer >= 0 || e.button !== 0) return;
          live.current.pointer = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          rub(e);
        }}
        onPointerMove={(e) => {
          if (!open && live.current.pointer === e.pointerId) rub(e);
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
        // Sideways strokes scratch, up and down still scrolls the page.
        className={cn("relative rounded-xl border bg-card text-card-foreground", !open && "cursor-grab touch-pan-y select-none active:cursor-grabbing", panelClassName)}
      >
        <div ref={content} id={`${id}-content`} role="group" aria-label={`${label}, opened`} tabIndex={open ? -1 : undefined} inert={!open} aria-hidden={!open || undefined} className="rounded-[inherit] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
          {children}
        </div>
        {/* Covers until the foil is painted, so the answer never flashes by. */}
        {!open && !painted && <span aria-hidden="true" className="absolute -inset-px rounded-[inherit] bg-[color-mix(in_oklab,var(--foreground)_22%,var(--card))]" />}
        <canvas
          ref={canvas}
          aria-hidden="true"
          // The outline is never drawn (0 wide): it only lets the browser work out the colour of the foil from the theme.
          className="pointer-events-none absolute max-w-none text-foreground"
          style={{ left: -1, top: -BLEED - 1, width: "calc(100% + 2px)", height: `calc(100% + ${BLEED * 2 + 2}px)`, outline: "0 solid color-mix(in oklab, var(--foreground) 22%, var(--card))" }}
        />
      </div>
      <div className="mt-2 flex min-h-8 items-center justify-center text-center text-[12.5px] text-muted-foreground pointer-coarse:min-h-10">
        {open ? (
          footer
        ) : (
          <Button variant="ghost" size="md" aria-controls={`${id}-content`} onClick={() => reveal("button")}>
            {openLabel}
          </Button>
        )}
      </div>
      <span role="status" className="sr-only">
        {open && opened ? `${label} is open.` : ""}
      </span>
    </div>
  );
}

export default ScratchReveal;

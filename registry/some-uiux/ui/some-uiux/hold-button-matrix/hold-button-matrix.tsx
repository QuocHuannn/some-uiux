"use client";
/** @registry name="hold-button-matrix" type="ui" title="Hold Button Matrix" description="A hold-to-confirm button drawn as a bank of recessed micro-LED bars on one canvas: segments ignite left to right through a 4×4 Bayer dither, the newly locked bar flashes hot, a countdown runs in tabular numerals, an early release drains back pixel by pixel and a finished hold pops a check with a one-shot shimmer." */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, prefersReducedMotion, usePlay } from "@/lib/some-uiux/motion";
import { holdHint, isHoldKey } from "@/components/ui/some-uiux/hold-button/hold-button-utils";

export type HoldMatrixTone = "danger" | "primary" | "amber" | "emerald";
export type HoldMatrixState = "idle" | "holding" | "busy" | "done" | "error";

export interface HoldButtonMatrixProps {
  /** The label at rest, e.g. Hold to remove cluster. */
  children: ReactNode;
  /** Runs after a full hold; the button is busy while a promise runs. Return false or throw for the error state. */
  onComplete: () => unknown;
  /** How long the hold takes, ms. */
  duration?: number;
  /** LED bars across the button. */
  segments?: number;
  /** Shown while held, before the countdown, e.g. Removing in. */
  holdingLabel?: ReactNode;
  /** While onComplete runs. */
  busyLabel?: ReactNode;
  /** After it ran. */
  doneLabel?: ReactNode;
  /** After onComplete refused or threw. */
  errorLabel?: ReactNode;
  /** Dissolve a done or error state back to idle after this many ms. Errors reset after 2400ms unless set. */
  autoResetMs?: number;
  /** Change it to dissolve a done or error state back to idle, right to left. */
  resetKey?: unknown;
  /** Called when a hold is let go early. */
  onCancel?: () => void;
  tone?: HoldMatrixTone;
  /** 36, 44 or 48px tall. */
  size?: "sm" | "md" | "lg";
  /** The how-to line under the button (aria-describedby), or false to leave it out. */
  hint?: boolean;
  /** The id of your own description instead of the hint. */
  describedBy?: string;
  disabled?: boolean;
  className?: string;
}

const PALETTE: Record<HoldMatrixTone, { lit: string; hot: string; ring: string } | null> = {
  danger: { lit: "#be123c", hot: "#fb7185", ring: "hover:shadow-[inset_0_0_0_1px_rgb(225_29_72/0.45)]" },
  amber: { lit: "#c2650a", hot: "#fbbf24", ring: "hover:shadow-[inset_0_0_0_1px_rgb(217_119_6/0.45)]" },
  emerald: { lit: "#047857", hot: "#34d399", ring: "hover:shadow-[inset_0_0_0_1px_rgb(5_150_105/0.45)]" },
  primary: null,
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const DRAIN_MS = 180;
const HOT_MS = 320;
const SHIMMER_MS = 760;
const PITCH = 4;
const BAR_GAP = 3;

const ease = (t: number) => 1 - Math.pow(1 - t, 3);
function mix(a: string, b: string, t: number) {
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return t < 0.5 ? a : b;
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i]! - v) * t)).join(",")})`;
}
function parse(c: string): number[] | null {
  if (c.startsWith("#")) {
    const h = c.slice(1);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  return m ? m[1]!.split(/[ ,]+/).slice(0, 3).map(Number) : null;
}

/**
 * A hold-to-confirm button as an LED bank. The canvas draws every bar as a grid of micro cells: a bar's cells light
 * through a 4×4 Bayer threshold as its share of the hold fills, so the leading edge dithers and a release drains it back
 * cell by cell. The label sits above it twice: plain, and inverted where the bank is lit.
 */
export function HoldButtonMatrix({
  children,
  onComplete,
  duration = 1600,
  segments = 20,
  holdingLabel = "Holding",
  busyLabel = "Working...",
  doneLabel = "Done",
  errorLabel = "It did not run",
  autoResetMs,
  resetKey,
  onCancel,
  tone = "danger",
  size = "md",
  hint = true,
  describedBy,
  disabled,
  className,
}: HoldButtonMatrixProps) {
  const hintId = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<HoldMatrixState>("idle");
  /** The state as the frame loop and the handlers see it. Every change goes through setPhase, which writes both. */
  const stateRef = useRef<HoldMatrixState>("idle");
  const setPhase = useCallback((s: HoldMatrixState) => {
    stateRef.current = s;
    setState(s);
  }, []);
  /** Everything the frame loop reads, so it never re-renders per frame. */
  const run = useRef({ p: 0, startedAt: 0, from: 0, drainAt: 0, doneAt: 0, locks: [] as number[], raf: 0, pointer: null as number | null });
  const props = useRef({ duration, segments, tone, onComplete, onCancel, autoResetMs });
  useLayoutEffect(() => {
    props.current = { duration, segments, tone, onComplete, onCancel, autoResetMs };
  });
  const play = usePlay(state, (a, b) => (a !== b && b === "done" ? "confirm" : a !== b && b === "error" ? "shake" : undefined));

  const draw = useCallback((now: number) => {
    const cv = canvas.current;
    const host = btn.current;
    if (!cv || !host) return;
    const w = host.clientWidth;
    const h = host.clientHeight;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const { segments: n, tone: tn } = props.current;
    const r = run.current;
    const cs = probe.current ? getComputedStyle(probe.current) : null;
    const accent = cs?.color ?? "#4f46e5";
    const fg = cs?.borderTopColor ?? "#000";
    const pal = PALETTE[tn] ?? { lit: accent, hot: mix(accent, "#ffffff", 0.45) };
    const st = stateRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const barW = (w - BAR_GAP * (n - 1)) / n;
    const cols = Math.max(2, Math.round(barW / PITCH));
    const rows = Math.max(3, Math.round(h / PITCH));
    const cw = (barW - (cols - 1)) / cols;
    const ch = (h - (rows - 1)) / rows;
    const fill = r.p * n;
    const shimmer = st === "done" && r.doneAt ? (now - r.doneAt) / SHIMMER_MS : 2;
    for (let i = 0; i < n; i++) {
      const x0 = i * (barW + BAR_GAP);
      const f = Math.max(0, Math.min(1, fill - i));
      if (f >= 1 && !r.locks[i]) r.locks[i] = now;
      if (f < 1) r.locks[i] = 0;
      const sinceLock = r.locks[i] ? now - r.locks[i]! : Infinity;
      const heat = st === "error" ? 0 : f < 1 ? 1 : Math.max(0, 1 - sinceLock / HOT_MS);
      let color = st === "error" ? PALETTE.danger!.lit : heat > 0 ? mix(pal.lit, pal.hot, heat) : pal.lit;
      if (shimmer < 1.4) {
        const band = shimmer * 1.4 - 0.2;
        const glow = Math.max(0, 1 - Math.abs((i + 0.5) / n - band) / 0.18);
        if (glow > 0) color = mix(color, "#ffffff", glow * 0.45);
      }
      /** A lit bar is recessed: its cells sit on a darker bed, so the grid lines read dark, not white. */
      if (f > 0) {
        ctx.globalAlpha = (st === "error" ? 0.55 : 1) * Math.min(1, f * 1.5);
        ctx.fillStyle = mix(color, "#000000", 0.38);
        ctx.fillRect(x0, 0, barW, h);
      }
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const lit = f > 0 && BAYER[(y % 4) * 4 + (x % 4)]! / 16 < f;
          ctx.fillStyle = lit ? color : fg;
          ctx.globalAlpha = lit ? (st === "error" ? 0.55 : 1) : 0.055;
          ctx.fillRect(x0 + x * (cw + 1), y * (ch + 1), cw, ch);
        }
    }
    ctx.globalAlpha = 1;
    const clip = `inset(0 ${Math.max(0, 100 - Math.min(1, fill / n) * 100).toFixed(2)}% 0 0)`;
    if (ink.current) ink.current.style.clipPath = st === "idle" || st === "holding" ? clip : "inset(0)";
    const left = (((1 - r.p) * props.current.duration) / 1000).toFixed(1);
    for (const el of host.querySelectorAll<HTMLElement>("[data-countdown]")) if (el.textContent !== left) el.textContent = left;
  }, []);

  /** What a full hold runs. The loop starts it and it starts the loop again, so the loop reads it here. */
  const finish = useRef<() => void>(() => {});

  /** One loop for every moving phase; it stops once nothing moves. */
  const loop = useCallback(() => {
    cancelAnimationFrame(run.current.raf);
    const tick = (now: number) => {
      const r = run.current;
      const st = stateRef.current;
      let moving = false;
      if (st === "holding") {
        r.p = Math.min(1, r.from + (now - r.startedAt) / props.current.duration);
        moving = true;
        if (r.p >= 1) {
          draw(now);
          finish.current();
          return;
        }
      } else if (r.drainAt) {
        const t = Math.min(1, (now - r.drainAt) / DRAIN_MS);
        r.p = r.from * (1 - ease(t));
        if (t >= 1) {
          r.drainAt = 0;
          r.p = 0;
        } else moving = true;
      }
      if (st === "done" && r.doneAt && now - r.doneAt < SHIMMER_MS * 1.1) moving = true;
      if (r.locks.some((l) => l && now - l < HOT_MS)) moving = true;
      draw(now);
      r.raf = moving ? requestAnimationFrame(tick) : 0;
    };
    run.current.raf = requestAnimationFrame(tick);
  }, [draw]);

  /** Let go: early means cancel and drain back. Stable, so it can sit on the window. */
  const release = useCallback(
    function release() {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      run.current.pointer = null;
      if (stateRef.current !== "holding") return;
      setPhase("idle");
      props.current.onCancel?.();
      const r = run.current;
      r.from = r.p;
      r.drainAt = prefersReducedMotion() ? 0 : performance.now();
      if (!r.drainAt) r.p = 0;
      loop();
    },
    [loop, setPhase],
  );
  const complete = async () => {
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    run.current.p = 1;
    setPhase("busy");
    let ok = true;
    try {
      ok = (await props.current.onComplete()) !== false;
    } catch {
      ok = false;
    }
    run.current.doneAt = ok && !prefersReducedMotion() ? performance.now() : 0;
    setPhase(ok ? "done" : "error");
    loop();
  };
  useEffect(() => {
    finish.current = () => void complete();
  });
  const begin = () => {
    if (disabled || stateRef.current !== "idle") return;
    const r = run.current;
    r.from = r.p;
    r.drainAt = 0;
    r.startedAt = performance.now();
    setPhase("holding");
    loop();
  };
  /** Back to idle from done or error, dissolving right to left. */
  const reset = useCallback(() => {
    if (stateRef.current !== "done" && stateRef.current !== "error") return;
    setPhase("idle");
    const r = run.current;
    r.doneAt = 0;
    if (prefersReducedMotion()) {
      r.drainAt = 0;
      r.p = 0;
      draw(performance.now());
      return;
    }
    r.from = r.p;
    r.drainAt = performance.now();
    loop();
  }, [draw, loop, setPhase]);
  const firstKey = useRef(resetKey);
  useEffect(() => {
    if (firstKey.current === resetKey) return;
    firstKey.current = resetKey;
    reset();
  }, [resetKey, reset]);
  useEffect(() => {
    if (state !== "done" && state !== "error") return;
    const ms = autoResetMs ?? (state === "error" ? 2400 : undefined);
    if (ms === undefined) return;
    const t = window.setTimeout(reset, ms);
    return () => clearTimeout(t);
  }, [state, autoResetMs, reset]);

  useLayoutEffect(() => {
    draw(performance.now());
    const host = btn.current;
    const r = run.current;
    if (!host) return;
    const ro = new ResizeObserver(() => draw(performance.now()));
    ro.observe(host);
    const mo = new MutationObserver(() => draw(performance.now()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
      cancelAnimationFrame(r.raf);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [draw, release, segments, tone]);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || stateRef.current !== "idle" || e.isPrimary === false || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    run.current.pointer = e.pointerId;
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    begin();
  };

  const holding = state === "holding";
  const busy = state === "busy";
  const done = state === "done";
  const failed = state === "error";
  const pal = PALETTE[tone];
  const countdown = (
    <span className="inline-flex items-baseline gap-1">
      {holdingLabel}
      <span className="inline-flex">
        <span data-countdown="" className="inline-block min-w-[2.6ch] text-right tabular-nums">
          {(duration / 1000).toFixed(1)}
        </span>
        <span>s</span>
      </span>
    </span>
  );
  const check = (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-[1.05em]">
      <path className="su-m-stroke" pathLength={1} d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
  /** Every label stacked in one cell, so the button never changes width between states. */
  const layer = (lit: boolean) => (
    <span className="grid w-full place-items-center">
      <span className={cn("col-start-1 row-start-1 truncate", state !== "idle" && "invisible")}>{children}</span>
      <span aria-hidden className={cn("col-start-1 row-start-1 truncate", !holding && "invisible")}>
        {countdown}
      </span>
      <span aria-hidden className={cn("col-start-1 row-start-1 flex items-center gap-1.5 truncate", !busy && "invisible")}>
        <svg viewBox="0 0 16 16" aria-hidden className="size-[1.05em] animate-spin motion-reduce:animate-none">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
          <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span>{busyLabel}</span>
      </span>
      <span aria-hidden className={cn("col-start-1 row-start-1 flex items-center gap-1.5 truncate", !done && "invisible")}>
        {lit && done ? (
          <span data-su-m={play} className="grid place-items-center">
            {check}
          </span>
        ) : (
          check
        )}
        <span>{doneLabel}</span>
      </span>
      <span aria-hidden className={cn("col-start-1 row-start-1 flex items-center gap-1.5 truncate", !failed && "invisible")}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="size-[0.95em]">
          <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
        </svg>
        <span>{errorLabel}</span>
      </span>
    </span>
  );

  return (
    <span className={cn("inline-flex w-full flex-col items-start gap-1.5", className)}>
      <MotionStyle />
      <span ref={probe} aria-hidden className="hidden border-foreground text-[var(--su-accent,var(--primary))]" />
      <button
        ref={btn}
        type="button"
        data-slot="hold-button-matrix"
        data-state={state}
        data-tone={tone}
        aria-describedby={describedBy ?? (hint ? hintId : undefined)}
        aria-busy={busy || undefined}
        aria-disabled={done || failed || undefined}
        disabled={disabled}
        data-su-m={failed ? play : undefined}
        className={cn(
          "relative isolate inline-flex w-full min-w-[220px] touch-none items-center justify-center overflow-hidden font-medium select-none [-webkit-touch-callout:none] [-webkit-user-select:none]",
          size === "sm" ? "h-9 rounded-[10px] px-3.5 text-[13px]" : size === "lg" ? "h-12 rounded-[13px] px-4 text-[14px]" : "h-11 rounded-[12px] px-4 text-[13.5px]",
          "bg-[color-mix(in_srgb,var(--foreground)_2.5%,var(--card))] shadow-[inset_0_0_0_1px_var(--border)] transition-[box-shadow,transform,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          pal ? pal.ring : "hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--su-accent,var(--primary))_45%,transparent)]",
          holding ? "scale-[0.985]" : "active:scale-[0.97]",
          "disabled:cursor-not-allowed disabled:opacity-65",
          focusRing,
        )}
        onPointerDown={onPointerDown}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") e.preventDefault();
          if (isHoldKey(e)) begin();
        }}
        onKeyUp={(e) => (e.key === " " || e.key === "Enter") && release()}
        onBlur={release}
      >
        <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full" />
        {/* Both label layers share one box, so the inverted copy lands exactly on the plain one. */}
        <span className={cn("pointer-events-none absolute inset-0 flex items-center px-4 text-foreground", state !== "idle" && state !== "holding" && "invisible")}>{layer(false)}</span>
        <span ref={ink} aria-hidden className="pointer-events-none absolute inset-0 flex items-center px-4 text-white [text-shadow:0_1px_1px_rgb(0_0_0/0.3)]" style={{ clipPath: "inset(0 100% 0 0)" }}>
          {layer(true)}
        </span>
        <span role="status" className="sr-only">
          {busy ? busyLabel : done ? doneLabel : failed ? errorLabel : ""}
        </span>
      </button>
      {hint && !describedBy && (
        <span id={hintId} className="text-[12.5px] text-muted-foreground">
          {holdHint(duration)}
        </span>
      )}
    </span>
  );
}

export default HoldButtonMatrix;

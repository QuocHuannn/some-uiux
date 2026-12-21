"use client";
/** @registry name="voucher-drift" type="ui" title="Voucher Drift" description="Coupon chips on an order summary: press one and it dissolves into a trail of coloured grains that drifts down to the total, which then rolls to the lower price. The applied code can be removed again; the grains take their colours from the chart tokens." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/voucher-drift/index.tsx @dae24ee. */

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Check, Tag } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Odometer, prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface Voucher {
  code: string;
  /** Amount off, in minor units (cents). */
  saving: number;
}

export interface VoucherLine {
  label: string;
  /** Minor units (cents), added to the total; or text such as "Free", shown as is. */
  amount: number | string;
}

export interface VoucherDriftProps {
  /** The order lines; numeric amounts make up the subtotal. */
  lines: readonly VoucherLine[];
  vouchers: readonly Voucher[];
  /** ISO currency code. */
  currency?: string;
  locale?: string;
  /** Applied code (controlled). null for none. */
  applied?: string | null;
  defaultApplied?: string | null;
  /** Called once the grains have landed, or at once under reduced motion. */
  onApply?: (voucher: Voucher) => void;
  onRemove?: (voucher: Voucher) => void;
  /** Heading above the chips. */
  title?: string;
  /** Read applied and removed codes out politely. Turn off when many instances share a page. */
  announce?: boolean;
  className?: string;
}

interface Grain {
  ink: string;
  seed: number;
  size: number;
  x: number;
  y: number;
}

/** Deterministic hash noise in [0, 1), so the same coupon always crumbles the same way. */
const noise = (i: number) => {
  const x = Math.sin(i * 42.39 + 0.81) * 43758.54;
  return x - Math.floor(x);
};
const bezier = (a: number, b: number, c: number, d: number, t: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;
const INKS = ["--chart-1", "--chart-3", "--chart-4", "--chart-5", "--chart-2"];
const FLIGHT = 1120;
const GRAINS = 560;

export function VoucherDrift({ lines, vouchers, currency = "USD", locale = "en-US", applied: appliedProp, defaultApplied = null, onApply, onRemove, title = "Coupons", announce = true, className }: VoucherDriftProps) {
  const root = useRef<HTMLElement>(null);
  const total = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const inks = useRef<HTMLSpanElement>(null);
  const remove = useRef<HTMLButtonElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const refocus = useRef<"remove" | string | null>(null);
  const [local, setLocal] = useState<string | null>(defaultApplied);
  const [flying, setFlying] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const appliedCode = appliedProp === undefined ? local : appliedProp;
  const applied = vouchers.find((v) => v.code === appliedCode) ?? null;

  const money = new Intl.NumberFormat(locale, { style: "currency", currency });
  const subtotal = lines.reduce((sum, l) => sum + (typeof l.amount === "number" ? l.amount : 0), 0);
  const due = Math.max(0, subtotal - (applied?.saving ?? 0));
  const fmt = (cents: number) => money.format(cents / 100);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Focus follows the swap between chips and the applied row, so it never falls to the page.
  useEffect(() => {
    const want = refocus.current;
    if (!want) return;
    refocus.current = null;
    if (want === "remove") remove.current?.focus();
    else chips.current?.querySelector<HTMLButtonElement>(`[data-su-code="${CSS.escape(want)}"]`)?.focus();
  }, [appliedCode]);

  const land = (v: Voucher, hadFocus: boolean) => {
    frame.current = 0;
    setFlying(null);
    if (hadFocus || root.current?.contains(document.activeElement)) refocus.current = "remove";
    setLocal(v.code);
    setSaid(`${v.code} applied. Total ${fmt(Math.max(0, subtotal - v.saving))}.`);
    onApply?.(v);
  };

  const apply = (v: Voucher, e: MouseEvent<HTMLButtonElement>) => {
    if (flying || applied) return;
    const hadFocus = document.activeElement === e.currentTarget;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    const box = root.current?.getBoundingClientRect();
    const dest = total.current?.getBoundingClientRect();
    if (prefersReducedMotion() || !el || !ctx || !box || !dest || !inks.current) {
      land(v, hadFocus);
      return;
    }
    setFlying(v.code);
    const src = e.currentTarget.getBoundingClientRect();
    const palette = Array.from(inks.current.children, (n) => getComputedStyle(n).color);
    const endX = dest.left - box.left + dest.width * 0.5;
    const endY = dest.top - box.top + dest.height * 0.5;
    const x0 = src.left - box.left;
    const y0 = src.top - box.top;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(box.width * ratio);
    el.height = Math.round(box.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    // In RTL the total sits at the inline start (left): the trail bows and leaves the other way.
    const dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    const lead = dir === 1 ? x0 : x0 + src.width;
    const salt = v.code.length * 13;
    const grains: Grain[] = Array.from({ length: GRAINS }, (_, i) => {
      const px = noise(i * 5 + 1 + salt);
      const py = noise(i * 5 + 2 + salt);
      return {
        ink: palette[Math.floor(((px * 0.78 + py * 0.24) % 1) * palette.length)] ?? palette[0]!,
        seed: noise(i * 5 + 3 + salt),
        size: 0.65 + noise(i * 5 + 4 + salt) * 1.65,
        x: x0 + px * src.width,
        y: y0 + py * src.height,
      };
    });
    let start = -1;
    const draw = (now: number) => {
      if (start < 0) start = now;
      const elapsed = now - start;
      ctx.clearRect(0, 0, box.width, box.height);
      if (elapsed >= FLIGHT) {
        land(v, hadFocus);
        return;
      }
      for (const g of grains) {
        // Grains leave in reading order, each a little late by its seed, and wobble less as they near the total.
        const t = Math.max(0, Math.min(1, (elapsed - (g.x - lead) * dir * 2.45 - g.seed * 120) / 760));
        if (t >= 1) continue;
        const wobble = Math.sin(t * 18 + g.seed * 24) * (1 - t) * (3 + g.seed * 12);
        ctx.globalAlpha = (1 - t ** 3) * (0.32 + g.seed * 0.65);
        ctx.fillStyle = g.ink;
        ctx.fillRect(bezier(g.x, g.x + 123 * dir, endX + 109 * dir, endX, t) + wobble, bezier(g.y, g.y + 46, endY + 13, endY, t), g.size, g.size);
      }
      ctx.globalAlpha = 1;
      frame.current = requestAnimationFrame(draw);
    };
    frame.current = requestAnimationFrame(draw);
  };

  const drop = () => {
    if (!applied) return;
    refocus.current = applied.code;
    setLocal(null);
    setSaid(`${applied.code} removed. Total ${fmt(subtotal)}.`);
    onRemove?.(applied);
  };

  return (
    <section ref={root} aria-label="Order summary" data-su-voucher={applied ? "applied" : flying ? "flying" : "ready"} className={cn("relative w-full max-w-[23rem] overflow-hidden rounded-3xl border border-border bg-card p-5 text-foreground", className)}>
      <span ref={inks} aria-hidden="true" className="hidden">
        {INKS.map((v) => (
          <span key={v} style={{ color: `var(${v})` }} />
        ))}
      </span>
      <h3 className="mb-2 flex items-center gap-1.5 text-[14px] font-semibold">
        <Tag aria-hidden="true" className="size-4 text-muted-foreground" />
        {title}
      </h3>
      <div className="relative min-h-11">
        {applied ? (
          <div className="flex min-h-10 animate-[su-voucher-in_var(--su-dur)_var(--su-ease-out)] items-center gap-2 rounded-xl border border-border bg-muted/50 py-1 ps-2.5 pe-1 text-[12px] font-medium motion-reduce:animate-none">
            <span className="grid size-6 flex-none place-items-center rounded-full bg-chart-3/20 text-foreground">
              <Check aria-hidden="true" className="size-3.5" strokeWidth={2.6} />
            </span>
            <span className="min-w-0 flex-1 truncate">
              <span className="font-mono">{applied.code}</span> applied, {fmt(applied.saving)} off
            </span>
            <button ref={remove} type="button" onClick={drop} aria-label={`Remove ${applied.code}`} className={cn("min-h-8 flex-none rounded-lg px-2.5 text-[12px] text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:min-h-10", focusRing)}>
              Remove
            </button>
          </div>
        ) : (
          <div ref={chips} role="group" aria-label="Available coupons" className="flex flex-wrap gap-1.5">
            {vouchers.map((v) => (
              <button
                key={v.code}
                type="button"
                data-su-code={v.code}
                aria-disabled={flying ? true : undefined}
                aria-label={`Apply ${v.code}, ${fmt(v.saving)} off`}
                onClick={(e) => apply(v, e)}
                className={cn(
                  "min-h-10 rounded-lg border border-chart-1/30 px-2.5 font-mono text-[12px] font-semibold text-foreground transition-[filter,opacity] duration-(--su-dur-fast) [background:linear-gradient(112deg,color-mix(in_oklab,var(--chart-1)_26%,var(--card)),color-mix(in_oklab,var(--chart-3)_20%,var(--card))_38%,color-mix(in_oklab,var(--chart-4)_24%,var(--card))_64%,color-mix(in_oklab,var(--chart-1)_24%,var(--card)))] hover:brightness-105 aria-disabled:cursor-default motion-reduce:transition-none",
                  focusRing,
                  flying === v.code && "pointer-events-none opacity-0",
                )}
              >
                {v.code}
              </button>
            ))}
          </div>
        )}
      </div>
      <dl className="my-4 grid gap-3 border-y border-border py-3 text-[12px]">
        {lines.map((l) => (
          <div key={l.label} className={cn("flex justify-between gap-4", typeof l.amount === "string" && "text-muted-foreground")}>
            <dt className="min-w-0">{l.label}</dt>
            <dd className="tabular-nums">{typeof l.amount === "number" ? fmt(l.amount) : l.amount}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between gap-6">
        <span className="text-[12px] text-muted-foreground">Total</span>
        <div ref={total} className="text-[18px] font-semibold tracking-tight">
          <Odometer value={due} format={fmt} />
        </div>
      </div>
      {announce ? (
        <span aria-live="polite" className="sr-only">
          {said}
        </span>
      ) : null}
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 size-full" />
    </section>
  );
}

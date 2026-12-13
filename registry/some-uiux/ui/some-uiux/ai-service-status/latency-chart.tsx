"use client";
/** @registry part-of="ai-service-status" */

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { formatLatency, niceScale, type Latency } from "./status-utils";

const W = 626;
const H = 200;
const LEFT = 52;
const RIGHT = 8;
const TOP = 10;
const BASE = 176;
const MORPH_MS = 280;

const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

type Frame = { p50: number[]; p95: number[]; target: number; max: number };
const frameOf = (l: Latency): Frame => ({ p50: l.p50, p95: l.p95, target: l.target, max: niceScale(Math.max(l.target, ...l.p95, ...l.p50)).max });

/** Moves p50, p95, the target and the scale to the new values in 280 ms (instant with reduced motion). */
function useMorph(latency: Latency): Frame {
  const target = frameOf(latency);
  const [frame, setFrame] = useState<Frame>(target);
  const from = useRef<Frame>(frame);
  const key = `${target.max}|${target.target}|${target.p50.join()}|${target.p95.join()}`;
  useEffect(() => {
    const to = frameOf(latency);
    if (reduced() || from.current.p50.length !== to.p50.length) {
      from.current = to;
      setFrame(to);
      return;
    }
    const start = from.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / MORPH_MS);
      const e = 1 - (1 - t) ** 3;
      const mix = (a: number, b: number) => a + (b - a) * e;
      const next: Frame = { p50: to.p50.map((v, i) => mix(start.p50[i], v)), p95: to.p95.map((v, i) => mix(start.p95[i], v)), target: mix(start.target, to.target), max: mix(start.max, to.max) };
      from.current = t === 1 ? to : next;
      setFrame(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return frame;
}

const hourLabel = (i: number, n: number) => (i === n - 1 ? "Now" : `-${n - 1 - i}h`);

/** The response time of one service: p50, p95 and the target over 24 hours. A text summary and a table carry the same numbers; the arrow keys read it hour by hour. */
export function LatencyChart({ latency, name, className }: { latency: Latency; name: string; className?: string }) {
  const f = useMorph(latency);
  const n = latency.p95.length;
  const id = useId();
  const [focus, setFocus] = useState<number | null>(null);
  const x = (i: number) => LEFT + (i * (W - LEFT - RIGHT)) / Math.max(1, n - 1);
  const y = (v: number) => BASE - (v / f.max) * (BASE - TOP);
  const line = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const { step } = niceScale(Math.max(latency.target, ...latency.p95, ...latency.p50));
  const ticks = [0, 1, 2, 3, 4].map((k) => k * step);
  const over = latency.p95.filter((v) => v > latency.target).length;
  const now = n - 1;
  const summary = `${name} response time over the last 24 hours. Now p50 ${formatLatency(latency.p50[now])}, p95 ${formatLatency(latency.p95[now])}, target ${formatLatency(latency.target)}. p95 was over the target in ${over} of ${n} hours.`;
  const at = focus ?? null;

  return (
    <div className={cn("relative", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={summary}
        aria-describedby={`${id}-table`}
        tabIndex={0}
        onFocus={() => setFocus((v) => v ?? now)}
        onBlur={() => setFocus(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End") {
            e.preventDefault();
            setFocus((v) => Math.max(0, Math.min(n - 1, e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (v ?? now) + (e.key === "ArrowRight" ? 1 : -1))));
          }
        }}
        className="block h-auto w-full overflow-visible rounded-[4px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
      >
        {ticks.map((t, k) => {
          const yy = y((t / (step * 4)) * f.max);
          return (
            <g key={k}>
              <line x1={LEFT} x2={W - RIGHT} y1={yy} y2={yy} className="stroke-border" strokeWidth="1" />
              <text x={LEFT - 8} y={yy + 3.5} textAnchor="end" className="fill-muted-foreground text-[11px]">
                {`${t.toLocaleString("en-US")} ms`}
              </text>
            </g>
          );
        })}
        <line x1={LEFT} x2={W - RIGHT} y1={y(f.target)} y2={y(f.target)} className="stroke-foreground/70" strokeWidth="1" strokeDasharray="4 3" />
        <path d={line(f.p50)} fill="none" className="stroke-foreground/40" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        <path d={line(f.p95)} fill="none" className="stroke-foreground" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        {[0, Math.round(now / 2), now].map((i, k) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={k === 0 ? "start" : k === 2 ? "end" : "middle"} className="fill-muted-foreground text-[11px]">
            {k === 1 ? `-${n - 1 - i}h` : hourLabel(i, n)}
          </text>
        ))}
        {at !== null && (
          <g aria-hidden="true">
            <line x1={x(at)} x2={x(at)} y1={TOP} y2={BASE} className="stroke-foreground/30" strokeWidth="1" />
            <circle cx={x(at)} cy={y(latency.p95[at])} r="3.5" className="fill-background stroke-foreground" strokeWidth="1.5" />
            <circle cx={x(at)} cy={y(latency.p50[at])} r="3.5" className="fill-background stroke-foreground/50" strokeWidth="1.5" />
          </g>
        )}
      </svg>
      {at !== null && (
        <p role="status" className="pointer-events-none absolute top-0 left-14 rounded-md bg-popover px-2 py-1 text-[12px] text-popover-foreground shadow-[0_0_0_1px_var(--border),0_2px_8px_rgb(0_0_0/0.1)]">
          {hourLabel(at, n)}: p50 {formatLatency(latency.p50[at])}, p95 {formatLatency(latency.p95[at])}
        </p>
      )}
      <table id={`${id}-table`} className="sr-only">
        <caption>{name} response time, last 24 hours</caption>
        <thead>
          <tr>
            <th>Hour</th>
            <th>p50</th>
            <th>p95</th>
            <th>Target</th>
          </tr>
        </thead>
        <tbody>
          {latency.p95.map((v, i) => (
            <tr key={i}>
              <th>{hourLabel(i, n)}</th>
              <td>{formatLatency(latency.p50[i])}</td>
              <td>{formatLatency(v)}</td>
              <td>{formatLatency(latency.target)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

"use client";

/**
 * The scripted pieces of the Notch App Landing: the notch island in its states, the Orders window, an agent panel and
 * the hooks that play a scene only while it is on screen (and stand still under reduced motion).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Order } from "./template-notch-app-landing-utils";

export interface IslandState {
  kind: "idle" | "run" | "approval" | "ready" | "panel" | "tray" | "voice" | "cost";
  title: string;
  time: string;
  step?: string;
  detail?: string;
  text?: string;
  dot?: string;
  file?: string;
  approve?: boolean;
}

/** Observes an element once and reports whether it has been on screen. */
export function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, seen };
}

/** Steps through `count` scenes, each held for its own duration, while `play` is true. Reduced motion keeps scene 0. */
export function useScene(count: number, holds: number[], play: boolean): number {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!play || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setI((x) => (x + 1) % count), holds[i % holds.length]);
    return () => window.clearTimeout(t);
  }, [play, i, count, holds]);
  return i;
}

const WAVE = [0.4, 0.8, 0.5, 1, 0.6, 0.9, 0.45, 0.75, 1, 0.55, 0.85, 0.5, 0.7, 0.95, 0.5, 0.8];

function Wave({ color = "currentColor", n = 18 }: { color?: string; n?: number }) {
  return (
    <span className="flex h-3 items-center gap-[2px]" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="h-full w-[2px] origin-center rounded-full" style={{ background: color, animation: `su-tn-wave ${0.9 + (i % 5) * 0.12}s ease-in-out ${(i % 7) * 0.07}s infinite`, transform: `scaleY(${WAVE[i % WAVE.length]})` }} />
      ))}
    </span>
  );
}

const Dot = ({ c = "#3b9cff" }: { c?: string }) => <span className="size-[7px] shrink-0 rounded-full" style={{ background: c }} />;

/** The notch: a black pill that hangs from the top of the screen and opens for a run, an approval or a panel. */
export function Island({ state: s, wide, flush, island }: { state: IslandState; wide?: boolean; flush?: boolean; island?: boolean }) {
  const open = s.kind === "ready" || s.kind === "approval" || s.kind === "panel" || s.kind === "tray" || s.kind === "voice" || s.kind === "cost" || s.kind === "run";
  return (
    <div
      className={cn("origin-top overflow-hidden bg-black text-white transition-[width,border-radius] duration-[280ms] ease-in-out", flush ? "rounded-b-[14px]" : "rounded-[16px]", island && "mt-0.5")}
      style={{ width: open ? (wide ? "min(100%, 250px)" : "min(100%, 360px)") : s.kind === "idle" && s.title ? 190 : wide ? 124 : 130 }}
      role="status"
      aria-label={`${s.title} ${s.time}`}
    >
      <div className={cn("flex items-center justify-between gap-3 px-3.5 text-[12px] font-medium", s.kind === "idle" && !s.title ? "h-9" : "h-8")}>
        <span className="flex min-w-0 items-center gap-2">
          {s.kind === "run" || (s.kind === "idle" && !s.title) ? <svg width="10" height="9" viewBox="0 0 10 9" className="text-[var(--tn-acc)]" fill="currentColor" aria-hidden>
              <rect width="10" height="1.5" rx=".5" />
              <rect y="3.5" width="8" height="1.5" rx=".5" />
              <rect y="7" width="10" height="1.5" rx=".5" />
            </svg> : <Dot c={s.kind === "ready" ? "#34c759" : s.dot ?? "#3b9cff"} />}
          <span className="truncate">{s.title}</span>
        </span>
        <span className="tabular-nums">{s.time}</span>
      </div>
      {s.kind === "run" && (
        <div className="px-3.5 pb-2.5 text-[10.5px]">
          <p className="flex justify-between text-white/70">
            <span>{s.step}</span>
            <span>{s.detail}</span>
          </p>
          <div className="mt-1.5 text-[var(--tn-acc)]">
            <Wave n={40} color="currentColor" />
          </div>
        </div>
      )}
      {(s.kind === "approval" || (s.kind === "panel" && s.approve)) && (
        <div className="grid gap-1.5 px-2.5 pb-2.5 text-[11px]">
          <p className="flex justify-between rounded-[8px] bg-white/10 px-2.5 py-1.5">
            <span className="text-white/70">Wants to</span>
            <span>{s.text}</span>
          </p>
          <p className="flex justify-between rounded-[8px] bg-white/10 px-2.5 py-1.5">
            <span className="text-white/70">Amount</span>
            <span>EUR 39.00</span>
          </p>
          <p className="flex justify-between rounded-[8px] bg-white/10 px-2.5 py-1.5">
            <span className="text-white/70">Policy</span>
            <span>Inside the 30-day window</span>
          </p>
        </div>
      )}
      {s.kind === "panel" && !s.approve && <p className="px-3.5 pb-2.5 text-[11px] text-white/70">{s.text}</p>}
      {s.kind === "tray" && (
        <p className="flex items-center gap-2 px-3.5 pb-2.5 text-[11px] text-white/80">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M4 1.8h5.5L12.5 5v9.2H4z" />
            <path d="M9.5 1.8V5h3" />
          </svg>
          {s.file}
        </p>
      )}
      {s.kind === "voice" && (
        <div className="px-3.5 pb-2.5 text-[11px] text-white/80">
          <Wave n={28} color="var(--tn-acc)" />
          <p className="mt-1.5">{s.text}</p>
        </div>
      )}
      {s.kind === "cost" && <p className="px-3.5 pb-2.5 text-[11px] text-white/70">{s.text}</p>}
    </div>
  );
}

/** The panel of one agent in the notch (Research, Refunds, Ledger). */
export function AgentPanel({ agent }: { agent: string }) {
  const content: Record<string, IslandState> = {
    Research: { kind: "run", title: "Research", time: "4:12", step: "Step 2 of 3", detail: "Reading q3-refunds.csv" },
    Refunds: { kind: "panel", title: "Refunds", time: "1:02", text: "Refund order #4821", approve: true, dot: "#f59e0b" },
    Ledger: { kind: "panel", title: "Ledger", time: "0:31", text: "Balanced · 12 entries checked, none open.", dot: "#34c759" },
  };
  return <Island state={content[agent] ?? content.Research} />;
}

const badge: Record<Order["status"], string> = { Refund: "bg-[#fef2e0] text-[#a8460a] dark:bg-[#2f2311] dark:text-[#e5b92e]", Shipped: "bg-[var(--tn-chip)] text-[var(--tn-mut)]", Delivered: "bg-[var(--tn-chip)] text-[var(--tn-mut)]" };

/** The Orders window the hero and the device scenes show. */
export function OrdersApp({ rows, money, compact, footer, hero }: { rows: Order[]; money?: boolean; compact?: boolean; footer?: boolean; hero?: boolean }): ReactNode {
  return (
    <div className={cn("overflow-hidden rounded-[10px] text-left text-[var(--tn-ink)] shadow-[0_8px_24px_-12px_rgb(40_30_90/.35),0_0_0_1px_rgb(0_0_0/.04)]", hero ? "bg-[var(--tn-orders)]" : "bg-[var(--tn-win)]")}>
      <div className={cn("flex items-center justify-between gap-2 py-2.5 text-[12px]", hero ? "px-4" : "px-3")}>
        <span className={cn("flex items-center", hero ? "gap-[18px] text-[13.2px]" : "gap-2.5")}>
          <span className={cn("flex", hero ? "gap-[5px]" : "gap-1")} aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className={cn("rounded-full", hero ? "size-[10px] bg-black/15 dark:bg-white/20" : "size-[7px] bg-[var(--tn-chip)]")} />
            ))}
          </span>
          Orders
        </span>
        <span className="text-[var(--tn-mut)]">2 refunds waiting</span>
      </div>
      <ul>
        {rows.map((o) => (
          <li key={o.id} className={cn("flex items-center justify-between gap-2 border-t border-[var(--tn-line)]", hero ? "px-4 text-[12.3px]" : "px-3 text-[11.5px]", compact ? "py-2" : hero ? "py-[10.5px]" : "py-[10px]")}>
            <span className="flex min-w-0 items-center gap-3">
              <span className={cn("text-[var(--tn-mut)]", hero && "w-[48px]")}>{o.id}</span>
              <span className={cn("truncate", hero && "max-w-[114px]")}>{o.name}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              {money && <span className="text-[var(--tn-mut)]">{o.amount}</span>}
              <span className={cn(hero ? "rounded-full" : "rounded-[5px]", hero ? "px-2 py-[1.5px] text-[11px]" : "px-1.5 py-0.5 text-[10px]", badge[o.status])}>{o.status}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between border-t border-[var(--tn-line)] px-3 py-2 text-[10px] text-[var(--tn-mut)]">
        <span>10 of 128 orders</span>
        {footer && <span>Refunded this week EUR 412.00</span>}
      </p>
    </div>
  );
}

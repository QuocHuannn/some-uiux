"use client";
/* Handoff Baton: work moving between agents as one object you can follow. The task card travels on an arc from one lane to the next,
   lands with a little weight (an 8% squash), and the lanes beside it give way. A new hand-off mid-flight turns it from where it is. */

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Avatar } from "@/components/ui/some-uiux/avatar";

export interface BatonAgent {
  id: string;
  name: string;
  role?: string;
  /** Photo URL. Without it, the initial. */
  avatar?: string;
}

export interface BatonPass {
  from: string;
  to: string;
  /** When, as written: "2 min ago", "09:12". */
  at?: string;
  note?: string;
}

export interface HandoffBatonProps {
  /** In relay order. Two to six read best. */
  agents: BatonAgent[];
  /** Who holds the work now. Change it and the baton travels. */
  holder: string;
  task: { title: string; detail?: string };
  /** What goes along with it: "Carries Brief, 4 sources". */
  carried?: string[];
  /** Passes so far, oldest first. Lanes that passed show what they handed on; the last three are listed. */
  history?: BatonPass[];
  /** Lanes in a row from 40rem of width, stacked below ("auto"), or always one way. */
  layout?: "auto" | "row" | "stack";
  className?: string;
}

type Pt = { x: number; y: number };

/** Travel time: 320 to 560ms by distance. */
const travelMs = (d: number) => Math.round(Math.min(560, Math.max(320, 320 + d * 0.4)));

/** Points on a quadratic arc from a to b, bowing up when it travels across and sideways when it travels down. */
function arc(a: Pt, b: Pt, n = 14): Pt[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const bow = Math.min(36, Math.hypot(dx, dy) * 0.18);
  const vertical = Math.abs(dy) > Math.abs(dx);
  const c = vertical ? { x: (a.x + b.x) / 2 + bow, y: (a.y + b.y) / 2 } : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - bow };
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
  });
}

export function HandoffBaton({ agents, holder, task, carried = [], history = [], layout = "auto", className }: HandoffBatonProps) {
  const root = useRef<HTMLDivElement>(null);
  const baton = useRef<HTMLDivElement>(null);
  const lanes = useRef<(HTMLLIElement | null)[]>([]);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const flight = useRef<Animation | null>(null);
  const placed = useRef<string | null>(null);
  const [said, setSaid] = useState("");
  const titleId = useId();
  const descId = useId();

  const holderIndex = Math.max(0, agents.findIndex((a) => a.id === holder));
  const passedFrom = new Map<string, BatonPass>();
  for (const p of history) passedFrom.set(p.from, p);
  const stateOf = (a: BatonAgent) => (a.id === holder ? "Working" : passedFrom.has(a.id) ? "Handed off" : "Waiting");

  /** The slot's box inside the root. */
  const box = (i: number) => {
    const r = root.current?.getBoundingClientRect();
    const s = slots.current[i]?.getBoundingClientRect();
    return r && s ? { x: s.left - r.left, y: s.top - r.top, w: s.width, h: s.height } : null;
  };
  const put = (b: { x: number; y: number; w: number; h: number }) => {
    const el = baton.current;
    if (!el) return;
    el.style.width = `${b.w}px`;
    el.style.height = `${b.h}px`;
    el.style.transform = `translate(${b.x}px, ${b.y}px)`;
  };

  useLayoutEffect(() => {
    const el = baton.current;
    const to = box(holderIndex);
    if (!el || !to) return;
    const was = placed.current;
    placed.current = holder;
    if (was === null || was === holder || prefersReducedMotion()) {
      flight.current?.cancel();
      flight.current = null;
      put(to);
      if (was !== null && was !== holder) setSaid(`${agents[holderIndex]?.name} has ${task.title}`);
      return;
    }
    // Turn from where it is: read the live position, then fly from there.
    const rr = root.current!.getBoundingClientRect();
    const br = el.getBoundingClientRect();
    const from = { x: br.left - rr.left, y: br.top - rr.top };
    flight.current?.cancel();
    put(to);
    const pts = arc(from, to);
    const ms = travelMs(Math.hypot(to.x - from.x, to.y - from.y));
    const anim = el.animate(
      pts.map((p, i) => ({ transform: `translate(${p.x}px, ${p.y}px)`, offset: i / (pts.length - 1) })),
      { duration: ms, easing: "cubic-bezier(.65,0,.35,1)" },
    );
    flight.current = anim;
    anim.onfinish = () => {
      flight.current = null;
      el.animate([{ transform: `translate(${to.x}px, ${to.y}px) scaleY(1)` }, { transform: `translate(${to.x}px, ${to.y}px) scaleY(.92)`, offset: 0.4 }, { transform: `translate(${to.x}px, ${to.y}px) scaleY(1)` }], { duration: 280, easing: "ease-in-out" });
      // The lanes beside it give way: 6px, then 3px, nearest first, 30ms apart, four at most.
      const dir = (i: number) => (lanes.current[i] && lanes.current[holderIndex] ? Math.sign(i - holderIndex) : 0);
      const vertical = getComputedStyle(root.current!.querySelector("ol")!).gridAutoFlow !== "column";
      [...Array(agents.length).keys()]
        .filter((i) => i !== holderIndex)
        .sort((a, b) => Math.abs(a - holderIndex) - Math.abs(b - holderIndex))
        .slice(0, 4)
        .forEach((i) => {
          const dist = Math.abs(i - holderIndex);
          const px = dist === 1 ? 6 : 3;
          const off = dir(i) * px;
          const axis = vertical ? "translateY" : "translateX";
          lanes.current[i]?.animate([{ transform: `${axis}(0)` }, { transform: `${axis}(${off}px)`, offset: 0.4 }, { transform: `${axis}(0)` }], { duration: 280, delay: (dist - 1) * 30, easing: "ease-in-out" });
        });
    };
    setSaid(`${agents[holderIndex]?.name} has ${task.title}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holder]);

  // Keep the resting baton in its slot when the lanes reflow (resize, a layout switch).
  useEffect(() => {
    const r = root.current;
    if (!r) return;
    const ro = new ResizeObserver(() => {
      const to = box(holderIndex);
      if (to && !flight.current) put(to);
    });
    ro.observe(r);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holderIndex, layout, agents.length]);
  useLayoutEffect(() => {
    const to = box(holderIndex);
    if (to && !flight.current) put(to);
  });
  useEffect(() => () => flight.current?.cancel(), []);

  const recent = history.slice(-3);
  const name = (id: string) => agents.find((a) => a.id === id)?.name ?? id;

  return (
    <div ref={root} className={cn("@container relative flex flex-col gap-3", className)}>
      <ol
        aria-label="Agents in this relay"
        className={cn(
          "grid gap-2.5",
          layout === "row" ? "grid-flow-col auto-cols-fr" : layout === "stack" ? "grid-cols-1" : "grid-cols-1 @[40rem]:grid-flow-col @[40rem]:auto-cols-fr @[40rem]:grid-cols-none",
        )}
      >
        {agents.map((a, i) => {
          const state = stateOf(a);
          const handed = passedFrom.get(a.id);
          return (
            <li
              key={a.id}
              ref={(el) => {
                lanes.current[i] = el;
              }}
              aria-current={a.id === holder ? "true" : undefined}
              className={cn("flex min-w-0 flex-col gap-2.5 rounded-2xl border bg-card p-3 shadow-xs transition-colors duration-(--su-dur) ease-(--su-ease-out)", a.id === holder && "border-foreground/25")}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar label={a.name} src={a.avatar} initials={a.name.slice(0, 1)} size="sm" decorative />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-[13px] leading-4 font-medium">{a.name}</span>
                  {a.role && <span className="truncate text-[12px] leading-4 text-muted-foreground">{a.role}</span>}
                </div>
              </div>
              <div className="flex min-h-4 items-center gap-1.5 text-[12px] text-muted-foreground">
                <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full transition-colors duration-(--su-dur) ease-(--su-ease-out)", state === "Working" ? "bg-sky-500" : state === "Handed off" ? "bg-emerald-500" : "bg-muted-foreground/40")} />
                <span className="truncate">{state}</span>
              </div>
              <div
                ref={(el) => {
                  slots.current[i] = el;
                }}
                aria-hidden="true"
                className="flex h-[58px] items-center rounded-xl border border-dashed border-border/80 px-3 text-[12px] text-muted-foreground"
              >
                {state === "Handed off" && handed?.note ? <span className="line-clamp-2">{handed.note}</span> : null}
              </div>
            </li>
          );
        })}
      </ol>
      <div
        ref={baton}
        role="group"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="absolute top-0 left-0 z-10 flex flex-col justify-center gap-0.5 rounded-xl border border-border bg-card px-3 shadow-md will-change-transform"
        style={{ transformOrigin: "50% 100%" }}
      >
        <span id={titleId} className="truncate text-[13px] leading-4 font-medium">{task.title}</span>
        <span id={descId} className="truncate text-[12px] leading-4 text-muted-foreground">
          {carried.length ? `Carries ${carried.join(", ")}` : (task.detail ?? "")}
        </span>
      </div>
      {recent.length > 0 && (
        <ul aria-label="Recent passes" className="flex flex-col gap-1 text-[12px] text-muted-foreground">
          {recent.map((p, i) => (
            <li key={i} className="truncate">
              <span className="text-foreground">{name(p.from)}</span> to <span className="text-foreground">{name(p.to)}</span>
              {p.at ? ` · ${p.at}` : ""}
              {p.note ? ` · ${p.note}` : ""}
            </li>
          ))}
        </ul>
      )}
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}

export default HandoffBaton;

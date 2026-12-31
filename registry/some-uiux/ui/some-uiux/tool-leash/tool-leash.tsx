"use client";
/** @registry name="tool-leash" type="block" title="Tool Leash" description="The tools an AI agent may use, each hanging from it on a cord. Press a tool and its cord is cut: it drops out of the agent's reach and stays on the shelf until you press it again or undo. Every tool is a switch; on a narrow screen the same thing is a list." */
/* Adapted from olioDuan/delulu-ui (MIT, Copyright (c) 2026 delulu-ui) components/tool-leash.tsx at 6b1967e.
   Rewritten for some-uiux: tools hang and fall under gravity onto a shelf, the cord parts in two and is let down again to
   fetch a tool, real switches, undo, saving that can fail, a list on a phone, and motion only when something happens. */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { prefersReducedMotion, stepSpring } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Spinner } from "../spinner";
import { switchVariants } from "../switch";
import { HUB_Y, SHELF_Y, STAGE, TILE, chance, cord, hang, onCord, stub, tail } from "./tool-leash-utils";

export interface LeashTool {
  id: string;
  name: string;
  /** A 20px glyph. */
  icon: ReactNode;
  /** What it lets the agent do. Read with the name, and shown in the list. */
  note?: string;
}

export interface LeashChange {
  id: string;
  /** true: the agent may use it again. */
  on: boolean;
}

export interface ToolLeashLabels {
  /** On the shelf line. Default "Out of reach". */
  shelf: string;
  undo: string;
  /** "4 of 5 tools in reach". */
  count: (on: number, all: number) => string;
  /** Said when a tool is cut off or given back. */
  changed: (tool: string, on: boolean) => string;
  /** When a change could not be saved and brought no message of its own. */
  failed: (tool: string, on: boolean) => string;
  empty: string;
}

const LABELS: ToolLeashLabels = {
  shelf: "Out of reach",
  undo: "Undo",
  count: (on, all) => `${on} of ${all} ${all === 1 ? "tool" : "tools"} in reach`,
  changed: (tool, on) => (on ? `${tool} is back in reach.` : `${tool} is cut off.`),
  failed: (tool, on) => (on ? `${tool} could not be given back. It is still cut off.` : `${tool} could not be cut off. The agent can still use it.`),
  empty: "This agent has no tools.",
};

export interface ToolLeashProps {
  agent: { name: string; avatar?: ReactNode };
  /** Up to seven hang side by side; more are always a list. */
  tools: readonly LeashTool[];
  /** Ids of the tools the agent may use. */
  value?: readonly string[];
  /** Default all of them. */
  defaultValue?: readonly string[];
  /** Every cut, return and undo. Return the promise of saving it: the tool is marked until it is done, and goes back if it fails. */
  onValueChange?: (ids: string[], change: LeashChange) => void | Promise<unknown>;
  /** Id of the tool in use right now: a bead runs down its cord and the cord stays lit. */
  using?: string | null;
  /** "auto": cords where there is room, a list where there is not. Default "auto". */
  look?: "auto" | "list";
  labels?: Partial<ToolLeashLabels>;
  className?: string;
}

/** One tool in the air. x and y are px from where it hangs. */
interface Body {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  vr: number;
  on: boolean;
  /** How much of the cord is let down, 0 to 1. The tool only moves up once it is all the way. */
  reach: number;
  vreach: number;
  /** Swing of the end left on the agent. */
  a: number;
  va: number;
  bead: number;
  still: boolean;
}

const GRAVITY = 2600;
const STUB = 24;
const LIFT = { stiffness: 210, damping: 17 };
const REEL = { stiffness: 420, damping: 30 };
const SWING = { stiffness: 110, damping: 8 };

const lyingAt = (i: number, home: number) => ({ x: (chance(i, 1) - 0.5) * 14, y: SHELF_Y - TILE / 2 - home, r: (chance(i, 2) > 0.5 ? 1 : -1) * (5 + chance(i, 3) * 7) });
const stubAngle = (i: number, count: number) => (count === 1 ? 0.25 : ((i / (count - 1)) * 2 - 1) * 0.95);

function newBody(on: boolean, i: number, home: number, count: number): Body {
  const lie = lyingAt(i, home);
  return { x: on ? 0 : lie.x, y: on ? 0 : lie.y, r: on ? 0 : lie.r, vx: 0, vy: 0, vr: 0, on, reach: on ? 1 : 0, vreach: 0, a: stubAngle(i, count), va: 0, bead: 1, still: true };
}

/** Give an agent its tools, or take them away. */
export function ToolLeash({ agent, tools, value, defaultValue, onValueChange, using = null, look = "auto", labels, className }: ToolLeashProps) {
  const uid = useId();
  const t = { ...LABELS, ...labels };
  const [own, setOwn] = useState<readonly string[] | undefined>(defaultValue);
  // Until something is cut, "all of them" also covers tools that come later.
  const ids = value ?? own ?? tools.map((x) => x.id);
  const isOn = (id: string) => ids.includes(id);
  const [past, setPast] = useState<LeashChange[]>([]);
  const [saving, setSaving] = useState<readonly string[]>([]);
  const [note, setNote] = useState<(LeashChange & { text: string; bad?: boolean }) | null>(null);
  const undoable = past.filter((c) => tools.some((x) => x.id === c.id) && isOn(c.id) === c.on);
  const canHang = look === "auto" && tools.length > 0 && tools.length <= 7;
  const homes = useMemo(() => hang(tools.length), [tools.length]);
  const count = tools.filter((x) => isOn(x.id)).length;

  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const bodies = useRef(new Map<string, Body>());
  const raf = useRef(0);
  const width = useRef(560);
  // What is drawn now, for the loop below: a page that hands over a fresh array on every render does not stop a fall.
  const drawn = useRef({ tools, homes });
  useLayoutEffect(() => {
    drawn.current = { tools, homes };
  });

  const paint = useCallback(() => {
    const el = stage.current;
    if (!el) return;
    const { tools, homes } = drawn.current;
    const w = width.current;
    tools.forEach((tool, i) => {
      const b = bodies.current.get(tool.id);
      const home = homes[i];
      if (!b || !home) return;
      const hx = w / 2 + home.from;
      const x = home.share * w + b.x;
      const y = home.y + b.y;
      const part = (p: string) => el.querySelector<SVGElement & HTMLElement>(`[data-su-tool="${i}"] [data-su-part=${p}], [data-su-part=${p}][data-su-of="${i}"]`);
      const tile = part("tile");
      const hold = part("hold");
      if (hold) hold.style.transform = `translate3d(${b.x.toFixed(2)}px,${b.y.toFixed(2)}px,0)`;
      if (tile) tile.style.transform = `rotate(${b.r.toFixed(2)}deg)`;
      const top = y - TILE / 2;
      const joined = b.on && b.reach > 0.985;
      const lag = b.vx * 0.03;
      const upper = part("cord");
      if (joined) upper?.setAttribute("d", cord(hx, HUB_Y, x, top, lag));
      else {
        // The free end: from its short rest to the tool, straightening as it is let down.
        const full = Math.hypot(x - hx, top - HUB_Y);
        const aim = Math.atan2(x - hx, top - HUB_Y);
        upper?.setAttribute("d", stub(hx, HUB_Y, b.a + (aim - b.a) * Math.min(1, b.reach * 1.4), STUB + (full - STUB) * Math.max(0, b.reach)));
      }
      part("tail")?.setAttribute("d", joined ? "" : tail(x, top + 1, chance(i, 4) > 0.5 ? 1 : -1, 20 * Math.min(1, 1.6 * (1 - b.reach))));
      const bead = part("bead");
      if (bead) {
        const at = onCord(hx, HUB_Y, x, top, lag, b.bead);
        bead.setAttribute("transform", `translate(${at.x} ${at.y})`);
        bead.setAttribute("opacity", joined && b.bead > 0 && b.bead < 1 ? "1" : "0");
      }
    });
  }, []);

  const step = useCallback((dt: number) => {
    const { tools, homes } = drawn.current;
    let more = false;
    tools.forEach((tool, i) => {
      const b = bodies.current.get(tool.id);
      const home = homes[i];
      if (!b || !home || b.still) return;
      const ms = dt * 1000;
      const reach = stepSpring({ x: b.reach, v: b.vreach }, b.on ? 1 : 0, ms, REEL);
      b.reach = reach.x;
      b.vreach = reach.v;
      if (b.on && b.reach > 0.985) {
        const x = stepSpring({ x: b.x, v: b.vx }, 0, ms, LIFT);
        const y = stepSpring({ x: b.y, v: b.vy }, 0, ms, LIFT);
        const r = stepSpring({ x: b.r, v: b.vr }, 0, ms, LIFT);
        Object.assign(b, { x: x.x, vx: x.v, y: y.x, vy: y.v, r: r.x, vr: r.v });
      } else if (!b.on) {
        const lie = lyingAt(i, home.y);
        const swing = stepSpring({ x: b.a, v: b.va }, stubAngle(i, tools.length), ms, SWING);
        b.a = swing.x;
        b.va = swing.v;
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
        const near = 1 - Math.exp(-dt * 9);
        b.x += (lie.x - b.x) * near;
        b.r += (lie.r - b.r) * near;
        if (b.y >= lie.y) {
          b.y = lie.y;
          // The knock on the shelf sets it rocking before it lies still.
          if (b.vy > 220) b.r -= Math.sign(lie.r) * Math.min(7, b.vy * 0.009);
          b.vy = b.vy > 220 ? -b.vy * 0.27 : 0;
        }
      }
      if (b.bead < 1) b.bead = Math.min(1, b.bead + dt / 0.55);
      const quiet = Math.abs(b.reach - (b.on ? 1 : 0)) < 0.002 && Math.abs(b.vreach) < 0.02 && b.bead === 1;
      const rest = b.on
        ? Math.abs(b.x) + Math.abs(b.y) + Math.abs(b.r) < 0.15 && Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vr) < 3
        : b.vy === 0 && Math.abs(b.r - lyingAt(i, home.y).r) < 0.1 && Math.abs(b.va) < 0.08 && Math.abs(b.a - stubAngle(i, tools.length)) < 0.01;
      if (quiet && rest) Object.assign(b, newBody(b.on, i, home.y, tools.length));
      else more = true;
    });
    return more;
  }, []);

  const run = useCallback(() => {
    if (raf.current) return;
    let then = performance.now();
    const frame = (now: number) => {
      let left = Math.min(0.05, Math.max(0, (now - then) / 1000));
      then = now;
      let more = true;
      // Small steps, so a slow frame does not carry a tool through the shelf.
      while (left > 0 && more) {
        const dt = Math.min(left, 1 / 120);
        more = step(dt);
        left -= dt;
      }
      paint();
      raf.current = more ? requestAnimationFrame(frame) : 0;
    };
    raf.current = requestAnimationFrame(frame);
  }, [paint, step]);

  const state = tools.map((x) => `${x.id}:${isOn(x.id) ? 1 : 0}`).join("|");
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const at = el.offsetWidth;
    if (at) {
      width.current = at;
      svg.current?.setAttribute("viewBox", `0 0 ${at} ${STAGE}`);
    }
    const seen = new Set<string>();
    // Off screen as a list, or no wish for motion: things are simply where they belong.
    const jump = prefersReducedMotion() || !at;
    let moving = false;
    tools.forEach((tool, i) => {
      seen.add(tool.id);
      const on = isOn(tool.id);
      const old = bodies.current.get(tool.id);
      // One at rest may have another place now: a tool came or went.
      if (!old || jump || (old.still && old.on === on)) bodies.current.set(tool.id, newBody(on, i, homes[i]!.y, tools.length));
      else if (old.on !== on) {
        // The end left on the agent flies back up from where the tool was, and swings out.
        Object.assign(old, { on, still: false, bead: 1 }, on ? {} : { vy: Math.max(0, old.vy), a: Math.atan2((homes[i]!.share - 0.5) * at, 100), va: (homes[i]!.share < 0.5 ? 1 : -1) * 5 });
        moving = true;
      }
    });
    for (const id of bodies.current.keys()) if (!seen.has(id)) bodies.current.delete(id);
    paint();
    if (moving) run();
  }, [state, homes, canHang, paint, run]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = stage.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (!el.offsetWidth || el.offsetWidth === width.current) return;
      width.current = el.offsetWidth;
      svg.current?.setAttribute("viewBox", `0 0 ${el.offsetWidth} ${STAGE}`);
      paint();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [canHang, paint]);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [run],
  );

  // A tool that starts work gets one bead, not a stream of them.
  useEffect(() => {
    const b = using ? bodies.current.get(using) : undefined;
    if (!b?.on || prefersReducedMotion() || !stage.current?.offsetWidth) return;
    Object.assign(b, { bead: 0, still: false });
    run();
  }, [using, run]);

  const latest = useRef(ids);
  useEffect(() => {
    latest.current = ids;
  });

  const put = (id: string, on: boolean) => {
    const now = latest.current;
    const next = on ? (now.includes(id) ? [...now] : [...now, id]) : now.filter((x) => x !== id);
    // In the order of the tools, then anything this list does not know.
    const order = new Map(tools.map((x, i) => [x.id, i]));
    next.sort((a, b) => (order.get(a) ?? Infinity) - (order.get(b) ?? Infinity) || 0);
    latest.current = next;
    if (value === undefined) setOwn(next);
    return next;
  };

  const change = (id: string, on: boolean, how: "press" | "undo") => {
    const tool = tools.find((x) => x.id === id);
    if (!tool || saving.includes(id)) return;
    const next = put(id, on);
    const before = past.find((c) => c.id === id);
    const out = onValueChange?.(next, { id, on });
    setNote({ id, on, text: t.changed(tool.name, on) });
    setPast((p) => (how === "undo" ? p.slice(0, p.findLastIndex((c) => c.id === id && c.on !== on)) : [...p.filter((c) => c.id !== id), { id, on }]));
    if (!out || typeof out.then !== "function") return;
    setSaving((s) => [...s, id]);
    out.then(
      () => setSaving((s) => s.filter((x) => x !== id)),
      (e: unknown) => {
        setSaving((s) => s.filter((x) => x !== id));
        put(id, !on);
        // What could be undone before still can.
        setPast((p) => [...p.filter((c) => c.id !== id), ...(before ? [before] : [])]);
        setNote({ id, on, text: e instanceof Error && e.message ? e.message : t.failed(tool.name, on), bad: true });
      },
    );
  };

  /** The switch for a tool in the look that is on screen. */
  const focusTool = (id: string) => {
    const all = root.current?.querySelectorAll<HTMLButtonElement>("button[role=switch]") ?? [];
    [...all].find((b) => b.dataset.suId === id && b.offsetWidth > 0)?.focus({ preventScroll: true });
  };
  const lastOne = undoable[undoable.length - 1];
  const undo = () => {
    if (!lastOne) return;
    change(lastOne.id, !lastOne.on, "undo");
    // The button goes with the last change, so the focus goes to the tool it was about.
    if (undoable.length === 1) focusTool(lastOne.id);
  };

  const toggle = (tool: LeashTool) => ({
    type: "button" as const,
    role: "switch",
    "aria-checked": isOn(tool.id),
    "aria-label": tool.note ? `${tool.name}: ${tool.note}` : tool.name,
    "aria-busy": saving.includes(tool.id) || undefined,
    "data-su-id": tool.id,
    onClick: () => change(tool.id, !isOn(tool.id), "press"),
  });
  const avatar = <span className="grid size-6 flex-none place-items-center overflow-hidden rounded-full bg-background/15 text-[11px] font-semibold [&>img]:size-full [&>svg]:size-4">{agent.avatar ?? agent.name.slice(0, 1).toUpperCase()}</span>;

  return (
    <div ref={root} data-slot="tool-leash" role="group" aria-label={`Tools ${agent.name} may use`} className={cn("@container w-full rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      {tools.length === 0 && <p className="px-5 py-10 text-center text-[13px] text-muted-foreground">{t.empty}</p>}

      {canHang && (
        <div ref={stage} dir="ltr" className="relative hidden overflow-hidden select-none @min-[460px]:block" style={{ height: STAGE }}>
          <svg ref={svg} viewBox={`0 0 560 ${STAGE}`} preserveAspectRatio="none" aria-hidden="true" fill="none" strokeLinecap="round" className="absolute inset-0 size-full">
            <rect x="0" y={SHELF_Y} width="100%" height={STAGE - SHELF_Y} className="fill-muted/50" />
            <line x1="0" x2="100%" y1={SHELF_Y} y2={SHELF_Y} stroke="var(--border)" />
            {tools.map((tool, i) => {
              const on = isOn(tool.id);
              const h = homes[i]!;
              const lit = on && using === tool.id;
              return (
                <g key={tool.id} className={cn("transition-[color] duration-(--su-dur) motion-reduce:transition-none", lit ? "text-[var(--su-accent,var(--chart-1))]" : "text-[color-mix(in_oklab,var(--foreground)_42%,var(--card))]")} stroke="currentColor" strokeWidth={lit ? 2.5 : 2}>
                  <path data-su-part="cord" data-su-of={i} d={on ? cord(280 + h.from, HUB_Y, h.share * 560, h.y - TILE / 2, 0) : stub(280 + h.from, HUB_Y, stubAngle(i, tools.length), STUB)} />
                  <path data-su-part="tail" data-su-of={i} d={on ? "" : tail(h.share * 560 + lyingAt(i, h.y).x, SHELF_Y - TILE + 1, chance(i, 4) > 0.5 ? 1 : -1, 20)} />
                  <circle data-su-part="bead" data-su-of={i} r="5" fill="currentColor" stroke="var(--card)" strokeWidth="2" opacity="0" />
                </g>
              );
            })}
          </svg>
          {/* A tool that lies at this end would cover these words, and with it there they are not needed. */}
          <span className={cn("absolute left-4 text-[11.5px] text-muted-foreground transition-opacity duration-(--su-dur) motion-reduce:transition-none", tools.some((x, i) => homes[i]!.share < 0.26 && !isOn(x.id)) && "opacity-0")} style={{ top: SHELF_Y - 21 }}>
            {t.shelf}
          </span>
          <div className="absolute top-4 left-1/2 flex h-9 max-w-[60%] -translate-x-1/2 items-center gap-2 rounded-full bg-foreground ps-1.5 pe-3.5 text-[13px] font-medium text-background forced-colors:outline-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid">
            {avatar}
            <span className="truncate">{agent.name}</span>
          </div>
          {tools.map((tool, i) => {
            const on = isOn(tool.id);
            const h = homes[i]!;
            const lie = lyingAt(i, h.y);
            const lit = on && using === tool.id;
            return (
              <div key={tool.id} data-su-tool={i} className="absolute w-0" style={{ left: `${h.share * 100}%`, top: h.y - TILE / 2 }}>
                <div data-su-part="hold" className="flex w-0 justify-center will-change-transform" style={{ transform: on ? undefined : `translate3d(${lie.x}px,${lie.y}px,0)` }}>
                  <button {...toggle(tool)} className="group/tool flex w-[76px] flex-none cursor-pointer flex-col items-center outline-none">
                    <span
                      data-su-part="tile"
                      style={{ width: TILE, height: TILE, transform: on ? undefined : `rotate(${lie.r}deg)` }}
                      className={cn(
                        "relative grid place-items-center rounded-[15px] border transition-[background-color,border-color,color,box-shadow] duration-(--su-dur) motion-reduce:transition-none [&_svg]:size-5",
                        "group-focus-visible/tool:outline-2 group-focus-visible/tool:outline-offset-2 group-focus-visible/tool:outline-ring group-focus-visible/tool:outline-solid",
                        on
                          ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.06),0_4px_12px_-4px_rgb(0_0_0/0.12)] group-hover/tool:border-foreground/30 dark:bg-muted"
                          : "border-dashed border-foreground/25 bg-muted text-muted-foreground group-hover/tool:border-foreground/45",
                        lit && "border-[var(--su-accent,var(--chart-1))] shadow-[0_0_0_3px_color-mix(in_oklab,var(--su-accent,var(--chart-1))_18%,transparent)]",
                      )}
                    >
                      <span aria-hidden="true" className={cn("grid transition-opacity duration-(--su-dur-fast)", saving.includes(tool.id) && "opacity-25")}>
                        {tool.icon}
                      </span>
                      {saving.includes(tool.id) && <Spinner label="" className="absolute size-5" />}
                    </span>
                    <span title={tool.name} className={cn("mt-1.5 max-w-full truncate px-0.5 text-[12.5px] leading-5 font-medium transition-colors duration-(--su-dur) motion-reduce:transition-none", !on && "text-muted-foreground")}>{tool.name}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tools.length > 0 && (
        <div className={cn("p-3", canHang && "@min-[460px]:hidden")}>
          <div className="flex h-9 w-fit max-w-full items-center gap-2 rounded-full bg-foreground ps-1.5 pe-3.5 text-[13px] font-medium text-background forced-colors:outline-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid">
            {avatar}
            <span className="truncate">{agent.name}</span>
          </div>
          <ul className="relative">
            {tools.map((tool, i) => {
              const on = isOn(tool.id);
              const lit = on && using === tool.id;
              const last = i === tools.length - 1;
              return (
                <li key={tool.id} className="relative ps-8">
                  {/* The main cord runs down the side; each tool hangs on a branch that comes loose. */}
                  <span aria-hidden="true" className={cn("absolute start-[17px] top-0 w-0.5 bg-[color-mix(in_oklab,var(--foreground)_42%,var(--card))] forced-colors:bg-[CanvasText]", last ? "h-[calc(50%-9px)]" : "h-full")} />
                  <svg viewBox="0 0 22 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className={cn("absolute start-[17px] top-1/2 -mt-[11px] h-[18px] w-[22px] overflow-visible transition-[color] duration-(--su-dur) motion-reduce:transition-none rtl:-scale-x-100", lit ? "text-[var(--su-accent,var(--chart-1))]" : "text-[color-mix(in_oklab,var(--foreground)_42%,var(--card))]")}>
                    <path d="M1 0C1 8 6 11 20 11" pathLength={1} strokeDasharray="1 1.2" style={{ strokeDashoffset: on ? 0 : 0.62 }} className="transition-[stroke-dashoffset] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" />
                  </svg>
                  <button {...toggle(tool)} className={cn("flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-start transition-[background-color] duration-(--su-dur-fast) hover:bg-muted/60", focusRing, "focus-visible:-outline-offset-1")}>
                    <span
                      className={cn(
                        "relative grid size-9 flex-none place-items-center rounded-[11px] border transition-[background-color,border-color,color,translate,rotate] duration-(--su-dur-pop) ease-(--su-ease-pop) motion-reduce:transition-none [&_svg]:size-[18px]",
                        on ? "bg-card text-foreground dark:bg-muted" : "translate-x-1.5 translate-y-0.5 rotate-[7deg] border-dashed border-foreground/25 bg-muted text-muted-foreground rtl:-translate-x-1.5 rtl:-rotate-[7deg]",
                        lit && "border-[var(--su-accent,var(--chart-1))]",
                      )}
                    >
                      <span aria-hidden="true" className={cn("grid", saving.includes(tool.id) && "opacity-25")}>
                        {tool.icon}
                      </span>
                      {saving.includes(tool.id) && <Spinner label="" className="absolute size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-[13.5px] leading-5 font-medium", !on && "text-muted-foreground")}>{tool.name}</span>
                      {tool.note && <span className="block text-[12.5px] leading-snug text-muted-foreground">{tool.note}</span>}
                    </span>
                    <span aria-hidden="true" className={cn(switchVariants({ on }), "pointer-events-none forced-colors:outline-1 forced-colors:outline-[ButtonText] forced-colors:outline-solid", on && "forced-colors:bg-[Highlight]")}>
                      <span className={cn("block size-4 rounded-full bg-white forced-colors:bg-[ButtonText] shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-[translate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", on && "translate-x-3.5 dark:bg-[var(--su-accent-foreground,var(--primary-foreground))] rtl:-translate-x-3.5")} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {tools.length > 0 && (
        <div ref={bar} className="flex min-h-[49px] flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t px-4 py-2 text-[13px]">
          <p id={`${uid}-note`} role="status" className="min-w-0 flex-1 basis-44 leading-snug text-muted-foreground tabular-nums">
            {/* A change the page refused did not happen, so it is not said. */}
            {note && (note.bad || isOn(note.id) === note.on) && <span className={note.bad ? STATE_TEXT.failed : "text-foreground"}>{note.text} </span>}
            {t.count(count, tools.length)}
          </p>
          {lastOne && (
            <Button size="sm" variant="secondary" disabled={saving.includes(lastOne.id)} onClick={undo}>
              {t.undo}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export default ToolLeash;

"use client";
/** @registry name="office-walkthrough" type="block" title="Office Walkthrough" description="A tour of an Agent Office floor told by scroll: the floor pins, a camera holds on each room and pans to the next, and each room asks the visitor to make one call (a choice, or the approval waiting at the desk). Picks carry forward into what later rooms show. On phones, short screens and under reduced motion: the whole floor with the stops as a list." */
/**
 * OfficeWalkthrough: an Agent Office floor and a list of stops.
 *
 * Pinned (640px and wider, 600px tall, motion allowed): a track `1 + scrollLength` views tall with a sticky stage. The
 * floor is drawn once inside a wrapper; the scroll only moves that wrapper (translate and scale) to frame each stop's
 * room or agent, holding 40% of each stretch and panning the rest. Arriving at a stop applies its agent changes, so
 * the figures walk with the floor's own motion. The caption names the stop and holds its choice; a blocked agent in
 * focus opens its request beside it.
 *
 * Still (phones, short screens, reduced motion, before JavaScript, or layout="still"): the floor in its final state and
 * every stop as a card with the same choices.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AgentOffice, type OfficeAgent, type OfficeEvent, type OfficeRoom } from "@/components/ui/some-uiux/agent-office/agent-office";
import { buildOffice, placeAgents } from "@/components/ui/some-uiux/agent-office/office-layout";
import { iso, screenRect } from "@/components/ui/some-uiux/agent-office/office-iso";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { SwapText } from "@/lib/some-uiux/motion";
import { SCROLL_EASE, useReducedScroll, useScrollStage, type ScrollStageOptions } from "@/lib/some-uiux/scroll-stage";
import { cn } from "@/lib/some-uiux/utils";
import { cameraAt, frameRect, stateAt, type Cam, type WalkOption, type WalkStop } from "./office-walkthrough-utils";

export type { WalkAgentChange, WalkOption, WalkStop } from "./office-walkthrough-utils";

export interface OfficeWalkthroughLabels {
  /** Shown after a decision at the desk. */
  approved: string;
  denied: string;
}

export const OFFICE_WALKTHROUGH_LABELS: OfficeWalkthroughLabels = { approved: "Approved at the desk", denied: "Denied at the desk" };

export interface OfficeWalkthroughProps {
  /** The departments, as Agent Office takes them. */
  rooms: OfficeRoom[];
  /** The agents at the start of the tour. */
  agents: OfficeAgent[];
  stops: WalkStop[];
  onChoice?: (stop: WalkStop, option: WalkOption) => void;
  /** The stop in view changed (the last stop when the walk is not pinned). */
  onStop?: (stop: WalkStop) => void;
  events?: OfficeEvent[];
  title?: ReactNode;
  description?: ReactNode;
  /** A request at the desk was approved. A stop whose focused agent is blocked opens its request. */
  onApprove?: (agent: OfficeAgent) => void;
  onDecline?: (agent: OfficeAgent) => void;
  /** Extra scroll while pinned, in views. Default: one per stop. */
  scrollLength?: number;
  root?: ScrollStageOptions["root"];
  subscribe?: ScrollStageOptions["subscribe"];
  /** One view as a CSS length. Default "100svh"; the container's height with root. */
  viewHeight?: string;
  /** "auto": pinned where it fits; "still": always the still floor and list. */
  layout?: "auto" | "still";
  theme?: "auto" | "light" | "dark";
  labels?: Partial<OfficeWalkthroughLabels>;
  /** Px a sticky page header covers at the top of the stage. */
  insetTop?: number;
  /** Pinned across the top of the stage (unpinned: above the floor): the picks so far, a progress line. */
  top?: ReactNode;
  as?: "h2" | "h3";
  className?: string;
}

const fitsStage = (w: number, h: number) => w >= 640 && h >= 600;

/** The canvas rectangle of a room, or of an agent with room above it for its bubble. */
function focusRect(rooms: OfficeRoom[], agents: OfficeAgent[], focus: string | undefined) {
  const counts: Record<string, number> = {};
  for (const a of agents) counts[a.room] = (counts[a.room] ?? 0) + 1;
  const office = buildOffice(rooms.slice(0, 6), counts);
  const v = office.view;
  if (!focus) return { office, rect: { left: v.x, top: v.y, right: v.x + v.w, bottom: v.y + v.h } };
  const room = office.rooms[focus];
  if (room) {
    const r = screenRect({ x0: room.x0, x1: room.x1, y0: room.y0, y1: room.y1, z0: 0, z1: 2.8 });
    return { office, rect: { left: r.left - 16, right: r.right + 16, top: r.top - 40, bottom: r.bottom + 12 } };
  }
  const p = placeAgents(office, agents).at.get(focus);
  if (!p) return { office, rect: { left: v.x, top: v.y, right: v.x + v.w, bottom: v.y + v.h } };
  const [cx, cy] = iso(p.x, p.y, 1.4);
  return { office, rect: { left: cx - 200, right: cx + 200, top: cy - 150, bottom: cy + 110 } };
}

export function OfficeWalkthrough(props: OfficeWalkthroughProps) {
  // The rooms and the stops can come after mount; until both are there, there is no walk.
  return props.rooms.length && props.stops.length ? <Walk {...props} /> : null;
}

function Walk({ rooms, agents, stops, onChoice, onStop, events, title, description, onApprove, onDecline, scrollLength, root, subscribe, viewHeight = "100svh", layout = "auto", theme = "auto", labels: labelsProp, insetTop = 0, top, as: Heading = "h2", className }: OfficeWalkthroughProps) {
  const labels = { ...OFFICE_WALKTHROUGH_LABELS, ...labelsProp };
  const n = stops.length;
  const reduced = useReducedScroll();
  const [fits, setFits] = useState(false);
  useLayoutEffect(() => {
    const check = () => {
      const box = root?.current;
      setFits(fitsStage(box ? box.clientWidth : window.innerWidth, box ? box.clientHeight : window.innerHeight));
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [root]);
  const live = layout === "auto" && fits && !reduced;

  const [picks, setPicks] = useState<Record<number, string>>({});
  // Read after mount so the server render matches; the approval prompt's own clock starts in the same commit.
  const [mountedAt, setMountedAt] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setMountedAt(Date.now());
  }, []);
  const [decision, setDecision] = useState<{ at: number; value: "approved" | "denied" } | null>(null);
  const [index, setIndex] = useState(0);
  const at = live ? index : n - 1;
  const state = useMemo(() => stateAt(agents, stops, picks, decision?.value ?? null, at), [agents, stops, picks, decision, at]);

  // The stop's request: its focused agent, blocked at that stop.
  const requestAt = (k: number) => {
    const s = stops[k];
    if (!s?.focus) return undefined;
    return stateAt(agents, stops, picks, decision?.value ?? null, k).agents.find((a) => a.id === s.focus && a.state === "blocked");
  };
  const pick = (k: number, o: WalkOption) => {
    setPicks((p) => ({ ...p, [k]: o.id }));
    onChoice?.(stops[k], o);
  };
  const decide = (k: number, a: OfficeAgent, value: "approved" | "denied") => {
    setDecision({ at: k, value });
    if (value === "approved") onApprove?.(a);
    else onDecline?.(a);
  };

  /* ------------------------------------------------------------------------------------------------ camera */
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!live || !el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [live]);
  const cams = useMemo<Cam[]>(() => {
    if (!size) return [];
    const { w, h } = size;
    return stops.map((s, k) => {
      const here = stateAt(agents, stops, picks, decision?.value ?? null, k).agents;
      // Keep the focus clear of the caption (taller with a choice) and of a request beside it.
      const asks = here.some((a) => a.id === s.focus && a.state === "blocked");
      const capH = asks ? 330 : s.choice ? 250 : 170;
      const { office, rect } = focusRect(rooms, here, s.focus);
      const v = office.view;
      const kx = w / v.w;
      const r = { x: (rect.left - v.x) * kx, y: (rect.top - v.y) * kx, w: (rect.right - rect.left) * kx, h: (rect.bottom - rect.top) * kx };
      const area = s.focus ? { x: 24, y: insetTop + 16, w: w - 48, h: Math.max(160, h - insetTop - 16 - capH) } : { x: 16, y: insetTop + 16, w: w - 32, h: h - insetTop - 32 };
      return frameRect(r, area, s.zoom ?? 1, s.focus ? 2.4 : 1.4);
    });
  }, [size, stops, rooms, agents, picks, decision, insetTop]);

  const latest = useRef({ cams, index, onStop, stops });
  useLayoutEffect(() => {
    latest.current = { cams, index, onStop, stops };
  });
  useScrollStage(
    track,
    (p) => {
      const { cams: cs } = latest.current;
      if (!cs.length || !cam.current) return;
      const { cam: c, index: i } = cameraAt(cs, p, SCROLL_EASE.inOut);
      cam.current.style.transform = `translate3d(${c.tx.toFixed(2)}px, ${c.ty.toFixed(2)}px, 0) scale(${c.s.toFixed(4)})`;
      cam.current.style.willChange = p > 0 && p < 1 ? "transform" : "";
      if (i !== latest.current.index) {
        latest.current.index = i;
        setIndex(i);
        latest.current.onStop?.(latest.current.stops[i]);
      }
    },
    { root, subscribe, disabled: !live || !cams.length },
  );
  // A new framing (resize, a pick that moves the focus) lands at once on the current stop.
  useLayoutEffect(() => {
    if (live && cams[index] && cam.current) {
      const c = cams[index];
      cam.current.style.transform = `translate3d(${c.tx.toFixed(2)}px, ${c.ty.toFixed(2)}px, 0) scale(${c.s.toFixed(4)})`;
    }
    // Only when the framings change; the scroll moves it otherwise.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cams]);
  // Not pinned, the last stop is the one in force.
  const stillOnce = useRef(false);
  useLayoutEffect(() => {
    if (live || stillOnce.current || !n) return;
    stillOnce.current = true;
    onStop?.(stops[n - 1]);
  }, [live, n, onStop, stops]);

  const header =
    title || description ? (
      <header className="max-w-[640px]">
        {title && <Heading className="text-[clamp(30px,5vw,46px)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance">{title}</Heading>}
        {description && <p className="mt-4 text-[16px] leading-[1.55] text-pretty text-muted-foreground">{description}</p>}
      </header>
    ) : null;

  const words = (k: number) => {
    const s = stateAt(agents, stops, picks, decision?.value ?? null, k);
    return { title: s.title, text: s.text };
  };

  /** A stop's choice (or its request's outcome), shared by the caption and the cards. */
  const doThing = (k: number, request: OfficeAgent | undefined, inline: boolean) => {
    const s = stops[k];
    const picked = s.choice?.options.find((o) => o.id === picks[k]);
    return (
      <>
        {s.choice && (
          <div className="mt-4 border-t pt-4">
            {s.choice.prompt && <p className="text-[13.5px] font-medium">{s.choice.prompt}</p>}
            <div role="group" aria-label={s.choice.prompt ?? "Choice"} className="mt-2.5 flex flex-wrap gap-1.5">
              {s.choice.options.map((o) => {
                const on = picks[k] === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pick(k, o)}
                    className={cn(
                      "rounded-[10px] border px-3 py-1.5 text-[13.5px] font-medium transition-[background-color,color,border-color] duration-(--su-dur) ease-(--su-ease-out) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      on ? "border-foreground bg-foreground text-background" : "bg-background hover:bg-muted",
                    )}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            {picked && (
              <p key={picked.id} className="mt-3 animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both] text-[13.5px] leading-5 text-muted-foreground">
                {picked.result}
              </p>
            )}
          </div>
        )}
        {decision?.at === k && !request && <p className={cn("mt-3 text-[13.5px] font-medium", decision.value === "approved" ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>{decision.value === "approved" ? labels.approved : labels.denied}</p>}
        {inline && request && <div className="mt-4">{prompt(k, request)}</div>}
      </>
    );
  };
  const prompt = (k: number, a: OfficeAgent) => (
    <ApprovalPrompt
      live={false}
      history={0}
      approvals={[{ id: `${a.id}-${k}`, actor: a.id, title: a.approval?.title ?? a.say ?? a.name, detail: a.approval?.detail, requestedAt: a.approval?.requestedAt ?? mountedAt ?? 0 }]}
      actors={[{ id: a.id, type: "agent", label: a.name }]}
      detailAs={a.approval?.detailAs}
      onDecision={(_, d) => decide(k, a, d)}
    />
  );

  if (!live) {
    return (
      <section data-layout="still" className={cn("w-full", className)}>
        {header && <div className="mb-10">{header}</div>}
        {top && <div className="mb-6">{top}</div>}
        <AgentOffice rooms={rooms} agents={state.agents} events={events} theme={theme} onApprove={(a) => decide(n - 1, a, "approved")} onDecline={(a) => decide(n - 1, a, "denied")} />
        <ol className="mt-10 grid gap-4 sm:grid-cols-2">
          {stops.map((s, k) => {
            const w = words(k);
            return (
              <li key={k} className="flex gap-3 rounded-[22px] border bg-card p-5 text-card-foreground">
                <span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-full bg-muted text-[12px] font-medium text-muted-foreground tabular-nums">
                  {k + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[16.5px] leading-6 font-semibold">{w.title}</h3>
                  <p className="mt-1 text-[14.5px] leading-[1.5] text-muted-foreground">{w.text}</p>
                  {doThing(k, requestAt(k), true)}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  const w = words(at);
  const request = requestAt(at);
  return (
    <section data-layout="pinned" className={cn("w-full", className)}>
      {header && <div className="mb-10">{header}</div>}
      <div ref={track} className="relative" style={{ height: `calc(${viewHeight} * ${1 + (scrollLength ?? n)})` }}>
        <div ref={stage} className="sticky top-0 overflow-hidden" style={{ height: viewHeight }}>
          <div ref={cam} className="absolute top-0 left-0 origin-top-left" style={{ width: size?.w ?? "100%" }}>
            <AgentOffice rooms={rooms} agents={state.agents} events={events} theme={theme} onApprove={(a) => decide(at, a, "approved")} onDecline={(a) => decide(at, a, "denied")} />
          </div>
          {top && (
            <div className="absolute inset-x-0 z-10" style={{ top: insetTop }}>
              {top}
            </div>
          )}
          <div className="absolute inset-x-4 bottom-4 z-10 flex items-end gap-3">
            <div className="w-[380px] min-w-0 shrink rounded-[22px] border bg-card/95 p-4 text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_rgb(0_0_0/0.06)] backdrop-blur-sm">
              <div aria-live="polite">
                <p className="font-mono text-[12px] text-muted-foreground tabular-nums">
                  {at + 1} / {n}
                </p>
                <h3 className="mt-1 text-[17px] leading-6 font-semibold">
                  <SwapText value={at}>{w.title}</SwapText>
                </h3>
                <p className="mt-1 text-[14px] leading-[1.5] text-muted-foreground">
                  <SwapText value={at}>{w.text}</SwapText>
                </p>
              </div>
              {doThing(at, request, false)}
            </div>
            {request && (
              <div key={`${request.id}-${at}`} className="w-[360px] min-w-0 shrink animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both]">
                {prompt(at, request)}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default OfficeWalkthrough;

"use client";
/** @registry name="agent-office" type="block" title="Agent Office" description="An isometric office floor where AI agents work as blocky figures: each shows its state by what it does (typing at its desk, at the board, waiting at the Approval desk with a hand up, carrying work to another agent), says it in a speech bubble placed clear of the others, and a blocked agent opens its approval when you click it. Figures walk the aisles when their state changes; the bubbles become a list under 640px." */
/**
 * AgentOffice: rooms and agents in, one floor out.
 *
 * - The floor is drawn once from the rooms (the classic floor for four plain rooms, else a grid of one to six), from
 *   isometric boxes in SVG. Furniture is sorted once; figures and chairs are sorted in on every frame they move.
 * - Each agent's state decides where it is and its pose (office-layout). When the state changes the figure turns,
 *   walks a rounded route through the aisles and takes its pose; its bubble rides along. Reduced motion: no walking.
 * - Bubbles are HTML over the picture, sized in canvas px through container units, so they scale with the floor. Under
 *   640px of width they are a list under the floor instead.
 * - A blocked agent is a button over its bubble and figure; it opens the approval as a dialog (floor) or under the
 *   floor (hero).
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { MotionStyle, SwapText, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { drawBox, drawDeskLabel, drawFloor, drawHandoff, drawWalls, OFFICE_CSS } from "./office-art";
import { bubbleSize, placeBubbles, type BubbleIn, type Rect } from "./office-bubbles";
import { figureBoxes, HEAD_TOP, type FigurePose } from "./office-figure";
import { along, boxAABB, depthOrder, iso, polyline, roundCorners, route, sceneSorter, screenRect, textQuad, unionAABB, walkDistance, type Box, type Facing, type Polyline, type Pt } from "./office-iso";
import { AGENT_COLORS, buildOffice, placeAgents, type OfficeAgent, type OfficeAgentState, type OfficeEvent, type OfficeRoom, type Placement } from "./office-layout";

export type { OfficeAgent, OfficeAgentState, OfficeApproval, OfficeEvent, OfficeRoom, OfficeRoomKind } from "./office-layout";
export type { FigureAccessory, FigureHair } from "./office-figure";

export interface AgentOfficeLabels {
  review: string;
  approvalDesk: string;
  close: string;
  /** Starts the picture's name: "Office floor: Ledger, blocked; …". */
  floor: string;
  states: Record<OfficeAgentState, string>;
}

export const AGENT_OFFICE_LABELS: AgentOfficeLabels = {
  review: "Review",
  approvalDesk: "Approval desk",
  close: "Close",
  floor: "Office floor",
  states: { working: "Working", thinking: "Thinking", blocked: "Blocked", done: "Done", idle: "Idle" },
};

export interface ApprovalControls {
  approve: () => void;
  decline: () => void;
  close: () => void;
}

export interface AgentOfficeProps {
  /** One to six rooms. Four plain rooms with room for their agents give the classic floor; past the sixth are left out. */
  rooms?: OfficeRoom[];
  agents?: OfficeAgent[];
  /** What agents report; an agent's latest event is what its bubble says. */
  events?: OfficeEvent[];
  /** A blocked agent's request was approved. Set its new state; the figure walks back. */
  onApprove?: (agent: OfficeAgent) => void;
  onDecline?: (agent: OfficeAgent) => void;
  /** Your own panel for a blocked agent, instead of the Approval Prompt. */
  renderApproval?: (agent: OfficeAgent, controls: ApprovalControls) => ReactNode;
  /** "hero" adds the headline above and keeps the first waiting approval open under the floor. */
  variant?: "floor" | "hero";
  headline?: ReactNode;
  /** Speech bubbles: all, none, or only these agent ids. */
  bubbles?: boolean | string[];
  /** "auto" follows the page's dark class. */
  theme?: "auto" | "light" | "dark";
  labels?: Partial<AgentOfficeLabels>;
  className?: string;
}

export const DEMO_ROOMS: OfficeRoom[] = [
  { id: "support", label: "Support" },
  { id: "finance", label: "Finance" },
  { id: "research", label: "Research" },
  { id: "engineering", label: "Engineering" },
];

export const DEMO_AGENTS: OfficeAgent[] = [
  {
    id: "ledger",
    name: "Ledger",
    room: "finance",
    state: "blocked",
    say: "Refund over the limit, need a yes",
    color: "#ea580c",
    approval: { title: "Refund $240.00 to order 4471", detail: "issue_refund(order: 4471, amount: 240.00)\nReason: damaged in transit\nOver the $200 auto-approve limit" },
  },
  { id: "smith", name: "Smith", room: "engineering", state: "working", tool: "run_tests", say: "Tests 38 of 42 green", color: "#7c3aed", hair: "cap" },
  { id: "juno", name: "Juno", room: "support", state: "working", tool: "search_orders", say: "Found order 4471, checking the label", color: "#0f9d63", hair: "cap", accessory: "headset" },
  { id: "wren", name: "Wren", room: "research", state: "done", say: "Brief is ready, taking it to Smith", handoffTo: "smith", color: "#be123c", hair: "fringe" },
  { id: "scout", name: "Scout", room: "research", state: "thinking", say: "Two sources disagree on Q3 churn", color: "#1d6fd1", hair: "cap" },
];

const DEFAULT_HEADLINE = (
  <>
    Five agents.
    <br />
    <span className="text-muted-foreground">One floor you can watch.</span>
  </>
);

const DOT: Record<OfficeAgentState, string> = {
  working: "bg-sky-500",
  thinking: "bg-violet-500",
  blocked: "bg-amber-500",
  done: "bg-emerald-500",
  idle: "bg-zinc-400",
};

/** Walk speed in world units per ms (140 canvas px a second), the ramp at each end and the turn before it. */
const SPEED = 140 / 28 / 1000;
const RAMP = 240;
const TURN = 120;
const STRIDE = 1.15;

interface Walk {
  line: Polyline;
  t0: number;
  end: number;
  to: Placement;
}

/** Where an agent is at `t` on the walking clock: on its way, else where it rests. */
function posAt(walk: Walk | undefined, rest: Placement | undefined, t: number): (Placement & { phase: number; walking: boolean }) | undefined {
  if (!walk || t >= walk.end) return rest && { ...rest, phase: 0, walking: false };
  const e = t - walk.t0;
  const first = along(walk.line, 0);
  if (e < TURN) return { x: first.pt[0], y: first.pt[1], facing: first.facing, pose: "stand", sitting: false, phase: 0, walking: true };
  const s = walkDistance(e - TURN, walk.line.length, SPEED, RAMP);
  const { pt, facing } = along(walk.line, s);
  return { x: pt[0], y: pt[1], facing, pose: walk.to.pose === "carry" ? "carry" : "walk", sitting: false, phase: (s / STRIDE) * Math.PI * 2, walking: true };
}

const sameSpot = (a: Placement, b: Placement) => Math.hypot(a.x - b.x, a.y - b.y) < 0.05 && a.facing === b.facing && a.pose === b.pose;

/** The latest event of each agent. */
function latestEvents(events: OfficeEvent[] | undefined) {
  const out = new Map<string, OfficeEvent>();
  (events ?? []).forEach((e, i) => {
    const prev = out.get(e.agent);
    if (!prev || (e.at ?? i) >= (prev.at ?? -1)) out.set(e.agent, { ...e, at: e.at ?? i });
  });
  return out;
}

const EMPTY_FLOOR: OfficeRoom[] = [{ id: "", label: "" }];

export function AgentOffice(props: AgentOfficeProps) {
  // The demo floor shows when no data is given.
  const data = orSample(props, { rooms: DEMO_ROOMS, agents: DEMO_AGENTS, events: undefined });
  return <AgentOfficeView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function AgentOfficeView({ data, sample }: { data: AgentOfficeProps; sample: boolean }) {
  const { rooms: roomsProp, agents: agentsProp = NONE, events, onApprove, onDecline, renderApproval, variant = "floor", headline = !sample ? undefined : DEFAULT_HEADLINE, bubbles = true, theme = "auto", labels: labelsProp, className } = data;
  const labels = { ...AGENT_OFFICE_LABELS, ...labelsProp, states: { ...AGENT_OFFICE_LABELS.states, ...labelsProp?.states } };
  const titleId = useId();
  const dialogId = useId();

  // Rooms past the sixth are left out, and the agents in them. Without rooms, the ones the agents name.
  const rooms = useMemo(() => (roomsProp ?? [...new Set(agentsProp.map((a) => a.room))].map((id) => ({ id, label: id }))).slice(0, 6), [roomsProp, agentsProp]);
  const agents = useMemo(() => {
    const ids = new Set(rooms.map((r) => r.id));
    return agentsProp.filter((a) => ids.has(a.room));
  }, [agentsProp, rooms]);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of agents) c[a.room] = (c[a.room] ?? 0) + 1;
    return c;
  }, [agents]);
  const planKey = JSON.stringify([rooms, counts]);
  // A floor needs a room: with none yet, one empty office stands there.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- planKey stands for rooms and counts
  const office = useMemo(() => buildOffice(rooms.length ? rooms : EMPTY_FLOOR, counts), [planKey]);
  const { at: rest, handoffs } = useMemo(() => placeAgents(office, agents), [office, agents]);
  const looks = useMemo(() => new Map(agents.map((a, i) => [a.id, { color: a.color ?? AGENT_COLORS[i % AGENT_COLORS.length], hair: a.hair, accessory: a.accessory }])), [agents]);
  const latest = useMemo(() => latestEvents(events), [events]);

  // The furniture, sorted once per floor.
  const scene = useMemo(() => {
    const aabbs = office.statics.map(boxAABB);
    return { sort: sceneSorter(aabbs), els: office.statics.map((b, i) => drawBox(b, `s${i}`)), floor: drawFloor(office), walls: drawWalls(office), deskLabel: drawDeskLabel(office, labels.approvalDesk) };
  }, [office, labels.approvalDesk]);

  /* ------------------------------------------------------------------------------------------------ walking */
  // The walking clock, in ms: it runs only while somebody walks.
  const [now, setNow] = useState(0);
  const [shown, setShown] = useState<{ office: unknown; at: Map<string, Placement>; walks: Map<string, Walk> }>(() => ({ office, at: rest, walks: new Map() }));
  if (shown.office !== office || shown.at !== rest) {
    const walks = new Map<string, Walk>();
    // Another floor plan or reduced motion: everyone is where they belong at once.
    if (shown.office === office && !prefersReducedMotion()) {
      for (const [id, to] of rest) {
        const from = shown.at.get(id);
        const walk = shown.walks.get(id);
        const under = walk && now < walk.end ? walk : undefined;
        if (under) walks.set(id, under);
        if (!from || sameSpot(from, to)) continue;
        // From where it is: mid-walk if it was walking, else where it rested.
        const cur = posAt(under, from, now) ?? from;
        const start: Pt = [cur.x, cur.y];
        if (Math.hypot(start[0] - to.x, start[1] - to.y) < 0.05) continue;
        const line = polyline(roundCorners(route(office.grid, start, [to.x, to.y]), 0.6));
        walks.set(id, { line, t0: now, end: now + TURN + line.length / SPEED + RAMP, to });
      }
    }
    setShown({ office, at: rest, walks });
  }
  const walking = [...shown.walks.values()].some((w) => now < w.end);
  useEffect(() => {
    if (!walking) return;
    let last = performance.now();
    const tick = (time: number) => {
      const dt = Math.max(0, time - last);
      last = time;
      setNow((t) => t + dt);
      raf = requestAnimationFrame(tick);
    };
    let raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [walking]);

  /* ------------------------------------------------------------------------------------------------ figures */
  const live = new Map<string, Placement & { phase: number; walking: boolean }>();
  for (const a of agents) {
    const p = posAt(shown.walks.get(a.id), rest.get(a.id), now);
    if (p) live.set(a.id, p);
  }
  const groups: { key: string; boxes: Box[] }[] = [];
  const sitters = new Map<number, string>();
  for (const [id, p] of live) if (p.sitting && !p.walking && p.seat !== undefined) sitters.set(p.seat, id);
  office.seats.forEach((s, i) => {
    const who = sitters.get(i);
    const boxes = [...s.chair];
    if (who) {
      const p = live.get(who)!;
      boxes.push(...figureBoxes(looks.get(who)!, "sit", p.facing, p.x, p.y));
    }
    groups.push({ key: `c${i}`, boxes });
  });
  for (const [id, p] of live) if (!sitters.has(p.seat ?? -1) || sitters.get(p.seat!) !== id) groups.push({ key: `a${id}`, boxes: figureBoxes(looks.get(id)!, p.pose as FigurePose, p.facing as Facing, p.x, p.y, 0, p.phase) });
  const groupAABB = groups.map((g) => unionAABB(g.boxes.map(boxAABB)));
  const order = scene.sort(groupAABB);
  const m = office.statics.length;
  const drawn: ReactNode[] = order.map((i) => {
    if (i < m) return scene.els[i];
    const g = groups[i - m];
    const inner = depthOrder(g.boxes.map(boxAABB));
    return <g key={g.key}>{inner.map((k) => drawBox(g.boxes[k], k))}</g>;
  });

  /* ------------------------------------------------------------------------------------------------ bubbles */
  const shownIds = bubbles === false ? new Set<string>() : new Set(Array.isArray(bubbles) ? bubbles : agents.map((a) => a.id));
  const words = (a: OfficeAgent) => {
    const e = latest.get(a.id);
    return { text: e?.text ?? a.say, tool: e?.tool ?? a.tool };
  };
  const figureRect = (p: { x: number; y: number; sitting: boolean }) => {
    const r = screenRect({ x0: p.x - 0.4, x1: p.x + 0.4, y0: p.y - 0.4, y1: p.y + 0.4, z0: 0, z1: p.sitting ? HEAD_TOP.sit : HEAD_TOP.stand });
    return { left: r.left + 4, right: r.right - 4, top: r.top, bottom: r.bottom - 4 };
  };
  const anchorOf = (p: { x: number; y: number; sitting: boolean; pose: FigurePose }, a: OfficeAgent): Pt => {
    const top = (p.sitting ? HEAD_TOP.sit : HEAD_TOP.stand) + (a.hair === "tall" ? 0.3 : 0) + (p.pose === "handUp" ? 0.35 : 0) + 0.15;
    return iso(p.x, p.y, top);
  };
  const handoffCanvas = useMemo(() => [...handoffs.values()].map((pts) => pts.map((q) => iso(q[0], q[1]))), [handoffs]);
  const placement = useMemo(() => {
    const items: BubbleIn[] = [];
    const figs = new Map<string, Rect>();
    for (const a of agents) {
      const p = rest.get(a.id);
      if (p) figs.set(a.id, figureRect(p));
    }
    const order = [...agents].filter((a) => shownIds.has(a.id) && rest.has(a.id));
    order.sort((a, b) => Number(b.state === "blocked") - Number(a.state === "blocked") || anchorOf(rest.get(a.id)!, a)[1] - anchorOf(rest.get(b.id)!, b)[1]);
    for (const a of order) {
      const p = rest.get(a.id)!;
      const w = words(a);
      const size = bubbleSize({ name: a.name, state: labels.states[a.state], tool: w.tool, review: a.state === "blocked" ? labels.review : undefined }, w.text);
      const self = figs.get(a.id)!;
      items.push({ id: a.id, anchor: anchorOf(p, a), feet: [(self.left + self.right) / 2, self.bottom], ...size, self });
    }
    const v = office.view;
    // The room labels and the desk's label stay clear (widths estimated from the words at their font sizes).
    const quads = office.labels.map((l) => (l.at === "floor" ? textQuad("floor", l.x, l.y, l.z, l.text.length * 13.6, 24) : textQuad("wall", l.x, l.y, l.z, l.text.length * 12.5, 22)));
    const [lx, ly] = iso(office.desk.x + 0.5, office.desk.y + 2.05);
    const half = (labels.approvalDesk.length * 9.6) / 2 + 2;
    quads.push([[lx - half, ly - 11], [lx + half, ly - 11], [lx + half, ly + 4], [lx - half, ly + 4]]);
    return placeBubbles(items, [...figs.values()], handoffCanvas, { left: v.x + 4, top: v.y + 4, right: v.x + v.w - 4, bottom: v.y + v.h - 4 }, quads);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recomputed when what decides it changes
  }, [agents, rest, office, handoffCanvas, latest, bubbles, labelsProp]);

  /* ------------------------------------------------------------------------------------------------ approvals */
  const blocked = agents.filter((a) => a.state === "blocked");
  const [open, setOpen] = useState<string | null>(null);
  const heroOpen = variant === "hero" ? (blocked.find((a) => a.id === open) ?? blocked[0]) : undefined;
  const dialogAgent = variant === "floor" ? blocked.find((a) => a.id === open) : undefined;
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Read after mount so the server render matches; the approval prompt's own clock starts in the same commit.
  const [mountedAt, setMountedAt] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setMountedAt(Date.now());
  }, []);
  useEffect(() => {
    if (dialogAgent) dialogRef.current?.focus();
  }, [dialogAgent]);
  // A request decided elsewhere (or its agent gone) closes the dialog.
  if (open && variant === "floor" && !dialogAgent) setOpen(null);
  const close = () => {
    setOpen(null);
    opener?.focus();
  };
  const controls = (a: OfficeAgent): ApprovalControls => ({
    approve: () => {
      onApprove?.(a);
      if (variant === "floor") close();
    },
    decline: () => {
      onDecline?.(a);
      if (variant === "floor") close();
    },
    close,
  });
  const approvalPanel = (a: OfficeAgent) => {
    const c = controls(a);
    if (renderApproval) return renderApproval(a, c);
    return (
      <ApprovalPrompt
        live={false}
        history={0}
        approvals={[{ id: a.id, actor: a.id, title: a.approval?.title ?? a.say ?? a.name, detail: a.approval?.detail, requestedAt: a.approval?.requestedAt ?? mountedAt ?? 0 }]}
        actors={[{ id: a.id, type: "agent", label: a.name }]}
        detailAs={a.approval?.detailAs}
        onDecision={(_, d) => (d === "approved" ? c.approve() : c.decline())}
        className="[&_article]:shadow-none"
      />
    );
  };
  const review = (a: OfficeAgent, el: HTMLElement) => {
    setOpener(el);
    setOpen((o) => (variant === "floor" && o === a.id ? null : a.id));
  };
  const expanded = (a: OfficeAgent) => (variant === "hero" ? heroOpen?.id === a.id : dialogAgent?.id === a.id);

  const v = office.view;
  const pctX = (x: number) => `${(((x - v.x) / v.w) * 100).toFixed(3)}%`;
  const pctY = (y: number) => `${(((y - v.y) / v.h) * 100).toFixed(3)}%`;
  const title = `${labels.floor}: ${agents.map((a) => `${a.name}, ${labels.states[a.state].toLowerCase()}`).join("; ")}`;
  const listOrder = [...agents].filter((a) => shownIds.has(a.id) && live.has(a.id)).sort((a, b) => anchorOf(rest.get(a.id)!, a)[1] - anchorOf(rest.get(b.id)!, b)[1]);

  const firstLine = (a: OfficeAgent, tool?: string) => (
    <>
      <span aria-hidden="true" className={cn("inline-block size-[0.55em] flex-none rounded-full", DOT[a.state])} />
      <span className="font-semibold text-foreground">{a.name}</span>
      <span className={a.state === "blocked" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}>{labels.states[a.state]}</span>
      {tool && <span className="font-mono text-muted-foreground">{tool}</span>}
    </>
  );

  return (
    <div data-theme={theme} className={cn("su-office @container relative w-full", className)}>
      <style href="su-agent-office" precedence="default">
        {OFFICE_CSS}
      </style>
      <MotionStyle />
      {variant === "hero" && headline && <h2 className="mb-6 text-[clamp(34px,8.6cqw,64px)] leading-[0.98] font-semibold tracking-[-0.045em] text-balance">{headline}</h2>}
      <div className="relative w-full" style={{ aspectRatio: `${v.w} / ${v.h}` }}>
        <svg viewBox={`${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`} role="img" aria-labelledby={titleId} className="absolute inset-0 size-full overflow-visible select-none">
          <title id={titleId}>{title}</title>
          {scene.floor}
          {[...handoffs].map(([id, pts]) => (live.get(id)?.walking ? null : drawHandoff(pts, `h${id}`)))}
          {scene.walls}
          {drawn}
          {scene.deskLabel}
        </svg>
        {/* Bubbles: 1em is one canvas px here, so they scale with the floor. */}
        <div className="pointer-events-none absolute inset-0 hidden @min-[640px]:block" style={{ fontSize: `calc(100cqw / ${v.w.toFixed(1)})` }}>
          {agents.map((a) => {
            const at = placement.get(a.id);
            const p = live.get(a.id);
            const r = rest.get(a.id);
            if (!at || !p || !r) return null;
            const [ax, ay] = anchorOf(p, a);
            const [rx, ry] = anchorOf(r, a);
            const dx = ax - rx;
            const dy = ay - ry;
            const w = words(a);
            const isBlocked = a.state === "blocked";
            const fig = figureRect(p);
            const body = (
              <span
                className={cn(
                  "relative block rounded-[0.72em] border px-[0.78em] py-[0.5em] text-left leading-[1.3] whitespace-nowrap shadow-[0_1px_2px_rgb(0_0_0/0.06),0_2px_8px_rgb(0_0_0/0.05)]",
                  isBlocked ? "border-amber-300/70 bg-amber-50 text-foreground dark:border-amber-500/30 dark:bg-[color-mix(in_oklab,var(--card)_86%,#f59e0b)]" : "border-border bg-card text-card-foreground",
                )}
                style={{ fontSize: "13.5em" }}
              >
                <span className="flex items-center gap-[0.42em] text-[0.89em]">
                  {firstLine(a, w.tool)}
                  {isBlocked && <span className="ml-auto pl-[0.9em] font-semibold text-amber-800 underline decoration-amber-700/50 underline-offset-2 dark:text-amber-300">{labels.review}</span>}
                </span>
                {w.text && (
                  <span className="mt-[0.18em] block">
                    <SwapText value={w.text}>{w.text}</SwapText>
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className={cn("absolute size-[0.62em] rotate-45 border", isBlocked ? "border-amber-300/70 bg-amber-50 dark:border-amber-500/30 dark:bg-[color-mix(in_oklab,var(--card)_86%,#f59e0b)]" : "border-border bg-card", at.below ? "-top-[0.33em] border-r-0 border-b-0" : "-bottom-[0.33em] border-t-0 border-l-0")}
                  style={{ left: `calc(${(at.tail / 13.5).toFixed(3)}em - 0.31em)` }}
                />
              </span>
            );
            const pos = at.below ? { left: pctX(at.x + dx), top: pctY(at.y + dy) } : { left: pctX(at.x + dx), bottom: `${(100 - ((at.y + dy - v.y) / v.h) * 100).toFixed(3)}%` };
            if (!isBlocked)
              return (
                <div key={a.id} className="absolute" style={pos}>
                  {body}
                </div>
              );
            // The blocked agent: one button over its bubble and its figure.
            const bubbleLeft = at.x + dx;
            return (
              <button
                key={a.id}
                type="button"
                aria-label={`${labels.review}: ${a.name}, ${w.text ?? a.approval?.title ?? ""}`}
                aria-haspopup={variant === "floor" ? "dialog" : undefined}
                aria-expanded={expanded(a)}
                aria-controls={expanded(a) ? dialogId : undefined}
                onClick={(e) => review(a, e.currentTarget)}
                className="pointer-events-auto absolute cursor-pointer rounded-[10em] text-left outline-none focus-visible:[&>span:first-child]:outline-2 focus-visible:[&>span:first-child]:outline-offset-2 focus-visible:[&>span:first-child]:outline-ring"
                style={pos}
              >
                {body}
                <span
                  aria-hidden="true"
                  className="absolute"
                  style={{
                    left: `${(fig.left - bubbleLeft).toFixed(1)}em`,
                    width: `${(fig.right - fig.left).toFixed(1)}em`,
                    height: `${(fig.bottom - fig.top).toFixed(1)}em`,
                    ...(at.below ? { top: `${(fig.top - (at.y + dy)).toFixed(1)}em` } : { bottom: `${(at.y + dy - fig.bottom).toFixed(1)}em` }),
                  }}
                />
              </button>
            );
          })}
        </div>
        {dialogAgent && (
          <div
            ref={dialogRef}
            id={dialogId}
            role="dialog"
            aria-label={`${dialogAgent.name}: ${dialogAgent.approval?.title ?? dialogAgent.say ?? ""}`}
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                close();
              }
            }}
            className="absolute inset-x-0 bottom-3 z-10 mx-auto w-[min(440px,calc(100%-24px))] animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both] rounded-[20px] border bg-background/95 p-1.5 shadow-lg outline-none backdrop-blur-sm"
          >
            <button type="button" onClick={close} aria-label={labels.close} className="absolute top-3 right-3 z-10 grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
            <div className="[&_article_time]:mr-8">{approvalPanel(dialogAgent)}</div>
          </div>
        )}
      </div>
      {/* Under 640px: the bubbles as a list. */}
      {listOrder.length > 0 && (
        <ul className="mx-auto mt-4 w-full max-w-[400px] divide-y overflow-hidden rounded-[22px] border bg-card text-card-foreground @min-[640px]:hidden">
          {listOrder.map((a) => {
            const w = words(a);
            return (
              <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[14px]">{firstLine(a, w.tool)}</p>
                  {w.text && <p className="mt-0.5 pl-[17px] text-[14px] leading-5">{w.text}</p>}
                </div>
                {a.state === "blocked" && (
                  <button type="button" aria-haspopup={variant === "floor" ? "dialog" : undefined} aria-expanded={expanded(a)} onClick={(e) => review(a, e.currentTarget)} className="flex-none rounded-full border bg-background px-3 py-1.5 text-[13px] font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    {labels.review}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {heroOpen && (
        <div id={dialogId} className="mt-6 rounded-[26px] border bg-card/40 p-2">
          {approvalPanel(heroOpen)}
        </div>
      )}
    </div>
  );
}

export default AgentOffice;

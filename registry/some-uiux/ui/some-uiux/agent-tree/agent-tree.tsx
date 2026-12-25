"use client";
/** @registry name="agent-tree" type="ui" title="Agent tree" description="Who started whom, as a tree you can approve and retry in: each agent's state, live clock, tasks and the cost of everything under it, as an org chart or a list." */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, localRect } from "@/lib/some-uiux/utils";
import { useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import { STATE_LABEL, formatUsd } from "@/lib/some-uiux/status";
import { TickNumber } from "@/lib/some-uiux/motion";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { BotGlyph, SparkGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import type { ActorState } from "@/lib/some-uiux/types";
import { Button } from "@/components/ui/some-uiux/button";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import {
  allFinished,
  clockOf,
  contextShare,
  descendants,
  flatten,
  formatTokens,
  handoffRoute,
  stateOf,
  subtreeCost,
  treeFromRun,
  type AgentTreeHandoff,
  type AgentTreeNode,
  type AgentTreeTask,
} from "./tree-utils";

export type { AgentTreeHandoff, AgentTreeNode, AgentTreeTask } from "./tree-utils";

export type AgentTreeAction = "approve" | "deny" | "retry";
/** What a person can do to an agent, by its state: running pause / stop / message, paused resume / stop / message, waiting approve / decline, failed retry / message, queued stop. */
export type AgentSteerAction = "pause" | "resume" | "stop" | "message" | "approve" | "decline" | "retry";

export interface AgentTreeProps {
  /** Follow a live run: the root agent on top, every other agent under the agent that sent it its first span. */
  run?: AgentRun;
  /** Or pass the tree. Ignored when `run` is set. */
  nodes?: AgentTreeNode[];
  layout?: "org" | "list";
  /** List layout only. Compact: one line per agent. Roomy: role and model on a second line. */
  density?: "compact" | "roomy";
  /** Heading with the counts, a failed menu and the total spend. `false` hides it. */
  title?: ReactNode | false;
  onResolve?: (node: AgentTreeNode, action: AgentTreeAction) => void;
  onSelect?: (node: AgentTreeNode) => void;
  selectedId?: string;
  defaultCollapsed?: string[];
  /** Also fold every branch whose agents have all finished. */
  foldFinished?: boolean;
  formatSpend?: (usd: number) => string;
  /** Older name of `formatSpend`. */
  formatCost?: (usd: number) => string;
  /** Fixes the clock (tests, screenshots). */
  now?: number;
  /** Work passed between agents. A new id plays once (a dot travels the connectors, the receiver answers) and is announced. */
  handoffs?: AgentTreeHandoff[];
  /** Steering by state; turns on the steering buttons on cards and in the details. Approve, decline and retry also call onResolve. */
  onSteer?: (node: AgentTreeNode, action: AgentSteerAction, message?: string) => void;
  /** Your own mark for an agent in place of its model's logo. Return null to keep the default. */
  icon?: (node: AgentTreeNode) => ReactNode | null;
  /** A click or Enter opens the agent's details in a side panel. Default true. */
  details?: boolean;
  className?: string;
}

const BADGE: Record<ActorState, string> = {
  idle: "border-border bg-muted/50 text-muted-foreground",
  busy: "border-sky-500/25 bg-sky-500/12 text-sky-700 dark:text-sky-300",
  blocked: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  failed: "border-red-500/25 bg-red-500/8 text-red-700 dark:text-red-300",
  finished: "border-emerald-500/25 bg-emerald-500/8 text-emerald-800 dark:text-emerald-300",
};
const STATE_INK: Record<ActorState, string> = {
  idle: "text-muted-foreground",
  busy: "text-sky-700 dark:text-sky-300",
  blocked: "text-amber-700 dark:text-amber-400",
  failed: "text-red-700 dark:text-red-400",
  finished: "text-emerald-700 dark:text-emerald-400",
};
const DOT: Record<ActorState, string> = { idle: "bg-muted-foreground/60", busy: "bg-sky-500", blocked: "bg-amber-500", failed: "bg-red-500", finished: "bg-emerald-500" };
const ACCENT_EDGE = "color-mix(in oklab, var(--su-accent, #6366f1) 80%, var(--card))";

const svgProps = { viewBox: "0 0 16 16", "aria-hidden": true, className: "size-3", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
function StateIcon({ state }: { state: ActorState }) {
  if (state === "finished")
    return (
      <svg {...svgProps}>
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    );
  if (state === "blocked")
    return (
      <svg {...svgProps}>
        <circle cx="8" cy="8" r="5.5" />
        <path d="M8 5v3.2l2 1.3" />
      </svg>
    );
  if (state === "failed")
    return (
      <svg {...svgProps}>
        <path d="M8 2.5l6 10.5H2z" />
        <path d="M8 6.5v3M8 11.3v.1" />
      </svg>
    );
  if (state === "idle") return <span aria-hidden="true" className="size-1.5 rounded-full bg-muted-foreground/70" />;
  return null;
}

const Chevron = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
    <path d="M4.5 6.5L8 10l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function logoOf(n: AgentTreeNode, root: boolean, icon?: AgentTreeProps["icon"]): ReactNode {
  return icon?.(n) ?? modelIcon(n.model) ?? (root ? <SparkGlyph /> : <BotGlyph />);
}

const PAUSED_BADGE = "border-border bg-muted text-foreground/80";
const stateLabel = (n: AgentTreeNode) => (n.paused ? "Paused" : STATE_LABEL[stateOf(n)]);

/** Amber from 80%, red from 95%. */
const meterTone = (share: number) => (share >= 0.95 ? "bg-red-500" : share >= 0.8 ? "bg-amber-500" : "bg-foreground/55");

/** The context window: a bar easing to the share, and "47% · 94k / 200k". */
function ContextBar({ node, compact }: { node: AgentTreeNode; compact?: boolean }) {
  const share = contextShare(node);
  if (share === null) return null;
  const pct = Math.round(share * 100);
  const text = `${pct}% · ${formatTokens(node.context ?? 0)} / ${formatTokens(node.contextLimit ?? 0)}`;
  return (
    <div className={cn("flex min-w-0 items-center gap-2", compact ? "w-full" : "")} role="meter" aria-label="Context" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={`${pct}% of the context window, ${text.split(" · ")[1]} tokens`}>
      <span className="relative h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]">
        <span
          className={cn("absolute inset-y-0 left-0 w-full origin-left rounded-full transition-[scale,background-color] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", meterTone(share))}
          style={{ scale: `${share} 1` }}
        />
      </span>
      {!compact && <span className="flex-none text-[11px] tabular-nums text-muted-foreground">{text}</span>}
    </div>
  );
}

const steerSvg = { viewBox: "0 0 16 16", "aria-hidden": true, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const STEER_GLYPH = {
  pause: (
    <svg {...steerSvg}>
      <path d="M6 4.5v7M10 4.5v7" />
    </svg>
  ),
  resume: (
    <svg {...steerSvg}>
      <path d="M5.5 4.2v7.6L11.8 8z" />
    </svg>
  ),
  stop: (
    <svg {...steerSvg}>
      <rect x="4.5" y="4.5" width="7" height="7" rx="1.2" />
    </svg>
  ),
  message: (
    <svg {...steerSvg}>
      <path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5A1.5 1.5 0 0 1 11.5 11H7l-3 2.5V11h0a1 1 0 0 1-1-1z" />
    </svg>
  ),
};
const STEER_LABEL: Record<AgentSteerAction, string> = { pause: "Pause", resume: "Resume", stop: "Stop", message: "Message", approve: "Approve", decline: "Decline", retry: "Retry" };

/** The steering a state offers. */
function steersOf(n: AgentTreeNode): AgentSteerAction[] {
  const s = stateOf(n);
  if (s === "busy") return n.paused ? ["resume", "stop", "message"] : ["pause", "stop", "message"];
  if (s === "blocked") return ["approve", "decline"];
  if (s === "failed") return ["retry", "message"];
  if (s === "idle" && n.endedAt === undefined) return ["stop"];
  return [];
}

function ToolLogos({ tools }: { tools?: string[] }) {
  const logos = (tools ?? []).map((t) => ({ t, icon: toolIcon(t) })).filter((x) => x.icon);
  if (!logos.length) return null;
  return (
    <span className="mr-1.5 inline-flex translate-y-[2px] items-center gap-1 align-baseline" aria-label={`Tools: ${logos.map((l) => l.t).join(", ")}`} role="img">
      {logos.map((l) => (
        <span key={l.t} title={l.t} className="grid size-3.5 place-items-center text-foreground/75 [&_svg]:size-full">
          {l.icon}
        </span>
      ))}
    </span>
  );
}

/** The spend of a branch, easing to new values; the agent's own share is in the tooltip. */
function Spend({ node, fmt, className }: { node: AgentTreeNode; fmt: (n: number) => string; className?: string }) {
  const total = subtreeCost(node);
  const own = node.cost ?? 0;
  const hasKids = (node.children?.length ?? 0) > 0;
  return (
    <span className="inline-flex">
      <span className={cn("rounded px-0.5", hasKids && "cursor-default hover:bg-muted", className)} title={hasKids ? `Own ${fmt(own)}, with everything under it ${fmt(total)}` : undefined}>
        <TickNumber value={total} format={fmt} ms={400} />
      </span>
    </span>
  );
}

interface Ctx {
  fmt: (n: number) => string;
  now: number | null;
  rootId: string;
  selectedId?: string;
  tabId: string;
  isCollapsed: (n: AgentTreeNode) => boolean;
  toggle: (id: string) => void;
  select: (n: AgentTreeNode) => void;
  onResolve?: AgentTreeProps["onResolve"];
  /** Runs a steering action (and onResolve for approve, decline, retry). */
  steer?: (n: AgentTreeNode, action: AgentSteerAction, message?: string) => void;
  /** Steering icons (pause, stop, message) are offered: onSteer is set. */
  steering: boolean;
  icon?: AgentTreeProps["icon"];
  fresh: Set<string>;
  /** Receivers of a handoff that just landed: their border answers. */
  answering: Set<string>;
  /** Some agent reports its context: the list gets a meter column. */
  hasContext: boolean;
}

const stopEvent = (e: { stopPropagation(): void }) => e.stopPropagation();

/** Approve / Decline on a waiting agent, Retry on a failed one, as buttons; the rest of the steering as icon buttons. */
function Actions({ node, ctx, icons = true }: { node: AgentTreeNode; ctx: Ctx; icons?: boolean }) {
  if (!ctx.steer) return null;
  const all = steersOf(node).filter((a) => ctx.steering || a === "approve" || a === "decline" || a === "retry");
  const words = all.filter((a) => a === "approve" || a === "decline" || a === "retry");
  const glyphs = icons ? all.filter((a): a is keyof typeof STEER_GLYPH => a in STEER_GLYPH) : [];
  if (!words.length && !glyphs.length) return null;
  return (
    <div className="flex flex-none items-center gap-1" onClick={stopEvent} onKeyDown={stopEvent}>
      {words.map((a) => (
        <Button key={a} size="xs" variant={a === "approve" ? "primary" : "secondary"} onClick={() => ctx.steer?.(node, a)}>
          {STEER_LABEL[a]}
        </Button>
      ))}
      {glyphs.map((a) => (
        <button
          key={a}
          type="button"
          aria-label={`${STEER_LABEL[a]} ${node.name}`}
          title={STEER_LABEL[a]}
          onClick={() => ctx.steer?.(node, a)}
          className={cn("grid size-6 place-items-center rounded-md text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground [&>svg]:size-3.5", focusRing)}
        >
          {STEER_GLYPH[a]}
        </button>
      ))}
    </div>
  );
}

function Card({ node, ctx, folded }: { node: AgentTreeNode; ctx: Ctx; folded: boolean }) {
  const s = stateOf(node);
  const kids = node.children?.length ?? 0;
  const clock = ctx.now === null ? null : clockOf(node, ctx.now);
  const selected = ctx.selectedId === node.id;
  const detail = node.activity;
  const share = contextShare(node);
  const label = [
    `${node.name}${node.model ? `, ${node.model}` : ""}.`,
    `${stateLabel(node)}${detail ? `: ${detail}` : ""}.`,
    node.task ? `${node.task},` : "",
    clock ? `${clock},` : "",
    ctx.fmt(subtreeCost(node)),
    share !== null ? `, context ${Math.round(share * 100)}%` : "",
    folded ? `. ${descendants(node)} folded` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="relative isolate" data-fresh={ctx.fresh.has(node.id) ? "" : undefined}>
      {folded && (
        <>
          <span aria-hidden="true" className="absolute inset-x-1 -bottom-1 -z-10 h-3 rounded-b-xl border border-t-0 bg-card" />
          <span aria-hidden="true" className="absolute inset-x-2 -bottom-2 -z-20 h-3 rounded-b-xl border border-t-0 bg-card" />
        </>
      )}
      <div
        data-card={node.id}
        data-row={node.id}
        role="treeitem"
        aria-level={1}
        aria-expanded={kids ? !folded : undefined}
        aria-selected={selected}
        aria-label={label}
        tabIndex={ctx.tabId === node.id ? 0 : -1}
        onClick={() => ctx.select(node)}
        data-answer={ctx.answering.has(node.id) ? "" : undefined}
        className={cn(
          "relative flex w-[264px] flex-col gap-2 rounded-xl border bg-card p-2.5 text-left outline-none transition-[border-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out) shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:border-foreground/25 focus-visible:ring-2 focus-visible:ring-ring/70",
          s === "busy" && !node.paused && "border-sky-500/35",
          selected && "border-foreground/40 ring-2 ring-ring/50",
        )}
      >
        {/* Fixed slots: header, two lines of tools and task, one status line, the context bar, the footer. Changing text never moves a card. */}
        <div className="flex items-start gap-2">
          <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-lg border border-border bg-card p-[5px]">
            <span className="grid size-full place-items-center text-foreground [&>svg]:size-full">{logoOf(node, node.id === ctx.rootId, ctx.icon)}</span>
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-[13px] font-medium">{node.name}</div>
            <div className="truncate text-[11.5px] text-muted-foreground">{node.model ?? node.role}</div>
          </div>
          <span className={cn("inline-flex h-5 flex-none items-center gap-1 rounded-md border px-1.5 text-[11px] font-medium leading-none transition-colors duration-(--su-dur) ease-(--su-ease-out)", node.paused ? PAUSED_BADGE : BADGE[s])}>
            {node.paused ? <span className="grid size-3 place-items-center [&>svg]:size-3">{STEER_GLYPH.pause}</span> : <StateIcon state={s} />}
            {stateLabel(node)}
          </span>
        </div>
        <p className="line-clamp-2 h-[2.9em] text-[12.5px] leading-[1.45] text-foreground/85">
          <ToolLogos tools={node.tools} />
          {node.task}
        </p>
        <p
          className={cn(
            "h-[1.4em] truncate text-[12px] leading-[1.4]",
            s === "failed" ? "text-red-600 dark:text-red-400" : s === "blocked" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground",
          )}
        >
          {detail}
        </p>
        {share !== null && <ContextBar node={node} />}
        <div className="flex h-6 items-center justify-between gap-2 text-[12px] tabular-nums">
          <span className="min-w-0 truncate">
            <Spend node={node} fmt={ctx.fmt} className="font-medium" />
            {clock && <span className="text-muted-foreground">· {clock}</span>}
          </span>
          <span className="flex-1" />
          <Actions node={node} ctx={ctx} />
          {kids > 0 && (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              title={folded ? "Unfold" : "Fold"}
              onClick={(e) => {
                e.stopPropagation();
                ctx.toggle(node.id);
              }}
              className="flex h-5 flex-none items-center gap-1 rounded-md px-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <span>{folded ? `${descendants(node)} folded` : kids}</span>
              <Chevron className={cn("size-3.5 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", !folded && "rotate-180")} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function OrgBranch({ node, ctx, depth }: { node: AgentTreeNode; ctx: Ctx; depth: number }) {
  const folded = ctx.isCollapsed(node);
  const kids = folded ? [] : (node.children ?? []);
  if (depth === 0)
    return (
      <div className="flex flex-col items-center gap-10">
        <Card node={node} ctx={ctx} folded={folded} />
        {kids.length > 0 && (
          <div role="group" className="flex flex-wrap items-start justify-center gap-x-5 gap-y-10">
            {kids.map((c) => (
              <OrgBranch key={c.id} node={c} ctx={ctx} depth={1} />
            ))}
          </div>
        )}
      </div>
    );
  return (
    <div className="flex flex-col items-start">
      <Card node={node} ctx={ctx} folded={folded} />
      {kids.length > 0 && (
        <div role="group" className="flex flex-col items-start gap-2.5 pt-2.5" style={{ paddingLeft: 28 }}>
          {kids.map((c) => (
            <OrgBranch key={c.id} node={c} ctx={ctx} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

interface Lines {
  w: number;
  h: number;
  base: string;
  dots: [number, number][];
  edges: { id: string; d: string; active: boolean }[];
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  cx: number;
}

/** The connector lines of the org chart, measured from the cards as laid out. */
function measureLines(area: HTMLElement, root: AgentTreeNode, isCollapsed: (n: AgentTreeNode) => boolean): Lines {
  const rect = (id: string): Box | null => {
    const el = area.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`);
    if (!el) return null;
    const r = localRect(el, area);
    return { ...r, cx: r.left + r.width / 2 };
  };
  const base: string[] = [];
  const dots: [number, number][] = [];
  const edges: Lines["edges"] = [];
  const visit = (node: AgentTreeNode, depth: number) => {
    const kids = isCollapsed(node) ? [] : (node.children ?? []);
    const pr = rect(node.id);
    if (!pr || !kids.length) return;
    const krs = kids.map((k) => ({ k, r: rect(k.id) })).filter((x): x is { k: AgentTreeNode; r: Box } => !!x.r);
    if (!krs.length) return;
    if (depth === 0) {
      dots.push([pr.cx, pr.bottom]);
      const rows: (typeof krs)[] = [];
      for (const x of [...krs].sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left)) {
        const row = rows[rows.length - 1];
        if (row && Math.abs(row[0]!.r.top - x.r.top) < 3) row.push(x);
        else rows.push([x]);
      }
      const railX = Math.min(...krs.map((x) => x.r.left)) - 15;
      let prevBottom = pr.bottom;
      const buses: number[] = [];
      rows.forEach((row, i) => {
        const busY = (prevBottom + row[0]!.r.top) / 2;
        buses.push(busY);
        if (i === 0) base.push(`M${pr.cx},${pr.bottom} V${busY}`);
        const last = row[row.length - 1]!;
        const startX = rows.length > 1 ? railX : row[0]!.r.cx;
        if (last.r.cx - 8 > startX) base.push(`M${startX},${busY} H${last.r.cx - 8}`);
        row.forEach((x, j) => {
          const isLast = j === row.length - 1;
          const straight = !isLast || (rows.length === 1 && row.length === 1 && Math.abs(x.r.cx - pr.cx) < 1);
          const d = straight ? `M${x.r.cx},${busY} V${x.r.top}` : `M${x.r.cx - 8},${busY} Q${x.r.cx},${busY} ${x.r.cx},${busY + 8} V${x.r.top}`;
          edges.push({ id: x.k.id, d, active: stateOf(x.k) === "busy" });
        });
        prevBottom = Math.max(...row.map((x) => x.r.bottom));
      });
      if (rows.length > 1) base.push(`M${railX},${buses[0]} V${buses[buses.length - 1]}`);
    } else {
      const railX = pr.left + 15;
      dots.push([railX, pr.bottom]);
      let lastCy = pr.bottom;
      for (const { k, r } of krs) {
        const cy = r.top + 19;
        lastCy = cy - 6;
        edges.push({ id: k.id, d: `M${railX},${cy - 6} Q${railX},${cy} ${railX + 6},${cy} H${r.left}`, active: stateOf(k) === "busy" });
      }
      base.push(`M${railX},${pr.bottom} V${lastCy}`);
    }
    for (const { k } of krs) visit(k, depth + 1);
  };
  visit(root, 0);
  const tree = area.querySelector<HTMLElement>('[role="tree"]');
  return { w: Math.max(area.scrollWidth, tree?.offsetWidth ?? 0), h: (tree?.offsetTop ?? 0) + (tree?.offsetHeight ?? 0), base: base.join(" "), dots, edges };
}

interface ListRow {
  node: AgentTreeNode;
  depth: number;
  /** For each ancestor level below the root: whether that ancestor has later siblings. */
  more: boolean[];
  last: boolean;
  open: boolean;
}

function listRows(root: AgentTreeNode, isCollapsed: (n: AgentTreeNode) => boolean): ListRow[] {
  const rows: ListRow[] = [];
  const walk = (n: AgentTreeNode, depth: number, more: boolean[], last: boolean) => {
    const open = !isCollapsed(n) && (n.children?.length ?? 0) > 0;
    rows.push({ node: n, depth, more, last, open });
    if (!open) return;
    const kids = n.children ?? [];
    kids.forEach((c, i) => walk(c, depth + 1, depth === 1 ? [] : [...more, !last], i === kids.length - 1));
  };
  walk(root, 1, [], true);
  return rows;
}

const INDENT = 26;

function ListItem({ row, ctx, density }: { row: ListRow; ctx: Ctx; density: "compact" | "roomy" }) {
  const { node, depth, more, last, open } = row;
  const s = stateOf(node);
  const h = density === "roomy" ? 52 : 40;
  const logo = density === "roomy" ? 30 : 26;
  const mid = h / 2;
  const kids = node.children?.length ?? 0;
  const clock = ctx.now === null ? null : clockOf(node, ctx.now);
  const pad = (depth - 1) * INDENT;
  const selected = ctx.selectedId === node.id;
  const detail = s === "blocked" || s === "failed" ? node.activity : undefined;
  const second = [detail, node.model ?? node.role].filter(Boolean).join(" · ");
  const ownX = 9 + (depth - 2) * INDENT;
  const stubX = pad + 9;
  const share = contextShare(node);
  const label = `${node.name}. ${stateLabel(node)}${clock ? `, ${clock}` : ""}, ${ctx.fmt(subtreeCost(node))}${share !== null ? `, context ${Math.round(share * 100)}%` : ""}`;
  return (
    <div
      data-row={node.id}
      data-answer={ctx.answering.has(node.id) ? "" : undefined}
      role="treeitem"
      aria-level={depth}
      aria-expanded={kids ? open : undefined}
      aria-selected={selected}
      aria-label={label}
      tabIndex={ctx.tabId === node.id ? 0 : -1}
      onClick={() => ctx.select(node)}
      style={{ height: h }}
      className={cn("group/row relative flex items-center rounded-lg pr-2 outline-none hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/70", selected && "bg-muted/60")}
    >
      {depth > 1 && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 overflow-visible text-foreground/20" width={pad + INDENT} height={h}>
          {more.map((m, i) => m && <line key={i} x1={9 + i * INDENT} x2={9 + i * INDENT} y1={0} y2={h} stroke="currentColor" strokeWidth={1} />)}
          {!last && <line x1={ownX} x2={ownX} y1={0} y2={h} stroke="currentColor" strokeWidth={1} />}
          <path d={`M${ownX},0 V${mid - 6} Q${ownX},${mid} ${ownX + 6},${mid} H${pad + (kids ? 1 : 13)}`} fill="none" stroke="currentColor" strokeWidth={1} />
          {open && <line x1={stubX} x2={stubX} y1={mid + 8} y2={h} stroke="currentColor" strokeWidth={1} />}
        </svg>
      )}
      {depth === 1 && open && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 overflow-visible text-foreground/20" width={INDENT} height={h}>
          <line x1={stubX} x2={stubX} y1={mid + 8} y2={h} stroke="currentColor" strokeWidth={1} />
        </svg>
      )}
      <div className="relative flex min-w-0 flex-1 items-center gap-2" style={{ paddingLeft: pad }}>
        <span className="grid w-[18px] flex-none place-items-center">
          {kids > 0 && (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={(e) => {
                e.stopPropagation();
                ctx.toggle(node.id);
              }}
              className="grid size-[18px] place-items-center rounded-[5px] text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-90")}>
                <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </span>
        <span aria-hidden="true" className="grid flex-none place-items-center rounded-[6px] border border-border bg-card p-[3px] shadow-[0_1px_1px_rgb(0_0_0/0.04)]" style={{ width: logo, height: logo }}>
          <span className="grid size-full place-items-center text-foreground [&>svg]:size-full">{logoOf(node, node.id === ctx.rootId, ctx.icon)}</span>
        </span>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="min-w-[3.5rem] truncate text-[13.5px] font-medium">{node.name}</span>
            {density === "compact" && (node.model ?? node.role) && <span className="truncate text-[12px] text-muted-foreground">{node.model ?? node.role}</span>}
          </div>
          {density === "roomy" && second && <span className={cn("truncate text-[12px]", detail ? (s === "failed" ? "text-red-600 dark:text-red-400" : "text-amber-700 dark:text-amber-400") : "text-muted-foreground")}>{second}</span>}
        </div>
        <Actions node={node} ctx={ctx} icons={false} />
        <span className={cn("flex min-w-0 max-w-[40%] flex-none items-center gap-1.5 text-[12px]", node.paused ? "text-muted-foreground" : STATE_INK[s])}>
          <span aria-hidden="true" className="relative inline-flex size-2 flex-none place-items-center justify-center">
            {s === "busy" && !node.paused && <span className="absolute inline-flex size-full animate-ping rounded-full bg-sky-500/50 motion-reduce:animate-none" />}
            <span className={cn("relative size-1.5 rounded-full", node.paused ? "bg-muted-foreground/60" : DOT[s])} />
          </span>
          <span className="truncate">{stateLabel(node)}</span>
        </span>
      </div>
      {ctx.hasContext && (
        <span aria-hidden="true" className="ml-3 hidden w-20 flex-none items-center gap-1.5 @md:flex">
          {share !== null && (
            <>
              <span className="relative h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]">
                <span className={cn("absolute inset-y-0 left-0 w-full origin-left rounded-full transition-[scale] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", meterTone(share))} style={{ scale: `${share} 1` }} />
              </span>
              <span className="w-7 text-right text-[11px] tabular-nums text-muted-foreground">{Math.round(share * 100)}%</span>
            </>
          )}
        </span>
      )}
      <span aria-hidden="true" className="ml-3 hidden w-11 flex-none text-right text-[12px] tabular-nums text-muted-foreground @sm:block">
        {clock}
      </span>
      <span aria-hidden="true" className="ml-3 hidden w-12 flex-none text-right text-[12px] tabular-nums text-muted-foreground @lg:block">
        {node.tasks?.length ? `${node.tasks.length} tasks` : ""}
      </span>
      <span className="ml-3 w-14 flex-none text-right text-[12px] tabular-nums">
        <Spend node={node} fmt={ctx.fmt} />
      </span>
    </div>
  );
}

const TreeIcon = () => (
  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5.5" y="1.5" width="5" height="4" rx="1" />
    <rect x="1.5" y="10.5" width="5" height="4" rx="1" />
    <rect x="9.5" y="10.5" width="5" height="4" rx="1" />
    <path d="M8 5.5V8M4 10.5V8h8v2.5" />
  </svg>
);

/** The connector route of a handoff, as a path through the card boxes: up rails and buses to the shared agent, then down. */
function routePath(area: HTMLElement, root: AgentTreeNode, route: string[]): string | null {
  const box = (id: string) => {
    const el = area.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`);
    if (!el) return null;
    const r = localRect(el, area);
    return { ...r, cx: r.left + r.width / 2, bottom: r.top + r.height };
  };
  const parentOf = (id: string) => flatten(root).find((n) => n.children?.some((c) => c.id === id))?.id;
  const pts: [number, number][] = [];
  /** The points from child `c` up to parent `p` (reverse them to go down). */
  const leg = (c: string, p: string): [number, number][] | null => {
    const cb = box(c);
    const pb = box(p);
    if (!cb || !pb) return null;
    if (p === root.id) {
      const busY = (pb.bottom + cb.top) / 2;
      return [
        [cb.cx, cb.top],
        [cb.cx, busY],
        [pb.cx, busY],
        [pb.cx, pb.bottom],
      ];
    }
    const railX = pb.left + 15;
    return [
      [cb.left, cb.top + 19],
      [railX, cb.top + 19],
      [railX, pb.bottom],
    ];
  };
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i]!;
    const b = route[i + 1]!;
    const up = parentOf(a) === b;
    const l = up ? leg(a, b) : leg(b, a);
    if (!l) return null;
    pts.push(...(up ? l : l.reverse()));
  }
  if (!pts.length) return null;
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

/** A dot that travels a handoff's route once, then reports it landed. */
function HandoffDot({ d, onDone }: { d: string; onDone: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const done = useRef(onDone);
  useLayoutEffect(() => {
    done.current = onDone;
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return done.current();
    const a = el.animate(
      [
        { offsetDistance: "0%", opacity: 0, scale: 0.6 },
        { opacity: 1, scale: 1, offset: 0.12 },
        { opacity: 1, scale: 1, offset: 0.88 },
        { offsetDistance: "100%", opacity: 0, scale: 0.6 },
      ],
      { duration: 560, easing: "cubic-bezier(.45,0,.25,1)", fill: "both" },
    );
    a.onfinish = () => done.current();
    return () => a.cancel();
  }, [d]);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-20 size-2 rounded-full bg-[color:var(--su-accent,#6366f1)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--su-accent,#6366f1)_25%,transparent)]"
      style={{ offsetPath: `path("${d}")`, offsetRotate: "0deg" }}
    />
  );
}

/** The agent's details: task, status, model, clock, tokens, spend, tools, context, the last handoff, steering and a message box. */
function DetailsPanel({ node, ctx, handoff, names, onClose }: { node: AgentTreeNode; ctx: Ctx; handoff?: AgentTreeHandoff; names: (id: string) => string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const msgRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  useEffect(() => {
    ref.current?.focus();
  }, [node.id]);
  const clock = ctx.now === null ? null : clockOf(node, ctx.now);
  const s = stateOf(node);
  const canMessage = ctx.steering && steersOf(node).includes("message");
  const row = (label: string, value: ReactNode) =>
    value === undefined || value === null || value === "" ? null : (
      <div className="grid grid-cols-[88px_1fr] gap-2 py-1.5 text-[12.5px]">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="min-w-0 text-foreground">{value}</dd>
      </div>
    );
  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
      className="absolute inset-y-2 right-2 z-30 flex w-[min(340px,calc(100%-16px))] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-[0_18px_40px_-16px_rgb(0_0_0/0.35),0_4px_12px_-6px_rgb(0_0_0/0.12)] outline-none animate-[su-at-panel_var(--su-dur)_var(--su-ease-out)_both] motion-reduce:animate-none"
    >
      <div className="flex items-start gap-2 border-b border-border px-3 py-2.5">
        <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-lg border border-border bg-card p-[5px]">
          <span className="grid size-full place-items-center text-foreground [&>svg]:size-full">{logoOf(node, node.id === ctx.rootId, ctx.icon)}</span>
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <h3 id={titleId} className="truncate text-[13.5px] font-semibold">
            {node.name}
          </h3>
          <div className="truncate text-[11.5px] text-muted-foreground">{[stateLabel(node), node.role].filter(Boolean).join(" · ")}</div>
        </div>
        <button type="button" aria-label="Close details" onClick={onClose} className={cn("grid size-7 flex-none place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
          <svg {...steerSvg} className="size-3.5">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2">
        {node.task && <p className="pb-1 text-[13px] leading-snug">{node.task}</p>}
        {node.activity && <p className={cn("pb-1 text-[12.5px]", s === "failed" ? "text-red-600 dark:text-red-400" : s === "blocked" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>{node.activity}</p>}
        <dl className="divide-y divide-border/60">
          {row("Model", node.model)}
          {row("Running", clock)}
          {row("Tokens", node.tokens !== undefined ? formatTokens(node.tokens) : undefined)}
          {row("Spend", (node.children?.length ?? 0) > 0 ? `${ctx.fmt(node.cost ?? 0)} own · ${ctx.fmt(subtreeCost(node))} with its branch` : ctx.fmt(node.cost ?? 0))}
          {row("Tools", node.tools?.length ? node.tools.join(", ") : undefined)}
          {row("Context", contextShare(node) !== null ? <ContextBar node={node} /> : undefined)}
          {row("Last handoff", handoff ? `${handoff.from === node.id ? `To ${names(handoff.to)}` : `From ${names(handoff.from)}`}${handoff.summary ? `: ${handoff.summary}` : ""}` : undefined)}
        </dl>
      </div>
      {(ctx.steer || canMessage) && (
        <div className="flex flex-col gap-2 border-t border-border px-3 py-2.5">
          <Actions node={node} ctx={ctx} />
          {canMessage && (
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const t = text.trim();
                if (!t) return;
                ctx.steer?.(node, "message", t);
                setText("");
              }}
            >
              <Textarea
                ref={msgRef}
                data-at-message=""
                aria-label={`Message ${node.name}`}
                placeholder={`Message ${node.name}`}
                autosize
                minRows={1}
                maxRows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                className="min-w-0 flex-1 text-[13px]"
              />
              <Button size="sm" type="submit" disabled={!text.trim()}>
                Send
              </Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export function AgentTree({
  run,
  nodes,
  layout = "org",
  density = "compact",
  title = "Agents",
  onResolve,
  onSelect,
  selectedId,
  defaultCollapsed = [],
  foldFinished = false,
  formatSpend,
  formatCost,
  now: nowProp,
  handoffs,
  onSteer,
  icon,
  details = true,
  className,
}: AgentTreeProps) {
  const fmt = formatSpend ?? formatCost ?? formatUsd;
  const headingId = useId();
  const snap = useAgentSnapshot(run);
  const root = useMemo(() => (snap ? treeFromRun(snap) : (nodes?.[0] ?? null)), [snap, nodes]);

  // A live clock: once a second while anything is running, unless `now` fixes it. It starts after mount (null until
  // then) so the server render matches.
  const [tick, setTick] = useState<number | null>(null);
  const all = useMemo(() => (root ? flatten(root) : []), [root]);
  const running = all.some((n) => ["busy", "blocked", "idle"].includes(stateOf(n)) && n.endedAt === undefined);
  useEffect(() => {
    if (nowProp !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setTick(Date.now());
    if (!running) return;
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [nowProp, running]);
  const now = nowProp ?? tick;

  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const isCollapsed = useCallback(
    (n: AgentTreeNode) => {
      if (!n.children?.length) return false;
      return overrides[n.id] ?? (defaultCollapsed.includes(n.id) || (foldFinished && n.id !== root?.id && allFinished(n)) || (foldFinished && n.id === root?.id && allFinished(n)));
    },
    [overrides, defaultCollapsed, foldFinished, root],
  );
  const toggle = useCallback(
    (id: string) => {
      const n = all.find((x) => x.id === id);
      if (n) setOverrides((o) => ({ ...o, [id]: !isCollapsed(n) }));
    },
    [all, isCollapsed],
  );

  const [innerSelected, setInnerSelected] = useState<string | undefined>();
  const selected = selectedId ?? innerSelected;
  const [focusId, setFocusId] = useState<string | null>(null);

  // Agents that appear after the first render grow in.
  const [seen, setSeen] = useState(all);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  if (all !== seen) {
    const before = new Set(seen.map((n) => n.id));
    setSeen(all);
    setFresh(new Set(all.map((n) => n.id).filter((id) => !before.has(id))));
  }

  const areaRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  // The box is only there with a tree to draw, which can come after mount.
  const drawn = !!root;
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setNarrow(el.clientWidth < 640);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawn]);
  const mode = layout === "list" || narrow ? "list" : "org";

  const visible = useMemo(() => {
    if (!root) return [] as AgentTreeNode[];
    if (mode === "list") return listRows(root, isCollapsed).map((r) => r.node);
    const out: AgentTreeNode[] = [];
    const walk = (n: AgentTreeNode) => {
      out.push(n);
      if (!isCollapsed(n)) n.children?.forEach(walk);
    };
    walk(root);
    return out;
  }, [root, mode, isCollapsed]);
  const tabId = visible.some((n) => n.id === focusId) ? (focusId as string) : (visible[0]?.id ?? "");

  const [openId, setOpenId] = useState<string | null>(null);
  const select = useCallback(
    (n: AgentTreeNode) => {
      setInnerSelected(n.id);
      setFocusId(n.id);
      if (details) setOpenId(n.id);
      onSelect?.(n);
    },
    [onSelect, details],
  );
  const [live, setLive] = useState("");
  const resolve = useCallback(
    (n: AgentTreeNode, action: AgentTreeAction) => {
      onResolve?.(n, action);
      if (run && action !== "retry") {
        for (const a of run.getSnapshot().approvals.filter((x) => x.actor === n.id && !x.decision)) run.emit({ type: "approval.resolve", id: a.id, decision: action === "approve" ? "approved" : "denied" });
      }
    },
    [onResolve, run],
  );
  const steer = useCallback(
    (n: AgentTreeNode, action: AgentSteerAction, message?: string) => {
      onSteer?.(n, action, message);
      if (action === "approve" || action === "decline" || action === "retry") {
        if (onResolve || run) resolve(n, action === "decline" ? "deny" : action);
      }
      if (action === "message" && message === undefined && details) {
        // Message without text opens the details with the message box.
        setOpenId(n.id);
        requestAnimationFrame(() => boxRef.current?.querySelector<HTMLElement>("[data-at-message]")?.focus());
        return;
      }
      setLive(`${STEER_LABEL[action]}${action === "message" ? " sent to" : ":"} ${n.name}.`);
    },
    [onSteer, onResolve, run, resolve, details],
  );

  /* ── Handoffs: a new id plays once; nothing plays on mount or for ids already seen. ── */
  const seenHandoffs = useRef<Set<string> | null>(null);
  const [flights, setFlights] = useState<{ id: string; d: string; to: string }[]>([]);
  const [answering, setAnswering] = useState<Set<string>>(() => new Set());
  const answer = useCallback((id: string) => {
    setAnswering((s) => new Set(s).add(id));
    setTimeout(
      () =>
        setAnswering((s) => {
          const next = new Set(s);
          next.delete(id);
          return next;
        }),
      700,
    );
  }, []);
  const nameOf = useCallback((id: string) => all.find((n) => n.id === id)?.name ?? id, [all]);

  const ctx: Ctx = {
    fmt,
    now,
    rootId: root?.id ?? "",
    selectedId: selected,
    tabId,
    isCollapsed,
    toggle,
    select,
    onResolve: onResolve || run ? resolve : undefined,
    steer: onSteer || onResolve || run ? steer : undefined,
    steering: !!onSteer,
    icon,
    fresh,
    answering,
    hasContext: all.some((n) => contextShare(n) !== null),
  };

  // Connector lines of the org chart.
  const [lines, setLines] = useState<Lines | null>(null);
  const sig = useRef("");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- measured after every render, as any of them can move a card; an unchanged measurement sets nothing
  useLayoutEffect(() => {
    if (mode !== "org" || !root || !areaRef.current) return;
    const next = measureLines(areaRef.current, root, isCollapsed);
    const key = JSON.stringify(next);
    if (key !== sig.current) {
      sig.current = key;
      setLines(next);
    }
  });
  useEffect(() => {
    const el = areaRef.current;
    if (mode !== "org" || !el || !root) return;
    const ro = new ResizeObserver(() => {
      const next = measureLines(el, root, isCollapsed);
      sig.current = JSON.stringify(next);
      setLines(next);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, root, isCollapsed]);

  useEffect(() => {
    const list = handoffs ?? [];
    if (!seenHandoffs.current) {
      seenHandoffs.current = new Set(list.map((h) => h.id));
      return;
    }
    const fresh = list.filter((h) => !seenHandoffs.current!.has(h.id));
    if (!fresh.length || !root) return;
    for (const h of fresh) seenHandoffs.current.add(h.id);
    setLive(fresh.map((h) => `${nameOf(h.from)} handed off to ${nameOf(h.to)}${h.summary ? `: ${h.summary}` : ""}.`).join(" "));
    const area = areaRef.current;
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next: { id: string; d: string; to: string }[] = [];
    for (const h of fresh) {
      const d = mode === "org" && area && !reduced ? routePath(area, root, handoffRoute(root, h.from, h.to)) : null;
      if (d) next.push({ id: h.id, d, to: h.to });
      else answer(h.to);
    }
    if (next.length) setFlights((f) => [...f, ...next]);
  }, [handoffs, root, mode, nameOf, answer]);

  const openNode = openId ? all.find((n) => n.id === openId) : undefined;
  const lastHandoff = openNode ? [...(handoffs ?? [])].reverse().find((h) => h.to === openNode.id || h.from === openNode.id) : undefined;
  const closeDetails = () => {
    const id = openId;
    setOpenId(null);
    if (id) requestAnimationFrame(() => boxRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }));
  };

  const focusRow = (id: string) => {
    setFocusId(id);
    const el = boxRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
    el?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-row]");
    if (!el || !root || e.target !== el) return;
    const id = el.dataset.row ?? "";
    const node = all.find((n) => n.id === id);
    if (!node) return;
    const i = visible.findIndex((n) => n.id === id);
    if (e.key === "Escape" && openId) {
      e.preventDefault();
      closeDetails();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      focusRow(visible[e.key === "Home" ? 0 : visible.length - 1]!.id);
    } else if (e.key === "Enter") {
      e.preventDefault();
      select(node);
    } else if (e.key === " ") {
      e.preventDefault();
      if (node.children?.length) toggle(id);
    } else if (mode === "list") {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const n = visible[i + (e.key === "ArrowDown" ? 1 : -1)];
        if (n) focusRow(n.id);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (node.children?.length && isCollapsed(node)) toggle(id);
        else if (node.children?.length) focusRow(node.children[0]!.id);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (node.children?.length && !isCollapsed(node)) toggle(id);
        else {
          const parent = all.find((p) => p.children?.some((c) => c.id === id));
          if (parent) focusRow(parent.id);
        }
      }
    } else if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      const cur = el.getBoundingClientRect();
      const cx = cur.left + cur.width / 2;
      const cy = cur.top + cur.height / 2;
      let best: { id: string; cost: number } | null = null;
      for (const n of visible) {
        if (n.id === id) continue;
        const r = boxRef.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(n.id)}"]`)?.getBoundingClientRect();
        if (!r) continue;
        const dx = r.left + r.width / 2 - cx;
        const dy = r.top + r.height / 2 - cy;
        const ok = e.key === "ArrowDown" ? dy > 4 : e.key === "ArrowUp" ? dy < -4 : e.key === "ArrowRight" ? dx > 4 : dx < -4;
        if (!ok) continue;
        const vertical = e.key === "ArrowDown" || e.key === "ArrowUp";
        const cost = vertical ? Math.abs(dy) + 2 * Math.abs(dx) : Math.abs(dx) + 2 * Math.abs(dy);
        if (!best || cost < best.cost) best = { id: n.id, cost };
      }
      if (best) focusRow(best.id);
    }
  };

  // The failed menu.
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (!(e.target as HTMLElement).closest("[data-failed-menu]")) setMenu(false);
    };
    const esc = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  if (!root) return null;
  const working = all.filter((n) => stateOf(n) === "busy").length;
  const needs = all.filter((n) => stateOf(n) === "blocked").length;
  const failed = all.filter((n) => stateOf(n) === "failed");
  const total = subtreeCost(root);
  const heading = title !== false;

  return (
    <div ref={boxRef} data-layout={mode} className={cn("@container relative flex min-w-0 flex-col rounded-2xl border border-border bg-card p-2 text-foreground", className)}>
      <MotionStyle />
      <style href="su-agent-tree" precedence="default">{`@keyframes su-at-in { from { opacity: 0; transform: scale(.94) translateY(-6px); } to { opacity: 1; transform: none; } } [data-fresh] { animation: su-at-in var(--su-dur, 180ms) var(--su-ease-out, cubic-bezier(.22,1,.36,1)) backwards; } @keyframes su-at-answer { 0% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--su-accent, #6366f1) 55%, transparent); border-color: var(--su-accent, #6366f1); } 100% { box-shadow: 0 0 0 6px transparent; } } [data-answer] { animation: su-at-answer 700ms var(--su-ease-out, cubic-bezier(.22,1,.36,1)); } @keyframes su-at-panel { from { opacity: 0; transform: translateX(12px); } to { opacity: 1; transform: none; } } @media (prefers-reduced-motion: reduce) { [data-fresh], [data-answer] { animation: none; } [data-answer] { background: color-mix(in oklab, var(--su-accent, #6366f1) 8%, transparent); } }`}</style>
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {live}
      </div>
      {openNode && <DetailsPanel node={openNode} ctx={ctx} handoff={lastHandoff} names={nameOf} onClose={closeDetails} />}
      {heading && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2 pb-1.5 pt-1">
          <div id={headingId} className="flex min-w-0 items-center gap-2 font-semibold">
            <span aria-hidden="true" className="grid size-4 place-items-center text-muted-foreground">
              <TreeIcon />
            </span>
            <span className="truncate">{title}</span>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">
            <span aria-live="polite" className="flex items-center gap-2.5 tabular-nums">
              <span className="text-muted-foreground">{all.length} agents</span>
              {working > 0 && <span className="text-sky-700 dark:text-sky-300">{working} working</span>}
              {needs > 0 && <span className="text-amber-700 dark:text-amber-400">{needs} needs you</span>}
            </span>
            {failed.length > 0 && (
              <span className="relative" data-failed-menu="">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                  onClick={() => setMenu((m) => !m)}
                  className={cn("inline-flex h-6 items-center gap-1 rounded-full bg-red-500/8 pl-2 pr-1.5 text-[12px] font-medium tabular-nums text-red-700 shadow-[0_0_0_1px_rgb(239_68_68/0.3)] hover:bg-red-500/12 dark:text-red-300", focusRing)}
                >
                  {failed.length} failed
                  <Chevron className={cn("size-3.5 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", menu && "rotate-180")} />
                </button>
                {menu && (
                  <div role="menu" className="absolute right-0 top-full z-20 mt-1 min-w-48 rounded-xl border border-border bg-card p-1 shadow-lg">
                    {failed.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenu(false);
                          if (isCollapsed(root) && n.id !== root.id) setOverrides((o) => ({ ...o, [root.id]: false }));
                          select(n);
                          requestAnimationFrame(() => focusRow(n.id));
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-muted"
                      >
                        <span aria-hidden="true" className="size-1.5 flex-none rounded-full bg-red-500" />
                        <span className="min-w-0 flex-1 truncate font-medium">{n.name}</span>
                        <span className="truncate text-[11.5px] text-muted-foreground">{n.activity}</span>
                      </button>
                    ))}
                  </div>
                )}
              </span>
            )}
            <span className="font-medium tabular-nums text-foreground">
              <TickNumber value={total} format={fmt} ms={400} />
            </span>
          </div>
        </div>
      )}
      {mode === "org" ? (
        <div ref={areaRef} className="relative overflow-x-auto px-4 pb-4 pt-2">
          {lines && (
            <svg data-lines="" aria-hidden="true" className="pointer-events-none absolute left-0 top-0 overflow-visible text-foreground/20" width={lines.w} height={lines.h} fill="none" stroke="currentColor" strokeWidth={1.25}>
              <path d={lines.base} />
              {lines.edges.map((e) => (
                <path key={e.id} data-edge={e.id} d={e.d} className="transition-[stroke] duration-(--su-dur-slow) ease-(--su-ease-inout)" style={e.active ? { stroke: ACCENT_EDGE } : undefined} />
              ))}
              {lines.dots.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={2.75} strokeWidth={1.25} style={{ fill: "var(--card)", stroke: "color-mix(in oklab, var(--foreground) 35%, var(--card))" }} />
              ))}
            </svg>
          )}
          <div role="tree" aria-labelledby={heading ? headingId : undefined} aria-label={heading ? undefined : "Agents"} className="relative flex flex-col items-center gap-10" onKeyDown={onKeyDown}>
            <OrgBranch node={root} ctx={ctx} depth={0} />
          </div>
          {flights.map((f) => (
            <HandoffDot
              key={f.id}
              d={f.d}
              onDone={() => {
                setFlights((all) => all.filter((x) => x.id !== f.id));
                answer(f.to);
              }}
            />
          ))}
        </div>
      ) : (
        <div ref={areaRef} role="tree" aria-labelledby={heading ? headingId : undefined} aria-label={heading ? undefined : "Agents"} className="flex flex-col px-1 pb-1" onKeyDown={onKeyDown}>
          {listRows(root, isCollapsed).map((r) => (
            <ListItem key={r.node.id} row={r} ctx={ctx} density={density} />
          ))}
        </div>
      )}
    </div>
  );
}

export default AgentTree;
export type { AgentTreeTask as AgentTreeTaskItem };

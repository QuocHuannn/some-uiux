/** Pure model of Branch Graph: lanes, rows per strategy, edges, text. No React. */

import { dateText } from "@/lib/some-uiux/utils";

export type CommitCi = "passed" | "failed" | "running";
export type Strategy = "open" | "merge" | "rebase" | "squash";

export interface CommitAuthor {
  name: string;
  /** "agent" for an AI agent (shown with its model's logo), "human" for a person. Default: agent when `model` is set. */
  kind?: "agent" | "human";
  /** Model name of an agent, e.g. "Atlas 5". */
  model?: string;
  avatar?: string;
}

export interface Commit {
  id: string;
  message: string;
  branch: string;
  /** Parent commit ids. Default: the next older commit on the same branch. The second parent makes it a merge commit. */
  parents?: string[];
  author: CommitAuthor;
  /** Epoch ms. */
  at: number;
  sha?: string;
  files?: number;
  additions?: number;
  deletions?: number;
  ci?: CommitCi;
  /** A save point an agent made before a risky step; shows Restore. */
  checkpoint?: boolean;
  agentId?: string;
  spanId?: string;
}

/** A row as drawn: a real commit or one a strategy creates. */
export interface Row {
  key: string;
  commit: Commit;
  lane: number;
  /** Row keys of the parents, first parent first. */
  parents: string[];
  merge?: boolean;
  /** Created by the strategy (merge, rebase, squash). */
  isNew?: boolean;
  note?: string;
}

export const ROW_H = 40;
export const LANE_X0 = 16;
export const LANE_DX = 22;
/** Base lane, head lane, then the others. */
export const PALETTE = ["#6366f1", "#14b8a6", "#ec4899", "#f59e0b", "#0ea5e9", "#8b5cf6", "#f43f5e"];

export const isAgent = (a: CommitAuthor) => a.kind === "agent" || (a.kind === undefined && !!a.model);
export const authorLabel = (a: CommitAuthor) => (isAgent(a) ? `agent ${a.name}${a.model ? ` (${a.model})` : ""}` : a.name);

export function hash7(seed: string): string {
  let h = 2166136261;
  let out = "";
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i) + r;
      h = Math.imul(h, 16777619) >>> 0;
    }
    out += h.toString(16).padStart(8, "0");
  }
  return out.slice(0, 7);
}

export const shaOf = (c: Commit) => c.sha ?? hash7(c.id);

/** "3 h ago". Without a clock yet (`now` is Infinity) the day in UTC, "Dec 8". */
export function timeAgo(at: number, now: number): string {
  if (now === Infinity) return dateText(new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), at);
  const s = Math.max(0, (now - at) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d < 2 ? "yesterday" : `${d} days ago`;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export interface Graph {
  base: string;
  head?: string;
  /** Branch → lane index, in drawing order. */
  lanes: Map<string, number>;
  colors: Map<string, string>;
  laneCount: number;
  sorted: Commit[];
  /** Commits only on the head branch (not reachable from base), newest first. */
  ahead: Commit[];
  behind: Commit[];
}

export function parentsOf(sorted: Commit[], c: Commit): string[] {
  if (c.parents) return c.parents;
  const i = sorted.indexOf(c);
  const p = sorted.slice(i + 1).find((x) => x.branch === c.branch);
  return p ? [p.id] : [];
}

function reach(byId: Map<string, Commit>, sorted: Commit[], tip: Commit | undefined): Set<string> {
  const seen = new Set<string>();
  const walk = (c: Commit | undefined) => {
    if (!c || seen.has(c.id)) return;
    seen.add(c.id);
    for (const p of parentsOf(sorted, c)) walk(byId.get(p));
  };
  walk(tip);
  return seen;
}

export function buildGraph(commits: Commit[], baseProp?: string, headProp?: string): Graph {
  const sorted = [...commits].sort((a, b) => b.at - a.at);
  const base = baseProp ?? "main";
  const branches: string[] = [];
  for (const c of sorted) if (!branches.includes(c.branch)) branches.push(c.branch);
  const head = headProp ?? branches.find((b) => b !== base);
  const colors = new Map<string, string>();
  colors.set(base, PALETTE[0]!);
  if (head) colors.set(head, PALETTE[1]!);
  let next = 2;
  for (const b of branches) if (!colors.has(b)) colors.set(b, PALETTE[next++ % PALETTE.length]!);
  const lanes = new Map<string, number>();
  lanes.set(base, 0);
  let lane = 1;
  for (const b of branches) if (b !== base && b !== head) lanes.set(b, lane++);
  if (head && head !== base && branches.includes(head)) lanes.set(head, lane++);
  const byId = new Map(sorted.map((c) => [c.id, c]));
  const baseTip = sorted.find((c) => c.branch === base);
  const headTip = head ? sorted.find((c) => c.branch === head) : undefined;
  const fromBase = reach(byId, sorted, baseTip);
  const fromHead = reach(byId, sorted, headTip);
  const ahead = headTip ? sorted.filter((c) => fromHead.has(c.id) && !fromBase.has(c.id)) : [];
  const behind = headTip ? sorted.filter((c) => c.branch === base && !fromHead.has(c.id)) : [];
  return { base, head, lanes, colors, laneCount: Math.max(1, lanes.size), sorted, ahead, behind };
}

export const laneX = (lane: number) => LANE_X0 + LANE_DX * lane;
export const graphWidth = (g: Graph) => laneX(g.laneCount - 1) + 16;

/** Rows for a strategy, newest first. */
export function buildRows(g: Graph, strategy: Strategy, opts: { now: number; mergedBy: CommitAuthor; title?: string }): Row[] {
  const { sorted, base, head, lanes, ahead } = g;
  const laneOf = (b: string) => lanes.get(b) ?? 0;
  const key = (c: Commit) => c.id;
  const toRow = (c: Commit, parents: string[]): Row => ({ key: key(c), commit: c, lane: laneOf(c.branch), parents, merge: parents.length > 1 });
  const aheadIds = new Set(ahead.map((c) => c.id));
  const baseTip = sorted.find((c) => c.branch === base);
  const headTip = head ? sorted.find((c) => c.branch === head) : undefined;
  if (strategy === "open" || !headTip || !baseTip || ahead.length === 0) {
    return sorted.map((c) => toRow(c, parentsOf(sorted, c)));
  }
  const at = Math.min(opts.now, headTip.at + 60_000);
  const kept = sorted.filter((c) => !aheadIds.has(c.id));
  const keep = (list: Commit[]) => list.map((c) => toRow(c, parentsOf(sorted, c).filter((p) => !aheadIds.has(p) || strategy === "merge")));
  if (strategy === "merge") {
    const m: Commit = {
      id: `__merge:${head}`,
      message: `Merge ${head} into ${base}`,
      branch: base,
      parents: [baseTip.id, headTip.id],
      author: opts.mergedBy,
      at,
    };
    const mr: Row = { key: m.id, commit: m, lane: 0, parents: [baseTip.id, headTip.id], merge: true, isNew: true, note: `Joins ${head} into ${base}.` };
    return [mr, ...sorted.map((c) => toRow(c, parentsOf(sorted, c)))];
  }
  if (strategy === "rebase") {
    // Oldest first, each replayed on top of the previous one.
    const old = [...ahead].reverse();
    const made: Row[] = [];
    let prev = baseTip.id;
    for (const c of old) {
      const nc: Commit = { ...c, id: `__rebase:${c.id}`, branch: base, parents: [prev], at, sha: hash7(`rebase:${shaOf(c)}`), checkpoint: c.checkpoint };
      made.push({ key: nc.id, commit: nc, lane: 0, parents: [prev], isNew: true, note: `Replayed from ${shaOf(c)}: same change, new commit.` });
      prev = nc.id;
    }
    return [...made.reverse(), ...keep(kept)];
  }
  // squash
  const authors = new Set(ahead.map((c) => c.author.name));
  const sum = (f: (c: Commit) => number | undefined) => ahead.reduce((n, c) => n + (f(c) ?? 0), 0);
  const sq: Commit = {
    id: `__squash:${head}`,
    message: opts.title ?? `Squash ${head}`,
    branch: base,
    parents: [baseTip.id],
    author: authors.size === 1 ? headTip.author : opts.mergedBy,
    at,
    files: sum((c) => c.files),
    additions: sum((c) => c.additions),
    deletions: sum((c) => c.deletions),
    ci: headTip.ci,
  };
  return [{ key: sq.id, commit: sq, lane: 0, parents: [baseTip.id], isNew: true, note: `Squashed from ${ahead.length} commits on ${head}.` }, ...keep(kept)];
}

export interface Edge {
  d: string;
  color: string;
  tail?: boolean;
}

/** Lines between rows. A merge's second parent curves at the child; a fork curves at the parent. */
export function buildEdges(rows: Row[], g: Graph): Edge[] {
  const idx = new Map(rows.map((r, i) => [r.key, i]));
  const y = (i: number) => ROW_H / 2 + ROW_H * i;
  const edges: Edge[] = [];
  const colorOf = (b: string) => g.colors.get(b) ?? PALETTE[0]!;
  rows.forEach((r, i) => {
    r.parents.forEach((pk, n) => {
      const j = idx.get(pk);
      if (j === undefined) return;
      const p = rows[j]!;
      const cx = laneX(r.lane);
      const px = laneX(p.lane);
      const cy = y(i);
      const py = y(j);
      if (cx === px) {
        edges.push({ d: `M${cx} ${cy}V${py}`, color: colorOf(p.commit.branch) });
      } else if (n > 0) {
        const dx = Math.sign(px - cx);
        edges.push({ d: `M${cx} ${cy}H${px - dx * 8}Q${px} ${cy} ${px} ${cy + 8}V${py}`, color: colorOf(p.commit.branch) });
      } else {
        const dx = Math.sign(px - cx);
        edges.push({ d: `M${cx} ${cy}V${py - 8}Q${cx} ${py} ${cx + dx * 8} ${py}H${px}`, color: colorOf(r.commit.branch) });
      }
    });
  });
  const last = rows[rows.length - 1];
  if (last && last.parents.every((p) => !idx.has(p))) {
    const x = laneX(last.lane);
    edges.push({ d: `M${x} ${y(rows.length - 1)}V${ROW_H * rows.length}`, color: colorOf(last.commit.branch), tail: true });
  }
  return edges;
}

export function summarize(g: Graph, commits: Commit[]): string {
  const { base, head, ahead, behind, sorted } = g;
  const branches = [base, ...(head && sorted.some((c) => c.branch === head) ? [head] : [])];
  for (const c of sorted) if (!branches.includes(c.branch)) branches.push(c.branch);
  const parts = [`${plural(commits.length, "commit")} on ${branches.join(" and ")}.`];
  if (head && ahead.length) parts.push(`${head} is ${ahead.length} ahead of ${base}${behind.length ? ` and ${behind.length} behind` : ""}.`);
  const agents = commits.filter((c) => isAgent(c.author)).length;
  if (agents) parts.push(`${agents} by agents.`);
  const cps = commits.filter((c) => c.checkpoint).length;
  if (cps) parts.push(`${plural(cps, "checkpoint")}.`);
  return parts.join(" ");
}

export function caption(g: Graph, strategy: Strategy): string {
  const { base, head, ahead, behind, sorted } = g;
  if (!head || ahead.length === 0) return `${plural(sorted.length, "commit")} on ${base}.`;
  if (strategy === "merge") return `Merge: ${base} gets one merge commit, and the ${plural(ahead.length, "commit")} on ${head} keep their own history.`;
  if (strategy === "rebase") return `Rebase: the ${plural(ahead.length, "commit")} on ${head} are replayed on top of ${base} as new commits, so the history is one straight line.`;
  if (strategy === "squash") return `Squash: the ${plural(ahead.length, "commit")} on ${head} become one commit on ${base}.`;
  return `${head} is ${plural(ahead.length, "commit")} ahead of ${base}${behind.length ? ` and ${behind.length} behind` : ""}.`;
}

export function rowLabel(r: Row, now: number): string {
  const c = r.commit;
  const bits = [`${c.message}, by ${authorLabel(c.author)}`, timeAgo(c.at, now), `on ${c.branch}`, shaOf(c)];
  if (c.files !== undefined) bits.push(plural(c.files, "file"));
  if (c.additions !== undefined) bits.push(`${c.additions} added`);
  if (c.deletions !== undefined) bits.push(`${c.deletions} removed`);
  if (c.checkpoint) bits.push("checkpoint");
  if (r.merge) bits.push("merge commit");
  if (c.ci) bits.push(`checks ${c.ci}`);
  return bits.join(", ") + (r.note ? `. ${r.note}` : "");
}

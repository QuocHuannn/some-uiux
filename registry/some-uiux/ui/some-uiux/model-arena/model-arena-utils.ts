/** Pure helpers for the Model Arena: the simulated clock, formatting, shuffling and the leaderboard. */

export type ArenaStatus = "thinking" | "streaming" | "done";

export interface ArenaEntry {
  id: string;
  model: string;
  text: string;
  /** Time to first token in ms (simulate). Default 400. */
  ttftMs?: number;
  /** Tokens per second (simulate). Default 60. */
  tokensPerSec?: number;
  /** Price in USD per 1M output tokens: the cost, and the footer once the name is shown. */
  usdPerMTok?: number;
  /** With simulate=false: what you stream. */
  status?: ArenaStatus;
  latencyMs?: number;
  tokens?: number;
  costUsd?: number;
}

export type ArenaVote = { kind: "best"; id: string } | { kind: "tie" } | { kind: "bad" };

export interface ArenaRound {
  /** The models that answered, by display name. */
  models: string[];
  vote: ArenaVote | null;
}

export interface Standing {
  model: string;
  wins: number;
  ties: number;
  losses: number;
  /** (wins + ties / 2) / games, 0 to 1. */
  score: number;
}

/** LLM-like tokens: a word keeps its leading space, long words break into 3 to 4 character pieces. Joining gives the text back. */
export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\s*\S+|\s+/g)) {
    const chunk = m[0];
    const lead = chunk.match(/^\s*/)![0];
    const word = chunk.slice(lead.length);
    if (word.length <= 6) {
      out.push(chunk);
      continue;
    }
    let i = 0;
    let first = true;
    while (i < word.length) {
      const len = first ? 4 : i % 2 ? 3 : 4;
      out.push((first ? lead : "") + word.slice(i, i + len));
      i += len;
      first = false;
    }
  }
  return out;
}

export const wordCount = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

/** Where an entry is at `t` ms after the round started. */
export interface Progress {
  status: ArenaStatus;
  tokens: number;
  latencyMs: number;
  costUsd: number;
  text: string;
}

export function progressAt(e: ArenaEntry, t: number): Progress {
  const toks = tokenize(e.text);
  const ttft = e.ttftMs ?? 400;
  const tps = e.tokensPerSec ?? 60;
  const total = ttft + (toks.length / tps) * 1000;
  const n = t < ttft ? 0 : Math.min(toks.length, Math.floor(((t - ttft) / 1000) * tps));
  const done = t >= total;
  const tokens = done ? toks.length : n;
  return {
    status: done ? "done" : n === 0 ? "thinking" : "streaming",
    tokens,
    latencyMs: done ? total : t,
    costUsd: (tokens * (e.usdPerMTok ?? 0)) / 1e6,
    text: toks.slice(0, tokens).join(""),
  };
}

/** When the slowest answer ends. */
export function endsAt(entries: ArenaEntry[]): number {
  return Math.max(0, ...entries.map((e) => (e.ttftMs ?? 400) + (tokenize(e.text).length / (e.tokensPerSec ?? 60)) * 1000));
}

export const formatLatency = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
export const formatCost = (usd: number) => `$${usd.toFixed(4)}`;

/** A seeded shuffle (mulberry32): the same seed gives the same order, and the input is not changed. */
export function shuffle<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Sum the rounds: a best vote is a win for one and a loss for the others; a tie or a bad vote is a tie for everyone. */
export function leaderboard(rounds: ArenaRound[], idOf: (model: string) => string = (m) => m): Standing[] {
  const map: Record<string, Standing> = {};
  const get = (model: string) => (map[model] ??= { model, wins: 0, ties: 0, losses: 0, score: 0 });
  for (const r of rounds) {
    if (!r.vote) continue;
    for (const m of r.models) {
      const s = get(m);
      if (r.vote.kind === "best") {
        if (idOf(m) === r.vote.id) s.wins++;
        else s.losses++;
      } else s.ties++;
    }
  }
  const list = Object.values(map);
  for (const s of list) s.score = (s.wins + s.ties / 2) / Math.max(1, s.wins + s.ties + s.losses);
  return list.sort((a, b) => b.score - a.score || b.wins - a.wins);
}

export const letter = (i: number) => String.fromCharCode(65 + i);

/** @registry part-of="speculative-decoding" */
/** Pure plan for the speculative decoding illustration: seeded draft guesses, verdicts per round and the run's stats. */

export interface DecodeToken {
  /** Token text with its leading space (" deploy"). */
  text: string;
  /** How likely the draft model guesses this token, 0 to 1. Default 0.78. */
  ease?: number;
  /** What the draft proposes instead when it misses. */
  miss?: string;
}

export interface DecodeRound {
  /** Tokens the draft proposed this round. */
  draft: string[];
  /** How many of them the target accepted, counted from the start. */
  accepted: number;
  /** The target's own token: the correction after a miss, or a bonus after a full accept. */
  target: string;
}

export interface DecodeStats {
  passes: number;
  drafted: number;
  accepted: number;
  tokens: number;
  /** accepted / drafted. */
  acceptance: number;
  tokensPerPass: number;
  /** tokens / (passes + draftCost × drafted): one target pass per token is 1. */
  speedup: number;
}

export interface PlannedRound extends DecodeRound {
  /** Index in the answer of this round's first token. */
  start: number;
}

const FILLERS = [" the", " a", " it", " was", " and", " then", " now", " all", " so", " to"];

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Simulated rounds: the draft guesses up to `length` tokens, the target keeps the leading correct ones and writes the next. */
export function simulateRounds(tokens: DecodeToken[], length: number, seed = 280): PlannedRound[] {
  const rand = seeded(seed * 7919 + length);
  const rounds: PlannedRound[] = [];
  let p = 0;
  while (p < tokens.length) {
    // The final token is always left to the target.
    const k = Math.max(0, Math.min(length, tokens.length - 1 - p));
    const draft: string[] = [];
    let accepted = 0;
    let missed = false;
    for (let j = 0; j < k; j++) {
      const t = tokens[p + j]!;
      const ease = t.ease ?? 0.78;
      const hit = rand() < (missed ? ease * 0.5 : ease);
      if (hit) draft.push(t.text);
      else {
        let alt = t.miss ?? FILLERS[Math.floor(rand() * FILLERS.length)]!;
        if (alt === t.text) alt = alt === " the" ? " a" : " the";
        draft.push(alt);
      }
      if (!missed && hit) accepted += 1;
      if (!hit) missed = true;
    }
    rounds.push({ draft, accepted, target: tokens[p + accepted]!.text, start: p });
    p += accepted + 1;
  }
  return rounds;
}

/** Recorded rounds with their start positions, and the answer they spell. */
export function replayRounds(rounds: DecodeRound[]): { planned: PlannedRound[]; answer: string[] } {
  const answer: string[] = [];
  const planned = rounds.map((r) => {
    const start = answer.length;
    const accepted = Math.max(0, Math.min(r.accepted, r.draft.length));
    answer.push(...r.draft.slice(0, accepted), r.target);
    return { ...r, accepted, start };
  });
  return { planned, answer };
}

export function decodeStats(rounds: DecodeRound[], tokens: number, draftCost: number): DecodeStats {
  const passes = rounds.length;
  const drafted = rounds.reduce((a, r) => a + r.draft.length, 0);
  const accepted = rounds.reduce((a, r) => a + r.accepted, 0);
  const cost = passes + draftCost * drafted;
  return { passes, drafted, accepted, tokens, acceptance: drafted ? accepted / drafted : 0, tokensPerPass: passes ? tokens / passes : 0, speedup: cost ? tokens / cost : 0 };
}

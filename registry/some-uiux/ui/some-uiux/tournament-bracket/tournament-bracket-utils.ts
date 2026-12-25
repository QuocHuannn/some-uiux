/** @registry part-of="tournament-bracket" */
/** Pure parts of TournamentBracket: the draw, who plays whom once results are in, and where the matches go. No React. */

export interface BracketTeam {
  id: string;
  name: string;
  /** A club, a town or the players, under the name in the result form. */
  detail?: string;
  avatar?: string;
}

export type BracketFormat = "single" | "double";
export type BracketSide = "winners" | "losers" | "final" | "third";
export type Slot = "a" | "b";

/** Where a team in a match comes from: the draw (0 is the first seed) or another match. */
export type BracketSource = { from: "seed"; index: number } | { from: "winner" | "loser"; match: string } | { from: "again"; match: string; slot: Slot };

export interface BracketMatch {
  id: string;
  /** Number on the programme, in the order the matches can be played. */
  number: number;
  side: BracketSide;
  /** Round within its side, from 1. */
  round: number;
  /** Column it is drawn in, from 0. */
  column: number;
  /** Row within the round, from 0. */
  index: number;
  a: BracketSource;
  b: BracketSource;
  /** Played only when this match was won by its second team: the second grand final. */
  ifNeeded?: string;
}

export interface Bracket {
  format: BracketFormat;
  matches: BracketMatch[];
  /** Seeds that skip the first round, 0 is the first seed. */
  byes: number[];
  columns: number;
}

export interface MatchResult {
  /** Points, or games won when the match is a best of several. */
  a: number;
  b: number;
  /** The score of each game. */
  games?: readonly (readonly [number, number])[];
  /** Who went through when the score is level, after penalties say. */
  winner?: Slot;
  /** Still being played: the score shows, nobody moves on. */
  live?: boolean;
}
export type BracketResults = Readonly<Record<string, MatchResult>>;

/** The order of seeds down the first round, so that the best two can only meet in the final: 1 8 4 5 2 7 3 6. */
export function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) order = order.flatMap((s) => [s, order.length * 2 + 1 - s]);
  return order;
}

/** The draw for `count` teams. Byes go to the best seeds, and a match nobody would play is left out. */
export function buildBracket(count: number, { format = "single", thirdPlace = false, secondFinal = true }: { format?: BracketFormat; thirdPlace?: boolean; secondFinal?: boolean } = {}): Bracket {
  if (count < 2) return { format, matches: [], byes: [], columns: 0 };
  const rounds = Math.ceil(Math.log2(count));
  const size = 2 ** rounds;
  const double = format === "double";
  const made: Omit<BracketMatch, "number">[] = [];
  const winner = (match: string): BracketSource => ({ from: "winner", match });
  const loser = (match: string): BracketSource => ({ from: "loser", match });
  /** Two places meet. With one of them empty the other goes through without playing. */
  const meet = (a: BracketSource | null, b: BracketSource | null, at: Pick<BracketMatch, "id" | "side" | "round" | "column" | "index">) => {
    if (!a || !b) return { win: a ?? b, lose: null };
    made.push({ ...at, a, b });
    return { win: winner(at.id), lose: loser(at.id) };
  };

  const order = seedOrder(size);
  let up: (BracketSource | null)[] = order.map((s) => (s <= count ? { from: "seed", index: s - 1 } : null));
  const losers: (BracketSource | null)[][] = [];
  for (let r = 1; r <= rounds; r++) {
    const last = r === rounds && !double;
    const met = Array.from({ length: up.length / 2 }, (_, i) => meet(up[i * 2]!, up[i * 2 + 1]!, { id: last ? "F" : `W${r}-${i + 1}`, side: last ? "final" : "winners", round: r, column: double && r > 1 ? r * 2 - 3 : r - 1, index: i }));
    up = met.map((m) => m.win);
    losers.push(met.map((m) => m.lose));
  }

  if (double) {
    let down = losers[0]!;
    let round = 0;
    const pair = (column: number) => {
      round++;
      down = Array.from({ length: down.length / 2 }, (_, i) => meet(down[i * 2]!, down[i * 2 + 1]!, { id: `L${round}-${i + 1}`, side: "losers", round, column, index: i }).win);
    };
    if (down.length > 1) pair(0);
    for (let r = 2; r <= rounds; r++) {
      const drop = losers[r - 1]!;
      const n = drop.length;
      // Turned round every other time, moved by half the others: two teams that have met stay apart as long as they can.
      const placed = drop.map((_, i) => (r % 2 === 0 ? drop[n - 1 - i]! : drop[(i + n / 2) % n | 0]!));
      round++;
      const at = round;
      down = down.map((d, i) => meet(d, placed[i]!, { id: `L${at}-${i + 1}`, side: "losers", round: at, column: r * 2 - 3, index: i }).win);
      if (down.length > 1) pair(r * 2 - 2);
    }
    const column = Math.max(1, rounds * 2 - 2);
    meet(up[0]!, down[0]!, { id: "F", side: "final", round: 1, column, index: 0 });
    if (secondFinal) made.push({ id: "F2", side: "final", round: 2, column: column + 1, index: 0, a: { from: "again", match: "F", slot: "a" }, b: { from: "again", match: "F", slot: "b" }, ifNeeded: "F" });
  } else if (thirdPlace) {
    const semis = losers[rounds - 2];
    if (semis?.[0] && semis[1]) made.push({ id: "T", side: "third", round: rounds, column: rounds - 1, index: 1, a: semis[0], b: semis[1] });
  }

  // Rounds and columns without a match left are taken out.
  const used = [...new Set(made.map((m) => m.column))].sort((x, y) => x - y);
  const rank: Record<BracketSide, number> = { winners: 0, losers: 1, third: 2, final: 3 };
  const roundsOf = (side: BracketSide) => [...new Set(made.filter((m) => m.side === side).map((m) => m.round))].sort((x, y) => x - y);
  const kept = { winners: roundsOf("winners"), losers: roundsOf("losers"), final: roundsOf("final"), third: roundsOf("third") };
  const matches = made
    .map((m) => ({ ...m, column: used.indexOf(m.column), round: kept[m.side].indexOf(m.round) + 1 }))
    .sort((x, y) => x.column - y.column || rank[x.side] - rank[y.side] || x.index - y.index)
    .map((m, i) => ({ ...m, number: i + 1 }));
  return { format, matches, byes: order.flatMap((s, i) => (s <= count && order[i ^ 1]! > count ? [s - 1] : [])).sort((x, y) => x - y), columns: used.length };
}

/* ── Results ── */

/** `ready` is also a level score nobody has decided yet. `skipped`: a second final that is not needed. */
export type MatchStatus = "waiting" | "ready" | "live" | "done" | "skipped";
export interface MatchState {
  a: string | null;
  b: string | null;
  status: MatchStatus;
  result: MatchResult | null;
  winner: string | null;
  loser: string | null;
}
export interface BracketState {
  matches: ReadonlyMap<string, MatchState>;
  champion: string | null;
  runnerUp: string | null;
  third: string | null;
  played: number;
  live: number;
  /** Matches that will be played, without a second final that may not come. */
  total: number;
}

/** Which team a result sends through, or null while it is live, level or short of the games needed. */
export function winnerOf(result: MatchResult | null | undefined, bestOf = 1): Slot | null {
  if (!result || result.live) return null;
  const { a, b } = result;
  if (a === b) return bestOf > 1 ? null : (result.winner ?? null);
  if (bestOf > 1 && Math.max(a, b) < Math.floor(bestOf / 2) + 1) return null;
  return a > b ? "a" : "b";
}

const order = (matches: readonly BracketMatch[]) => [...matches].sort((x, y) => (x.side === "final" || x.side === "third" ? 2 : x.side === "losers" ? 1 : 0) - (y.side === "final" || y.side === "third" ? 2 : y.side === "losers" ? 1 : 0) || x.column - y.column || x.round - y.round);

/** Plays the results through the draw. A result for a match whose teams are not known yet is left out. */
export function resolveBracket(bracket: Bracket, teams: readonly BracketTeam[], results: BracketResults, bestOf: (match: BracketMatch) => number = () => 1): BracketState {
  const states = new Map<string, MatchState>();
  const team = (s: BracketSource): string | null => {
    if (s.from === "seed") return teams[s.index]?.id ?? null;
    const m = states.get(s.match);
    if (!m) return null;
    return s.from === "again" ? m[s.slot] : m[s.from];
  };
  let played = 0;
  let live = 0;
  let total = 0;
  for (const m of order(bracket.matches)) {
    const first = m.ifNeeded ? states.get(m.ifNeeded) : undefined;
    const needed = !m.ifNeeded || (!!first?.winner && first.winner === first.b);
    if (!needed) {
      states.set(m.id, { a: null, b: null, status: first?.winner ? "skipped" : "waiting", result: null, winner: null, loser: null });
      continue;
    }
    total++;
    const a = team(m.a);
    const b = team(m.b);
    const result = a && b ? (results[m.id] ?? null) : null;
    const won = winnerOf(result, bestOf(m));
    const status: MatchStatus = !a || !b ? "waiting" : won ? "done" : result && (result.live || bestOf(m) > 1) ? "live" : "ready";
    if (status === "done") played++;
    if (status === "live") live++;
    states.set(m.id, { a, b, status, result, winner: won ? (won === "a" ? a : b) : null, loser: won ? (won === "a" ? b : a) : null });
  }
  const f = states.get("F");
  const again = states.get("F2");
  const last = again && again.status !== "skipped" ? (f?.winner ? again : undefined) : f;
  return { matches: states, champion: last?.winner ?? null, runnerUp: last?.loser ?? null, third: states.get("T")?.winner ?? null, played, live, total };
}

/**
 * Enters, changes or (with null) takes back a result. When that sends another team through, the later results it played no part in
 * no longer stand and are taken out.
 */
export function applyResult(bracket: Bracket, teams: readonly BracketTeam[], results: BracketResults, id: string, result: MatchResult | null, bestOf?: (match: BracketMatch) => number): BracketResults {
  const before = resolveBracket(bracket, teams, results, bestOf).matches;
  const next: Record<string, MatchResult> = { ...results };
  if (result) next[id] = result;
  else delete next[id];
  for (const m of order(bracket.matches)) {
    if (!next[m.id] || m.id === id) continue;
    const now = resolveBracket(bracket, teams, next, bestOf).matches.get(m.id)!;
    const was = before.get(m.id)!;
    if (now.a !== was.a || now.b !== was.b) delete next[m.id];
  }
  return next;
}

/* ── Names ── */

const PLAYOFF: Record<number, string> = { 1: "Final", 2: "Semi-finals", 4: "Quarter-finals" };

/** "Quarter-finals", "Round of 16", "First round" when some teams skip it; "Lower round 2" on the losers' side. */
export function roundName(bracket: Bracket, side: BracketSide, round: number): string {
  if (side === "third") return "Third place";
  const inRound = bracket.matches.filter((m) => m.side === side && m.round === round).length;
  const last = Math.max(...bracket.matches.filter((m) => m.side === side).map((m) => m.round));
  if (bracket.format === "single") {
    if (side === "final") return "Final";
    if (round === 1 && bracket.byes.length) return "First round";
    return PLAYOFF[inRound] ?? `Round of ${inRound * 2}`;
  }
  if (side === "final") return round === 2 ? "Second final" : "Grand final";
  if (round === last) return side === "winners" ? "Upper final" : "Lower final";
  return `${side === "winners" ? "Upper" : "Lower"} round ${round}`;
}

/* ── Places ── */

export interface MatchSpot {
  column: number;
  /** Middle of the match in rows of one match, from the top of the drawing. */
  y: number;
}

/**
 * Where each match goes. A match sits between the two it follows from, so a round of any size lines up. The losers'
 * side starts under the winners' side, `gap` rows further down.
 */
export function layoutBracket(bracket: Bracket, gap = 0.6): { spots: Map<string, MatchSpot>; rows: number; split: number | null } {
  const byId = new Map(bracket.matches.map((m) => [m.id, m]));
  const spots = new Map<string, MatchSpot>();
  let row = 0;
  const place = (m: BracketMatch, side: BracketSide): number => {
    const from = [m.a, m.b].map((s) => (s.from === "winner" ? byId.get(s.match) : undefined)).filter((x): x is BracketMatch => !!x && x.side === side);
    const ys = from.map((x) => place(x, side));
    const y = ys.length === 2 ? (ys[0]! + ys[1]!) / 2 : (ys[0] ?? row++ + 0.5);
    spots.set(m.id, { column: m.column, y });
    return y;
  };
  const top = (side: BracketSide) => bracket.matches.filter((m) => m.side === side).sort((x, y) => y.round - x.round)[0];
  let split: number | null = null;
  const final = byId.get("F");
  if (!final) return { spots, rows: 0, split };
  if (bracket.format === "single") {
    // The final is the last match of the winners' side here.
    const from = [final.a, final.b].map((s) => (s.from === "winner" ? byId.get(s.match) : undefined)).filter((x): x is BracketMatch => !!x);
    const ys = from.map((x) => place(x, "winners"));
    const y = ys.length === 2 ? (ys[0]! + ys[1]!) / 2 : (ys[0] ?? row++ + 0.5);
    spots.set("F", { column: final.column, y });
    if (byId.has("T")) {
      const third = Math.max(y + 1.15, 1.65);
      spots.set("T", { column: final.column, y: third });
      row = Math.max(row, third + 0.5);
    }
  } else {
    const upper = top("winners");
    const y = upper ? place(upper, "winners") : row++ + 0.5;
    const lower = top("losers");
    if (lower) {
      split = row + gap;
      row += gap;
      place(lower, "losers");
    }
    spots.set("F", { column: final.column, y });
    if (byId.has("F2")) spots.set("F2", { column: byId.get("F2")!.column, y });
  }
  return { spots, rows: row, split };
}

/** The matches of one team, in the order it plays them. */
export function pathOf(bracket: Bracket, state: BracketState, team: string): string[] {
  return bracket.matches.filter((m) => {
    const s = state.matches.get(m.id);
    return s && (s.a === team || s.b === team);
  }).map((m) => m.id);
}

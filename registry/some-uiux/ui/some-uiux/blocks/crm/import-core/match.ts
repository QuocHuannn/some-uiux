import type { Cluster, MatchRule, PossibleGroup, PossibleUnit, ValidRow } from "./types";
import { phoneKey, words } from "./values";

/**
 * import-core / match: the same person more than once inside the file. Strong rules (same email, phone or customer
 * code) combine rows into one contact; weak rules (the same name once accents are set aside) only list the rows,
 * and keep them apart unless the person says they are one.
 */

/** Same email, same phone, same customer code. Rows that share one of them, directly or through others, are one contact. */
export const DEFAULT_MATCH_RULES: MatchRule[] = [
  { id: "email", label: "same email", key: (v) => (v.email ?? "").toLowerCase() },
  { id: "phone", label: "same phone", key: (v) => phoneKey(v.phone ?? "") },
  { id: "code", label: "same customer code", key: (v) => (v.code ?? "").trim().toLowerCase() },
];

/** The same name once accents and case are set aside, and nothing else in common. */
export const POSSIBLE_RULES: MatchRule[] = [{ id: "name", label: "same name once accents are set aside", possible: true, key: (v) => words(v.name ?? "") }];

/** How good a spelling of a value is: accents beat none, and "Trần Thị" beats "TRẦN THỊ" and "trần thị". */
function spellingScore(value: string): number {
  const marks = value.normalize("NFD") !== value ? 2 : 0;
  const letters = value.replace(/[^\p{L}]/gu, "");
  const shouting = letters.length > 1 && letters === letters.toUpperCase();
  const whisper = letters.length > 1 && letters === letters.toLowerCase();
  return marks + (shouting || whisper ? 0 : 1);
}

/** The values the combined contact gets: per field the best spelling among the rows, the first one on a tie. Empty values never win. */
export function mergeValues(rows: { values: Record<string, string> }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of rows) {
    for (const [key, value] of Object.entries(row.values)) {
      if (!value) {
        out[key] ??= "";
        continue;
      }
      if (!out[key] || spellingScore(value) > spellingScore(out[key])) out[key] = value;
    }
  }
  return out;
}

/** A union-find over row indexes. */
function sets(n: number) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  return { find, union: (a: number, b: number) => void (parent[find(a)] = find(b)) };
}

/** Rows that can be imported: no blocking problem and not skipped. */
export const importable = (row: ValidRow) => !row.skipped && !row.issues.some((i) => i.blocking);

/**
 * Group the importable rows: `clusters` are rows the strong rules join (listed for a combine or keep apart decision),
 * `possible` are weak matches between contacts that no strong rule joined.
 */
export function clusterRows(rows: ValidRow[], rules: MatchRule[] = [...DEFAULT_MATCH_RULES, ...POSSIBLE_RULES]): { clusters: Cluster[]; possible: PossibleGroup[] } {
  const live = rows.filter(importable);
  const strong = rules.filter((r) => !r.possible);
  const weak = rules.filter((r) => r.possible);
  const u = sets(live.length);
  // Which rule joined a pair first, in rule order, for the sentence "3 rows, same email".
  const joinedBy = new Map<number, string>();
  for (const rule of strong) {
    const first = new Map<string, number>();
    live.forEach((row, i) => {
      const k = rule.key(row.values);
      if (!k) return;
      const at = first.get(k);
      if (at === undefined) first.set(k, i);
      else {
        u.union(at, i);
        if (!joinedBy.has(i)) joinedBy.set(i, rule.label);
        if (!joinedBy.has(at)) joinedBy.set(at, rule.label);
      }
    });
  }
  const members = new Map<number, number[]>();
  live.forEach((_, i) => {
    const root = u.find(i);
    members.set(root, [...(members.get(root) ?? []), i]);
  });
  const clusters: Cluster[] = [];
  const units: PossibleUnit[] = [];
  for (const idx of members.values()) {
    const group = idx.map((i) => live[i]);
    const lines = group.map((r) => r.line);
    const merged = mergeValues(group);
    if (idx.length > 1) {
      const reason = idx.map((i) => joinedBy.get(i)).find(Boolean) ?? strong[0]?.label ?? "same contact";
      clusters.push({ id: `c${lines[0]}`, lines, reason, merged });
    }
    units.push({ line: lines[0], lines, values: merged });
  }
  clusters.sort((a, b) => a.lines[0] - b.lines[0]);
  const possible: PossibleGroup[] = [];
  for (const rule of weak) {
    const byKey = new Map<string, PossibleUnit[]>();
    for (const unit of units) {
      const k = rule.key(unit.values);
      if (k) byKey.set(k, [...(byKey.get(k) ?? []), unit]);
    }
    for (const group of byKey.values()) {
      if (group.length < 2) continue;
      const sorted = [...group].sort((a, b) => a.line - b.line);
      possible.push({ id: `p${sorted[0].line}`, reason: rule.label, units: sorted });
    }
  }
  possible.sort((a, b) => a.units[0].line - b.units[0].line);
  return { clusters, possible };
}

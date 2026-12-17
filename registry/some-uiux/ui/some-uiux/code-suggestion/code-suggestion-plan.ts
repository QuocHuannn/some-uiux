/** @registry part-of="code-suggestion" */
/**
 * Pure helpers for CodeSuggestion (no React): which hunks can apply, how the file reads with some of them accepted,
 * and the rows the editor draws (plain lines and hunk blocks in file order).
 */

/** One proposed change: replace `remove` lines starting at the 0-based line `at` with the `add` lines. */
export interface CodeSuggestionHunk {
  id: string;
  /** Where the change starts, counted from 0: its first replaced line, or for a pure insert the line it goes before. */
  at: number;
  /** How many original lines it replaces. Default 0 (a pure insert). */
  remove?: number;
  /** The new lines. Leave out (or []) to delete. While streaming, grow this array. */
  add?: string[];
  /** Two to six words on what it does, shown above the change and in the buttons' names. */
  note?: string;
}

export type CodeSuggestionDecision = "accepted" | "rejected";

/** Hunks sorted by position, clamped to the file; a hunk that overlaps an earlier one is dropped. */
export function usableHunks(hunks: CodeSuggestionHunk[], lineCount: number): CodeSuggestionHunk[] {
  const sorted = [...hunks].sort((a, b) => a.at - b.at);
  const out: CodeSuggestionHunk[] = [];
  let end = 0;
  for (const h of sorted) {
    const at = Math.min(Math.max(0, Math.floor(h.at)), lineCount);
    const remove = Math.min(Math.max(0, Math.floor(h.remove ?? 0)), lineCount - at);
    if (at < end) continue;
    out.push({ ...h, at, remove });
    end = at + remove;
  }
  return out;
}

export type SuggestionRow = { type: "line"; index: number; text: string } | { type: "hunk"; hunk: CodeSuggestionHunk; removed: string[]; added: string[] };

/** The editor's rows: unchanged lines one by one, and each hunk as one block with its removed and added lines. */
export function suggestionRows(lines: string[], hunks: CodeSuggestionHunk[]): SuggestionRow[] {
  const rows: SuggestionRow[] = [];
  let i = 0;
  for (const h of hunks) {
    for (; i < h.at; i++) rows.push({ type: "line", index: i, text: lines[i] });
    const removed = lines.slice(h.at, h.at + (h.remove ?? 0));
    rows.push({ type: "hunk", hunk: h, removed, added: h.add ?? [] });
    i = h.at + (h.remove ?? 0);
  }
  for (; i < lines.length; i++) rows.push({ type: "line", index: i, text: lines[i] });
  return rows;
}

/** The file with the accepted hunks applied and every other hunk left as the original. */
export function applySuggestion(lines: string[], hunks: CodeSuggestionHunk[], decisions: Record<string, CodeSuggestionDecision | undefined>): string {
  const out: string[] = [];
  for (const row of suggestionRows(lines, hunks)) {
    if (row.type === "line") out.push(row.text);
    else out.push(...(decisions[row.hunk.id] === "accepted" ? row.added : row.removed));
  }
  return out.join("\n");
}

/** Lines added and removed by the hunks that are not rejected (pending or accepted). */
export function changeCounts(hunks: CodeSuggestionHunk[], decisions: Record<string, CodeSuggestionDecision | undefined>) {
  let added = 0;
  let removed = 0;
  for (const h of hunks) {
    if (decisions[h.id] === "rejected") continue;
    added += h.add?.length ?? 0;
    removed += h.remove ?? 0;
  }
  return { added, removed };
}

/* Pure helpers for EnrichmentPanel (no React). */

export interface EnrichmentSource {
  label: string;
  href?: string;
}

export interface EnrichmentField {
  key: string;
  label: string;
  /** What the record holds now. */
  current?: string;
  /** What the agent proposes. */
  proposed: string;
  source?: EnrichmentSource;
  /** 0 to 1. */
  confidence: number;
  note?: string;
}

export type Decision = "accept" | "reject";
export type Confidence = "high" | "medium" | "low";

export interface EnrichmentChange {
  key: string;
  value: string;
  from?: string;
}

export type DiffKind = "same" | "del" | "ins";
export interface DiffSegment {
  kind: DiffKind;
  text: string;
  /** A plain space belongs before this segment (it is not part of the tint). */
  space: boolean;
}

export const HIGH_CONFIDENCE = 0.8;
export const DEFAULT_MIN_CONFIDENCE = 0.5;

const clamp01 = (n: unknown): number => (typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** Fields as the panel draws them: empty proposals and repeated keys dropped, confidence clamped, text trimmed. */
export function normalizeFields(raw: unknown): EnrichmentField[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: EnrichmentField[] = [];
  for (const f of raw as Partial<EnrichmentField>[]) {
    if (!f || typeof f.key !== "string" || !f.key || seen.has(f.key)) continue;
    const proposed = typeof f.proposed === "string" ? squash(f.proposed) : "";
    if (!proposed) continue;
    seen.add(f.key);
    const current = typeof f.current === "string" ? squash(f.current) : "";
    out.push({
      key: f.key,
      label: typeof f.label === "string" && f.label.trim() ? f.label.trim() : f.key,
      current: current || undefined,
      proposed,
      source: f.source && typeof f.source.label === "string" && f.source.label.trim() ? { label: f.source.label.trim(), href: safeHref(f.source.href) } : undefined,
      confidence: clamp01(f.confidence),
      note: typeof f.note === "string" && f.note.trim() ? f.note.trim() : undefined,
    });
  }
  return out;
}

/** Only http(s) links are drawn as links. */
export function safeHref(href: unknown): string | undefined {
  return typeof href === "string" && /^https?:\/\//i.test(href.trim()) ? href.trim() : undefined;
}

/** high from 80%, medium from `min` (default 50%), low below. */
export function confidenceOf(confidence: number, min = DEFAULT_MIN_CONFIDENCE): Confidence {
  const m = clamp01(min);
  return confidence < m ? "low" : confidence >= Math.max(HIGH_CONFIDENCE, m) ? "high" : "medium";
}

export const CONFIDENCE_LABEL: Record<Confidence, string> = { high: "High", medium: "Medium", low: "Low" };

export const percent = (confidence: number): number => Math.round(clamp01(confidence) * 100);

/** The record already holds this value: nothing to review. */
export const matches = (f: EnrichmentField): boolean => f.current !== undefined && f.current === f.proposed;

interface Token {
  text: string;
  space: boolean;
}

/** Words and commas, remembering whether a space came before each. */
function tokens(text: string): Token[] {
  const out: Token[] = [];
  const re = /(\s*)([^\s,]+|,)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push({ text: m[2], space: m[1].length > 0 && out.length > 0 });
  return out;
}

/**
 * A word diff of what the record holds now against the proposal: words only in `now` are `del`, words only in `proposed` are
 * `ins`, the rest `same`. Neighbouring words of one kind come back as one segment, so a changed phrase is one tint.
 */
export function diffWords(now: string, proposed: string): DiffSegment[] {
  const a = tokens(now);
  const b = tokens(proposed);
  const lcs: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) lcs[i][j] = a[i].text === b[j].text ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);

  const out: DiffSegment[] = [];
  const push = (kind: DiffKind, t: Token) => {
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.text += `${t.space ? " " : ""}${t.text}`;
    else out.push({ kind, text: t.text, space: t.space && !(last && last.kind !== "same" && kind !== "same") });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i].text === b[j].text) {
      push("same", b[j]);
      i++;
      j++;
    } else if (j < b.length && (i === a.length || lcs[i][j + 1] >= lcs[i + 1][j])) {
      push("ins", b[j++]);
    } else {
      push("del", a[i++]);
    }
  }
  // A change reads removed first, then added.
  for (let k = 0; k < out.length - 1; k++) {
    if (out[k].kind === "ins" && out[k + 1].kind === "del") {
      const ins = out[k];
      out[k] = out[k + 1];
      out[k + 1] = ins;
      out[k].space = ins.space;
      out[k + 1].space = false;
    }
  }
  return out;
}

export interface Counts {
  accepted: number;
  rejected: number;
  pending: number;
  matching: number;
}

export function countDecisions(fields: EnrichmentField[], decisions: Record<string, Decision | undefined>): Counts {
  const c: Counts = { accepted: 0, rejected: 0, pending: 0, matching: 0 };
  for (const f of fields) {
    if (matches(f)) c.matching++;
    else if (decisions[f.key] === "accept") c.accepted++;
    else if (decisions[f.key] === "reject") c.rejected++;
    else c.pending++;
  }
  return c;
}

/** "1 accepted, 1 rejected, 3 to review, 1 already match." (the last part only when something matches). */
export function summaryText(c: Counts): string {
  const parts = [`${c.accepted} accepted`, `${c.rejected} rejected`, `${c.pending} to review`];
  if (c.matching) parts.push(`${c.matching} already match`);
  return `${parts.join(", ")}.`;
}

/** "Apply", "Apply 1 change", "Apply 4 changes". */
export const applyLabel = (n: number): string => (n === 0 ? "Apply" : `Apply ${n} ${n === 1 ? "change" : "changes"}`);

/** The accepted fields that differ from what the record holds. */
export function acceptedChanges(fields: EnrichmentField[], decisions: Record<string, Decision | undefined>): EnrichmentChange[] {
  return fields.filter((f) => decisions[f.key] === "accept" && !matches(f)).map((f) => ({ key: f.key, value: f.proposed, from: f.current }));
}

/** The text a screen reader gets in place of the tint. */
export function diffTwin(f: EnrichmentField): string {
  if (matches(f)) return `Now: ${f.current}. Matches the proposal.`;
  return f.current ? `Now: ${f.current}. Proposed: ${f.proposed}.` : `Proposed: ${f.proposed}.`;
}

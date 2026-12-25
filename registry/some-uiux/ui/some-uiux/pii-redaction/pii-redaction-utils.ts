/** @registry part-of="pii-redaction" */
export type PiiKind = "email" | "phone" | "card" | "secret" | "name";

export interface PiiMatch {
  start: number;
  end: number;
  kind: PiiKind;
  value: string;
  /** The placeholder the model sees, e.g. EMAIL_1. The same value gets the same placeholder. */
  token: string;
}

/** Plain text, or a masked value with its placeholder. */
export type PiiSegment = string | { token: string; value: string; kind: PiiKind };

/* Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/ai-redact.tsx @e143ddf. */

export const PII_LABEL: Record<PiiKind, string> = { email: "EMAIL", phone: "PHONE", card: "CARD", secret: "SECRET", name: "PERSON" };

const PATTERNS: { kind: PiiKind; pattern: RegExp }[] = [
  { kind: "secret", pattern: /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}|\bghp_[A-Za-z0-9]{20,}/g },
  { kind: "card", pattern: /\b\d{4}(?:[ -]?\d{4}){3}\b/g },
  { kind: "email", pattern: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g },
  { kind: "phone", pattern: /\+\d[\d ().-]{7,}\d/g },
];
const TOKEN = /\b(EMAIL|PHONE|CARD|SECRET|PERSON)_\d+\b/g;
const ESCAPE = /[.*+?^${}()|[\]\\]/g;

/**
 * What "send as is" remembers. Placeholders are numbered by position, so keying on the placeholder would unmask
 * a different value once the text above it changes.
 */
export const keepKey = (m: { kind: PiiKind; value: string }) => `${m.kind}:${m.value}`;

/** Finds everything worth masking: keys, card numbers, emails, phone numbers and the names you pass. */
export function detectPii(text: string, names: readonly string[] = []): PiiMatch[] {
  const found: Omit<PiiMatch, "token">[] = [];
  const taken = (start: number, end: number) => found.some((m) => start < m.end && end > m.start);
  const patterns = [
    ...PATTERNS,
    ...names.filter((n) => n.trim()).map((name) => ({ kind: "name" as const, pattern: new RegExp(`(?<![\\p{L}\\p{N}])${name.trim().replace(ESCAPE, "\\$&")}(?![\\p{L}\\p{N}])`, "gu") })),
  ];
  for (const { kind, pattern } of patterns) {
    for (const m of text.matchAll(pattern)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (!taken(start, end)) found.push({ start, end, kind, value: m[0] });
    }
  }
  found.sort((a, b) => a.start - b.start);
  const tokens = new Map<string, string>();
  const counts: Partial<Record<PiiKind, number>> = {};
  return found.map((m) => {
    const key = keepKey(m);
    let token = tokens.get(key);
    if (!token) {
      counts[m.kind] = (counts[m.kind] ?? 0) + 1;
      token = `${PII_LABEL[m.kind]}_${counts[m.kind]}`;
      tokens.set(key, token);
    }
    return { ...m, token };
  });
}

/** The text as segments, with every match not in `kept` swapped for its placeholder. Secrets are always masked. */
export function maskSegments(text: string, matches: readonly PiiMatch[], kept: ReadonlySet<string> = new Set()): PiiSegment[] {
  const out: PiiSegment[] = [];
  let at = 0;
  for (const m of matches) {
    if (m.kind !== "secret" && kept.has(keepKey(m))) continue;
    if (m.start > at) out.push(text.slice(at, m.start));
    out.push({ token: m.token, value: m.value, kind: m.kind });
    at = m.end;
  }
  out.push(text.slice(at));
  return out.filter((s) => s !== "");
}

/** The string the model gets: placeholders instead of values. */
export const flattenSegments = (segments: readonly PiiSegment[]) => segments.map((s) => (typeof s === "string" ? s : s.token)).join("");

/** Turns placeholders in a reply back into segments with the real values. Unknown placeholders stay as written. */
export function restoreSegments(reply: string, matches: readonly PiiMatch[]): PiiSegment[] {
  const byToken = new Map(matches.map((m) => [m.token, m]));
  const out: PiiSegment[] = [];
  let at = 0;
  for (const m of reply.matchAll(TOKEN)) {
    const hit = byToken.get(m[0]);
    if (!hit) continue;
    const start = m.index ?? 0;
    out.push(reply.slice(at, start));
    out.push({ token: hit.token, value: hit.value, kind: hit.kind });
    at = start + m[0].length;
  }
  out.push(reply.slice(at));
  return out.filter((s) => s !== "");
}

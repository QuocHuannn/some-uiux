/* Pure helpers for AiEmailDraft (no React), exported for tests. */

import { dateText } from "@/lib/some-uiux/utils";

export type EmailTone = "warm" | "direct" | "formal";
export type EmailLength = "short" | "medium" | "long";

export interface EmailRecipient {
  name: string;
  email: string;
  avatar?: string;
}

export interface EmailMessage {
  from: string;
  /** ISO date-time, or text you format. */
  at: string;
  body: string;
}

export interface EmailFact {
  id: string;
  label: string;
  value: string;
  /** Where the record got it, e.g. "Contract". */
  source?: string;
}

export interface DraftRequest {
  tone: EmailTone;
  length: EmailLength;
  /** The word count the length asks for. */
  maxWords: number;
  instruction: string;
  subject: string;
  facts: EmailFact[];
  thread: EmailMessage[];
}

export interface DraftResult {
  subject?: string;
  body: string;
  factIds: string[];
}

export interface OutgoingEmail {
  to: EmailRecipient;
  subject: string;
  body: string;
}

export const TONES: { value: EmailTone; label: string }[] = [
  { value: "warm", label: "Warm" },
  { value: "direct", label: "Direct" },
  { value: "formal", label: "Formal" },
];

export const LENGTHS: { value: EmailLength; label: string }[] = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "long", label: "Long" },
];

/** About how many words each length asks for. */
export const LENGTH_WORDS: Record<EmailLength, number> = { short: 60, medium: 120, long: 200 };

/** Skeleton lines while drafting, so the box has the height the draft will have. */
export const SKELETON_LINES: Record<EmailLength, number> = { short: 5, medium: 9, long: 14 };

/** Words are runs of non-space characters. */
export function wordCount(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** "75 words, aim for about 120" */
export function wordCountText(count: number, length: EmailLength): string {
  return `${count} ${count === 1 ? "word" : "words"}, aim for about ${LENGTH_WORDS[length]}`;
}

/** A plain address check: one @, a dot in the domain, no spaces. */
export function validEmail(email: string | undefined): boolean {
  return !!email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Reads what onDraft returned. A body that is not a non-empty string makes the answer unreadable (null); fact ids
 * the record does not have are dropped, duplicates kept once, in the order the answer gave them.
 */
export function readDraft(raw: unknown, facts: EmailFact[]): DraftResult | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.body !== "string" || !r.body.trim()) return null;
  const known = new Set(facts.map((f) => f.id));
  const ids = Array.isArray(r.factIds) ? r.factIds.filter((id): id is string => typeof id === "string" && known.has(id)) : [];
  const subject = typeof r.subject === "string" && r.subject.trim() ? r.subject.trim() : undefined;
  return { subject, body: r.body, factIds: [...new Set(ids)] };
}

/** The facts a draft used (in its order) and the ones it did not (in record order). */
export function splitFacts(facts: EmailFact[], usedIds: string[]): { used: EmailFact[]; unused: EmailFact[] } {
  const byId = new Map(facts.map((f) => [f.id, f]));
  const used = usedIds.map((id) => byId.get(id)).filter((f): f is EmailFact => !!f);
  const set = new Set(usedIds);
  return { used, unused: facts.filter((f) => !set.has(f.id)) };
}

/** What the approval card shows: the subject line, a blank line, then the body. */
export function emailPreview(subject: string, body: string): string {
  return `Subject: ${subject}\n\n${body}`;
}

/** "Nov 19, 9:10 AM" for an ISO date-time (in UTC so server and client agree); other text as it is. */
export function messageTime(at: string): string {
  const t = Date.parse(at);
  if (Number.isNaN(t) || !/\d{4}-\d{2}-\d{2}/.test(at)) return at;
  return dateText(new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }), t);
}

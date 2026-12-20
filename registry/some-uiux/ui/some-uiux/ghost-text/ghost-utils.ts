/** @registry part-of="ghost-text" */
/**
 * Pure helpers for Ghost Text: how much of a suggestion is still ahead of what the user typed,
 * and how much a "word" accept takes. No React, so they are easy to test.
 */

/**
 * The part of `suggestion` still to show. `anchor` is the field's value when the suggestion arrived;
 * the suggestion continues it. Typing the same characters consumes the ghost; typing anything else,
 * deleting past the anchor or editing earlier text invalidates it (null).
 */
export function remainingGhost(anchor: string, suggestion: string, value: string): string | null {
  if (!suggestion) return null;
  const full = anchor + suggestion;
  if (value.length < anchor.length || !full.startsWith(value)) return null;
  const rest = full.slice(value.length);
  return rest || null;
}

/**
 * The next word of a ghost, for Ctrl/Cmd+Right: leading spaces plus the following run of word
 * characters, or a single punctuation mark, plus one trailing space when there is one.
 */
export function nextWord(ghost: string): string {
  const m = ghost.match(/^\s*(?:[\p{L}\p{N}_'-]+|[^\s\p{L}\p{N}_]+)\s?/u) ?? ghost.match(/^\s+/);
  return m ? m[0] : ghost;
}

/** Is the caret collapsed at the very end of the value? The ghost only shows there. */
export function caretAtEnd(value: string, start: number | null, end: number | null): boolean {
  return start !== null && start === end && start === value.length;
}

/* ── Ghost Prompt (follow-up prompt suggestions); adapted from Knowns UI's ghost-prompt-input (MIT) ── */

export interface GhostPromptSuggestion {
  text: string;
  /** Short name shown as a pill on the lower rail, e.g. "Summary". */
  label?: string;
}

export type GhostPromptItem = string | GhostPromptSuggestion;

/** Trims string or object suggestions and drops empty ones. */
export function normalizePrompts(items: readonly GhostPromptItem[] | undefined): GhostPromptSuggestion[] {
  const out: GhostPromptSuggestion[] = [];
  for (const item of items ?? []) {
    const text = (typeof item === "string" ? item : item.text).trim();
    if (text) out.push({ text, label: typeof item === "string" ? undefined : item.label?.trim() || undefined });
  }
  return out;
}

/** `current + delta` wrapped into [0, count). */
export function wrapIndex(current: number, delta: number, count: number): number {
  if (count <= 0) return 0;
  return (((current + delta) % count) + count) % count;
}

/**
 * The suggestion to show after `value`: with nothing typed, the active one in full; otherwise the first suggestion, from
 * the active one on, that the text is a case-insensitive prefix of, with the rest as `suffix`. Null when none matches.
 */
export function matchPrompt(value: string, prompts: readonly GhostPromptSuggestion[], active: number): { index: number; suffix: string } | null {
  if (prompts.length === 0) return null;
  const start = wrapIndex(active, 0, prompts.length);
  const lower = value.toLowerCase();
  for (let i = 0; i < prompts.length; i++) {
    const index = (start + i) % prompts.length;
    const text = prompts[index]!.text;
    if (value.length === 0) return { index, suffix: text };
    if (text.length > value.length && text.slice(0, value.length).toLowerCase() === lower) return { index, suffix: text.slice(value.length) };
  }
  return null;
}

/** Screen-reader text for the hint referenced by aria-describedby. */
export function ghostHint(ghost: string | null, loading: boolean, word = true): string {
  if (loading && !ghost) return "Loading a suggestion.";
  if (!ghost) return "";
  return `Suggestion: ${ghost.trim()}. Press Tab to accept${word ? ", Control or Command plus Right Arrow to accept a word" : ""}, Escape to dismiss.`;
}

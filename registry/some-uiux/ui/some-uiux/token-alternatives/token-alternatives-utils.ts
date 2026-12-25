/** @registry part-of="token-alternatives" */
export interface TokenOption {
  text: string;
  /** How likely the model was to pick it, 0 to 1. */
  p: number;
}

export interface TokenSlot {
  id: string;
  /** Most likely first. The first one is what the model wrote. */
  options: TokenOption[];
}

/** Plain text, plain text with the model's probability for it, or a word the model nearly wrote differently. */
export type AnswerPiece = string | { text: string; p: number } | { slot: string };

/** An answer, with its own slots when they change from one take to the next. */
export type ComposedAnswer = AnswerPiece[] | { pieces: AnswerPiece[]; slots: TokenSlot[] };

/** One token of an OpenAI-style `logprobs.content` list. */
export interface LogprobToken {
  token: string;
  logprob: number;
  top_logprobs?: { token: string; logprob: number }[];
}

export interface AnswerToken {
  key: string;
  /** Whitespace before the word, kept outside the button. */
  lead: string;
  word: string;
  p: number;
  slot?: string;
}

/* Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/ai-token-alternatives.tsx @e143ddf. */

const LEADING_SPACE = /^\s+/;
const WORDLIKE = /\p{L}/u;
const TOKEN_PATTERN = /\s+|[^\s,.?!;:]+|[,.?!;:]/g;
const SPACE = /^\s+$/;

/**
 * Turns a model's logprobs into an answer: each token where another word was at least `minAlternative` likely
 * becomes a slot with those words.
 */
export function fromLogprobs(content: LogprobToken[], { minAlternative = 0.08, maxOptions = 4 } = {}): { pieces: AnswerPiece[]; slots: TokenSlot[] } {
  const pieces: AnswerPiece[] = [];
  const slots: TokenSlot[] = [];
  content.forEach((t, i) => {
    const p = Math.exp(t.logprob);
    const lead = t.token.match(LEADING_SPACE)?.[0] ?? "";
    const word = t.token.slice(lead.length);
    const others = (t.top_logprobs ?? []).map((o) => ({ text: o.token.trim(), p: Math.exp(o.logprob) })).filter((o) => o.text && o.text !== word && o.p >= minAlternative);
    if (!WORDLIKE.test(word) || others.length === 0) {
      pieces.push({ text: t.token, p });
      return;
    }
    const id = `t${i}`;
    if (lead) pieces.push(lead);
    pieces.push({ slot: id });
    slots.push({ id, options: [{ text: word, p }, ...others].slice(0, maxOptions) });
  });
  return { pieces, slots };
}

export const normalizeAnswer = (answer: ComposedAnswer, fallback: TokenSlot[]) => (Array.isArray(answer) ? { pieces: answer, slots: fallback } : { pieces: answer.pieces, slots: answer.slots });

/** The first option of every slot: what the model wrote. */
export const defaultChoice = (slots: TokenSlot[]): Record<string, string> => Object.fromEntries(slots.map((s) => [s.id, s.options[0]?.text ?? ""]));

/** A steady, high probability for a plain word without one, so renders match between server and client. */
function plainP(word: string, index: number) {
  let h = index * 31;
  for (const ch of word) h = (h * 33 + ch.charCodeAt(0)) % 997;
  return 0.86 + (h % 13) / 100;
}

/** The answer as words, each with its probability, the slot words resolved to the current choice. */
export function tokenizeAnswer(pieces: AnswerPiece[], choice: Record<string, string>, slots: TokenSlot[]): AnswerToken[] {
  const tokens: AnswerToken[] = [];
  let lead = "";
  const push = (word: string, p: number, slot?: string) => {
    tokens.push({ key: `${tokens.length}:${word}`, lead, word, p, slot });
    lead = "";
  };
  for (const piece of pieces) {
    if (typeof piece === "string" || "text" in piece) {
      const text = typeof piece === "string" ? piece : piece.text;
      const known = typeof piece === "string" ? undefined : piece.p;
      for (const part of text.match(TOKEN_PATTERN) ?? []) {
        if (SPACE.test(part)) lead += part;
        else push(part, known ?? plainP(part, tokens.length));
      }
      continue;
    }
    const slot = slots.find((s) => s.id === piece.slot);
    const picked = slot?.options.find((o) => o.text === choice[piece.slot]) ?? slot?.options[0];
    if (picked) push(picked.text, picked.p, piece.slot);
  }
  return tokens;
}

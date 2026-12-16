/** Types, the streaming word diff and the scripted sample for AI Inline Edit. The notes and rules are invented. */

export interface EditorDocument {
  title: string;
  paragraphs: string[];
}

export interface QuickAction {
  id: string;
  label: string;
  /** What the model is asked to do. */
  instruction: string;
}

export interface EditRequest {
  /** The selected text, grown to whole words. */
  text: string;
  instruction: string;
  /** The quick action id, or null for a typed instruction. */
  action: string | null;
  /** Paragraph text before and after the selection. */
  before: string;
  after: string;
  paragraph: number;
}

export interface CompletionRequest {
  /** The paragraph up to the caret (always its end). */
  text: string;
  paragraph: number;
  document: EditorDocument;
}

export const DEFAULT_ACTIONS: QuickAction[] = [
  { id: "shorter", label: "Make shorter", instruction: "Say the same thing in fewer words." },
  { id: "clearer", label: "Make it clearer", instruction: "Rewrite so it is easier to follow, keeping the meaning." },
  { id: "warmer", label: "Warmer tone", instruction: "Rewrite in a warmer, friendlier tone." },
  { id: "formal", label: "More formal", instruction: "Rewrite in a more formal tone." },
  { id: "spelling", label: "Fix spelling", instruction: "Fix spelling and grammar only." },
];

export const SAMPLE_DOCUMENT: EditorDocument = {
  title: "Spring volunteer day",
  paragraphs: [
    "Every spring the garden needs a lot of hands, and at this point in time it would probably be a good idea for all of us to begin asking around for volunteers well before the first planting weekend comes.",
    "Bring gloves, a water bottle and teh seed list. We'll have tools, but there's never enough trowels to go around, and you can't really share them easily.",
    "Lunch is at noon under the big oak. If it rains we'll move into the shed and",
  ],
};

export type DiffOp = { kind: "same" | "del" | "ins" | "pending"; text: string };

const words = (t: string) => t.match(/\S+\s*|\s+/g) ?? [];

/**
 * Word diff of the original selection against the replacement received so far. While the stream is open, original
 * words after the last kept or inserted word are not deleted yet: they are "pending" and wait for the stream.
 */
export function streamDiff(original: string, received: string, open: boolean): DiffOp[] {
  const A = words(original);
  const B = words(received);
  const n = A.length;
  const m = B.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i].trim() === B[j].trim() ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops: DiffOp[] = [];
  const push = (kind: DiffOp["kind"], text: string) => {
    const last = ops[ops.length - 1];
    if (last && last.kind === kind) last.text += text;
    else if (text) ops.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i].trim() === B[j].trim()) {
      push("same", B[j]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) push("del", A[i++]);
    else push("ins", B[j++]);
  }
  if (open) {
    while (i < n) push("pending", A[i++]);
  } else {
    while (i < n) push("del", A[i++]);
  }
  while (j < m) push("ins", B[j++]);
  if (open) {
    // Deletions at the very end are only words the stream has not reached yet.
    let k = ops.length - 1;
    while (k >= 0 && (ops[k].kind === "pending" || ops[k].kind === "del")) k--;
    const tail = ops.splice(k + 1).map((o) => o.text).join("");
    if (tail) ops.push({ kind: "pending", text: tail });
  }
  return ops;
}

export interface Hunk {
  id: number;
  del: string;
  ins: string;
}

/** Groups the diff into same runs and change hunks, in order. */
export function toHunks(ops: DiffOp[]): (DiffOp | Hunk)[] {
  const out: (DiffOp | Hunk)[] = [];
  let id = 0;
  let cur: Hunk | null = null;
  for (const o of ops) {
    if (o.kind === "del" || o.kind === "ins") {
      if (!cur) {
        cur = { id: id++, del: "", ins: "" };
        out.push(cur);
      }
      if (o.kind === "del") cur.del += o.text;
      else cur.ins += o.text;
    } else {
      cur = null;
      out.push(o);
    }
  }
  return out;
}

export const isHunk = (x: DiffOp | Hunk): x is Hunk => "id" in x;

/** The text once every hunk is decided: accepted hunks take the new words, the rest keep the old ones. */
export function resolve(parts: (DiffOp | Hunk)[], accepted: ReadonlySet<number>): string {
  return parts.map((p) => (isHunk(p) ? (accepted.has(p.id) ? p.ins : p.del) : p.kind === "ins" ? "" : p.text)).join("");
}

/** Keeps a trailing space between the edited words and what follows when the rewrite dropped it. */
export function joinEdit(before: string, middle: string, after: string): string {
  const gap = after && /^[A-Za-z0-9]/.test(after) && !/\s$/.test(middle) ? " " : "";
  return `${before}${middle}${gap}${after}`;
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

const FILLER: [RegExp, string][] = [
  [/\bbasically\s+/gi, ""],
  [/\breally\s+/gi, ""],
  [/\bjust\s+/gi, ""],
  [/\bvery\s+/gi, ""],
  [/\ba large number of\b/gi, "many"],
  [/\ba number of\b/gi, "several"],
  [/\bin order to\b/gi, "to"],
  [/\ball of the\b/gi, "all the"],
  [/\bat this point in time\b/gi, "now"],
  [/\bare going to need\b/gi, "need"],
  [/\bgoing to\b/gi, "will"],
  [/\bit would probably be a good idea for all of us to begin\b/gi, "we should start"],
  [/\bwell before\b/gi, "before"],
  [/\s+comes\.$/i, "."],
  [/\ba lot of\b/gi, "many"],
];
const CONTRACTIONS: [RegExp, string][] = [
  [/\bwe'll\b/gi, "we will"],
  [/\bthere's\b/gi, "there is"],
  [/\bcan't\b/gi, "cannot"],
  [/\bdon't\b/gi, "do not"],
  [/\bit's\b/gi, "it is"],
  [/\bwon't\b/gi, "will not"],
];
const TYPOS: [RegExp, string][] = [
  [/\bteh\b/g, "the"],
  [/\brecieve\b/gi, "receive"],
  [/\bseperate\b/gi, "separate"],
  [/\balot\b/gi, "a lot"],
  [/\bthere is never enough\b/gi, "there are never enough"],
  [/\bthere's never enough\b/gi, "there are never enough"],
  [/\s{2,}/g, " "],
];
const ADJECTIVES = /\b(big|small|little|large|really|quite|very|new|old|nice|lovely)\s+/gi;
const WARM: [RegExp, string][] = [
  [/\bwe should\b/gi, "let's"],
  [/\byou can't\b/gi, "it's hard to"],
  [/\bBring\b/g, "Please bring"],
  [/\bit would probably be a good idea for all of us to begin\b/gi, "let's all start"],
  [/\bmust\b/gi, "need to"],
];
const apply = (t: string, rules: [RegExp, string][]) => rules.reduce((s, [re, to]) => s.replace(re, to), t);
const fixCase = (t: string) => t.replace(/(^|[.!?]\s+)([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());

/**
 * A local stand-in for a model: rule-based rewrites that do what the action says (shorter is never longer). When no
 * rule applies, the text comes back unchanged and the editor reports that there is nothing to change.
 */
export function rewrite(text: string, action: string | null, instruction: string, sentenceStart = true): string {
  const a = action ?? (/short|trim|concise|less|tight/i.test(instruction) ? "shorter" : /formal|polite/i.test(instruction) ? "formal" : /warm|friend|kind/i.test(instruction) ? "warmer" : /spell|grammar|typo/i.test(instruction) ? "spelling" : "clearer");
  let out = text;
  if (a === "shorter") {
    out = apply(apply(out, TYPOS), FILLER).replace(/,\s*so we should start/i, "; start");
    if (out.length >= text.length) out = out.replace(ADJECTIVES, "");
  }
  if (a === "clearer") out = apply(apply(out, TYPOS), FILLER).replace(/,\s*so we should start/i, ". Let's start").replace(/, but /g, ". But ").replace(/, and you /g, ". You ");
  if (a === "formal") out = apply(apply(out, TYPOS), CONTRACTIONS);
  if (a === "warmer") out = apply(apply(out, TYPOS), WARM);
  if (a === "spelling") out = apply(out, TYPOS);
  out = sentenceStart ? fixCase(out) : out.replace(/([.!?]\s+)([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());
  if (a === "shorter" && out.length > text.length) return text;
  return out;
}

export async function* scriptedEdit(request: EditRequest, signal: AbortSignal): AsyncGenerator<string> {
  await wait(600, signal);
  const target = rewrite(request.text, request.action, request.instruction, !request.before.trim() || /[.!?]\s*$/.test(request.before));
  for (const w of target.match(/\S+\s*/g) ?? []) {
    await wait(80, signal);
    yield w;
  }
}

/** Suggests how to finish a paragraph that trails off; null otherwise. */
export async function scriptedCompletion(request: CompletionRequest, signal: AbortSignal): Promise<string | null> {
  await wait(380, signal);
  const t = request.text.trimEnd();
  if (/\band$/i.test(t)) return " keep sorting seeds until it clears.";
  if (/\b(at|to|for|with|the)$/i.test(t)) return " the end of the day.";
  if (!/[.!?]$/.test(t) && t.length > 20) return ".";
  return null;
}

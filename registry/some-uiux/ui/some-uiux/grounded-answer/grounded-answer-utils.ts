/** @registry part-of="grounded-answer" */
/** Pure parts of Grounded Answer: numbering sources, grouping sentences, and marking the words a sentence shares with its quote. */

export interface GroundedCite {
  /** The id of a source. */
  source: string;
  /** The passage that backs the sentence. */
  quote?: string;
}

export interface GroundedSentence {
  id: string;
  text: string;
  cites?: GroundedCite[];
  /** Starts a new paragraph. The first sentence always does. */
  paragraph?: boolean;
}

export interface GroundedSource {
  id: string;
  title: string;
  url?: string;
  /** Where it is from, e.g. "docs.example.com". Defaults to the host of `url`. */
  site?: string;
  date?: string;
  /** A line or two from the source, shown in the marker's card when the cite has no quote. */
  snippet?: string;
}

export const siteOf = (s: GroundedSource): string => {
  if (s.site) return s.site;
  if (!s.url) return "";
  try {
    return new URL(s.url).host;
  } catch {
    return s.url;
  }
};

/** Source numbers (1-based) in the order the sentences first cite them; sources nobody cites follow. */
export function numberSources(sentences: GroundedSentence[], sources: GroundedSource[], includeUncited: boolean): Map<string, number> {
  const known = new Set(sources.map((s) => s.id));
  const nums = new Map<string, number>();
  for (const s of sentences) for (const c of s.cites ?? []) if (known.has(c.source) && !nums.has(c.source)) nums.set(c.source, nums.size + 1);
  if (includeUncited) for (const s of sources) if (!nums.has(s.id)) nums.set(s.id, nums.size + 1);
  return nums;
}

/** Sentences grouped into paragraphs: a sentence with `paragraph` starts the next one. */
export function groupParagraphs(sentences: GroundedSentence[]): GroundedSentence[][] {
  const out: GroundedSentence[][] = [];
  for (const s of sentences) {
    if (!out.length || s.paragraph) out.push([s]);
    else out[out.length - 1]!.push(s);
  }
  return out;
}

const STOP = new Set(
  "a an the and or but if so as is are was were be been it its this that these those to of in on at by for from with your you our we they their he she his her i my me not no than then there here do does did can could will would should may might must has have had into out up down over under about after before when which who what each any all more most some such only also".split(" "),
);

const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu;

export interface QuoteSpan {
  text: string;
  marked: boolean;
}

/**
 * `quote` cut into plain and marked runs. A word is marked when the sentence has it too (case-insensitive, whole word,
 * no little words like "the"); marked words that are only a space apart join into one run ("delivery counts").
 */
export function markShared(quote: string, sentence: string): QuoteSpan[] {
  const have = new Set((sentence.match(WORD) ?? []).map((w) => w.toLowerCase()));
  const hits: [number, number][] = [];
  for (const m of quote.matchAll(WORD)) {
    const w = m[0].toLowerCase();
    if (STOP.has(w) || !have.has(w)) continue;
    const start = m.index;
    const end = start + m[0].length;
    const last = hits[hits.length - 1];
    if (last && /^\s+$/.test(quote.slice(last[1], start))) last[1] = end;
    else hits.push([start, end]);
  }
  const out: QuoteSpan[] = [];
  let pos = 0;
  for (const [a, b] of hits) {
    if (a > pos) out.push({ text: quote.slice(pos, a), marked: false });
    out.push({ text: quote.slice(a, b), marked: true });
    pos = b;
  }
  if (pos < quote.length) out.push({ text: quote.slice(pos), marked: false });
  return out;
}

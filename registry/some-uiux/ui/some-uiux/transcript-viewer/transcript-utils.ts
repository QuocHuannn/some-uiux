/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/hooks/use-transcript-viewer.ts @1909af6.
   Provider-agnostic transcript timing: words with start and end times, or per-character timings (what most text-to-speech
   and speech-to-text APIs return under one name or another), turned into words and the gaps between them. No React. */

export interface TranscriptWord {
  text: string;
  /** Seconds from the start of the audio. */
  start: number;
  end: number;
  /** Who says it. A change of speaker starts a new paragraph with the name above it. */
  speaker?: string;
}

/** Per-character timings: the same length for all three arrays. Map your provider's field names onto these. */
export interface CharacterAlignment {
  characters: readonly string[];
  starts: readonly number[];
  ends: readonly number[];
}

export type TranscriptSegment =
  | { kind: "word"; index: number; wordIndex: number; text: string; start: number; end: number; speaker?: string }
  | { kind: "gap"; index: number; text: string };

export type TimedWord = Extract<TranscriptSegment, { kind: "word" }>;

export interface ComposedTranscript {
  segments: TranscriptSegment[];
  words: TimedWord[];
  /** The end of the last word, a fair guess at the length before the audio says. */
  end: number;
}

/** Inline tags such as "[laughs]" or "[pause]" that some voices put in the text. */
const TAG = /^\[[^\]]*\]$/;

/** Words and gaps from character timings. `hideTags` (default true) drops "[…]" tags and their timing. */
export function composeFromAlignment({ characters, starts, ends }: CharacterAlignment, { hideTags = true }: { hideTags?: boolean } = {}): ComposedTranscript {
  const segments: TranscriptSegment[] = [];
  const words: TimedWord[] = [];
  let word = "";
  let space = "";
  let ws = 0;
  let we = 0;
  let inTag = false;
  const flushSpace = () => {
    if (!space) return;
    segments.push({ kind: "gap", index: segments.length, text: space });
    space = "";
  };
  const flushWord = () => {
    if (!word) return;
    const w: TimedWord = { kind: "word", index: segments.length, wordIndex: words.length, text: word, start: ws, end: we };
    segments.push(w);
    words.push(w);
    word = "";
  };
  for (let i = 0; i < characters.length; i++) {
    const ch = characters[i] ?? "";
    const s = starts[i] ?? 0;
    const e = ends[i] ?? s;
    if (hideTags) {
      if (ch === "[") {
        flushWord();
        inTag = true;
        continue;
      }
      if (inTag) {
        if (ch === "]") inTag = false;
        continue;
      }
    }
    if (/\s/.test(ch)) {
      flushWord();
      // One gap between words, however many spaces the tag left behind.
      if (segments.length && !space) space = " ";
      continue;
    }
    flushSpace();
    if (!word) {
      word = ch;
      ws = s;
    } else word += ch;
    we = e;
  }
  flushWord();
  return { segments, words, end: words[words.length - 1]?.end ?? 0 };
}

/** Words and single-space gaps from timed words. `hideTags` (default true) drops "[…]" words. */
export function composeFromWords(list: readonly TranscriptWord[], { hideTags = true }: { hideTags?: boolean } = {}): ComposedTranscript {
  const segments: TranscriptSegment[] = [];
  const words: TimedWord[] = [];
  for (const w of list) {
    const text = w.text.trim();
    if (!text || (hideTags && TAG.test(text))) continue;
    if (segments.length) segments.push({ kind: "gap", index: segments.length, text: " " });
    const tw: TimedWord = { kind: "word", index: segments.length, wordIndex: words.length, text, start: w.start, end: Math.max(w.start, w.end), speaker: w.speaker };
    segments.push(tw);
    words.push(tw);
  }
  return { segments, words, end: words[words.length - 1]?.end ?? 0 };
}

/** Index of the word being said at `t`: the last word that has started (it stays current through the pause after it). -1 before the first. */
export function wordIndexAt(words: readonly Pick<TimedWord, "start">[], t: number): number {
  let lo = 0;
  let hi = words.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((words[mid]?.start ?? Infinity) <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** Consecutive words of one speaker, for paragraphs. Without speakers, one block. */
export function speakerBlocks(segments: readonly TranscriptSegment[]): { speaker?: string; segments: TranscriptSegment[] }[] {
  const blocks: { speaker?: string; segments: TranscriptSegment[] }[] = [];
  let cur: { speaker?: string; segments: TranscriptSegment[] } | null = null;
  for (const seg of segments) {
    if (seg.kind === "word" && (!cur || seg.speaker !== cur.speaker)) {
      // Drop the gap that ended the last paragraph.
      if (cur && cur.segments[cur.segments.length - 1]?.kind === "gap") cur.segments.pop();
      cur = { speaker: seg.speaker, segments: [] };
      blocks.push(cur);
    }
    cur?.segments.push(seg);
  }
  return blocks;
}

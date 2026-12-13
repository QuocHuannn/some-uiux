import type { CharacterAlignment, TranscriptWord } from "@/components/ui/some-uiux/transcript-viewer/transcript-viewer";

/** Timed words for a demo, at a natural pace: longer words take longer, commas and full stops add a pause. */
export function timeWords(lines: { speaker?: string; text: string }[], start = 0.4): TranscriptWord[] {
  const out: TranscriptWord[] = [];
  let t = start;
  for (const line of lines) {
    for (const text of line.text.split(/\s+/).filter(Boolean)) {
      const len = 0.16 + text.replace(/[^\p{L}\p{N}]/gu, "").length * 0.045;
      out.push({ text, start: t, end: t + len, speaker: line.speaker });
      t += len + (/[.?!]$/.test(text) ? 0.42 : /[,;:]$/.test(text) ? 0.22 : 0.05);
    }
    t += 0.5;
  }
  return out;
}

/** Per-character timings for a sentence, the shape many text-to-speech APIs return. Tags like "[laughs]" get a short slot. */
export function timeCharacters(text: string, start = 0.3): CharacterAlignment {
  const characters = [...text];
  const starts: number[] = [];
  const ends: number[] = [];
  let t = start;
  for (const ch of characters) {
    const d = ch === " " ? 0.06 : /[.,!?]/.test(ch) ? 0.18 : 0.055;
    starts.push(t);
    ends.push(t + d);
    t += d;
  }
  return { characters, starts, ends };
}

export const CALL = timeWords([
  { speaker: "Aria", text: "Thanks for calling Harbor Lane support. I can see the order you placed on Monday, the oak desk and two lamps." },
  { speaker: "Maya", text: "Right. The desk arrived, but one of the lamps came with a cracked shade." },
  { speaker: "Aria", text: "I'm sorry about that. I can send a new shade today, or refund the lamp in full. Which would you prefer?" },
  { speaker: "Maya", text: "A new shade is perfect, thanks. Can it go to my office instead of home?" },
  { speaker: "Aria", text: "Of course. It will go to 14 Quay Street and arrive by Thursday. You will get the tracking link by email in a few minutes." },
]);

export const NARRATION = timeCharacters("Welcome back. [laughs] Your weekly summary is ready: three meetings moved, two tasks done, and one invoice paid.");

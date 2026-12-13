/** @registry part-of="template-meadow-landing" */

/** Where the margin files a line, and the words that send it there. */
export interface MarginFiling {
  id: "question" | "sensory" | "people" | "work" | "daily";
  label: string;
}

const RULES: { filing: MarginFiling; words: RegExp }[] = [
  { filing: { id: "sensory", label: "Sensory detail" }, words: /\b(light|rain|sun|sunrise|dusk|smell|sound|cold|warm|wind|river|snow|fog|leaves?|morning light|pale)\b/i },
  { filing: { id: "people", label: "People" }, words: /\b(mother|father|sister|brother|friend|partner|daughter|son|team|colleague|we|her|him|they)\b/i },
  { filing: { id: "work", label: "Work thread" }, words: /\b(meeting|budget|invoice|deadline|project|client|review|launch|inbox|email|plan)\b/i },
];

/**
 * Files a line the way the quiet margin would: a question stays open, then sensory, people or work words, else a
 * daily note. Empty input files the placeholder line as sensory detail.
 */
export function fileLine(line: string): MarginFiling {
  const text = line.trim();
  if (!text) return RULES[0].filing;
  if (text.endsWith("?") || /^(why|what|how|when|should|could|would|is|do|does)\b/i.test(text)) return { id: "question", label: "Open question" };
  return RULES.find((r) => r.words.test(text))?.filing ?? { id: "daily", label: "Daily note" };
}

/** Words in a line, the way the margin counts them. */
export function wordCount(line: string): number {
  return line.trim().split(/\s+/).filter(Boolean).length;
}

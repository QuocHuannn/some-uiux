/** @registry part-of="template-podcast" */
/* The show as data, the timing of its episodes, and the search through everything that was said. No React. */
import { dateText } from "@/lib/some-uiux/utils";
import { alike, looksLikeNoise, sounds } from "./noise";
import { lineSeconds } from "./voices";

export interface Host {
  id: string;
  name: string;
  /** What they do all day. */
  trade: string;
  about: string;
  /** Only for the demo, which has no recordings: the instrument that plays this host's lines, and the note it circles, in Hz. */
  plays?: "piano" | "wood";
  note?: number;
}
export interface Line {
  /** Seconds. */
  start: number;
  text: string;
  who?: string;
  /** The text is a noise, spelled. */
  noise?: boolean;
}
export interface Episode {
  id: string;
  number: number;
  /** The noise, spelled. It is the cover, and it can be heard. */
  noise: string;
  /** The noise in words, for people who don't see or hear it. */
  heard: string;
  /** Where and when it was heard: never what it was. */
  title: string;
  /** ISO day. */
  day: string;
  /** Two sentences that make somebody press Play. */
  about: string;
  /** What it was, kept covered until it is asked for. */
  answer: string;
  /** Which of the page's six colours. */
  colour: 1 | 2 | 3 | 4 | 5 | 6;
  /** The sound file. Without one the browser plays the transcript as notes. */
  src?: string;
  peaks?: number[];
  seconds: number;
  chapters: { title: string; start: number }[];
  /** Seconds at which the answer is given. */
  reveal: number;
  lines: Line[];
}
/** An episode as it is written: chapters, and who says what. */
export interface Script extends Omit<Episode, "seconds" | "chapters" | "reveal" | "lines"> {
  /** `answer` marks the chapter that gives it away. A line is [who, words]; "~" is the noise itself. */
  parts: { title: string; answer?: boolean; lines: [string, string][] }[];
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** Gives every line its second, from how long it takes to say. */
export function timed({ parts, ...ep }: Script): Episode {
  let at = 0.4;
  let reveal = 0;
  const lines: Line[] = [];
  const chapters: Episode["chapters"] = [];
  for (const part of parts) {
    const start = chapters.length ? cents(at) : 0;
    if (part.answer) reveal = start;
    chapters.push({ title: part.title, start });
    for (const [who, text] of part.lines) {
      const line: Line = who === "~" ? { start: cents(at), text, noise: true } : { start: cents(at), text, who };
      lines.push(line);
      at += lineSeconds(line);
    }
    at += 0.7;
  }
  return { ...ep, chapters, lines, seconds: Math.ceil(at + 0.6), reveal: reveal || Math.ceil(at) };
}

export interface Show {
  name: string;
  /** The question over the field. */
  question: string;
  tagline: string;
  /** How it comes out: "Every other Friday". */
  rhythm: string;
  locale: string;
  hosts: Host[];
  /** Where it is made, and with what. */
  made: string;
  episodes: Episode[];
  /** Shown in the field, and offered under it. */
  examples: string[];
  feed: string;
  email: string;
  /** Said under the player. Leave it out when your episodes are recordings. */
  soundNote?: string;
  /** Asking for a noise. */
  send: { title: string; text: string };
  support: {
    title: string;
    text: string;
    currency: string;
    /** Minor units. */
    amounts: { amount: number; does: string }[];
    max: number;
    /** What everybody gets who gives. */
    thanks: string;
    cardHint?: string;
  };
}

/* ── Searching ── */

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’']/g, "");
const wordsOf = (s: string) => fold(s).match(/[\p{L}\p{N}]+/gu) ?? [];

export interface Moment {
  episode: Episode;
  line: Line;
  /** It gives the answer away. */
  spoils: boolean;
}
/** Every line with all of the words in it, newest episode first, in the order they were said. */
export function moments(episodes: readonly Episode[], text: string): Moment[] {
  const want = wordsOf(text);
  if (!want.length || want.join("").length < 2) return [];
  const out: Moment[] = [];
  for (const episode of episodes)
    for (const line of episode.lines) {
      if (line.noise) continue;
      const have = wordsOf(line.text);
      if (want.every((w) => have.some((h) => h.startsWith(w)))) out.push({ episode, line, spoils: line.start >= episode.reveal });
    }
  return out;
}

export function marked(text: string, query: string): { text: string; on: boolean }[] {
  const want = wordsOf(query);
  return text
    .split(/([\p{L}\p{N}’']+)/u)
    .filter(Boolean)
    .map((piece) => ({ text: piece, on: /[\p{L}\p{N}]/u.test(piece) && want.some((w) => fold(piece).startsWith(w)) }));
}

export interface Match {
  episode: Episode;
  score: number;
}
const LIKE = 0.62;

/** What was typed, read both ways: as a noise, and as something somebody said. */
export function look(episodes: readonly Episode[], text: string): { noise: boolean; like: Match[]; said: Moment[] } {
  const said = looksLikeNoise(text) ? [] : moments(episodes, text);
  const noise = !said.length && sounds(text);
  const like = noise
    ? episodes
        .map((episode) => ({ episode, score: alike(text, episode.noise) }))
        .filter((m) => m.score >= LIKE)
        .sort((a, b) => b.score - a.score)
    : [];
  return { noise, like, said };
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const minutes = (s: number) => {
  const all = Math.round(s);
  const m = Math.floor(all / 60);
  return m ? `${m} min ${all % 60 ? `${all % 60} s` : ""}`.trim() : `${all} s`;
};
export const dayText = (day: string, locale: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) => dateText(new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" }), new Date(`${day}T12:00:00Z`));

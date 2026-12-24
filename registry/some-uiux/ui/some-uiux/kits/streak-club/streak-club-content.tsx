/**
 * The words and numbers of the Streak Club kit: Dit Dah, a made-up club that learns Morse code one letter a day.
 * Replace them with yours; the page only reads what is exported here.
 */
import type { ReactNode } from "react";
import type { QuizPlayerProps } from "../../blocks/education/quiz-player";
import type { CommentData } from "../../comment/comment-utils";
import type { RankingEntry } from "../../leaderboard-rankings/leaderboard-rankings";
import type { MilestoneItem } from "../../milestone-grid/milestone-grid";
import type { PointsLevel } from "../../points-levels-timeline/points-levels-timeline";
import type { PollOption } from "../../poll-results/poll-results";

export const NAME = "Dit Dah";

export const NAV = [
  { label: "Try a lesson", href: "#lesson" },
  { label: "Your run", href: "#run" },
  { label: "The club", href: "#club" },
];

/** The whole course: every letter with its dots and dashes. */
export const ALPHABET: [letter: string, code: string][] = Object.entries({
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--",
  N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
});

/* ── One lesson ── */

export const LESSON: QuizPlayerProps["quiz"] = {
  id: "first-letters",
  title: "Day 1",
  questions: [
    { id: "e", kind: "single", prompt: "Which letter is one single dot?", choices: [{ id: "e", label: "E" }, { id: "t", label: "T" }, { id: "s", label: "S" }], answer: ["e"], explanation: "E turns up most often in English, so it got the shortest code." },
    { id: "sos", kind: "truefalse", prompt: "SOS is short for “save our souls”.", answer: ["false"], explanation: "It was picked because three dots, three dashes, three dots is easy to hear. The words came later." },
    { id: "v", kind: "single", prompt: "U is two dots and a dash. What is three dots and a dash?", choices: [{ id: "h", label: "H" }, { id: "v", label: "V" }, { id: "b", label: "B" }], answer: ["v"], explanation: "Hum the start of Beethoven's fifth: da da da dum." },
    { id: "o", kind: "short", prompt: "Type the letter: three dashes.", answer: ["O"], explanation: "O is the middle of SOS." },
  ],
};

/* ── Your run ── */

export const TODAY = "2026-12-24";
const daysBack = (n: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
/** One day off a week ago, covered by a rest day. */
export const REST_DAYS = [daysBack(3)];
export const ACTIVE_DAYS = Array.from({ length: 24 }, (_, i) => daysBack(i)).filter((d) => !REST_DAYS.includes(d));

export const BOARD: RankingEntry[] = [
  { id: "ines", name: "Ines Moreau", value: 412, note: "Learning numbers", previousRank: 2 },
  { id: "tariq", name: "Tariq Aziz", value: 398, note: "On holiday, still tapping", previousRank: 1 },
  { id: "you", name: "Noor Haddad", value: 365, note: "Letter W today", previousRank: 6 },
  { id: "sol", name: "Sol Bergman", value: 340, note: "Night shift", previousRank: 3 },
  { id: "mei", name: "Mei Tanaka", value: 288, note: "Day 9", previousRank: null },
];

/* ── What you have learned ── */

const dot = <circle cx="8" cy="8" r="3" fill="currentColor" />;
const glyph = (children: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const GLYPHS = {
  dot: glyph(dot),
  sos: glyph(<path d="M2.5 4.5h.01M6 4.5h.01M9.5 4.5h.01M2.5 8h3M7.5 8h3M12.5 8h1M2.5 11.5h.01M6 11.5h.01M9.5 11.5h.01" />),
  week: glyph(<path d="M3 4.5h10v8.5H3zM3 7.5h10M6 2.5v3M10 2.5v3" />),
  ear: glyph(<path d="M5 6.5a3.2 3.2 0 1 1 6.2 1.1c-.6 1.4-2 1.7-2 3.2 0 1.3-.9 2.2-2 2.2S5.4 12 5.4 11M7 6.8c.4-.9 2-.7 1.8.5" />),
  book: glyph(<path d="M8 4.2C6.5 3 4.5 3 3 3.4v8.8c1.5-.4 3.5-.4 5 .8 1.5-1.2 3.5-1.2 5-.8V3.4C11.5 3 9.5 3 8 4.2zM8 4.2V13" />),
  moon: glyph(<path d="M12.5 9.8A5 5 0 0 1 6.2 3.5a5 5 0 1 0 6.3 6.3z" />),
};

export const MILESTONES: MilestoneItem[] = [
  { id: "first", name: "First letter", description: "You learned E.", icon: GLYPHS.dot, tier: "accent", earnedAt: "2026-12-01" },
  { id: "week", name: "Seven in a row", description: "A whole week.", icon: GLYPHS.week, tier: "accent", earnedAt: "2026-12-07" },
  { id: "sos", name: "SOS", description: "You could call for help.", icon: GLYPHS.sos, tier: "gold", earnedAt: "2026-12-12" },
  { id: "ear", name: "By ear", description: "Ten letters without looking.", icon: GLYPHS.ear, tier: "gold", earnedAt: "2026-12-19" },
  { id: "abc", name: "The whole alphabet", description: "All 26 letters.", icon: GLYPHS.book, tier: "gold", progress: { value: 23, goal: 26, unit: "letters" } },
  { id: "night", name: "Night owl", description: "A lesson after midnight.", icon: GLYPHS.moon, tier: "gold", progress: { value: 0, goal: 1, unit: "lesson" } },
];

export const LEVELS: PointsLevel[] = [
  { id: "listener", name: "Listener", points: 0, description: "Dots and dashes start to sound different." },
  { id: "tapper", name: "Tapper", points: 400, description: "You can write your own name." },
  { id: "sender", name: "Sender", points: 1200, description: "Short messages to people in the club." },
  { id: "operator", name: "Operator", points: 3000, description: "Whole sentences, by ear, at walking pace." },
];
export const POINTS = 1480;

/* ── The club ── */

export const THREAD: CommentData[] = [
  { id: "c1", author: { id: "mei", name: "Mei Tanaka" }, time: "08:12", body: "I keep mixing up U and V. Any tricks?" },
  { id: "c2", author: { id: "tariq", name: "Tariq Aziz" }, time: "08:20", body: "V has one dot more. V for very." },
  { id: "c3", author: { id: "sol", name: "Sol Bergman" }, time: "08:41", body: "Hum them. After a week you stop counting.", reactions: [{ emoji: "👍", count: 4, mine: true }] },
];

export const POLL: { question: string; options: PollOption[] } = {
  question: "Which letter took you longest?",
  options: [
    { id: "q", label: "Q", votes: 61 },
    { id: "y", label: "Y", votes: 38 },
    { id: "x", label: "X", votes: 27 },
    { id: "f", label: "F", votes: 18 },
    { id: "l", label: "L", votes: 14 },
    { id: "p", label: "P", votes: 11 },
  ],
};

export const FOOTER = [
  { label: "All lessons", href: "#lessons" },
  { label: "For schools", href: "#schools" },
  { label: "Privacy", href: "#privacy" },
];

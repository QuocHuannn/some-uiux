import type { EpisodeChapter, EpisodeLine } from "@/components/ui/some-uiux/episode-player/episode-player";
import { notePeaks, renderNotes, type Note } from "./demo-sound";

/* A listening lesson played on synthesised keys. The transcript describes what is sounding, at the moment it sounds. */

const chord = (at: number, pitches: number[], ring = 3, loud = 0.42): Note[] => pitches.map((pitch) => ({ at, pitch, ring, loud }));
const A_MAJOR = [57, 61, 64];
const A_MINOR = [57, 60, 64];

const NOTES: Note[] = [
  // One note
  { at: 0.5, pitch: 45, ring: 3.4, loud: 0.8 },
  { at: 5, pitch: 57, ring: 3.4, loud: 0.7 },
  { at: 10, pitch: 45, ring: 4, loud: 0.7 },
  { at: 10, pitch: 57, ring: 4, loud: 0.6 },
  // The third decides
  ...chord(16, A_MAJOR, 4),
  ...chord(22, A_MINOR, 4),
  ...chord(28, A_MAJOR, 3),
  ...chord(32, A_MINOR, 3),
  ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => chord(36 + k, k % 2 ? A_MINOR : A_MAJOR, k === 7 ? 3 : 1.1, 0.36)),
  // The bass goes for a walk: a step lower each time under the same three notes
  ...[57, 56, 54, 52].flatMap((bass, k) => [{ at: 46 + k * 4, pitch: bass - 12, ring: 3, loud: 0.85 }, ...chord(46.5 + k * 4, [61, 64, 69], 2.6, 0.32)]),
  // Everything at once: A, F sharp minor, D, E, twice, one note at a time
  ...[0, 1].flatMap((round) =>
    [
      [45, 57, 61, 64],
      [42, 54, 57, 61],
      [50, 57, 62, 66],
      [52, 56, 59, 64],
    ].flatMap((c, k) => c.map((pitch, i) => ({ at: 62 + round * 8 + k * 2 + i * 0.25, pitch: pitch + (round && i === 3 ? 12 : 0), ring: 1.8, loud: i ? 0.42 : 0.7 })).concat({ at: 63 + round * 8 + k * 2, pitch: c[2]!, ring: 1.2, loud: 0.34 }, { at: 63.5 + round * 8 + k * 2, pitch: c[1]!, ring: 1.2, loud: 0.3 })),
  ),
  // Home
  ...chord(78, [45, 57, 61, 64, 69], 5, 0.42),
  { at: 83, pitch: 45, ring: 3, loud: 0.8 },
];

export const DURATION = 90;
export const PEAKS = notePeaks(NOTES, DURATION);
export const loadLesson = () => renderNotes(NOTES, DURATION);

export const CHAPTERS: EpisodeChapter[] = [
  { title: "One note", start: 0 },
  { title: "The third decides", start: 16 },
  { title: "The bass goes for a walk", start: 46 },
  { title: "Everything at once", start: 62 },
  { title: "Home", start: 78 },
];

export const TRANSCRIPT: EpisodeLine[] = [
  { start: 0, text: "One low A. Listen to how long it takes to fade." },
  { start: 5, text: "The same note, one octave up." },
  { start: 10, text: "Both together. Solid, but not happy or sad yet." },
  { start: 16, text: "Two notes join above it. This is a major chord." },
  { start: 22, text: "One of them moves down by the smallest step there is: minor." },
  { start: 28, text: "Major again." },
  { start: 32, text: "Minor again. The other two notes have not moved." },
  { start: 36, text: "Back and forth, once a second. Try to follow only the note in the middle." },
  { start: 46, text: "The chord stays put now, and a low note comes in under it." },
  { start: 50, text: "The low note takes a step down. Same chord, new mood." },
  { start: 54, text: "Further down, and it leans towards something sadder." },
  { start: 58, text: "One more step, and it wants to go home." },
  { start: 62, text: "Four chords in a row, one note at a time." },
  { start: 70, text: "The same four, with the top note an octave higher." },
  { start: 78, text: "A major, wide open. That is home." },
  { start: 83, text: "And the low A we started with." },
];

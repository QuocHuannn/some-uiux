"use client";

import { useEffect, useState } from "react";
import { Flashcards, type StudyCard } from "@/components/ui/some-uiux/flashcards/flashcards";

export const title = "Pictures and sounds";
export const flush = true;

/** A star chart as an image: positions, sizes and the lines between them. */
function chart(stars: [x: number, y: number, r: number][], lines: [number, number][]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220" viewBox="0 0 360 220"><rect width="360" height="220" rx="10" fill="#101a33"/><g stroke="#7f8fbe" stroke-width="1" opacity=".7">${lines.map(([a, b]) => `<path d="M${stars[a]![0]} ${stars[a]![1]}L${stars[b]![0]} ${stars[b]![1]}"/>`).join("")}</g><g fill="#fdf6e0">${stars.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
const CASSIOPEIA = chart([[70, 80, 4], [126, 140, 4.5], [180, 92, 5], [236, 146, 4], [292, 84, 3.5]], [[0, 1], [1, 2], [2, 3], [3, 4]]);
const PLOUGH = chart([[52, 66, 4], [104, 74, 4.5], [148, 92, 5], [196, 108, 3], [210, 158, 4], [292, 166, 4.5], [304, 104, 5.5]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]);

/** Two notes, one after the other, as a small WAV file. */
function interval(semitones: number) {
  const rate = 16_000;
  const n = rate * 1.5;
  const bytes = new DataView(new ArrayBuffer(44 + n * 2));
  const word = (at: number, s: string) => [...s].forEach((c, i) => bytes.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  bytes.setUint32(4, 36 + n * 2, true);
  word(8, "WAVEfmt ");
  bytes.setUint32(16, 16, true);
  bytes.setUint16(20, 1, true);
  bytes.setUint16(22, 1, true);
  bytes.setUint32(24, rate, true);
  bytes.setUint32(28, rate * 2, true);
  bytes.setUint16(32, 2, true);
  bytes.setUint16(34, 16, true);
  word(36, "data");
  bytes.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const t = (i / rate) % 0.75;
    const f = 261.63 * 2 ** ((i < n / 2 ? 0 : semitones) / 12);
    const wave = Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t);
    bytes.setInt16(44 + i * 2, wave * 9000 * Math.min(1, t * 60) * Math.exp(-3.2 * t), true);
  }
  return URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
}

export default function PicturesAndSoundsExample() {
  const [cards, setCards] = useState<StudyCard[]>([]);
  // The sounds are made in the browser here. In your app they are files.
  useEffect(() => {
    const fifth = interval(7);
    const third = interval(4);
    const t = setTimeout(() => setCards([
      { id: "cassiopeia", front: { image: { src: CASSIOPEIA, alt: "Five bright stars in a zigzag" }, text: "Which one is this?" }, back: { text: "Cassiopeia", note: "A W in autumn, an M in spring. It never sets north of about 35 degrees." } },
      { id: "fifth", front: { audio: { src: fifth, label: "Play two notes" }, text: "How far apart are they?" }, back: { text: "A perfect fifth", note: "C to G. The first jump of Twinkle, twinkle, little star.", audio: { src: fifth, label: "Hear it again" } } },
      { id: "plough", front: { image: { src: PLOUGH, alt: "Seven stars, four in a box and three in a bent handle" }, text: "And this?" }, back: { text: "The Plough", note: "Follow the two stars at the end of the box to find the Pole Star." } },
      { id: "third", front: { audio: { src: third, label: "Play two notes" }, text: "How far apart are they?" }, back: { text: "A major third", note: "C to E. A doorbell, the other way round.", audio: { src: third, label: "Hear it again" } } },
    ]), 500);
    return () => {
      clearTimeout(t);
      URL.revokeObjectURL(fifth);
      URL.revokeObjectURL(third);
    };
  }, []);
  return (
    <div className="mx-auto w-full max-w-xl p-4 sm:p-6">
      <Flashcards label="Sky and scales" cards={cards} height={360} />
    </div>
  );
}

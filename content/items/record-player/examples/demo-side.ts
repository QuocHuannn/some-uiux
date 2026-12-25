import { renderNotes, type Note } from "../../episode-player/examples/demo-sound";

/* One side of a small record, written out as notes and played by the browser. No file is shipped or fetched. */

type Bar = readonly [bass: number, ...chord: number[]];

/** A tune over a round of chords: bass on the first beat, broken chord under it, melody on top. */
function tune(from: number, beat: number, bars: readonly Bar[], melody: readonly (number | null)[], soft = 1): Note[] {
  const notes: Note[] = [];
  bars.forEach(([bass, ...chord], b) => {
    const at = from + b * 4 * beat;
    notes.push({ at, pitch: bass, loud: 0.75 * soft, ring: beat * 4 });
    chord.forEach((pitch, i) => notes.push({ at: at + beat * (0.5 + i * 0.75), pitch, loud: 0.3 * soft, ring: beat * 2.4 }));
  });
  melody.forEach((pitch, i) => {
    if (pitch !== null) notes.push({ at: from + i * beat, pitch, loud: 0.55 * soft, ring: beat * 2 });
  });
  return notes;
}

export const SIDE = 88;
export const TRACKS = [
  { title: "First Ferry", start: 0 },
  { title: "Low Season", start: 24 },
  { title: "Nobody Minds the Rain", start: 48 },
  { title: "Lamps On", start: 70 },
] as const;

const NOTES: Note[] = [
  ...tune(0.6, 0.62, [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [45, 57, 60, 64]], [76, null, 74, 72, 69, null, null, 72, 74, null, 72, 67, 71, null, null, null, 76, null, 79, 76, 72, null, 69, null, 71, 72, 74, null, 69]),
  ...tune(24.6, 0.72, [[50, 57, 62, 65], [46, 58, 62, 65], [48, 55, 60, 64], [45, 57, 61, 64], [50, 57, 62, 65], [46, 58, 62, 65], [45, 57, 61, 64]], [74, 77, null, 76, 74, null, 70, null, 72, 76, null, 74, 73, null, null, null, 74, 77, 81, null, 79, 77, 74, null, 73], 0.9),
  ...tune(48.6, 0.5, [[43, 59, 62, 67], [48, 60, 64, 67], [43, 59, 62, 67], [50, 57, 62, 66], [40, 59, 64, 67], [48, 60, 64, 67], [50, 57, 62, 66], [43, 59, 62, 67], [48, 60, 64, 67], [43, 59, 62, 67]], [79, 78, 79, 74, 76, null, 72, null, 71, 74, 79, null, 78, 76, 74, null, 76, 79, 83, 79, 76, null, 72, 74, 78, null, 74, 78, 79, null, null, null, 76, 74, 72, null, 71]),
  ...tune(70.6, 0.86, [[41, 57, 60, 65], [36, 55, 60, 64], [43, 55, 58, 62], [41, 57, 60, 65]], [81, null, 79, 77, 76, null, 72, null, 74, null, 70, 72, 77], 0.8),
];
export const loadSide = () => renderNotes(NOTES, SIDE);

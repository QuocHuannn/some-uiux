/**
 * Types, geometry and the sample venue for the Seat Map. The sample is invented: a circus played in the round, with a
 * ring in the middle and four stands around it. Seat states come from a seeded sequence, so the server and the browser
 * draw the same hall.
 */

export type SeatStatus = "available" | "held" | "sold";

export interface Seat {
  id: string;
  section: string;
  /** 1 is the row nearest the stage. */
  row: number;
  /** 1 is the first seat of the row going clockwise. */
  number: number;
  /** Map units; the stage sits at 0, 0. */
  x: number;
  y: number;
  /** Degrees, so a seat (and a wheelchair square) faces the stage. */
  angle: number;
  tier: string;
  status: SeatStatus;
  access?: "wheelchair";
  /** A short note read with the seat, such as "Aisle seat". */
  note?: string;
}

export interface SeatSection {
  id: string;
  name: string;
  /** Where the section's name is drawn, in map units. */
  labelX: number;
  labelY: number;
  /** Turns the name in degrees around its position, e.g. 90 to run it up a side stand. Default 0. */
  labelRotate?: number;
}

export interface SeatTier {
  id: string;
  name: string;
  /** In cents. */
  price: number;
  /** Any CSS colour; keep to chart series or semantic tokens so both themes read. */
  color: string;
}

export interface SeatVenue {
  /** Half the width of the square the map shows, in map units (the view is -extent to extent on both axes). */
  extent: number;
  /** The stage as an SVG path in map units, and its label position. */
  stage: { path: string; label: string; labelX: number; labelY: number };
  sections: SeatSection[];
  seats: Seat[];
}

export interface SeatEvent {
  name: string;
  /** Preformatted, such as "Fri 3 Apr, 8:00 pm". */
  date: string;
  venue: string;
}

export const SAMPLE_EVENT: SeatEvent = { name: "Cirque Aurelian: Night Garden", date: "Fri 3 Apr, 8:00 pm", venue: "Riverside Arena, in the round" };

export const SAMPLE_TIERS: SeatTier[] = [
  { id: "ringside", name: "Ringside", price: 12000, color: "var(--chart-1, oklch(0.585 0.2 277))" },
  { id: "lower", name: "Lower ring", price: 7800, color: "var(--chart-3, oklch(0.66 0.14 160))" },
  { id: "upper", name: "Upper ring", price: 4600, color: "var(--chart-4, oklch(0.74 0.15 75))" },
];

/** A small deterministic generator (mulberry32), so sample seat states never differ between renders. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SECTIONS = [
  { id: "north", name: "North stand", center: -90, span: 76 },
  { id: "east", name: "East end", center: 0, span: 50 },
  { id: "south", name: "South stand", center: 90, span: 76 },
  { id: "west", name: "West end", center: 180, span: 50 },
];
const ROWS = 7;
const radiusOf = (row: number) => 78 + (row - 1) * 20;
const tierOf = (row: number) => (row <= 2 ? "ringside" : row <= 5 ? "lower" : "upper");

function buildVenue(): SeatVenue {
  const rand = seeded(20260403);
  const seats: Seat[] = [];
  const sections: SeatSection[] = [];
  for (const s of SECTIONS) {
    const mid = (s.center * Math.PI) / 180;
    // Names of the end stands run along their edge, so they clear the outer row.
    const side = s.center === 0 ? 90 : s.center === 180 ? -90 : 0;
    sections.push({ id: s.id, name: s.name, labelX: Math.cos(mid) * (side ? 222 : 226), labelY: Math.sin(mid) * 226, labelRotate: side || undefined });
    for (let row = 1; row <= ROWS; row++) {
      const r = radiusOf(row);
      const span = (s.span * Math.PI) / 180;
      const count = Math.floor((span * r) / 13);
      const start = mid - span / 2;
      for (let n = 1; n <= count; n++) {
        const a = start + ((n - 0.5) / count) * span;
        const wheelchair = row === ROWS && (s.id === "north" || s.id === "south") && (n <= 2 || n > count - 2);
        const roll = rand();
        const status: SeatStatus = roll < 0.34 ? "sold" : roll < 0.4 ? "held" : "available";
        seats.push({
          id: `${s.id}-${row}-${n}`,
          section: s.id,
          row,
          number: n,
          x: Math.round(Math.cos(a) * r * 100) / 100,
          y: Math.round(Math.sin(a) * r * 100) / 100,
          angle: Math.round(((a * 180) / Math.PI + 90) * 10) / 10,
          tier: tierOf(row),
          status: wheelchair && status === "held" ? "available" : status,
          access: wheelchair ? "wheelchair" : undefined,
          note: n === 1 || n === count ? "Aisle seat" : undefined,
        });
      }
    }
  }
  return { extent: 250, stage: { path: "M0 -54a54 54 0 1 0 0.01 0Z", label: "Ring", labelX: 0, labelY: 4 }, sections, seats };
}

export const SAMPLE_VENUE: SeatVenue = buildVenue();

/** Picked on first render: a wheelchair bay in the back row of the north stand and the two free seats beside it. */
export const SAMPLE_SELECTION: string[] = (() => {
  const row = SAMPLE_VENUE.seats.filter((s) => s.section === "north" && s.row === ROWS).sort((a, b) => a.number - b.number);
  const free = (i: number) => row[i]?.status === "available";
  for (let i = 0; i < row.length - 2; i++) if (row[i]!.access && free(i) && free(i + 1) && free(i + 2)) return [row[i]!.id, row[i + 1]!.id, row[i + 2]!.id];
  return [];
})();

/** The neighbours the arrow keys move to. Left and right go along the row, then over into the next stand; up and down step between rows. */
export function seatNeighbour(venue: SeatVenue, from: Seat, key: "left" | "right" | "up" | "down" | "home" | "end"): Seat | undefined {
  const order = venue.sections.map((s) => s.id);
  const inRow = (section: string, row: number) => venue.seats.filter((s) => s.section === section && s.row === row).sort((a, b) => a.number - b.number);
  const row = inRow(from.section, from.row);
  if (key === "home") return row[0];
  if (key === "end") return row[row.length - 1];
  if (key === "left" || key === "right") {
    const i = row.findIndex((s) => s.id === from.id);
    const next = row[i + (key === "right" ? 1 : -1)];
    if (next) return next;
    const si = order.indexOf(from.section);
    const other = order[(si + (key === "right" ? 1 : -1) + order.length) % order.length];
    const otherRow = other ? inRow(other, from.row) : [];
    return key === "right" ? otherRow[0] : otherRow[otherRow.length - 1];
  }
  const target = inRow(from.section, from.row + (key === "up" ? -1 : 1));
  if (!target.length) return undefined;
  // The closest seat in the next row, whatever shape the rows have (arcs, straight lines).
  let best = target[0]!;
  let gap = Infinity;
  for (const s of target) {
    const d = Math.hypot(s.x - from.x, s.y - from.y);
    if (d < gap) {
      gap = d;
      best = s;
    }
  }
  return best;
}

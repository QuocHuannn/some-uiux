/** Sample data for Layout Morph: a library of twenty field recordings. */

export interface MorphItem {
  id: string;
  title: string;
  /** Second line: where, or who. */
  place: string;
  /** Short category shown in the open view. */
  kind: string;
  /** Length in seconds. */
  seconds: number;
  year: number;
  /** 0–4: picks one of the chart colours for the card art. */
  tone: number;
}

export const SAMPLE_ITEMS: MorphItem[] = [
  { id: "tin-roof", title: "Rain on a tin roof", place: "Kampot, KH", kind: "Weather", seconds: 252, year: 2024, tone: 0 },
  { id: "generator", title: "Night market generator", place: "Taichung, TW", kind: "Machines", seconds: 167, year: 2025, tone: 3 },
  { id: "fjord-ice", title: "Fjord ice cracking", place: "Tromsø, NO", kind: "Water", seconds: 363, year: 2023, tone: 1 },
  { id: "tram-bell", title: "Tram bell at the hill stop", place: "Lisbon, PT", kind: "City", seconds: 58, year: 2025, tone: 4 },
  { id: "frogs", title: "Frogs after the storm", place: "Leticia, CO", kind: "Animals", seconds: 460, year: 2024, tone: 2 },
  { id: "cicadas", title: "Cicadas at noon", place: "Kyoto, JP", kind: "Animals", seconds: 201, year: 2023, tone: 2 },
  { id: "ferry-horn", title: "Ferry horn in fog", place: "Halifax, CA", kind: "City", seconds: 74, year: 2025, tone: 4 },
  { id: "dune-wind", title: "Wind over the dunes", place: "Merzouga, MA", kind: "Weather", seconds: 309, year: 2022, tone: 0 },
  { id: "rice-mill", title: "Rice mill belts", place: "Cần Thơ, VN", kind: "Machines", seconds: 153, year: 2024, tone: 3 },
  { id: "glacier", title: "Glacier stream", place: "Skaftafell, IS", kind: "Water", seconds: 482, year: 2023, tone: 1 },
  { id: "gutter", title: "Monsoon gutter", place: "Kochi, IN", kind: "Weather", seconds: 235, year: 2025, tone: 0 },
  { id: "loon", title: "Loon on a still lake", place: "Ely, US", kind: "Animals", seconds: 132, year: 2022, tone: 2 },
  { id: "bridge", title: "Bridge expansion joint", place: "Rotterdam, NL", kind: "Machines", seconds: 106, year: 2024, tone: 3 },
  { id: "auction", title: "Fish auction bells", place: "Hakodate, JP", kind: "City", seconds: 178, year: 2023, tone: 4 },
  { id: "tide-pools", title: "Tide pools filling", place: "Hermanus, ZA", kind: "Water", seconds: 271, year: 2025, tone: 1 },
  { id: "hail", title: "Hail on a greenhouse", place: "Almería, ES", kind: "Weather", seconds: 49, year: 2024, tone: 0 },
  { id: "turbine", title: "Wind turbine hum", place: "Esbjerg, DK", kind: "Machines", seconds: 327, year: 2022, tone: 3 },
  { id: "bats", title: "Bats leaving the cave", place: "Kasanka, ZM", kind: "Animals", seconds: 183, year: 2025, tone: 2 },
  { id: "platform", title: "Deep platform, last train", place: "Budapest, HU", kind: "City", seconds: 91, year: 2024, tone: 4 },
  { id: "waterfall", title: "Behind a waterfall", place: "Skógar, IS", kind: "Water", seconds: 404, year: 2023, tone: 1 },
];

/** A small seeded generator, so card art and the scatter layout match on the server and in the browser. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable number from a string. */
export function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const formatLength = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

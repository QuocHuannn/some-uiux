/** Sample data for Semantic Zoom: a distribution centre with four zones, their aisles and every bin on the shelves. */

export interface ZoomBin {
  id: string;
  /** Location code, e.g. "C-2-07". */
  code: string;
  item: string;
  qty: number;
  capacity: number;
  /** Below this the bin counts as low. */
  reorder: number;
  /** Picks today. */
  picks: number;
}

export interface ZoomAisle {
  id: string;
  name: string;
  bins: ZoomBin[];
}

export interface ZoomZone {
  id: string;
  name: string;
  /** A short line under the zone name. */
  note: string;
  aisles: ZoomAisle[];
}

export interface ZoomSite {
  name: string;
  zones: ZoomZone[];
}

/** A small seeded generator, so the sample site is identical on the server and in the browser. */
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

const ZONES: { name: string; code: string; note: string; aisles: number; bins: number; items: string[] }[] = [
  { name: "Cold room", code: "C", note: "2 °C to 6 °C", aisles: 3, bins: 8, items: ["Oat milk, 1 l", "Greek yoghurt", "Feta block", "Kimchi jar", "Cold brew can", "Tofu, firm", "Butter, salted", "Hummus tub"] },
  { name: "Fast movers", code: "F", note: "Picked every hour", aisles: 5, bins: 10, items: ["Paper towels", "Dish soap", "AA batteries", "Coffee beans", "Rice, 2 kg", "Pasta, penne", "Tea bags", "Olive oil", "Sea salt", "Oats, rolled"] },
  { name: "Bulk", code: "B", note: "Pallet racking", aisles: 4, bins: 6, items: ["Flour, 25 kg", "Sugar, 25 kg", "Water, 24 pack", "Cat litter", "Dog food, 12 kg", "Detergent, 10 l"] },
  { name: "Packaging", code: "P", note: "Boxes, tape, fill", aisles: 3, bins: 7, items: ["Box, small", "Box, medium", "Box, large", "Paper fill", "Packing tape", "Labels, roll", "Mailer bag"] },
];

/** Builds the sample site. */
export function buildSite(seed = 37): ZoomSite {
  const rand = seeded(seed);
  return {
    name: "Harbourside DC",
    zones: ZONES.map((z, zi) => ({
      id: `z${zi}`,
      name: z.name,
      note: z.note,
      aisles: Array.from({ length: z.aisles }, (_, ai) => ({
        id: `z${zi}a${ai}`,
        name: `Aisle ${z.code}${ai + 1}`,
        bins: Array.from({ length: z.bins }, (_, bi) => {
          const capacity = z.code === "B" ? 40 : z.code === "C" ? 120 : 200;
          // A few bins have run out.
          const r = rand();
          const qty = r < 0.02 ? 0 : Math.round(capacity * Math.pow(r, 0.7));
          return {
            id: `z${zi}a${ai}b${bi}`,
            code: `${z.code}-${ai + 1}-${String(bi + 1).padStart(2, "0")}`,
            item: z.items[(bi + ai * 3) % z.items.length],
            qty,
            capacity,
            reorder: Math.round(capacity * 0.18),
            picks: Math.round(rand() * (z.code === "F" ? 90 : 24)),
          };
        }),
      })),
    })),
  };
}

export const SAMPLE_SITE: ZoomSite = buildSite();

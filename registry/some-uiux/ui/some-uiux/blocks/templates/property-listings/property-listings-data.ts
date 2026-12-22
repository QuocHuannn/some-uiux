/** @registry part-of="template-property-listings" */
/* Everything PropertyListingsTemplate shows: the agency, its region as a drawn map, and the homes. Replace LAKE with yours. */

export type RoomKind = "living" | "bedroom" | "kitchen" | "bath" | "hall" | "study" | "studio" | "outside";
export type Side = "n" | "e" | "s" | "w";

export interface Room {
  name: string;
  kind: RoomKind;
  /** Left, top, width and depth in metres. */
  at: [x: number, y: number, w: number, d: number];
  /** The wall the bed, the counter or the sofa stands against. */
  against?: Side;
}
export interface Opening {
  at: [x: number, y: number];
  /** Along a horizontal or a vertical wall. */
  run: "h" | "v";
  /** Width in metres. */
  w: number;
  /** Which way a door swings: 1 is down or right, -1 is up or left. Leave out for a doorway without a door. */
  swing?: 1 | -1;
}
export interface Floor {
  name?: string;
  rooms: Room[];
  doors: Opening[];
  windows: Opening[];
  /** Stairs, with the treads across the longer side. */
  stairs?: [x: number, y: number, w: number, d: number];
}

export interface Building {
  /** Width of the front in metres. Every front on the page is drawn to one scale. */
  w: number;
  storeys: number;
  bays: number;
  roof: "hip" | "gable" | "front" | "flat" | "mansard";
  ground: "door" | "arcade" | "shop";
  /** The bay with the street door, from 0. Default the middle one. */
  door?: number;
  wall: string;
  shutters: string;
  tiles?: string;
  /** The storeys that belong to this home, first and last, from 0. The roof of a mansard counts as one more. */
  own: [number, number];
  balcony?: boolean;
}

export interface Home {
  id: string;
  /** The address people will look for on the bell. */
  title: string;
  place: string;
  deal: "rent" | "buy";
  /** A month for a rented home, the asking price for one that is for sale. */
  price: number;
  line: string;
  about: string;
  /** Things worth knowing before you travel for it. */
  notes: string[];
  plan: Floor[];
  building: Building;
  /** Which of the two drawn streets it stands in. */
  street: "upper" | "lower";
  /** Position on the map, in the units of its viewBox. */
  map: [x: number, y: number];
  needs: string[];
  free: string;
  outside?: string;
  energy: string;
  built: number;
  costs: {
    /** Building charges a month. */
    charges: number;
    /** Heating a month, averaged over the year at 20 °C. */
    heating: number;
    /** Water and waste a month for one person. */
    water: number;
    /** Property tax a month, for a home that is for sale. */
    tax?: number;
  };
  walks: [to: string, minutes: number][];
  isNew?: boolean;
  /** Set when someone is already buying or signing: the reason no viewings are offered. */
  reserved?: string;
}

export interface Region {
  viewBox: [w: number, h: number];
  water: string[];
  hills: string[];
  roads: string[];
  rail?: string;
  ferry?: { d: string; label: string; at: [number, number] };
  waterLabel: { text: string; at: [number, number]; turn?: number };
  /** Said to people who cannot see the map. */
  alt: string;
}

export interface Agency {
  name: string;
  headline: string;
  lead: string;
  locale: string;
  currency: string;
  timeZone: string;
  phone: string;
  phoneHref: string;
  phoneCountry: string;
  office: string[];
  agent: { name: string; says: string };
  /** What a viewing is like: its length, a line over the times, a line once it is booked, and what to put in the note. */
  visit: { minutes: number; lead: string; promise: string; ask: string };
  places: { id: string; name: string; at: [number, number]; note: string }[];
  needs: { id: string; label: string }[];
  region: Region;
  homes: Home[];
  /** What the lower street stands on, by day and by night: a lake, a river, a meadow. */
  ground: { day: string; night: string };
  /** For homes that are for sale. */
  loan: { rate: number; years: number };
  about: { title: string; text: string }[];
  smallPrint: string;
}

/* ── Floor plans ── */

type Stretch = { x?: number; y?: number; mirror?: boolean };

const PLANS = {
  studio: [
    {
      rooms: [
        { name: "Room", kind: "studio", at: [0, 0, 6, 3.6], against: "w" },
        { name: "Bath", kind: "bath", at: [0, 3.6, 2, 1.8], against: "w" },
        { name: "Hall", kind: "hall", at: [2, 3.6, 1.6, 1.8] },
        { name: "Kitchen", kind: "kitchen", at: [3.6, 3.6, 2.4, 1.8], against: "e" },
      ],
      doors: [
        { at: [2.35, 5.4], run: "h", w: 0.9, swing: -1 },
        { at: [2.4, 3.6], run: "h", w: 0.8, swing: -1 },
        { at: [2, 4.3], run: "v", w: 0.7, swing: -1 },
        { at: [4.1, 3.6], run: "h", w: 1.3 },
      ],
      windows: [
        { at: [1, 0], run: "h", w: 1.2 },
        { at: [3.8, 0], run: "h", w: 1.2 },
        { at: [4.2, 5.4], run: "h", w: 1 },
      ],
    },
  ],
  one: [
    {
      rooms: [
        { name: "Living room", kind: "living", at: [0, 0, 4.6, 4], against: "w" },
        { name: "Bedroom", kind: "bedroom", at: [4.6, 0, 3.4, 4], against: "e" },
        { name: "Kitchen", kind: "kitchen", at: [0, 4, 2.8, 2.4], against: "s" },
        { name: "Hall", kind: "hall", at: [2.8, 4, 2.8, 2.4] },
        { name: "Bath", kind: "bath", at: [5.6, 4, 2.4, 2.4], against: "e" },
      ],
      doors: [
        { at: [3.7, 6.4], run: "h", w: 0.9, swing: -1 },
        { at: [3.3, 4], run: "h", w: 0.8, swing: -1 },
        { at: [4.7, 4], run: "h", w: 0.8, swing: -1 },
        { at: [5.6, 4.6], run: "v", w: 0.7, swing: 1 },
        { at: [0.8, 4], run: "h", w: 1.3 },
      ],
      windows: [
        { at: [1.4, 0], run: "h", w: 1.6 },
        { at: [5.6, 0], run: "h", w: 1.3 },
        { at: [0, 4.6], run: "v", w: 1.1 },
        { at: [8, 4.8], run: "v", w: 0.7 },
      ],
    },
  ],
  two: [
    {
      rooms: [
        { name: "Living room", kind: "living", at: [0, 0, 6.4, 4], against: "w" },
        { name: "Large bedroom", kind: "bedroom", at: [6.4, 0, 3.6, 3.8], against: "e" },
        { name: "Bedroom", kind: "bedroom", at: [6.4, 3.8, 3.6, 3.4], against: "s" },
        { name: "Kitchen", kind: "kitchen", at: [0, 4, 2.8, 3.2], against: "w" },
        { name: "Bath", kind: "bath", at: [2.8, 4, 1.8, 3.2], against: "s" },
        { name: "Hall", kind: "hall", at: [4.6, 4, 1.8, 3.2] },
      ],
      doors: [
        { at: [5.05, 7.2], run: "h", w: 0.9, swing: -1 },
        { at: [5.1, 4], run: "h", w: 0.8, swing: -1 },
        { at: [4.6, 4.7], run: "v", w: 0.7, swing: -1 },
        { at: [6.4, 4.4], run: "v", w: 0.8, swing: 1 },
        { at: [6.4, 2.8], run: "v", w: 0.8, swing: 1 },
        { at: [0.7, 4], run: "h", w: 1.4 },
      ],
      windows: [
        { at: [1, 0], run: "h", w: 1.6 },
        { at: [3.8, 0], run: "h", w: 1.2 },
        { at: [7.5, 0], run: "h", w: 1.4 },
        { at: [10, 5], run: "v", w: 1.2 },
        { at: [0, 5], run: "v", w: 1.2 },
      ],
    },
  ],
  three: [
    {
      rooms: [
        { name: "Living room", kind: "living", at: [0, 0, 5.2, 4.8], against: "w" },
        { name: "Kitchen", kind: "kitchen", at: [5.2, 0, 3, 4.8], against: "e" },
        { name: "Large bedroom", kind: "bedroom", at: [8.2, 0, 3.8, 4.8], against: "e" },
        { name: "Corridor", kind: "hall", at: [2.6, 4.8, 6.8, 1.4] },
        { name: "Small bedroom", kind: "bedroom", at: [0, 4.8, 2.6, 3.2], against: "s" },
        { name: "Bath", kind: "bath", at: [2.6, 6.2, 2.4, 1.8], against: "w" },
        { name: "Entrance", kind: "hall", at: [5, 6.2, 2.2, 1.8] },
        { name: "Shower", kind: "bath", at: [7.2, 6.2, 2.2, 1.8], against: "e" },
        { name: "Bedroom", kind: "bedroom", at: [9.4, 4.8, 2.6, 3.2], against: "s" },
      ],
      doors: [
        { at: [5.65, 8], run: "h", w: 0.9, swing: -1 },
        { at: [5.4, 6.2], run: "h", w: 1.4 },
        { at: [3.2, 4.8], run: "h", w: 0.8, swing: -1 },
        { at: [5.6, 4.8], run: "h", w: 0.8, swing: -1 },
        { at: [2.6, 5.1], run: "v", w: 0.8, swing: -1 },
        { at: [3.9, 6.2], run: "h", w: 0.7, swing: 1 },
        { at: [7.4, 6.2], run: "h", w: 0.7, swing: 1 },
        { at: [9.4, 5.1], run: "v", w: 0.8, swing: 1 },
        { at: [8.4, 4.8], run: "h", w: 0.8, swing: -1 },
      ],
      windows: [
        { at: [1, 0], run: "h", w: 1.8 },
        { at: [3.5, 0], run: "h", w: 1.1 },
        { at: [6, 0], run: "h", w: 1.4 },
        { at: [9.4, 0], run: "h", w: 1.4 },
        { at: [0, 5.8], run: "v", w: 1.2 },
        { at: [12, 5.8], run: "v", w: 1.2 },
        { at: [3.4, 8], run: "h", w: 0.7 },
      ],
    },
  ],
  loft: [
    {
      rooms: [
        { name: "Living room and kitchen", kind: "living", at: [0, 0, 7.6, 4], against: "w" },
        { name: "Bedroom", kind: "bedroom", at: [0, 4, 3.4, 3.2], against: "s" },
        { name: "Hall", kind: "hall", at: [3.4, 4, 2, 3.2] },
        { name: "Bath", kind: "bath", at: [5.4, 4, 2.2, 3.2], against: "e" },
      ],
      doors: [
        { at: [3.95, 7.2], run: "h", w: 0.9, swing: -1 },
        { at: [4, 4], run: "h", w: 0.8, swing: -1 },
        { at: [3.4, 4.6], run: "v", w: 0.8, swing: -1 },
        { at: [5.4, 4.8], run: "v", w: 0.7, swing: 1 },
      ],
      windows: [
        { at: [1.2, 0], run: "h", w: 1.2 },
        { at: [4.6, 0], run: "h", w: 1.2 },
        { at: [0, 5], run: "v", w: 1.1 },
        { at: [6.1, 7.2], run: "h", w: 0.7 },
      ],
    },
  ],
  narrow: [
    {
      name: "Ground floor",
      rooms: [
        { name: "Living room", kind: "living", at: [0, 0, 5, 4], against: "w" },
        { name: "Kitchen", kind: "kitchen", at: [0, 4, 3.1, 4], against: "w" },
        { name: "Hall", kind: "hall", at: [3.1, 4, 1.9, 4] },
      ],
      doors: [
        { at: [3.25, 8], run: "h", w: 0.8, swing: -1 },
        { at: [3.25, 4], run: "h", w: 0.8, swing: -1 },
        { at: [3.1, 5.6], run: "v", w: 0.8, swing: -1 },
      ],
      windows: [
        { at: [0.8, 0], run: "h", w: 1.2 },
        { at: [3, 0], run: "h", w: 1.2 },
        { at: [0.9, 8], run: "h", w: 1.2 },
      ],
      stairs: [4.1, 4.9, 0.9, 2.6],
    },
    {
      name: "Upstairs",
      rooms: [
        { name: "Large bedroom", kind: "bedroom", at: [0, 0, 5, 3.8], against: "w" },
        { name: "Bedroom", kind: "bedroom", at: [0, 3.8, 3.1, 4.2], against: "w" },
        { name: "Landing", kind: "hall", at: [3.1, 3.8, 1.9, 2.6] },
        { name: "Bath", kind: "bath", at: [3.1, 6.4, 1.9, 1.6], against: "e" },
      ],
      doors: [
        { at: [3.25, 3.8], run: "h", w: 0.8, swing: -1 },
        { at: [3.1, 4.8], run: "v", w: 0.8, swing: -1 },
        { at: [3.25, 6.4], run: "h", w: 0.7, swing: 1 },
      ],
      windows: [
        { at: [0.8, 0], run: "h", w: 1.2 },
        { at: [3, 0], run: "h", w: 1.2 },
        { at: [0.9, 8], run: "h", w: 1.2 },
        { at: [3.7, 8], run: "h", w: 0.7 },
      ],
      stairs: [4.1, 4, 0.9, 2.3],
    },
  ],
  wide: [
    {
      name: "Ground floor",
      rooms: [
        { name: "Living room", kind: "living", at: [0, 0, 6, 4.6], against: "w" },
        { name: "Dining room", kind: "study", at: [6, 0, 4, 4.6] },
        { name: "Kitchen", kind: "kitchen", at: [0, 4.6, 4, 3.8], against: "w" },
        { name: "Hall", kind: "hall", at: [4, 4.6, 3, 3.8] },
        { name: "Study", kind: "study", at: [7, 4.6, 3, 2.2] },
        { name: "Shower", kind: "bath", at: [7, 6.8, 3, 1.6], against: "e" },
      ],
      doors: [
        { at: [4.3, 8.4], run: "h", w: 1, swing: -1 },
        { at: [4.4, 4.6], run: "h", w: 0.9, swing: -1 },
        { at: [4, 5.4], run: "v", w: 0.8, swing: -1 },
        { at: [7, 5.1], run: "v", w: 0.8, swing: 1 },
        { at: [7, 7.3], run: "v", w: 0.7, swing: 1 },
        { at: [6, 1.4], run: "v", w: 1.8 },
      ],
      windows: [
        { at: [1, 0], run: "h", w: 1.4 },
        { at: [3.6, 0], run: "h", w: 1.4 },
        { at: [7.3, 0], run: "h", w: 1.4 },
        { at: [0, 5.8], run: "v", w: 1.2 },
        { at: [10, 5.2], run: "v", w: 1.1 },
      ],
      stairs: [5.9, 5.2, 1.1, 2.9],
    },
    {
      name: "Upstairs",
      rooms: [
        { name: "Large bedroom", kind: "bedroom", at: [0, 0, 5, 4.4], against: "w" },
        { name: "Bedroom", kind: "bedroom", at: [5, 0, 5, 4.4], against: "e" },
        { name: "Bedroom", kind: "bedroom", at: [0, 4.4, 3.6, 4], against: "w" },
        { name: "Landing", kind: "hall", at: [3.6, 4.4, 3.4, 4] },
        { name: "Bath", kind: "bath", at: [7, 4.4, 3, 2], against: "e" },
        { name: "Small room", kind: "study", at: [7, 6.4, 3, 2] },
      ],
      doors: [
        { at: [3.9, 4.4], run: "h", w: 0.8, swing: -1 },
        { at: [5.2, 4.4], run: "h", w: 0.8, swing: -1 },
        { at: [3.6, 5.6], run: "v", w: 0.8, swing: -1 },
        { at: [7, 4.6], run: "v", w: 0.7, swing: 1 },
        { at: [4.6, 8.4], run: "h", w: 0 },
      ],
      windows: [
        { at: [1.6, 0], run: "h", w: 1.4 },
        { at: [6.8, 0], run: "h", w: 1.4 },
        { at: [0, 5.8], run: "v", w: 1.2 },
        { at: [10, 5], run: "v", w: 0.7 },
        { at: [8, 8.4], run: "h", w: 1.1 },
      ],
      stairs: [5.9, 5.2, 1.1, 2.4],
    },
  ],
} satisfies Record<string, Floor[]>;

/** One of the plans above, wider, deeper or the other way round. Doors keep their size; walls move. */
export function plan(name: keyof typeof PLANS, { x: sx = 1, y: sy = 1, mirror }: Stretch = {}, outside?: Room): Floor[] {
  return (PLANS[name] as Floor[]).map((f, i) => {
    const wide = Math.max(...f.rooms.map((r) => r.at[0] + r.at[2])) * sx;
    const flip = (x: number, w: number) => (mirror ? wide - x - w : x);
    const turn = (s?: Side): Side | undefined => (mirror && s === "e" ? "w" : mirror && s === "w" ? "e" : s);
    const open = (o: Opening): Opening => ({
      ...o,
      at: [flip(o.at[0] * sx, o.run === "h" ? o.w : 0), o.at[1] * sy],
      swing: o.swing && o.run === "v" && mirror ? (o.swing === 1 ? -1 : 1) : o.swing,
    });
    const rooms: Room[] = f.rooms.map((r) => ({ ...r, against: turn(r.against), at: [flip(r.at[0] * sx, r.at[2] * sx), r.at[1] * sy, r.at[2] * sx, r.at[3] * sy] }));
    return {
      ...f,
      rooms: outside && i === 0 ? [...rooms, outside] : rooms,
      doors: f.doors.filter((d) => d.w > 0).map(open),
      windows: f.windows.map(open),
      stairs: f.stairs && [flip(f.stairs[0] * sx, f.stairs[2]), f.stairs[1] * sy, f.stairs[2], f.stairs[3] * sy],
    };
  });
}
const balcony = (x: number, w: number, d = 1.3): Room => ({ name: "Balcony", kind: "outside", at: [x, -d - 0.18, w, d] });
const terrace = (w: number, d: number, name = "Terrace"): Room => ({ name, kind: "outside", at: [0, -d - 0.18, w, d] });

/* ── Paint ── */

const WALL = { ochre: "#efbf4f", rose: "#e79b8d", powder: "#a9cbdc", cream: "#f4e6c4", pistachio: "#c3cf94", brick: "#cf6f55", lilac: "#c4b2d6", white: "#f7f5ee", sand: "#dfc69b", apricot: "#f3b27a" };
const SHUT = { green: "#1f6b4c", ink: "#1f4a63", brown: "#7a4a33", grey: "#5d7178", wine: "#8a3345", olive: "#6c7434" };

const LAKE_HOMES: Home[] = [
  /* The upper road, west to east. */
  {
    id: "salita-dei-frati-3",
    title: "Salita dei Frati 3",
    place: "castrel",
    deal: "rent",
    price: 690,
    line: "A studio up sixty steps, with the whole lake at the top of them.",
    about: "One room, a kitchen you can shut the door on, and two windows that look straight down the lake. The monks kept their linen here. It is dry, bright and small, and the bed goes behind the door.",
    notes: ["Sixty steps from the road. A sofa has to come through the window, and we know the man who does it.", "The bells of San Vito start at seven, except on Sundays, when they start at six."],
    plan: plan("studio"),
    building: { w: 7.5, storeys: 3, bays: 3, roof: "gable", ground: "door", door: 0, wall: WALL.cream, shutters: SHUT.green, own: [2, 2] },
    street: "upper",
    map: [262, 214],
    needs: ["view", "pets"],
    free: "Free now",
    energy: "D",
    built: 1780,
    costs: { charges: 48, heating: 52, water: 19 },
    walks: [["Station", 14], ["Ferry", 11], ["Bread", 6]],
  },
  {
    id: "via-al-torchio-22",
    title: "Via al Torchio 22",
    place: "castrel",
    deal: "buy",
    price: 412000,
    line: "A narrow house on two floors, with the old wine press still in the kitchen.",
    about: "Five metres wide and eight deep, with a garden behind that catches the last sun. The roof was redone in 2019 and the windows with it. The press does not move: people build the table around it.",
    notes: ["The garden gate opens onto a public path. Walkers say good morning.", "The boiler is from 2008. Put €6,000 aside for the next one."],
    plan: plan("narrow", {}, { name: "Garden", kind: "outside", at: [0, -3.4, 5, 3.2] }),
    building: { w: 5.6, storeys: 2, bays: 2, roof: "front", ground: "door", door: 1, wall: WALL.brick, shutters: SHUT.olive, own: [0, 1] },
    street: "upper",
    map: [208, 288],
    needs: ["outside", "pets", "parking"],
    free: "Empty, keys in our office",
    outside: "Garden, 16 m²",
    energy: "C",
    built: 1894,
    costs: { charges: 0, heating: 118, water: 21, tax: 64 },
    walks: [["Station", 17], ["School", 8], ["Bread", 9]],
  },
  {
    id: "vicolo-del-gelso-8",
    title: "Vicolo del Gelso 8",
    place: "orsa",
    deal: "rent",
    price: 1180,
    line: "Two bedrooms over a courtyard with one very old mulberry.",
    about: "All the rooms open off one hall, so two people who are not a couple can share it without meeting in a towel. The living room gets the morning, the kitchen gets the evening.",
    notes: ["The bakery below starts at four. You smell it before you hear it.", "Bicycles live in the courtyard. There is no other storage."],
    plan: plan("two", { x: 0.94, y: 0.94 }),
    building: { w: 10.5, storeys: 4, bays: 4, roof: "hip", ground: "arcade", door: 1, wall: WALL.pistachio, shutters: SHUT.brown, own: [1, 1] },
    street: "upper",
    map: [196, 508],
    needs: ["pets"],
    free: "Free from 1 February",
    energy: "C",
    built: 1861,
    costs: { charges: 96, heating: 88, water: 20 },
    walks: [["Station", 6], ["Ferry", 7], ["Bread", 1]],
    isNew: true,
  },
  {
    id: "via-dogana-41",
    title: "Via Dogana 41",
    place: "orsa",
    deal: "rent",
    price: 1390,
    line: "The top of the customs house: one long room under the beams, and a terrace over the roofs.",
    about: "The attic was opened up in 2015. You cook, eat and work in one room of thirty square metres, and the bedroom is at the quiet end. From the terrace you see who is on the ferry.",
    notes: ["Under the slopes you have 1.40 m of height. Tall people should come and stand in it.", "It warms up in July. The awning helps, the evening wind helps more."],
    plan: plan("loft", {}, { name: "Roof terrace", kind: "outside", at: [2, -2.4, 5.6, 2.2] }),
    building: { w: 9.5, storeys: 3, bays: 3, roof: "mansard", ground: "shop", door: 0, wall: WALL.powder, shutters: SHUT.ink, own: [3, 3] },
    street: "upper",
    map: [262, 556],
    needs: ["outside", "lift", "view"],
    free: "Free now",
    outside: "Roof terrace, 12 m²",
    energy: "B",
    built: 1902,
    costs: { charges: 132, heating: 74, water: 20 },
    walks: [["Station", 9], ["Ferry", 3], ["Bread", 3]],
  },
  {
    id: "piazza-del-sale-5",
    title: "Piazza del Sale 5",
    place: "orsa",
    deal: "rent",
    price: 1720,
    line: "Three bedrooms on the square, for a family that likes to know what is going on.",
    about: "The first floor of the salt merchant's house, with five tall windows on the square and the bedrooms at the back. Two bathrooms, which in a house of this age is a small miracle.",
    notes: ["Market on Wednesdays and Saturdays: no parking on the square from six in the morning.", "The ceilings are painted. You may not hang anything from them, and you will not want to."],
    plan: plan("three", {}, balcony(0.4, 5.6)),
    building: { w: 13, storeys: 3, bays: 5, roof: "hip", ground: "arcade", door: 2, wall: WALL.ochre, shutters: SHUT.green, own: [1, 1], balcony: true },
    street: "upper",
    map: [224, 600],
    needs: ["outside", "lift"],
    free: "Free from 15 March",
    outside: "Balcony, 7 m²",
    energy: "D",
    built: 1743,
    costs: { charges: 168, heating: 146, water: 21 },
    walks: [["Station", 8], ["Ferry", 5], ["School", 4]],
  },
  {
    id: "via-crocetta-17",
    title: "Via Crocetta 17",
    place: "moltra",
    deal: "rent",
    price: 840,
    line: "One bedroom on the raised ground floor, no steps inside or out.",
    about: "Built for the lock keeper, who was not a young man. The doors are 90 cm wide, the shower has no edge, and there is a bench by the front door where the sun arrives at ten.",
    notes: ["The road is quiet, the lock is not: it empties four times a day in summer.", "The bus to Orsa stops at the door every twenty minutes."],
    plan: plan("one", { x: 0.95, y: 0.95, mirror: true }),
    building: { w: 9, storeys: 2, bays: 3, roof: "gable", ground: "door", door: 1, wall: WALL.white, shutters: SHUT.wine, own: [0, 0] },
    street: "upper",
    map: [262, 872],
    needs: ["lift", "pets", "parking"],
    free: "Free now",
    energy: "C",
    built: 1928,
    costs: { charges: 62, heating: 71, water: 19 },
    walks: [["Bus", 1], ["Ferry", 9], ["Bread", 5]],
  },
  {
    id: "strada-delle-vigne-60",
    title: "Strada delle Vigne 60",
    place: "sasso",
    deal: "buy",
    price: 698000,
    line: "Three bedrooms, a study and a cellar cut into the rock, among the vines.",
    about: "A wide farmhouse with thick walls, cool until August. The ground floor is one long run from kitchen to dining room. The four rows of vines at the side come with it, and so does the neighbour who prunes them.",
    notes: ["Snow closes the road two or three days a winter. The commune clears it by noon.", "The well is good. The septic tank was checked in May 2026."],
    plan: plan("wide", {}, { name: "Covered porch", kind: "outside", at: [0, -2.4, 6, 2.2] }),
    building: { w: 11.5, storeys: 2, bays: 4, roof: "hip", ground: "door", door: 1, wall: WALL.sand, shutters: SHUT.brown, own: [0, 1] },
    street: "upper",
    map: [868, 214],
    needs: ["outside", "pets", "parking", "view"],
    free: "Empty from April",
    outside: "Porch, 13 m², and 900 m² of vines",
    energy: "D",
    built: 1836,
    costs: { charges: 0, heating: 214, water: 22, tax: 118 },
    walks: [["Bus", 12], ["Bread", 14], ["School", 16]],
  },
  {
    id: "via-ai-castagni-9",
    title: "Via ai Castagni 9",
    place: "sasso",
    deal: "rent",
    price: 1240,
    line: "Half of a two-floor house, with a stove and chestnut woods from the back door.",
    about: "Two bedrooms upstairs, one warm room downstairs. The stove heats the lot if you light it by five. Schoolchildren from the village walk past at quarter to eight and that is the rush hour.",
    notes: ["You need a car, or strong legs: it is 340 metres above the lake.", "Firewood is in the rent, three cubic metres a year."],
    plan: plan("narrow", { x: 1.08, y: 1.02, mirror: true }, { name: "Terrace", kind: "outside", at: [0, -2.7, 5.4, 2.5] }),
    building: { w: 6.4, storeys: 2, bays: 2, roof: "front", ground: "door", door: 0, wall: WALL.white, shutters: SHUT.olive, own: [0, 1] },
    street: "upper",
    map: [806, 288],
    needs: ["outside", "pets", "parking", "view"],
    free: "Free from 1 February",
    outside: "Terrace, 14 m²",
    energy: "D",
    built: 1951,
    costs: { charges: 34, heating: 62, water: 20 },
    walks: [["Bus", 7], ["School", 9], ["Bread", 9]],
  },
  {
    id: "corte-nuova-2",
    title: "Corte Nuova 2",
    place: "moltra",
    deal: "rent",
    price: 990,
    line: "New two-bedroom flat with a lift, a parking space and thin heating bills.",
    about: "Finished in 2022 on the site of the net factory. Underfloor heating, triple glazing, a real cupboard in the hall. It has no history yet, and it costs less to run than a studio in the old town.",
    notes: ["Two more blocks are planned to the south. The balcony faces west, away from them.", "Washing goes in the shared drying room, not on the rail. The house rules are strict about it."],
    plan: plan("two", { x: 0.96, y: 0.92, mirror: true }, balcony(3.6, 5)),
    building: { w: 12, storeys: 4, bays: 4, roof: "flat", ground: "door", door: 2, wall: WALL.lilac, shutters: SHUT.grey, own: [2, 2], balcony: true },
    street: "upper",
    map: [312, 938],
    needs: ["outside", "lift", "parking", "pets"],
    free: "Free from 1 March",
    outside: "Balcony, 7 m²",
    energy: "A",
    built: 2022,
    costs: { charges: 142, heating: 34, water: 18 },
    walks: [["Bus", 3], ["Station", 12], ["School", 6]],
    isNew: true,
  },
  {
    id: "via-ai-castagni-31",
    title: "Via ai Castagni 31",
    place: "sasso",
    deal: "buy",
    price: 236000,
    line: "One bedroom at the top of the village, with a balcony the size of a sofa.",
    about: "A first home or a last one. Everything on one level, the sun from ten to five, and a neighbour downstairs who has kept the building's books since 1988 without an argument.",
    notes: ["The façade is due for paint in 2028. The house has already saved for it.", "No lift, and there are two flights."],
    plan: plan("one", { x: 0.9, y: 0.95 }, balcony(0.8, 2.6, 1.1)),
    building: { w: 8, storeys: 3, bays: 3, roof: "gable", ground: "door", door: 2, wall: WALL.apricot, shutters: SHUT.ink, own: [2, 2], balcony: true },
    street: "upper",
    map: [886, 306],
    needs: ["outside", "view"],
    free: "Lived in until March",
    outside: "Balcony, 3 m²",
    energy: "C",
    built: 1972,
    costs: { charges: 74, heating: 61, water: 19, tax: 31 },
    walks: [["Bus", 9], ["Bread", 11], ["School", 12]],
    reserved: "A buyer signed on Friday and is waiting for the bank.",
  },

  /* The quay, west to east. */
  {
    id: "riva-castrel-12",
    title: "Riva Castrel 12",
    place: "castrel",
    deal: "rent",
    price: 1090,
    line: "One bedroom on the water, with the ferry timetable outside the window.",
    about: "Second floor of a pink house on the quay. The living room has a balcony just deep enough for two chairs and a coffee. In winter the lake light fills the ceiling.",
    notes: ["The last ferry blows its horn at 22:10.", "The lake came up to the front step in 2014 and has not been back."],
    plan: plan("one", {}, balcony(0.6, 3.4)),
    building: { w: 9, storeys: 4, bays: 3, roof: "hip", ground: "arcade", door: 2, wall: WALL.rose, shutters: SHUT.green, own: [2, 2], balcony: true },
    street: "lower",
    map: [356, 232],
    needs: ["outside", "view", "pets"],
    free: "Free from 1 February",
    outside: "Balcony, 4 m²",
    energy: "D",
    built: 1887,
    costs: { charges: 88, heating: 79, water: 19 },
    walks: [["Ferry", 1], ["Station", 7], ["Bread", 2]],
  },
  {
    id: "riva-castrel-30",
    title: "Riva Castrel 30",
    place: "castrel",
    deal: "rent",
    price: 1310,
    line: "The boatman's house: two bedrooms, a workshop and a ring in the wall for your boat.",
    about: "Two floors, five metres wide, right on the quay. The front room was the workshop and still has its bench. Upstairs you go to sleep to ropes knocking on masts.",
    notes: ["The mooring ring is yours. The mooring permit is not, and the harbour has a two-year list.", "The stairs are steep. We bring a torch and a hand."],
    plan: plan("narrow", { x: 1.04, y: 0.98 }),
    building: { w: 6, storeys: 2, bays: 2, roof: "gable", ground: "door", door: 0, wall: WALL.powder, shutters: SHUT.brown, own: [0, 1] },
    street: "lower",
    map: [352, 300],
    needs: ["view", "pets"],
    free: "Free now",
    energy: "E",
    built: 1822,
    costs: { charges: 20, heating: 134, water: 20 },
    walks: [["Ferry", 4], ["Station", 9], ["Bread", 5]],
  },
  {
    id: "lungolago-7",
    title: "Lungolago 7",
    place: "orsa",
    deal: "buy",
    price: 545000,
    line: "Two bedrooms on the promenade, third floor, with the evening sun on the table.",
    about: "A corner flat in a house of five floors, one flat to a floor. New kitchen in 2021, old floors kept. The lake begins on the other side of the plane trees.",
    notes: ["The promenade is loud on the night of 15 August and quiet for the other 364.", "The lift was replaced in 2024 and is paid for."],
    plan: plan("two", { x: 1.02, y: 1.02 }, balcony(0.4, 5)),
    building: { w: 11, storeys: 5, bays: 4, roof: "hip", ground: "arcade", door: 1, wall: WALL.cream, shutters: SHUT.ink, own: [3, 3], balcony: true },
    street: "lower",
    map: [318, 520],
    needs: ["outside", "lift", "view"],
    free: "Empty, keys in our office",
    outside: "Balcony, 7 m²",
    energy: "C",
    built: 1909,
    costs: { charges: 164, heating: 92, water: 20, tax: 86 },
    walks: [["Ferry", 2], ["Station", 10], ["Bread", 3]],
    isNew: true,
  },
  {
    id: "via-ripa-14",
    title: "Via Ripa 14",
    place: "orsa",
    deal: "rent",
    price: 1050,
    line: "One bedroom above the oar maker, two minutes from the ferry.",
    about: "The rooms are not large and they are all the right shape. The oar maker works weekdays from eight to five, and cedar comes up through the floorboards. Nobody has ever complained about it.",
    notes: ["The kitchen window looks onto a wall. The wall is orange and it is nicer than it sounds.", "Two flights, no lift."],
    plan: plan("one", { x: 0.96, y: 0.98 }),
    building: { w: 8, storeys: 4, bays: 3, roof: "gable", ground: "shop", door: 2, wall: WALL.apricot, shutters: SHUT.green, own: [2, 2] },
    street: "lower",
    map: [300, 586],
    needs: ["view"],
    free: "Free now",
    energy: "D",
    built: 1840,
    costs: { charges: 72, heating: 82, water: 19 },
    walks: [["Ferry", 2], ["Station", 11], ["Bread", 1]],
  },
  {
    id: "lungolago-26",
    title: "Lungolago 26",
    place: "orsa",
    deal: "rent",
    price: 780,
    line: "A studio on the promenade with a lift, for someone who eats out.",
    about: "Thirty-two square metres on the fourth floor. The kitchen has two rings and an opinion about how much you need to cook. Everything else you want is downstairs under the arcade.",
    notes: ["Two rings, no oven, and the landlord will not add one.", "The night bus stops outside until 00:40."],
    plan: plan("studio", { mirror: true }),
    building: { w: 9.5, storeys: 5, bays: 4, roof: "flat", ground: "arcade", door: 3, wall: WALL.white, shutters: SHUT.wine, own: [4, 4] },
    street: "lower",
    map: [308, 648],
    needs: ["lift", "view"],
    free: "Free from 1 March",
    energy: "C",
    built: 1964,
    costs: { charges: 104, heating: 41, water: 18 },
    walks: [["Ferry", 5], ["Bus", 1], ["Bread", 1]],
  },
  {
    id: "molo-vecchio-1",
    title: "Molo Vecchio 1",
    place: "moltra",
    deal: "buy",
    price: 329000,
    line: "A small house on the old pier, two floors and water on three sides.",
    about: "It was the ticket office for the steamers. Now it is two bedrooms, a kitchen with a door to the pier, and a view that changes every ten minutes. It suits people who own less than they think.",
    notes: ["You own the house and lease the pier: €410 a year to the lake authority, until 2061.", "Damp rises in November. The walls have breathing plaster, so please do not paint over it."],
    plan: plan("narrow", { x: 0.96, y: 0.88 }),
    building: { w: 5.4, storeys: 2, bays: 2, roof: "hip", ground: "door", door: 1, wall: WALL.ochre, shutters: SHUT.ink, own: [0, 1] },
    street: "lower",
    map: [384, 872],
    needs: ["view", "pets"],
    free: "Empty, keys in our office",
    energy: "E",
    built: 1911,
    costs: { charges: 34, heating: 122, water: 20, tax: 47 },
    walks: [["Ferry", 1], ["Bus", 6], ["Bread", 7]],
  },
  {
    id: "riva-pievina-4",
    title: "Riva Pievina 4",
    place: "pievina",
    deal: "rent",
    price: 1460,
    line: "Two bedrooms on the sunny shore, with a garden door and a fig tree.",
    about: "The ground floor of a low house on the east shore, where the sun stays an hour longer. The living room opens onto its own strip of garden. The fig belongs to you, half of its fruit to the blackbirds.",
    notes: ["The ferry to Orsa takes twelve minutes and stops at 22:10. By road it is forty.", "People walk past the garden on Sundays. There is a hedge, and it is growing."],
    plan: plan("two", { x: 1, y: 1 }, terrace(6.4, 2.6, "Garden")),
    building: { w: 11, storeys: 2, bays: 4, roof: "gable", ground: "door", door: 3, wall: WALL.rose, shutters: SHUT.olive, own: [0, 0] },
    street: "lower",
    map: [662, 498],
    needs: ["outside", "lift", "pets", "view", "parking"],
    free: "Free now",
    outside: "Garden, 17 m²",
    energy: "C",
    built: 1934,
    costs: { charges: 58, heating: 94, water: 20 },
    walks: [["Ferry", 3], ["School", 11], ["Bread", 4]],
    isNew: true,
  },
  {
    id: "via-san-zeno-19",
    title: "Via San Zeno 19",
    place: "pievina",
    deal: "rent",
    price: 1890,
    line: "A wide house for a big family, thirty steps from a pebble beach.",
    about: "Three bedrooms, a study and a small room upstairs that every family uses for something else. The kitchen takes a table for ten. The last tenants stayed fourteen years and left the swing.",
    notes: ["It costs real money to heat. We show you the last three winters' bills.", "The school boat leaves at 7:25 from the pier. There is no school on this side after the age of eleven."],
    plan: plan("wide", { x: 0.96, y: 0.96 }, terrace(5.6, 2.6)),
    building: { w: 11, storeys: 2, bays: 4, roof: "hip", ground: "door", door: 2, wall: WALL.pistachio, shutters: SHUT.wine, own: [0, 1] },
    street: "lower",
    map: [728, 552],
    needs: ["outside", "pets", "parking"],
    free: "Free from 1 April",
    outside: "Terrace, 15 m²",
    energy: "D",
    built: 1926,
    costs: { charges: 40, heating: 226, water: 21 },
    walks: [["Ferry", 6], ["School", 9], ["Bread", 7]],
  },
  {
    id: "riva-pievina-21",
    title: "Riva Pievina 21",
    place: "pievina",
    deal: "buy",
    price: 468000,
    line: "Three bedrooms on one level, on the first floor of a house with four owners.",
    about: "Twelve metres of front on the lake, all of it yours on this floor. It needs a kitchen, and the price says so. The corridor is long enough to learn to ride a bicycle in, as three generations have.",
    notes: ["The kitchen is from 1981. Two builders have quoted, €14,000 and €19,000, and you may read both.", "The four owners meet once a year, over dinner."],
    plan: plan("three", { x: 0.97, y: 0.97, mirror: true }, balcony(6.2, 4.8)),
    building: { w: 13, storeys: 3, bays: 5, roof: "mansard", ground: "door", door: 2, wall: WALL.powder, shutters: SHUT.wine, own: [1, 1], balcony: true },
    street: "lower",
    map: [664, 582],
    needs: ["outside", "view", "parking"],
    free: "Empty, keys in our office",
    outside: "Balcony, 6 m²",
    energy: "E",
    built: 1919,
    costs: { charges: 92, heating: 168, water: 21, tax: 74 },
    walks: [["Ferry", 5], ["School", 13], ["Bread", 6]],
  },
  {
    id: "via-san-zeno-2",
    title: "Via San Zeno 2",
    place: "pievina",
    deal: "rent",
    price: 730,
    line: "A studio over the sail loft, with the best cross-breeze on the lake.",
    about: "One bright room under a pine ceiling, a proper kitchen and a bath with a window. Sails are cut on the floor below from March to June, and it is the only time you hear a machine.",
    notes: ["The entrance is through the sail loft's yard. Say hello to the dog, his name is Genova.", "One flight of outside stairs."],
    plan: plan("studio", { x: 1.06, y: 1.02 }),
    building: { w: 7.5, storeys: 2, bays: 3, roof: "front", ground: "shop", door: 0, wall: WALL.brick, shutters: SHUT.grey, own: [1, 1] },
    street: "lower",
    map: [736, 470],
    needs: ["view", "pets", "parking"],
    free: "Free from 1 February",
    energy: "C",
    built: 1948,
    costs: { charges: 44, heating: 48, water: 18 },
    walks: [["Ferry", 5], ["Bread", 5], ["School", 12]],
  },
];

export const LAKE: Agency = {
  name: "Persiana",
  headline: "Twenty homes on Lake Orsa. The open shutters are the ones that fit you.",
  lead: "Two streets, every front to the same scale. Say what you can pay and what you need, and the houses answer before you press anything.",
  locale: "en-IE",
  currency: "EUR",
  timeZone: "Europe/Rome",
  phone: "+39 0555 014 270",
  phoneHref: "tel:+390555014270",
  phoneCountry: "IT",
  office: ["Via Dogana 38, Orsa", "Monday to Saturday, 9:00 to 17:30"],
  agent: { name: "Nives Adeyemi", says: "I open the door, then I stop talking until you ask me something." },
  visit: {
    minutes: 30,
    lead: "Half an hour, just you. Nives opens the door.",
    promise: "We have half an hour, and nobody else is coming then.",
    ask: "A pram, a dog, a question about the boiler",
  },
  places: [
    { id: "castrel", name: "Castrel", at: [112, 236], note: "Steps, monks, morning sun" },
    { id: "orsa", name: "Orsa", at: [104, 604], note: "The town: station, market, arcades" },
    { id: "pievina", name: "Pievina", at: [862, 520], note: "The shore the sun leaves last" },
    { id: "sasso", name: "Sasso Alto", at: [884, 150], note: "340 metres up, among the vines" },
    { id: "moltra", name: "Moltra", at: [150, 866], note: "The lock, the bus, lower prices" },
  ],
  needs: [
    { id: "outside", label: "Somewhere to sit outside" },
    { id: "view", label: "Sees the lake" },
    { id: "lift", label: "Lift or no steps" },
    { id: "pets", label: "Pets welcome" },
    { id: "parking", label: "Parking" },
  ],
  region: {
    viewBox: [1000, 1100],
    water: [
      "M430 -20C400 90 470 170 450 270S352 420 344 520 420 700 402 810 334 960 360 1120H640C650 1000 720 930 700 820S602 650 612 540 700 370 690 260 640 100 660 -20Z",
    ],
    hills: [
      "M-20 -20H300C250 70 190 90 176 190S110 330 120 430 60 600 96 700 150 860 120 960 90 1060 130 1120H-20Z",
      "M-20 -20H180C150 60 96 110 90 210S30 360 48 470 -4 640 20 740 60 900 30 1000 20 1080 40 1120H-20Z",
      "M1020 -20H760C772 50 840 90 850 150S960 260 940 350 850 470 870 580 960 720 930 830 840 960 860 1120H1020Z",
      "M1020 -20H880C890 40 930 100 944 160S1010 240 1000 340 940 480 950 590 1020 720 1000 830 940 980 950 1120H1020Z",
    ],
    roads: [
      "M392 -20C362 90 408 176 392 262S292 416 280 520 356 700 340 812 270 960 296 1120",
      "M706 -20C692 100 742 176 736 264S662 430 660 540 752 710 750 822 690 990 684 1120",
      "M736 300C790 330 800 250 850 262S920 200 1020 190",
      "M286 560C220 566 160 540 -20 560",
      "M318 900C240 912 160 890 -20 930",
    ],
    rail: "M340 -20C316 100 356 180 340 262S228 430 222 548 300 704 290 812 212 980 236 1120",
    ferry: { d: "M384 236C470 330 480 420 350 540M350 548C450 560 520 520 640 520M352 560C480 660 500 780 400 862", label: "Ferry, 12 min", at: [496, 512] },
    waterLabel: { text: "Lake Orsa", at: [560, 300], turn: 78 },
    alt: "Map of Lake Orsa, long and narrow from north to south. Castrel, Orsa and Moltra lie on the west shore along the railway, Pievina on the east shore, and Sasso Alto in the hills above it. A ferry links the three shores.",
  },
  homes: LAKE_HOMES,
  ground: { day: "#0d5a69", night: "#062a35" },
  loan: { rate: 3.4, years: 25 },
  about: [
    { title: "What the big number means", text: "For a rented home it is everything you pay in an ordinary month for two people: rent, building charges, heating at 20 degrees, water and waste. Change the people or the thermostat on the home's page and it follows." },
    { title: "What we charge you", text: "Nothing, if you rent. The owner pays us. If you buy, it is 2% of the price, and only on the day you get the keys." },
    { title: "How a viewing works", text: "Half an hour, one household at a time. We meet you at the door. If you cannot travel, we walk through it with you on video and open every cupboard you point at." },
  ],
  smallPrint: "Persiana means shutter. Plans are drawn from our own tape measure and are good to about ten centimetres.",
};

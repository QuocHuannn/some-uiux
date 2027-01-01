import type { NameFit, Thing } from "@/components/site/thing";

/* The library's data, as plain types: made on the server (library-data.ts), read in the browser. */

/** A thing with what the library filters by. */
export interface LibraryThing extends Thing {
  /** How it moves, a letter each: the `tag`s of MOVES. */
  moves?: string;
  /** What its picture shows of its 720px preview: x, y, width, height. A theme's live preview takes the same place. */
  box?: [number, number, number, number];
  /** Its picture shows it opened: the box of what its preview shows before anybody presses. */
  closed?: [number, number, number, number];
}

/** A place in the library: everything, a part of it or a category. */
export interface Place {
  /** "" for everything, else the group's slug. */
  id: string;
  label: string;
  href: string;
  /** One plain sentence on what is in it (content/groups.ts). */
  line: string;
  count: number;
  /** Its name with the count, on one line. */
  fit: NameFit;
  /** The same with "12 of 113" behind it. */
  some: NameFit;
  /** How many are new, then how many move in each of the MOVES. */
  has: number[];
  /** How many stand on each of the HUES, in light and in dark. */
  hues: { light: number[]; dark: number[] };
}
export interface Part extends Place {
  categories: Place[];
}
export interface LibraryNav {
  all: Place;
  parts: Part[];
  /** The heading over what a search or filter found in everything. */
  found: NameFit;
  /** When the newest things came: "January". */
  month?: string;
}

/** /library.json: every thing once, in sidebar order, and which of them each category lists. */
export interface LibraryData {
  things: LibraryThing[];
  items: Record<string, number[]>;
}

/** A stretch of the wall under its own heading. */
export interface Section {
  id: string;
  label: string;
  /** Its own page, when it shows only some of its things here. */
  href?: string;
  line?: string;
  count: number;
  things: LibraryThing[];
  /** It shows this many full rows of them. */
  rows?: number;
}

/** The ways to move the library can be filtered by. `id` is its value in the address (?motion=). */
export const MOVES = [
  { id: "animated", tag: "a", label: "Animated" },
  { id: "pointer", tag: "p", label: "Follows the mouse" },
  { id: "scroll", tag: "s", label: "On scroll" },
  { id: "3d", tag: "3", label: "3D" },
  { id: "canvas", tag: "c", label: "Drawn on canvas" },
] as const;
export type Move = (typeof MOVES)[number]["id"];

/** The colours a ground can be asked for, by name in the address (?hue=). Grey is "without a colour of its own". */
export const HUES = [
  { id: "red", hue: 15 },
  { id: "orange", hue: 50 },
  { id: "yellow", hue: 85 },
  { id: "lime", hue: 125 },
  { id: "green", hue: 160 },
  { id: "teal", hue: 200 },
  { id: "blue", hue: 240 },
  { id: "violet", hue: 280 },
  { id: "pink", hue: 330 },
  { id: "grey", hue: -1 },
] as const;

/** Whether a thing stands on that colour in a theme. */
export const sameHue = (t: Thing, hue: string, theme: "light" | "dark") => {
  const [h, v] = t.ground[theme === "dark" ? "d" : "l"];
  const want = HUES.find((x) => x.id === hue)!.hue;
  return want < 0 ? v < 0.12 : v >= 0.2 && Math.abs(((h - want + 540) % 360) - 180) <= 20;
};

/** Things a category shows on its part's page. */
const FEW = 5;
/** A part's page: each category with its first things. `opened`: the categories shown whole (?open=). */
export const sectionsOf = (part: Part, thingsOf: (id: string) => LibraryThing[], opened: readonly string[] = []): Section[] =>
  part.categories.map((c) => {
    const all = thingsOf(c.id);
    const whole = opened.includes(c.id);
    return { id: c.id, label: c.label, href: c.href, line: c.line, count: all.length, ...(whole ? { things: all } : { things: all.slice(0, FEW), rows: 1 }) };
  });

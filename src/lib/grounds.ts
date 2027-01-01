/**
 * An item's own colour, and the room its name needs: read from content/grounds.json (written by scripts/gen-grounds.mjs)
 * and the font's character widths. Server code only: it carries every item. Client parts get a `Thing` as a prop.
 */
import CROPS from "@/content/crops.json";
import GROUNDS from "@/content/grounds.json";
import { EXAMPLES, PAGES } from "@/content/index.generated";
import { MOTION } from "@/content/motion.generated";
import type { Ground, GroundSide, NameFit, Thing } from "@/components/site/thing";
import { visibleNav } from "@/lib/docs";
import WIDTHS from "@/fonts/name-widths.json";

interface Entry extends Ground {
  /** How tall the first example is at 720px and at a phone's 358px. */
  h?: [number, number];
  /** What its picture shows of the 720px frame: x, y, width, height; and how wide the drawing in it is. */
  b?: [number, number, number, number, number];
  /** The picture shows it opened: the box of what shows before. */
  c?: [number, number, number, number];
  /** 1: it has a looping clip. */
  m?: 1;
}
const all = GROUNDS as unknown as Record<string, Entry>;
const crops = CROPS as unknown as Record<string, Thing["crop"]>;
const GREY: GroundSide = [0, 0, "o"];

/** The item's ground in both themes; grey for a page without one (prose, a page without examples). */
export const groundOf = (slug: string): Ground => ({ l: all[slug]?.l ?? GREY, d: all[slug]?.d ?? GREY });

/** What a stage needs to keep the room of an item's first example before it runs. */
export interface StageBox {
  height: number;
  phoneHeight: number;
  /** The picture's place in the 720px frame, and how wide the drawing in it is. */
  picture: [x: number, y: number, width: number, height: number, drawn: number];
  /** The picture shows it opened (a dialog, a menu), which the demo is not before somebody presses: no still for its stage. */
  opened: boolean;
}
export const stageBox = (slug: string): StageBox => {
  const e = all[slug];
  return { height: e?.h?.[0] ?? 450, phoneHeight: e?.h?.[1] ?? 450, picture: e?.b ?? [0, 0, 720, 450, 720], opened: Boolean(e?.c) };
};

const TIGHT = -0.032;
/** At the widest window a name should fill at most this many of its own ems before it gets narrower. */
const ROOM = 7;
/**
 * How a name fits on one line: the width axis narrows first (88% down to 75%); what is still too wide gets smaller in
 * CSS. Worked out from the font's own character widths, so nothing is measured in the browser and nothing moves.
 */
export function nameFit(title: string): NameFit {
  const chars = [...title];
  const of = (end: 0 | 1) => chars.reduce((w, c) => w + ((WIDTHS as unknown as Record<string, [number, number]>)[c] ?? [0.5, 0.58])[end] + TIGHT, 0);
  const [narrow, normal] = [of(0), of(1)];
  const at = normal <= ROOM ? 1 : Math.max(0, (ROOM - narrow) / (normal - narrow));
  // A hundredth more than the sum: the last letter's overhang.
  return [Number((75 + 13 * at).toFixed(1)), Number(((narrow + (normal - narrow) * at) * 1.01).toFixed(3))];
}

/** The first sentence, cut at a word when it is long. */
function line(text: string): string {
  const s = text.split(/(?<=[.!?])\s/)[0];
  return s.length <= 120 ? s : `${s.slice(0, s.lastIndexOf(" ", 116))}…`;
}

let places: Map<string, number> | undefined;
/** How early the item's category lists it: the order there is an editor's. */
function place(slug: string): number {
  places ??= new Map(visibleNav().flatMap((s) => s.categories.flatMap((c) => c.pages.map((p, i) => [p, i] as const))).reverse());
  return places.get(slug) ?? 99;
}

/** An item as the shared parts take it. */
export function thing(slug: string): Thing {
  const p = PAGES[slug];
  const ground = groundOf(slug);
  const moves = MOTION[slug] ?? [];
  const clip = all[slug]?.m === 1;
  const merit = ground.l[1] * 2 + (clip ? 1.4 : 0) + (p.isNew ? 1 : 0) + (moves.includes("pointer") ? 0.5 : 0) + Math.max(0, 1 - place(slug) / 8);
  return {
    slug,
    title: p.title,
    line: line(p.description),
    n: EXAMPLES[slug]?.[0]?.n ?? 0,
    ground,
    ...(crops[slug] ? { crop: crops[slug] } : {}),
    ...(clip ? { clip } : {}),
    ...(p.isNew ? { isNew: true } : {}),
    merit: Number(merit.toFixed(2)),
  };
}
export const things = (slugs: string[]): Thing[] => slugs.filter((s) => PAGES[s] && EXAMPLES[s]?.length).map(thing);

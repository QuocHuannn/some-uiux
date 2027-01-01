/** The room every example takes in an item page's frame, from content/example-boxes.json. Server code only: it carries every item. */
import BOXES from "@/content/example-boxes.json";

export interface ExampleBox {
  /** Its height in frames 320, 390, 720, 1000 and 1392px wide. */
  heights: number[];
  /** How much of that is its own controls at the foot, on a phone and on a wide page. */
  strips: [phone: number, page: number];
  /** It opens something over itself: its room once it is pressed. */
  opened?: number;
}

const all = BOXES as unknown as Record<string, Record<string, [...number[]]>>;

/** The least room for a demo that opens something, and what it gets once it is pressed (Demo): a calendar fits under its field. */
const REST = 300;
const OPENED = 640;

/**
 * By example number; a template's are not here: they fill the window they are shown in. What opens over a demo (a dialog,
 * a menu, a toast) is drawn inside its frame, so such an example has a little room, and more once it is used.
 */
export const exampleBoxes = (slug: string): Record<number, ExampleBox> =>
  Object.fromEntries(Object.entries(all[slug] ?? {}).map(([n, line]) => [n, { heights: line.slice(0, 5).map((h) => Math.max(h, line[7] ? REST : 0)), strips: [line[5], line[6]], ...(line[7] ? { opened: OPENED } : {}) }]));

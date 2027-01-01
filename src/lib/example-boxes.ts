/** The room every example takes in an item page's frame, from content/example-boxes.json. Server code only: it carries every item. */
import BOXES from "@/content/example-boxes.json";

/** Its height in a 720px frame and in a phone's 358px one, and how much of each is the strip of its own controls at the foot. */
export type ExampleBox = [height: number, phoneHeight: number, strip: number, phoneStrip: number];

const all = BOXES as unknown as Record<string, Record<string, [...ExampleBox, opens?: 1]>>;

/**
 * By example number; a template's are not here: they fill the window they are shown in. What opens over a demo (a dialog,
 * a menu, a toast) is drawn inside its frame: an example that opens something gets `room` px at least.
 */
export const exampleBoxes = (slug: string, room = 500): Record<number, ExampleBox> =>
  Object.fromEntries(Object.entries(all[slug] ?? {}).map(([n, [h, phone, strip, phoneStrip, opens]]) => [n, opens ? [Math.max(h, room), Math.max(phone, room), strip, phoneStrip] : [h, phone, strip, phoneStrip]]));

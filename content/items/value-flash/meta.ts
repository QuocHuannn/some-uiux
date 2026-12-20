import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "value-flash",
  title: "Value Flash",
  description:
    "Marks a number at the moment it changes, in a stat or a table cell. The new value rolls in from the side it moved toward while the old one leaves the other way, a soft tint flashes behind it, and a small triangle points up or down for as long as the mark stays. The triangle and a hidden \"up from 40\" carry the direction, so it never rests on colour alone. A tone says what a change means: up is good, down is good, or neither. Nothing plays on first render; useValueFlash gives the same detection for any value you can rank.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Live dashboards where a figure updates in place: queue lengths, stock counts, sensor readings",
    "Table cells that refresh from a feed, so the eye catches which row just moved",
    "Confirming that a person's own action changed a total, such as an item lent or a seat booked",
  ],
  examples: [
    { title: "Value Flash", controls: ["Sensor feed", "On Off"], registry: ["value-flash"] },
    { title: "In a table", controls: [], registry: ["value-flash", "button"] },
  ],
  registry: ["value-flash"],
  props: [
    {
      rows: [
        { name: "value", type: "number", default: "required", description: "The figure. Each change marks it; the same value again does nothing." },
        { name: "format", type: "(value) => string", default: "String", description: "Text for the value and for the old value in the hidden direction text: units, decimals, a currency." },
        { name: "tone", type: '"up-good" | "down-good" | "neutral"', default: '"up-good"', description: "up-good: up is green, down is red. down-good: the reverse, for cost, waits and errors. neutral: both in the accent colour." },
        { name: "hold", type: "number", default: "900", description: "How long the tint and the triangle stay, ms." },
        { name: "announce", type: "boolean", default: "false", description: "Read \"label: value, up from old\" politely once the value has been still for 700ms. For changes a person caused or waits on; leave it off for anything that ticks on its own." },
        { name: "label", type: "string", description: "What the figure is, at the start of the announcement." },
        { name: "glyph", type: '"end" | "start" | "none"', default: '"end"', description: "Where the triangle sits. \"start\" puts it before the value, so right-aligned digits line up with their column header. \"none\" drops it for very tight cells; the hidden direction text stays, but sighted readers then depend on colour, so keep it where you can." },
      ],
    },
    {
      title: "useValueFlash(value, options)",
      rows: [
        { name: "hold", type: "number", default: "900", description: "How long `flashing` stays true after a change, ms." },
        { name: "compare", type: "(next, previous) => number", description: "For values that are not numbers: positive when next ranks higher, negative lower, 0 for no change worth marking." },
        { name: "returns", type: "{ direction, from, changeId, flashing }", description: "The last change's direction and old value, a counter to key effects on, and whether the mark is on." },
      ],
    },
  ],
  handles: [
    "Direction is told three ways: the roll, the triangle and a hidden \", up from 40\" after the value, so readers who cannot tell red from green, and screen readers, get it too.",
    "Changes are detected during render, so the frame that shows a new value already carries its mark, and mounting never flashes.",
    "A burst of changes restarts the mark from the newest value; the hold timer is replaced, never stacked.",
    "The triangle's slot is always reserved, so a number does not shift sideways when the mark comes and goes, which keeps right-aligned table columns steady.",
    "Only transform and opacity move. Reduced motion keeps the tint and the triangle as a plain on and off state for the hold, without the roll or the pop.",
    "Announcements are opt-in and debounced: a figure that moves several times in a row is read once, after it settles, against the value read before the burst.",
  ],
  states: [
    { state: "Change", moves: "The new value rises (or drops) into place while the old one leaves the other way; the triangle pops in", timing: "280ms in, 180ms out, ease out" },
    { state: "Hold", moves: "The tint comes up fast, stays, then fades with the triangle", timing: "900ms" },
    { state: "Reduced motion", moves: "The value swaps at once; tint and triangle show for the hold, then clear", timing: "0ms moves" },
  ],
  worksWith: [
    { slug: "metric-ticker", title: "Metric Ticker", note: "A scrolling strip of many figures." },
    { slug: "data-table", title: "Data table", note: "Use ValueFlash in a column's cell renderer for live tables." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The value is plain text. While the mark is on, a visually hidden \", up from 40\" follows it, so a screen reader reading the cell hears the direction. With `announce`, a polite live region reads the settled value once; keep it off for numbers that change on their own, since a stream of announcements drowns out everything else.",
        "Pages that update figures automatically should offer a way to pause the updates, as the table example does.",
      ],
    },
  ],
  whenToUse: ["A figure that changes while someone is looking at it, where noticing the change matters."],
  whenNotToUse: [
    "Numbers that count up for effect, such as a total that animates on load: use [Animated Number](/docs/animated-number).",
    "Values that change many times a second: the marks would never rest. Throttle the feed first.",
  ],
};

export default meta;

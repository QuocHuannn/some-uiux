import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cross-stitch",
  title: "Cross Stitch",
  description:
    "A cross-stitch picture on woven cloth. It sews itself in once when it comes into view, one half stitch at a time, and then rests. The pointer is the needle, with its thread behind it: hold it down to unpick, pass over a gap to sew it again. The picture is data, so you can sew your own: rows of letters with a palette, or the colours that come out of Pixel Editor.",
  section: "Components",
  category: "Effects",
  usedFor: ["A craft shop, a museum or a maker's page", "A goal that fills in as people reach it: pages read, money raised, days kept", "A picture or a name that visitors draw and then see sewn"],
  examples: [
    { title: "Cross Stitch", controls: [], registry: ["cross-stitch"] },
    { title: "A stitch for every page", controls: ["Take back 60", "Add 60 pages"], registry: ["cross-stitch"] },
    { title: "From Pixel Editor", controls: ["Motif", "Words under it"], registry: ["cross-stitch", "pixel-editor"] },
  ],
  registry: ["cross-stitch"],
  props: [
    {
      rows: [
        { name: "pattern", type: "{ rows, threads } | { pixels, cols, names? }", default: "required", description: "The picture. `rows` are strings with one letter for each stitch, and `threads` gives each letter a colour, or a colour and a name; threads are sewn in the order listed, and a letter without a thread is bare cloth. `pixels` is a flat list of CSS colours, row by row, with null for bare cloth: pass the value of Pixel Editor as it is. Up to 300 stitches on a side. A pattern of the same size sews only what changed; one of another size is laid out at once. KINGFISHER and LAKE_HOUSE come with the item." },
        { name: "alt", type: "string", default: "required", description: "Describes the picture." },
        { name: "text", type: "string", description: "A line stitched under the picture, also there as real text for screen readers. Latin letters with their marks, all of Vietnamese, digits and common signs. A capital is 5 stitches wide, so 10 letters take about 55. Other scripts leave a gap." },
        { name: "textThread", type: "string", default: "first thread", description: "A letter of `threads`, or a colour." },
        { name: "progress", type: "number", default: "1", description: "How much of the picture is sewn, 0 to 1. When it changes the needle sews on, or unpicks." },
        { name: "sewIn", type: "boolean", default: "true", description: "Sews itself in when it first comes into view. Pressing the cloth, a key on it, or the button skips to the end." },
        { name: "seconds", type: "number", default: "6", description: "How long that takes." },
        { name: "mend", type: "number", default: "1.6", description: "Seconds after which the needle sews again what was unpicked by hand. 0 leaves the gap open." },
        { name: "cloth", type: "string", default: "linen", description: "Any CSS colour. The default is undyed linen, a little darker on dark pages." },
        { name: "margin / edge", type: 'number / "frayed" | "none"', default: '4 / "frayed"', description: "Bare cloth around the picture in stitches, and whether its edge is frayed." },
        { name: "minCols", type: "number", default: "0", description: "The least width in stitches, so the cloth keeps its size while `text` changes." },
        { name: "interactive / controls", type: "boolean", default: "true", description: "Whether the needle can be used, and whether the line with the hint and the button shows." },
        { name: "onSewnChange", type: "(sewn, total) => void", description: "Called when the number of whole stitches in the cloth changes, at most ten times a second." },
        { name: "labels", type: "Partial<CrossStitchLabels>", description: "Every word, for another language." },
        { name: "className / clothClassName", type: "string", description: "On the whole, and on the cloth. Without a height the cloth takes the shape of the picture." },
      ],
    },
    {
      title: "Helpers",
      rows: [{ name: "stitchText(text)", type: "string[]", description: 'Text as rows, "x" for a stitch and "." for cloth, to place letters in a pattern of your own.' }],
    },
  ],
  handles: [
    "Sews like a person: one colour at a time, a run of lower halves on the way out, the upper halves on the way back.",
    "Sews only what changed when the pattern changes and its size does not, so it can follow a drawing, or with `minCols` a name as it is typed.",
    "Keeps every stitch a whole number of device pixels, so it is sharp after a resize and at page zoom. Cloth of more than 6 million pixels is drawn smaller.",
    "Paints cloth and finished stitches once and then only the cells that change. The needle has a small canvas of its own.",
    "Lets a finger scroll the page up and down; only a sideways drag or a tap is sewing.",
  ],
  states: [
    { state: "First seen", moves: "The picture sews itself in, slow at both ends", timing: "seconds, 6s" },
    { state: "Pointer over it", moves: "The needle follows with its thread, stitches near it catch the light, gaps under it are sewn", timing: "a half stitch in 90ms" },
    { state: "Held down", moves: "Stitches under the needle come out, upper half first", timing: "a half stitch in 60ms" },
    { state: "Left alone with a gap", moves: "The needle goes and sews it", timing: "after mend, 1.6s" },
    { state: "Resting, off screen, hidden tab", moves: "Nothing. The needle is parked in the cloth", timing: "none" },
    { state: "Reduced motion", moves: "The finished picture. Stitches still come out and go in, at once", timing: "none" },
  ],
  worksWith: [
    { slug: "pixel-editor", title: "Pixel Editor", note: "Draw the pattern; its value goes straight in." },
    { slug: "threaded-sentence", title: "Threaded Sentence", note: "Words with a thread pulled through them." },
  ],
  notes: [
    {
      title: "Your own pattern",
      paragraphs: [
        'Write it as text: `{ rows: [".rr.", "rrrr", ".rr."], threads: { r: { color: "#b5343c", name: "Madder" } } }`. Forty to eighty stitches across reads well in a column of 400 to 700 px; below about 5 px a stitch the crosses melt into dots. Three shades of each colour do more than many colours.',
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The picture is an image with your alt text, and the needle is one tab stop over it. Arrow keys move it stitch by stitch and sew what is open, Shift with an arrow unpicks, and Space turns one stitch over. Each step is read out with its place, thread and state.",
        "Nothing is lost by unpicking: it is not saved, and it mends itself. Escape in the middle of a press puts everything back.",
      ],
    },
  ],
  whenToUse: ["One picture on a page that deserves a slow look.", "A shared goal where every small step should be seen."],
  whenNotToUse: ["Small icons: under about 200 px there are no stitches to see.", "Photographs, which need hundreds of colours.", "Editing a pattern: use [Pixel Editor](/docs/pixel-editor) and show the result here."],
};

export default meta;
